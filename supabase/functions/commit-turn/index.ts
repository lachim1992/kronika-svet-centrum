import { clampCityValue, populationAfterMigration, worldCityChanged, applyWorldRebellion } from "../_shared/turnCityState.ts";
import { ruralTurn } from '../_shared/ruralGameplay.ts';
import { turnJournal } from '../_shared/turnJournal.ts';
import { economyFailure, guardedFiscal } from "../_shared/economyPhaseGuard.ts";
import { strictDatabase } from '../_shared/strictDatabase.ts';
import { AuthError, authorizeSessionCaller } from '../_shared/sessionAuth.ts';
import { finalizeManagementReports } from '../_shared/economyAdapter.ts';
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  computeSettlementGrowth, needsDistress,
  computeInfluence, computeTension, evaluateRebellion,
  REPUTATION_DELTAS, REPUTATION_DECAY, REBELLION_STABILITY_LOSS,
  computeTraitTensionModifier, computeTraitInfluenceModifier,
  evaluateMythAlignment, TRAIT_INTENSITY_THRESHOLD,
  TRAIT_DECAY_PER_TURN, TRAIT_DECAY_GRACE_TURNS,
  computeStructuralBonuses,
  type CityForGrowth,
} from "../_shared/physics.ts";
import {
  normalizePopulationClasses, applyPopulationLoss, POPULATION_FLOOR,
  computeIntercityMigration, splitNaturalChange,
  computeHousingCapacity, computeOvercrowdingRatio,
} from "../_shared/demographics.ts";

import { logAISkip } from "../_shared/ai-context.ts";
import { ensureSingleCapital } from "../_shared/capital.ts";
import { advanceTurnProgress } from "../_shared/turnProgress.ts";
import { derivedChainSteps } from "../_shared/derivedChain.ts";
import { ensureCitySettlementNodes } from "../_shared/citySettlementNodes.ts";
import { constructionStep, notAdvancedIn } from "./constructionProgress.ts";
import { resolveSiegeTurn, wallStrength } from "../_shared/siege.ts";
import { loadSiegeUnits } from "../_shared/siegeState.ts";
import { FIELD_BATTLE_HISTORY_COLS, fieldBattlesHistory } from "../_shared/combatHistory.ts";
import { legacyFoodTradeProblem } from "../_shared/legacyFood.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function safeInsert(query: any) {
  try { await query; } catch (_) { /* non-critical */ }
}

/**
 * commit-turn: Server-owned turn progression.
 *
 * Replaces client-side useNextTurn orchestration.
 * Client calls this ONCE. It handles everything:
 *
 * 1. Lock via world_tick_log (idempotent)
 * 2. Compute world physics → emit events to game_events
 * 3. Project events → update cities, civ_tensions, civ_influence
 * 4. Process AI factions (if AI mode)
 * 5. Advance turn counter
 * 6. Process economy for all players
 * 7. Compress history (AI mode)
 *
 * Input: { sessionId, playerName }
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const tCommit = Date.now();
  let execution: {client:any;session:string;turn:number;token:string}|undefined;
  let effectsStarted = false;
  const results: Record<string, any> = {};
  try {
    const { sessionId, playerName, skipNarrative, expectedTurn, stageToken } = await req.json();
    if (!sessionId || !playerName) {
      return new Response(JSON.stringify({ error: "Missing sessionId or playerName" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = strictDatabase(createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    ));

    // Identity comes from the verified JWT (member/creator/admin) or the internal
    // service key; an anonymous caller can never advance somebody's game.
    const rawClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    let caller;
    try { caller = await authorizeSessionCaller(req, rawClient as any, sessionId); }
    catch (e) {
      if (e instanceof AuthError) return new Response(JSON.stringify({ ok: false, error: e.message }), { status: e.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw e;
    }

    // ── Get session ──
    const { data: session } = await supabase
      .from("game_sessions")
      .select("*")
      .eq("id", sessionId)
      .single();

    if (!session) {
      return new Response(JSON.stringify({ error: "Session not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const turnNumber = session.current_turn;
    if(expectedTurn!==undefined&&expectedTurn!==turnNumber)return new Response(JSON.stringify({ok:false,code:'TURN_CHANGED',error:'Tah se mezitím změnil. Obnovte stav hry.'}),{status:409,headers:{...corsHeaders,'Content-Type':'application/json'}});
    // STAGED RESOLUTION: one worker has a hard CPU/memory budget, and a whole turn
    // (world tick + goods chain + fiscal) repeatedly exceeded it, killing the worker
    // with the guard still 'running'. Each stage therefore runs in a FRESH worker:
    // after it journals its own phase, the worker hands the same execution token to
    // a new internal invocation and only relays its answer. Journaled phases are
    // never rerun, so a stage boundary is exactly the existing resume path.
    let acquired: any;
    if (stageToken !== undefined) {
      if (!caller.service || typeof stageToken !== 'string') return new Response(JSON.stringify({ok:false,error:'Internal stage hand-off only'}),{status:403,headers:{...corsHeaders,'Content-Type':'application/json'}});
      const {data:owned}=await supabase.from('turn_execution_guards').select('status,turn_number,execution_token')
        .eq('session_id',sessionId).maybeSingle();
      if(owned?.status!=='running'||owned.turn_number!==turnNumber||owned.execution_token!==stageToken)
        return new Response(JSON.stringify({ok:false,code:'TURN_CHANGED',error:'Lost turn ownership'}),{status:409,headers:{...corsHeaders,'Content-Type':'application/json'}});
      acquired=stageToken;
    } else {
      ({data:acquired}=await supabase.rpc('begin_turn_resolution',{p_session:sessionId,p_turn:turnNumber}));
    }
    const handOff=async(after:string)=>{
      // From here the next worker owns the guard; this one must never mark it failed.
      execution=undefined;
      console.log(`[commit-turn] stage '${after}' done in ${Date.now()-tCommit}ms; handing off`);
      const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const next=await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/commit-turn`,{method:'POST',
        headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`,apikey:key},
        body:JSON.stringify({sessionId,playerName,skipNarrative,expectedTurn:turnNumber,stageToken:acquired})});
      return new Response(await next.text(),{status:next.status,headers:{...corsHeaders,'Content-Type':'application/json'}});
    };
    if(typeof acquired!=='string') {
      const {data:guard}=await supabase.from('turn_execution_guards')
        .select('status,started_at').eq('session_id',sessionId).maybeSingle();
      // Diagnostic only: age never grants ownership or permits replay of effects.
      const startedAt=Date.parse(guard?.started_at ?? '');
      const recentlyRunning=guard?.status==='running' && Number.isFinite(startedAt)
        && Date.now()-startedAt < 8*60*1000;
      const code=recentlyRunning?'TURN_IN_PROGRESS':guard?'TURN_RECOVERY_REQUIRED':'TURN_BLOCKED';
      const error=recentlyRunning
        ? 'Zpracování tahu již běží. Tah nebyl spuštěn znovu.'
        : guard
          ? 'Předchozí zpracování tahu není dokončeno a vyžaduje kontrolované obnovení. Tah nebyl opakován; již provedené platby a změny zůstávají chráněny.'
          : 'Zpracování tahu je dočasně blokováno. Stav hry byl ponechán beze změny.';
      return new Response(JSON.stringify({ok:false,code,error}),{status:409,headers:{...corsHeaders,'Content-Type':'application/json'}});
    }
    execution={client:supabase,session:sessionId,turn:turnNumber,token:acquired};effectsStarted=false;
    const journal=turnJournal(supabase,sessionId,turnNumber,acquired);
    const isAIMode = session.game_mode === "tb_single_ai";

    const physical = await journal.read('physical');
    if (physical) Object.assign(results,physical);
    else {
    // ═══════════════════════════════════════════
    // 1. WORLD TICK (idempotent via world_tick_log)
    // ═══════════════════════════════════════════
    // From here on the turn may write game state; earlier failures are safe to retry.
    effectsStarted = true;
    results.worldTick = await journal.atomic('world',async db=>{
      const {data:existingTick}=await db.from('world_tick_log').select('id,status,results')
        .eq('session_id',sessionId).eq('turn_number',turnNumber).maybeSingle();
      if(existingTick){
        if(existingTick.status!=='completed')throw new Error(`World tick ${turnNumber} has legacy partial effects; manual inspection required.`);
        return existingTick.results;
      }
      const tick=await runWorldTickEvents(db,sessionId,turnNumber);
      await projectCityUpdates(db,tick.cityEvents||[]);
      await projectInfluenceUpdates(db,sessionId,turnNumber,tick.influenceRecords||[]);
      await projectTensionUpdates(db,sessionId,turnNumber,tick.tensionRecords||[]);
      await projectCityStateUpdates(db,tick.cityStateUpdates||[]);
      await db.from('world_tick_log').insert({session_id:sessionId,turn_number:turnNumber,status:'completed',finished_at:new Date().toISOString(),results:tick});
      return tick;
    });
    await journal.atomic('diplomatic_relations',async db=>{
      await projectDiplomaticRelations(db,sessionId,turnNumber,results.worldTick.tensionRecords||[],results.worldTick.influenceRecords||[],!!results.worldTick.emittedEventsCount);
      return {done:true};
    });
    const diploMemory=await journal.atomic('diplomatic_memory',async db=>{
      const processedMsgIds=await populateDiplomaticMemory(db,sessionId,turnNumber);
      return {done:true,processedMsgIds};
    });
    // Cursor bookkeeping lives outside the atomic plan: diplomacy_messages has no
    // session_id and is not a fiscal table. Marking is idempotent, so a retry is safe.
    if(diploMemory?.processedMsgIds?.length){
      await supabase.from("diplomacy_messages")
        .update({ processed_for_memory_turn: turnNumber })
        .in("id", diploMemory.processedMsgIds);
    }
    await journal.atomic('disposition',async db=>{await syncDispositionFromRelations(db,sessionId);return {done:true};});
    results.turnProgress=await journal.atomic('turn_progress',db=>advanceTurnProgress(db,sessionId,turnNumber));

    // External combat/AI calls still have their own effect writers. If one is
    // interrupted ambiguously, fail closed rather than blindly replaying it.
    await supabase.from('turn_execution_guards').update({resumable:false}).eq('session_id',sessionId).eq('execution_token',acquired);

    // 2c. MICRO SIEGES — one action per micro unit, attacker first then issue order; settled atomically and idempotently.
    try {
      const { data: sieges } = await supabase.from("sieges").select("*").eq("session_id", sessionId).eq("status", "active");
      const siegeResults: any[] = [];
      for (const sg of sieges || []) {
        if (sg.last_resolved_turn !== null && sg.last_resolved_turn >= turnNumber) continue;
        const { data: city } = await supabase.from("cities").select("id, name, grid_x, grid_y, military_garrison, settlement_level, owner_player").eq("id", sg.city_id).single();
        if (!city) throw new Error(`Siege city missing: ${sg.city_id}`);
        const units = await loadSiegeUnits(supabase, sg, city);
        if (!units.some(u => u.side === "attacker")) {
          await supabase.from("sieges").update({ status: "lifted", last_resolved_turn: turnNumber, last_report: { turn: turnNumber, lifted: true, events: [] } }).eq("id", sg.id).eq("status", "active");
          siegeResults.push({ id: sg.id, lifted: true }); continue;
        }
        const { data: orderRows } = await supabase.from("siege_orders").select("seq, side, unit_key, target").eq("siege_id", sg.id).eq("turn_number", turnNumber);
        const out = resolveSiegeTurn({ seed: `${sg.id}:${turnNumber}`, wall: wallStrength(city.settlement_level), walls: sg.walls || [], units,
          orders: (orderRows || []).map((o: any) => ({ seq: Number(o.seq), side: o.side, unitKey: o.unit_key, target: o.target })), positions: sg.last_report?.positions || {} });
        // Squares inside the city persist in last_report (written atomically by apply_siege_turn).
        const report = { turn: turnNumber, events: out.events, captured: out.captured, losses: out.losses, positions: out.positions, roster: out.roster };
        const { error: applyErr } = await supabase.rpc("apply_siege_turn", { p_siege: sg.id, p_turn: turnNumber, p_walls: out.walls, p_losses: out.losses, p_captured: out.captured, p_report: report });
        if (applyErr) throw applyErr;
        if (out.captured) await supabase.from("game_events").insert({ session_id: sessionId, player: sg.attacker_player, event_type: "city_occupied", turn_number: turnNumber,
          confirmed: true, truth_state: "canon", importance: "critical", note: `Obléhání skončilo: ${city.name} padlo, hlavní budova je dobyta.` });
        siegeResults.push({ id: sg.id, events: out.events.length, captured: out.captured });
      }
      results.sieges = siegeResults;
    } catch (e) {
      console.error("Siege resolution error:", e);
      results.sieges = { error: (e as Error).message };
    }

    // ═══════════════════════════════════════════
    // 2c. CITY OCCUPATION → ANNEXATION (Phase 2)
    // Cities that have been occupied past liberation_deadline → ownership transfers.
    // ═══════════════════════════════════════════
    try {
      const { data: dueOccupations } = await supabase.from("cities")
        .select("id, name, owner_player, occupied_by, occupation_turn, occupation_loyalty, province_q, province_r")
        .eq("session_id", sessionId)
        .not("occupied_by", "is", null)
        .lte("liberation_deadline_turn", turnNumber);

      let annexed = 0;
      const affectedCapitalOwners = new Set<string>();
      for (const city of (dueOccupations || [])) {
        const newOwner = city.occupied_by;
        // Treasury bonus: attacker gets 30% of city wealth
        try {
          const { data: defRealm } = await supabase.from("realm_resources")
            .select("gold_reserve").eq("session_id", sessionId).eq("player_name", city.owner_player).maybeSingle();
          const lootGold = Math.floor((defRealm?.gold_reserve || 0) * 0.05); // 5% per city
          if (lootGold > 0) {
            await supabase.from("realm_resources").update({ gold_reserve: Math.max(0, (defRealm?.gold_reserve || 0) - lootGold) }).eq("session_id", sessionId).eq("player_name", city.owner_player);
            const { data: atkRealm } = await supabase.from("realm_resources").select("gold_reserve").eq("session_id", sessionId).eq("player_name", newOwner).maybeSingle();
            if (atkRealm) {
              await supabase.from("realm_resources").update({ gold_reserve: (atkRealm.gold_reserve || 0) + lootGold }).eq("session_id", sessionId).eq("player_name", newOwner);
            }
          }
        } catch (_) { /* non-critical */ }

        await supabase.from("cities").update({
          owner_player: newOwner,
          occupied_by: null,
          occupation_turn: null,
          liberation_deadline_turn: null,
          occupation_loyalty: 100, // resets to neutral after annexation
          city_stability: 30, // freshly conquered = unstable
          // A conquered city never arrives as the conqueror's capital; the losing
          // realm gets a new capital via ensureSingleCapital below.
          is_capital: false,
        }).eq("id", city.id);
        affectedCapitalOwners.add(newOwner);
        if (city.owner_player) affectedCapitalOwners.add(city.owner_player);

        // Transfer territory ownership: province + all its hexes follow the annexed city.
        try {
          const oldOwner = city.owner_player;
          const cq = (city as any).province_q;
          const cr = (city as any).province_r;
          if (cq != null && cr != null) {
            // Find the province containing the city's hex.
            const { data: cityHex } = await supabase.from("province_hexes")
              .select("province_id")
              .eq("session_id", sessionId).eq("q", cq).eq("r", cr).maybeSingle();
            const provinceId = cityHex?.province_id;
            if (provinceId) {
              await supabase.from("provinces").update({ owner_player: newOwner })
                .eq("id", provinceId).eq("session_id", sessionId);
              await supabase.from("province_hexes").update({ owner_player: newOwner })
                .eq("session_id", sessionId).eq("province_id", provinceId);
            } else {
              // Fallback: flip just the single hex under the city.
              await supabase.from("province_hexes").update({ owner_player: newOwner })
                .eq("session_id", sessionId).eq("q", cq).eq("r", cr);
            }
          }
          // Also flip any province_nodes located in this city.
          await supabase.from("province_nodes").update({ controlled_by: newOwner })
            .eq("session_id", sessionId).eq("city_id", city.id);
        } catch (terrErr) {
          console.error("annex: territory transfer failed for city", city.id, terrErr);
        }

        await supabase.from("game_events").insert({
          session_id: sessionId, player: newOwner, event_type: "city_annexed",
          turn_number: turnNumber, confirmed: true, truth_state: "canon",
          note: `Město ${city.name} bylo trvale připojeno k říši ${newOwner}! Předchozí vlastník ${city.owner_player} nestihl liberation.`,
          importance: "critical",
        });
        annexed++;
      }
      // CAPITAL INVARIANT — exactly one capital per realm after ownership changes.
      if (affectedCapitalOwners.size) {
        results.capitalRepairs = await ensureSingleCapital(supabase, sessionId, {
          owners: Array.from(affectedCapitalOwners),
        });
      }
      results.cityAnnexations = { count: annexed };
    } catch (e) {
      console.error("city annexation phase error:", e);
      results.cityAnnexations = { error: (e as Error).message };
    }

    // ═══════════════════════════════════════════
    // 3. AI FACTIONS — PARALLEL across factions, sequential battles inside.
    // ═══════════════════════════════════════════
    // Reset moved_this_turn for ALL stacks in the session — fresh movement budget for everyone (players + AI).
    try {
      const { error: resetErr } = await supabase.from("military_stacks")
        .update({ moved_this_turn: false })
        .eq("session_id", sessionId)
        .eq("moved_this_turn", true);
      if (resetErr) console.warn("[commit-turn] moved_this_turn reset error:", resetErr.message);
    } catch (e) { console.warn("[commit-turn] moved_this_turn reset exception:", (e as Error).message); }


    const t3 = Date.now();
    try {
      const { data: aiFactions } = await supabase.from("ai_factions")
        .select("faction_name")
        .eq("session_id", sessionId)
        .eq("is_active", true);

      if (aiFactions && aiFactions.length > 0) {
        const factionResults: Record<string, any> = {};

        const runFaction = async (faction: { faction_name: string }) => {
          const fStart = Date.now();
          try {
            // 3a. AI faction makes decisions
            const { data: factionData } = await supabase.functions.invoke("ai-faction-turn", {
              body: { sessionId, factionName: faction.faction_name },
            });
            factionResults[faction.faction_name] = factionData;

            console.log(`[commit-turn] ai-faction ${faction.faction_name}: ${Date.now() - fStart}ms`);
            return { ok: true, name: faction.faction_name };
          } catch (e) {
            console.error(`AI faction ${faction.faction_name} error:`, e);
            return { ok: false, name: faction.faction_name, error: (e as Error).message };
          }
        };

        const settled = await Promise.allSettled(aiFactions.map(runFaction));
        const processed = settled.filter((s) => s.status === "fulfilled" && (s.value as any).ok).length;
        const failures = settled
          .map((s) => s.status === "fulfilled" ? s.value as any : { ok: false, name: "unknown", error: String((s as any).reason) })
          .filter((v: any) => !v.ok)
          .map((v: any) => ({ name: v.name, error: v.error }));
        results.aiFactions = { processed, total: aiFactions.length, failures, details: factionResults, durationMs: Date.now() - t3 };
        console.log(`[commit-turn] phase-3 ai-factions parallel: ${Date.now() - t3}ms (${processed}/${aiFactions.length}), failures=${failures.length}`);
      } else {
        results.aiFactions = { skipped: true, reason: "no_active_factions" };
      }
    } catch (e) {
      console.error("AI faction processing error:", e);
      results.aiFactions = { error: (e as Error).message };
    }

    // ═══════════════════════════════════════════
    // 3b. DIPLOMATIC PACTS — expiration, defense pact auto-war, condemnation effects
    // ═══════════════════════════════════════════
    try {
      // Expire pacts that have passed their expires_turn
      const { data: expiringPacts } = await supabase.from("diplomatic_pacts")
        .select("id, pact_type, party_a, party_b")
        .eq("session_id", sessionId).eq("status", "active")
        .lte("expires_turn", turnNumber)
        .not("expires_turn", "is", null);

      let pactsExpired = 0;
      for (const p of (expiringPacts || [])) {
        await supabase.from("diplomatic_pacts").update({ status: "expired" }).eq("id", p.id);
        pactsExpired++;
        // If open_borders expired, log it
        if (p.pact_type === "open_borders") {
          await safeInsert(supabase.from("chronicle_entries").insert({
            session_id: sessionId, turn_from: turnNumber, turn_to: turnNumber,
            text: `🌍 Dohoda o otevření hranic mezi ${p.party_a} a ${p.party_b} vypršela.`,
            source_type: "event_fragment",
          }));
        }
      }

      // Defense pact auto-war: check new wars this turn, trigger allies
      const { data: newWars } = await supabase.from("war_declarations")
        .select("id, declaring_player, target_player")
        .eq("session_id", sessionId).eq("declared_turn", turnNumber).eq("status", "active");

      const { data: activePacts } = await supabase.from("diplomatic_pacts")
        .select("id, party_a, party_b, pact_type, effects")
        .eq("session_id", sessionId).eq("status", "active").eq("pact_type", "defense_pact");

      let autoWarsTriggered = 0;
      for (const war of (newWars || [])) {
        // Find defense pacts of the defender
        const defenderPacts = (activePacts || []).filter((p: any) =>
          p.party_a === war.target_player || p.party_b === war.target_player
        );
        for (const pact of defenderPacts) {
          const ally = pact.party_a === war.target_player ? pact.party_b : pact.party_a;
          if (ally === war.declaring_player) continue; // Can't auto-war against yourself

          // Check if ally already at war with attacker
          const { data: existingWar } = await supabase.from("war_declarations")
            .select("id").eq("session_id", sessionId)
            .or(`and(declaring_player.eq.${ally},target_player.eq.${war.declaring_player}),and(declaring_player.eq.${war.declaring_player},target_player.eq.${ally})`)
            .eq("status", "active").maybeSingle();

          if (!existingWar) {
            await supabase.from("war_declarations").insert({
              session_id: sessionId, declaring_player: ally, target_player: war.declaring_player,
              declared_turn: turnNumber, status: "active",
              manifest_text: `${ally} vstupuje do války na obranu spojence ${war.target_player} v souladu s obranným paktem.`,
              stability_penalty_applied: true,
            });
            await safeInsert(supabase.from("chronicle_entries").insert({
              session_id: sessionId, turn_from: turnNumber, turn_to: turnNumber,
              text: `🛡️ ${ally} vstupuje do války proti ${war.declaring_player} na obranu spojence ${war.target_player} — obranný pakt v platnosti.`,
              source_type: "event_fragment",
            }));
            autoWarsTriggered++;
          }
        }
      }

      results.diplomaticPacts = { expired: pactsExpired, autoWarsTriggered };
    } catch (e) {
      console.error("Diplomatic pacts processing error:", e);
      results.diplomaticPacts = { error: (e as Error).message };
    }

    // ═══════════════════════════════════════════
    // 3c. TRADE OFFERS — AI evaluation + expiration
    // ═══════════════════════════════════════════
    try {
      const TRADE_OFFER_EXPIRY_TURNS = 3;
      let offersExpired = 0;
      let offersAccepted = 0;
      let offersRejected = 0;

      // 1) Expire old pending offers
      const { data: staleOffers } = await supabase.from("trade_offers")
        .select("id, from_player, to_player, turn_number")
        .eq("session_id", sessionId).eq("status", "pending")
        .lte("turn_number", turnNumber - TRADE_OFFER_EXPIRY_TURNS);

      for (const offer of (staleOffers || [])) {
        await supabase.from("trade_offers").update({
          status: "expired", responded_at: new Date().toISOString(),
        }).eq("id", offer.id);
        offersExpired++;
      }

      // 2) AI factions evaluate pending offers addressed to them
      const { data: aiFactionsList } = await supabase.from("ai_factions")
        .select("faction_name, disposition, personality")
        .eq("session_id", sessionId).eq("is_active", true);

      const aiFactionNames2 = new Set((aiFactionsList || []).map((f: any) => f.faction_name));

      const { data: pendingForAI } = await supabase.from("trade_offers")
        .select("*")
        .eq("session_id", sessionId).eq("status", "pending")
        .gt("turn_number", turnNumber - TRADE_OFFER_EXPIRY_TURNS);

      for (const offer of (pendingForAI || [])) {
        if (!aiFactionNames2.has(offer.to_player)) continue; // Only AI evaluates here

        const aiFaction = (aiFactionsList || []).find((f: any) => f.faction_name === offer.to_player);
        if (!aiFaction) continue;

        // Get AI faction resources
        const { data: aiRealm } = await supabase.from("realm_resources")
          .select("gold_reserve, grain_reserve, production_reserve")
          .eq("session_id", sessionId).eq("player_name", offer.to_player).maybeSingle();

        // Simple evaluation: does the AI need what's offered and can afford what's requested?
        const offerR = offer.offer_resources || {};
        const reqR = offer.request_resources || {};
        const offerType = Object.keys(offerR)[0] || "gold";
        const offerAmt = offerR[offerType] || 0;
        const reqType = Object.keys(reqR)[0] || "gold";
        const reqAmt = reqR[reqType] || 0;

        const resMap: Record<string, string> = {
          gold: "gold_reserve", grain: "grain_reserve",
          production: "production_reserve", wealth: "gold_reserve",
        };

        const legacyFoodProblem = legacyFoodTradeProblem(offerR, reqR);
        if (legacyFoodProblem) {
          await supabase.from("trade_offers").update({
            status: "rejected", responded_at: new Date().toISOString(),
          }).eq("id", offer.id);
          await safeInsert(supabase.from("chronicle_entries").insert({
            session_id: sessionId, turn_from: turnNumber, turn_to: turnNumber,
            text: `Obchodní nabídka byla odmítnuta: ${legacyFoodProblem}.`,
            source_type: "event_fragment",
          }));
          offersRejected++;
          continue;
        }

        const aiHasRequested = (aiRealm?.[resMap[reqType] as keyof typeof aiRealm] as number || 0);
        const canAfford = aiHasRequested >= reqAmt * (offer.duration_turns || 1);

        // Disposition check
        const disp = (aiFaction.disposition as any) || {};
        const towardsOfferer = disp[offer.from_player] ?? 0;
        const isHostile = towardsOfferer < -30;

        // Value ratio check (is this a fair trade?)
        const valueRatio = offerAmt > 0 && reqAmt > 0 ? reqAmt / offerAmt : 999;
        const isFair = valueRatio <= 3; // Accept up to 3:1 ratio

        const shouldAccept = canAfford && isFair && !isHostile;

        if (shouldAccept) {
          // Resolve city→node for graph-based trade validation
          const [fromNodeRes, toNodeRes] = await Promise.all([
            supabase.from("province_nodes").select("id").eq("session_id", sessionId).eq("city_id", offer.from_city_id).maybeSingle(),
            supabase.from("province_nodes").select("id").eq("session_id", sessionId).eq("city_id", offer.to_city_id).maybeSingle(),
          ]);

          // Accept: create trade route + update offer
          await supabase.from("trade_routes").insert({
            session_id: sessionId,
            from_city_id: offer.from_city_id,
            to_city_id: offer.to_city_id,
            from_player: offer.from_player,
            to_player: offer.to_player,
            resource_type: offerType,
            amount_per_turn: offerAmt,
            return_resource_type: reqType,
            return_amount: reqAmt,
            duration_turns: offer.duration_turns,
            started_turn: turnNumber,
            expires_turn: offer.duration_turns ? turnNumber + offer.duration_turns : null,
            status: "active",
            start_node_id: fromNodeRes.data?.id || null,
            end_node_id: toNodeRes.data?.id || null,
          });
          await supabase.from("trade_offers").update({
            status: "accepted", responded_at: new Date().toISOString(),
          }).eq("id", offer.id);

          await safeInsert(supabase.from("chronicle_entries").insert({
            session_id: sessionId, turn_from: turnNumber, turn_to: turnNumber,
            text: `📜 ${offer.to_player} přijal obchodní nabídku od ${offer.from_player}: ${offerAmt}× ${offerType} za ${reqAmt}× ${reqType}.`,
            source_type: "event_fragment",
          }));
          offersAccepted++;
        } else {
          // Reject
          await supabase.from("trade_offers").update({
            status: "rejected", responded_at: new Date().toISOString(),
          }).eq("id", offer.id);

          const reason = isHostile ? "nepřátelské vztahy" : !canAfford ? "nedostatek zdrojů" : "nevýhodné podmínky";
          await safeInsert(supabase.from("chronicle_entries").insert({
            session_id: sessionId, turn_from: turnNumber, turn_to: turnNumber,
            text: `❌ ${offer.to_player} odmítl obchodní nabídku od ${offer.from_player} (${reason}).`,
            source_type: "event_fragment",
          }));
          offersRejected++;
        }
      }

      // 3) Expire finished trade routes
      const { data: expiredRoutes } = await supabase.from("trade_routes")
        .select("id, from_player, to_player")
        .eq("session_id", sessionId).eq("status", "active")
        .lte("expires_turn", turnNumber)
        .not("expires_turn", "is", null);

      let routesExpired = 0;
      for (const route of (expiredRoutes || [])) {
        await supabase.from("trade_routes").update({ status: "expired" }).eq("id", route.id);
        await safeInsert(supabase.from("chronicle_entries").insert({
          session_id: sessionId, turn_from: turnNumber, turn_to: turnNumber,
          text: `📦 Obchodní trasa mezi ${route.from_player} a ${route.to_player} vypršela.`,
          source_type: "event_fragment",
        }));
        routesExpired++;
      }

      results.tradeProcessing = { offersExpired, offersAccepted, offersRejected, routesExpired };
    } catch (e) {
      console.error("Trade processing error:", e);
      results.tradeProcessing = { error: (e as Error).message };
    }

    // ═══════════════════════════════════════════
    // 4. ADVANCE TURN FIRST (prevents stuck state on timeout)
    // ═══════════════════════════════════════════
    // The calendar is published only by finish_turn_resolution after all mandatory phases.

    // Advance local square infrastructure. Each closed turn contributes one step;
    // target level 2 takes two turns and target level 3 takes three turns.
    const { data: localRoadProjects } = await supabase.from("tile_infrastructure")
      .select("id, grid_x, grid_y, owner_player, target_level, progress, last_progress_turn")
      .eq("session_id", sessionId).eq("status", "building");
    for (const project of localRoadProjects || []) {
      const target = Number(project.target_level || 1);
      const step = constructionStep(project.progress, target, (project as any).last_progress_turn, turnNumber);
      if (!step) continue;
      const nextProgress = step.progress;
      const complete = step.complete;
      const infrastructureUpdate: Record<string, unknown> = {
        progress: nextProgress,
        status: complete ? "completed" : "building",
        target_level: complete ? null : target,
        completed_turn: complete ? turnNumber : null,
        last_progress_turn: turnNumber,
      };
      if (complete) infrastructureUpdate.level = target;
      // Conditional update: a retried/concurrent turn cannot advance the same project twice.
      const { data: advanced } = await supabase.from("tile_infrastructure").update(infrastructureUpdate)
        .eq("id", project.id).eq("status", "building").or(notAdvancedIn(turnNumber)).select("id");
      if (!advanced?.length) continue;
      if (complete) await safeInsert(supabase.from("game_events").insert({
        session_id: sessionId, turn_number: turnNumber, player: project.owner_player,
        actor_type: "system", event_type: "construction", confirmed: true, truth_state: "canon",
        note: `Místní infrastruktura na poli ${project.grid_x}, ${project.grid_y} dosáhla úrovně ${target}.`,
        importance: "minor", reference: { gridX: project.grid_x, gridY: project.grid_y, infrastructureLevel: target },
      }));
    }

    // Advance inter-tile road construction projects. Mirrors the local infrastructure
    // pattern above: each closed turn contributes one step, with target level (1-3)
    // determining how many turns the project takes. On completion, all segments
    // belonging to the project become usable and one game event is emitted.
    // Note: ongoing maintenance/degradation is not applied here since road_segments
    // does not yet carry an upkeep-funding link to realm treasuries; only
    // construction progression and completion are handled conservatively.
    const { data: roadProjects } = await supabase.from("road_projects")
      .select("id, owner_player, level, path_cells, progress, total_work, work_done, last_progress_turn")
      .eq("session_id", sessionId).eq("status", "building");
    for (const project of roadProjects || []) {
      const level = Number(project.level || 1);
      const step = constructionStep(project.progress, level, (project as any).last_progress_turn, turnNumber);
      if (!step) continue;
      const nextProgress = step.progress;
      const complete = step.complete;
      const totalWork = Number(project.total_work || 1);
      const nextWorkDone = complete ? totalWork : Math.min(totalWork, Math.ceil((totalWork * nextProgress) / 100));
      const projectUpdate: Record<string, unknown> = {
        progress: nextProgress,
        work_done: nextWorkDone,
        status: complete ? "completed" : "building",
        completed_turn: complete ? turnNumber : null,
        last_progress_turn: turnNumber,
      };
      const { data: advancedRoad } = await supabase.from("road_projects").update(projectUpdate)
        .eq("id", project.id).eq("status", "building").or(notAdvancedIn(turnNumber)).select("id");
      if (!advancedRoad?.length) continue;
      if (complete) {
        await supabase.from("road_segments")
          .update({ status: "completed", progress: 100 })
          .eq("project_id", project.id);
        await safeInsert(supabase.from("game_events").insert({
          session_id: sessionId, turn_number: turnNumber, player: project.owner_player,
          actor_type: "system", event_type: "construction", confirmed: true, truth_state: "canon",
          note: `Silniční projekt hráče ${project.owner_player} byl dokončen (úroveň ${level}).`,
          importance: "minor", reference: { roadProjectId: project.id, roadLevel: level, pathCells: project.path_cells },
        }));
      }
    }

    await safeInsert(supabase.from("world_action_log").insert({
      session_id: sessionId,
      player_name: playerName,
      turn_number: turnNumber,
      action_type: "commit_turn",
      description: `Kolo ${turnNumber} uzavřeno serverově. Pokračuje rok ${turnNumber + 1}.`,
    }));

    // ═══════════════════════════════════════════
    // 4a2. BUILDING & DISTRICT COMPLETION — SOLE WRITER
    // Runs AFTER the world turn advanced (so effectiveTurn = turnNumber + 1, no off-by-one)
    // and BEFORE the economy pipeline, so a finished specialized yard contributes its
    // basket_outputs in the very same turn. process-turn must not complete them again.
    // ═══════════════════════════════════════════
    const effectiveTurn = turnNumber + 1;
    try {
      const [{ data: allCities }, { data: allRealms }] = await Promise.all([
        supabase.from("cities").select("id, name, owner_player").eq("session_id", sessionId),
        supabase.from("realm_resources").select("player_name, total_capacity").eq("session_id", sessionId),
      ]);
      const ownerOf = new Map<string, string>();
      const cityName = new Map<string, string>();
      for (const c of allCities || []) { ownerOf.set(c.id, c.owner_player || ""); cityName.set(c.id, c.name); }
      const capacityOf = new Map<string, number>();
      for (const r of allRealms || []) capacityOf.set(r.player_name, Number(r.total_capacity || 0));

      const { data: pendingBuildings } = await supabase.from("city_buildings")
        .select("id, name, city_id, build_duration, build_started_turn")
        .eq("session_id", sessionId).eq("status", "building");

      // Same capacity-overload rule as before, evaluated per owner.
      const activeByOwner = new Map<string, number>();
      for (const b of pendingBuildings || []) {
        const owner = ownerOf.get(b.city_id) || "";
        activeByOwner.set(owner, (activeByOwner.get(owner) || 0) + 1);
      }
      let buildingsCompleted = 0;
      for (const b of pendingBuildings || []) {
        const owner = ownerOf.get(b.city_id) || "";
        const limit = Math.max(2, Math.floor((capacityOf.get(owner) || 0) / 5 + 2));
        const overloaded = (activeByOwner.get(owner) || 0) > limit;
        const duration = Math.max(1, Math.round((b.build_duration || 1) * (overloaded ? 1.5 : 1.0)));
        if (effectiveTurn >= (b.build_started_turn || 0) + duration) {
          // Guarded transition: a retry or parallel run cannot complete twice or duplicate the chronicle.
          const { data: moved } = await supabase.from("city_buildings")
            .update({ status: "completed", completed_turn: effectiveTurn })
            .eq("id", b.id).eq("status", "building").select("id");
          if (!moved?.length) continue;
          buildingsCompleted++;
          await safeInsert(supabase.from("chronicle_entries").insert({
            session_id: sessionId, turn_from: effectiveTurn, turn_to: effectiveTurn,
            text: `🏗️ Stavba "${b.name}" v ${cityName.get(b.city_id) || "?"} byla dokončena.`,
            source_type: "event_fragment",
          }));
        }
      }

      const { data: pendingDistricts } = await supabase.from("city_districts")
        .select("id, name, city_id, build_turns, build_started_turn")
        .eq("session_id", sessionId).eq("status", "building");
      let districtsCompleted = 0;
      for (const d of pendingDistricts || []) {
        if (effectiveTurn >= (d.build_started_turn || 0) + (d.build_turns || 1)) {
          const { data: moved } = await supabase.from("city_districts")
            .update({ status: "completed", completed_turn: effectiveTurn })
            .eq("id", d.id).eq("status", "building").select("id");
          if (!moved?.length) continue;
          districtsCompleted++;
          await safeInsert(supabase.from("chronicle_entries").insert({
            session_id: sessionId, turn_from: effectiveTurn, turn_to: effectiveTurn,
            text: `🏘️ Čtvrť "${d.name}" v ${cityName.get(d.city_id) || "?"} byla dokončena.`,
            source_type: "event_fragment",
          }));
        }
      }
      results.constructionCompletion = { buildingsCompleted, districtsCompleted, effectiveTurn };
    } catch (e) {
      console.error("[commit-turn] construction completion error:", (e as Error).message);
      results.constructionCompletion = { error: (e as Error).message };
    }


    // ═══════════════════════════════════════════
    // 4b. RECOMPUTE ROUTES + HEX FLOWS + ECONOMY FLOW
    // Ensures new nodes built between turns get connected before economy runs.
    // ═══════════════════════════════════════════
    if(results.constructionCompletion?.error) throw new Error(`construction-completion: ${results.constructionCompletion.error}`);
    await journal.complete('physical',results);
    return await handOff('physical');
    }
    const priorGoods = await journal.read('goods');
    const t4b = Date.now();
    // Integrity Pass closure (P0): every mandatory economy step is recorded.
    // A failure here makes the turn economically incomplete → no snapshot.
    const economyStepFailures: Array<{ step: string; error: string }> = [];
    if (results.constructionCompletion?.error) economyStepFailures.push({ step: "construction-completion", error: results.constructionCompletion.error });
    const noteStepFailure = (step: string, error?: string | null) => {
      if (error) {
        console.warn(`${step} failure:`, error);
        economyStepFailures.push({ step, error });
      }
    };
    if(priorGoods) Object.assign(results,priorGoods);
    else {
    try {
      // PHYSICAL PREREQUISITE — every owned city is anchored to a settlement
      // node before the chain runs (same helper refresh-economy uses).
      results.settlementNodes = await ensureCitySettlementNodes(supabase, sessionId);

      // ONE canonical chain definition, shared with refresh-economy.
      const chain = derivedChainSteps({
        sessionId,
        goodsTurn: turnNumber + 1,
        emitEvents: true,
        aggregatePhase: "physical",
      });
      const resultKey: Record<string, string> = {
        "compute-province-routes": "routes",
        "compute-hex-flows": "preHexFlows",
        "compute-trade-systems": "tradeSystems",
        "compute-trade-flows": "tradeFlows",
        "compute-basket-trade-flows": "basketTradeFlows",
        "compute-economy-flow": "economyFlow",
        "aggregate-realm-totals(physical)": "physicalAggregates",
      };

      for (const step of chain) {
        try {
          // Derived steps are idempotent recomputes: retry once on a transient failure
          // (e.g. a concurrent refresh holding the lock or a cold start) before failing the turn.
          let { data, error } = await supabase.functions.invoke(step.fn, { body: step.body });
          if (economyFailure(data, error)) {
            await new Promise((r) => setTimeout(r, 3000));
            ({ data, error } = await supabase.functions.invoke(step.fn, { body: step.body }));
          }
          noteStepFailure(step.name, economyFailure(data, error));
          results[resultKey[step.name] || step.name] = data || { error: error?.message };
        } catch (stepErr) {
          noteStepFailure(step.name, (stepErr as Error).message);
          results[resultKey[step.name] || step.name] = { error: (stepErr as Error).message };
        }
      }
    } catch (e) {
      noteStepFailure("economy-chain", (e as Error).message);
      results.economyFlow = { error: (e as Error).message };
    }
    if(economyStepFailures.length) throw new Error(`Mandatory economy phase failed: ${JSON.stringify(economyStepFailures)}`);
    await journal.complete('goods',results);
    return await handOff('goods');
    }
    results.economyStepFailures = economyStepFailures;
    console.log(`[commit-turn] phase-4b routes/flows/economy/trade: ${Date.now() - t4b}ms, failures=${economyStepFailures.length}`);

    // ─── Claim processed route_completed events (Increment 3) ──────────
    // World-turn already advanced (phase 4) and economy chain ran. Mark
    // route_completed events as processed so downstream consumers and
    // future ticks don't re-trigger refresh on them.
    try {
      const { data: claimed, error: claimErr } = await supabase
        .from("game_events")
        .update({ processed_at: new Date().toISOString() })
        .eq("session_id", sessionId)
        .eq("event_type", "route_completed")
        .is("processed_at", null)
        .lte("turn_number", turnNumber)
        .select("id");
      if (claimErr) console.warn("[commit-turn] claim route_completed warning:", claimErr.message);
      results.routeCompletedClaimed = { count: (claimed || []).length };
    } catch (e) {
      console.warn("[commit-turn] claim route_completed error:", (e as Error).message);
    }

    // ═══════════════════════════════════════════
    // 4c. WORLD LAYER TICK (v9.1 — Phase 4 + Phase 9)
    // Route maintenance lifecycle + retention cleanup. Runs BEFORE the fiscal
    // pass: it owns the physical lifecycle and stamps serviced routes, while
    // process-turn charges the upkeep inside the turn ledger (so the treasury
    // delta and the fiscal snapshot agree). Guarded per (session, turn).
    // ═══════════════════════════════════════════
    const priorWorldLayer=await journal.read('world_layer');
    if(priorWorldLayer) results.worldLayer=priorWorldLayer;
    else {
    try {
      const { data: wlRes, error: wlErr } = await supabase.functions.invoke("world-layer-tick", {
        body: { sessionId, turnNumber: turnNumber + 1 },
      });
      if (wlErr) console.warn("world-layer-tick warning:", wlErr.message);
      results.worldLayer = wlRes || { error: wlErr?.message };
    } catch (e) {
      console.warn("world-layer-tick error (non-fatal):", (e as Error).message);
      results.worldLayer = { error: (e as Error).message };
    }


    if(economyFailure(results.worldLayer,null)) throw new Error(`world-layer-tick: ${economyFailure(results.worldLayer,null)}`);
    await journal.complete('world_layer',results.worldLayer);
    }

    // ═══════════════════════════════════════════
    // 5. PROCESS TURN (economy for all players + AI factions)
    // PARALLEL — entities are isolated (each has own balance/resources).
    // ═══════════════════════════════════════════
    const t5 = Date.now();
    try {
      const { data: allPlayers } = await supabase.from("game_players")
        .select("player_name").eq("session_id", sessionId);

      const { data: activeFactions } = await supabase.from("ai_factions")
        .select("faction_name").eq("session_id", sessionId).eq("is_active", true);
      const aiFactionNames = (activeFactions || []).map((f: any) => f.faction_name);

      // Independent neutral CITY owners are real economic entities even though they are
      // deliberately absent from game_players (no human turn seat) and ai_factions
      // (never spend LLM credits). Omitting them leaves their realm_resources at
      // last_processed_turn=0 while the goods solver still models their production.
      // Reuse the canonical process-turn, which alone settles fiscal/population/wage state.
      const { data: neutralOwners, error: neutralOwnersError } = await supabase.from("cities")
        .select("owner_player")
        .eq("session_id", sessionId)
        .like("owner_player", "Neutral:%")
        .eq("status", "ok");
      if (neutralOwnersError) throw new Error("Loading independent neutral economic owners: " + neutralOwnersError.message);

      const allEconEntities = new Set<string>();
      for (const p of (allPlayers || [])) allEconEntities.add(p.player_name);
      for (const name of aiFactionNames) allEconEntities.add(name);
      for (const city of (neutralOwners || [])) if (city.owner_player) allEconEntities.add(city.owner_player);

      // Cap concurrent fiscal transactions. A world with 16 independent neutral cities
      // must not launch 17+ overlapping process-turn writes against one Postgres instance.
      // Every entity still uses the unchanged canonical fiscal pipeline.
      const entityNames = Array.from(allEconEntities);
      const settled: PromiseSettledResult<{ ok: boolean; name: string; error?: string | null }>[] = [];
      const FISCAL_BATCH = 4;
      for (let offset = 0; offset < entityNames.length; offset += FISCAL_BATCH) {
        const batch = await Promise.allSettled(
          entityNames.slice(offset, offset + FISCAL_BATCH).map(async (name) => {
          if (economyStepFailures.length) return { ok: false, name, error: "Mandatory derived economy phase failed" };
          const { data: ptData, error: ptErr } = await guardedFiscal<any>(economyStepFailures, () => supabase.functions.invoke("process-turn", {
            // CAPEX accrual only when every Layer B step succeeded — stale goods data
            // must never fund construction stock.
            body: { sessionId, playerName: name, allowCapexAccrual: economyStepFailures.length === 0 },
          }));

          if (economyFailure(ptData, ptErr)) {
            console.warn(`process-turn for ${name}:`, economyFailure(ptData, ptErr));
            return { ok: false, name, error: economyFailure(ptData, ptErr) };
          }
          return { ok: true, name };
          }),
        );
        settled.push(...batch);
      }
      const econProcessed = settled.filter((s) => s.status === "fulfilled" && (s.value as any).ok).length;
      const econFailures = settled
        .map((s) => s.status === "fulfilled" ? s.value as any : { ok: false, name: "unknown", error: String((s as any).reason) })
        .filter((v: any) => !v.ok)
        .map((v: any) => ({ name: v.name, error: v.error }));
      results.economy = { processed: econProcessed, entities: allEconEntities.size, failures: econFailures, durationMs: Date.now() - t5 };
      console.log(`[commit-turn] phase-5 process-turn parallel: ${Date.now() - t5}ms (${econProcessed}/${allEconEntities.size}), failures=${econFailures.length}`);
    } catch (e) {
      console.error("Process turn error:", e);
      results.economy = { error: (e as Error).message };
    }

    if(results.economy?.error || results.economy?.failures?.length) throw new Error(`Fiscal phase failed: ${JSON.stringify(results.economy)}`);
    await journal.complete('fiscal',results.economy);

    // ═══════════════════════════════════════════
    // 5a. FINAL AGGREGATION → VALIDATION → SNAPSHOT (INVARIANT 3)
    // Order: physical state → fiscal resolution (phase 5) → aggregation →
    // validation → snapshot → DONE. The economy snapshot / history row is only
    // written when every previous phase succeeded.
    // ═══════════════════════════════════════════
    const economyFailed = !!(results.economy as any)?.error
      || (((results.economy as any)?.failures?.length ?? 0) > 0);
    let aggregationOk = false;
    try {
      const { data: aggRes, error: aggErr } = await supabase.functions.invoke("aggregate-realm-totals", {
        body: { session_id: sessionId, phase: "final" },
      });
      if (aggErr) console.warn("aggregate-realm-totals warning:", aggErr.message);
      aggregationOk = !aggErr && !!aggRes?.ok;
      results.aggregateTotals = aggRes || { error: aggErr?.message };
    } catch (e) {
      console.error("aggregate-realm-totals error:", e);
      results.aggregateTotals = { error: (e as Error).message };
    }

    // SNAPSHOT / HISTORY — single writer, idempotent per (session, turn).
    // Guard covers the WHOLE pipeline: any failed mandatory derived step makes
    // the physical economy stale, so the turn is not economically complete.
    const pipelineFailed = economyStepFailures.length > 0;
    if (!aggregationOk || economyFailed || pipelineFailed) {
      results.economySnapshot = {
        skipped: true,
        status: "stale",
        reason: pipelineFailed
          ? `derived pipeline failures: ${economyStepFailures.map((f) => f.step).join(", ")}`
          : economyFailed ? "process-turn failures" : "aggregation failed",
        failed_steps: economyStepFailures,
      };
      console.warn("[commit-turn] economy snapshot skipped — turn not economically complete");
    } else {
      try {
        const historyTurn = turnNumber + 1;
        await finalizeManagementReports(supabase,sessionId,historyTurn);
        const { error: ledgerError } = await supabase.rpc("commit_goods_economy_ledger", { p_session: sessionId, p_turn: historyTurn });
        if (ledgerError) throw ledgerError;
        const { data: histNodes } = await supabase.from("province_nodes")
          .select("id, production_output, wealth_output, capacity_score, importance_score, incoming_production, connectivity_score, isolation_penalty")
          .eq("session_id", sessionId);

        // Idempotent: replace any existing rows for this (session, turn).
        await supabase.from("node_economy_history")
          .delete()
          .eq("session_id", sessionId)
          .eq("turn_number", historyTurn);

        const histRows = (histNodes || []).map((n: any) => ({
          session_id: sessionId,
          node_id: n.id,
          turn_number: historyTurn,
          production_output: Number(n.production_output || 0),
          wealth_output: Number(n.wealth_output || 0),
          capacity_score: Number(n.capacity_score || 0),
          importance_score: Number(n.importance_score || 0),
          incoming_production: Number(n.incoming_production || 0),
          connectivity_score: Number(n.connectivity_score || 0),
          isolation_penalty: Number(n.isolation_penalty || 0),
        }));
        for (let i = 0; i < histRows.length; i += 50) {
          const { error: hErr } = await supabase.from("node_economy_history").insert(histRows.slice(i, i + 50));
          if (hErr) console.warn("node_economy_history insert warning:", hErr.message);
        }
        // POPULATION HISTORY — written only on a successful pipeline, idempotent
        // per (session, turn). Source: the canonical population writer above.
        const popLedger = ((results.worldTick as any)?.populationLedger || []) as any[];
        results.populationHistory = { turn_number: turnNumber, rows: popLedger.length };

        results.economySnapshot = { status: "done", turn_number: historyTurn, rows: histRows.length };
      } catch (e) {
        console.error("economy snapshot error:", e);
        results.economySnapshot = { status: "error", error: (e as Error).message };
      }
    }



    if(!aggregationOk || economyFailed || pipelineFailed || results.economySnapshot?.status!=='done')
      throw new Error(`Economic snapshot incomplete: ${JSON.stringify(results.economySnapshot)}`);
    await journal.complete('snapshot',results.economySnapshot);
    await supabase.rpc('finish_turn_resolution',{p_session:sessionId,p_turn:turnNumber,p_token:acquired,p_report:results,p_player:playerName});

    // ═══════════════════════════════════════════
    // 5b. STRATEGIC GRAPH RECOMPUTE (hex flows + collapse chain)
    // Recompute flow paths for dirty routes, then check for collapse.
    // ═══════════════════════════════════════════
    try {
      // Check if any dirty routes exist
      const { count: dirtyCount } = await supabase.from("province_routes")
        .select("id", { count: "exact", head: true })
        .eq("session_id", sessionId)
        .eq("path_dirty", true);

      if (dirtyCount && dirtyCount > 0) {
        const { data: flowResult, error: flowErr } = await supabase.functions.invoke("compute-hex-flows", {
          body: { session_id: sessionId },
        });
        if (flowErr) console.warn("compute-hex-flows error:", flowErr.message);
        results.hexFlows = flowResult || { error: flowErr?.message };
      } else {
        results.hexFlows = { skipped: true, reason: "no dirty routes" };
      }

      // Run collapse chain detection
      const { data: collapseResult, error: collapseErr } = await supabase.functions.invoke("collapse-chain", {
        body: { session_id: sessionId },
      });
      if (collapseErr) console.warn("collapse-chain error:", collapseErr.message);
      results.collapseChain = collapseResult || { error: collapseErr?.message };
    } catch (e) {
      console.error("Strategic graph recompute error:", e);
      results.strategicGraph = { error: (e as Error).message };
    }

    // 5c. (moved) world-layer-tick now runs in phase 4c, before the fiscal pass,
    // so route maintenance is charged inside the turn ledger. See phase 4c.

    // ═══════════════════════════════════════════
    // 6. NON-CRITICAL BACKGROUND TASKS
    // Use EdgeRuntime.waitUntil to avoid CPU timeout.
    // Turn is already advanced, economy processed — these are best-effort.
    // ═══════════════════════════════════════════

    const backgroundResults: Record<string, any> = {};

    const backgroundWork = async () => {
      // Rule-based neutral construction: at most 2 real investments, AFTER the canonical
      // economic snapshot and turn commit. Service-only execution uses command-dispatch
      // for paid parcel claims and template-validated buildings, never direct fiscal writes.
      // Failure cannot undo or block the already-committed player turn.
      try {
        const { data: investment, error: investmentError } = await supabase.functions.invoke(
          "neutral-city-investments", { body: { sessionId, closedTurn: turnNumber } }
        );
        if (investmentError || investment?.ok !== true) {
          backgroundResults.neutralInvestments = { error: investmentError?.message || investment?.error || "unavailable" };
          console.warn("[commit-turn] neutral investment background:", backgroundResults.neutralInvestments.error);
        } else {
          backgroundResults.neutralInvestments = investment;
        }
      } catch (investmentError) {
        backgroundResults.neutralInvestments = { error: (investmentError as Error).message };
      }

      // ─── 6a. AUTO-GENERATE CHRONICLES ───
      if (skipNarrative) {
        backgroundResults.chronicles = { skipped: true, reason: "skipNarrative" };
        backgroundResults.worldHistory = { skipped: true, reason: "skipNarrative" };
        backgroundResults.playerChronicles = { skipped: true, reason: "skipNarrative" };
      } else try {
        const closedTurn = turnNumber;

        const [
          { data: turnEvents },
          { data: turnMemories },
          { data: turnAnnotations },
          { data: turnBattles },
          { data: turnDeclarations },
          { data: turnBuildings },
          { data: turnRumors },
        ] = await Promise.all([
          supabase.from("game_events").select("*").eq("session_id", sessionId)
            .eq("turn_number", closedTurn).eq("confirmed", true),
          supabase.from("world_memories").select("*").eq("session_id", sessionId).eq("approved", true),
          supabase.from("event_annotations").select("*, game_events!inner(session_id, turn_number)")
            .eq("game_events.session_id", sessionId).eq("game_events.turn_number", closedTurn),
          supabase.from("field_battles").select(FIELD_BATTLE_HISTORY_COLS).eq("session_id", sessionId).eq("started_turn", closedTurn).eq("status", "finished"),
          supabase.from("declarations").select("*").eq("session_id", sessionId)
            .eq("turn_number", closedTurn).eq("status", "published"),
          supabase.from("city_buildings").select("*").eq("session_id", sessionId)
            .eq("completed_turn", closedTurn).eq("is_ai_generated", true),
          supabase.from("city_rumors").select("*").eq("session_id", sessionId)
            .eq("turn_number", closedTurn).eq("is_draft", false),
        ]);

        const confirmedEvents = turnEvents || [];
        const approvedMemories = (turnMemories || []).map((m: any) => ({ text: m.text, category: m.category }));
        const battles = fieldBattlesHistory(turnBattles);
        const declarations = turnDeclarations || [];
        const completedBuildings = turnBuildings || [];
        const rumors = turnRumors || [];
        const enrichment = { battles, declarations, completedBuildings, rumors };

        // World Chronicle — Wave 1: throttled to every 4 turns or on major canon/battle events.
        {
          const WORLD_CHRONICLE_EVERY = 4;
          const hasMajorWorldEvent =
            confirmedEvents.some((e: any) =>
              e.truth_state === "canon" ||
              ["battle", "conquest", "wonder_built", "founding", "disaster", "famine", "war_declared"].includes(e.event_type)
            ) || battles.length > 0;
          const isEpoch = closedTurn % WORLD_CHRONICLE_EVERY === 0;

          const { data: existingChronicle } = await supabase.from("chronicle_entries")
            .select("id").eq("session_id", sessionId)
            .eq("turn_from", closedTurn).eq("turn_to", closedTurn)
            .eq("source_type", "chronicle").maybeSingle();

          if (!existingChronicle && !isEpoch && !hasMajorWorldEvent) {
            logAISkip("commit-turn", "world-chronicle-round", "throttle", { turn: closedTurn, reason: "no-major-event" });
          } else if (!existingChronicle) {
            try {
              const { data: wcData } = await supabase.functions.invoke("world-chronicle-round", {
                body: { sessionId, round: closedTurn },
              });

              const bodyText: string = wcData?.body || wcData?.chronicleText || "";
              if (bodyText) {
                const title: string = wcData?.title || `Rok ${closedTurn}`;
                await supabase.from("chronicle_entries").insert({
                  session_id: sessionId,
                  turn_from: closedTurn,
                  turn_to: closedTurn,
                  title,
                  text: `📜 ${title}\n\n${bodyText}`,
                  source_type: "chronicle",
                  epoch_style: session.epoch_style || "kroniky",
                  highlights: wcData?.highlights || [],
                  referenced_event_ids: wcData?.referencedEventIds || [],
                });
                if (wcData?.newSuggestedMemories?.length) {
                  for (const mem of wcData.newSuggestedMemories) {
                    await safeInsert(supabase.from("world_memories").insert({
                      session_id: sessionId,
                      text: typeof mem === "string" ? mem : mem.text || "",
                      approved: false,
                      category: typeof mem === "object" ? mem.category : "general",
                    }));
                  }
                }
              }
            } catch (wcErr) { console.error("Auto world-chronicle error:", wcErr); }
          }

          // Player Chronicles — Wave 1: throttled to every 3rd turn unless major event
          try {
            const PLAYER_CHRONICLE_EVERY = 3;
            const hasMajorPlayerEvent =
              confirmedEvents.some((e: any) =>
                e.truth_state === "canon" ||
                ["battle", "conquest", "wonder_built", "founding", "disaster", "famine"].includes(e.event_type)
              ) || battles.length > 0;
            const shouldRunPC = (closedTurn % PLAYER_CHRONICLE_EVERY === 0) || hasMajorPlayerEvent;

            if (!shouldRunPC) {
              logAISkip("commit-turn", "player-chronicle", "throttle", { turn: closedTurn });
            } else {
            const { data: allPlayersForChron } = await supabase.from("game_players")
              .select("player_name").eq("session_id", sessionId);
            const { data: allCivs } = await supabase.from("civilizations")
              .select("player_name, civ_name").eq("session_id", sessionId);
            const { data: allCities } = await supabase.from("cities")
              .select("name, level, province, owner_player").eq("session_id", sessionId);
            const { data: existingWorldEvents } = await supabase.from("world_events")
              .select("id, title, date, summary").eq("session_id", sessionId);

            for (const p of (allPlayersForChron || [])) {
              const { data: existingChapter } = await supabase.from("player_chronicle_chapters")
                .select("id").eq("session_id", sessionId).eq("player_name", p.player_name)
                .gte("to_turn", closedTurn).lte("from_turn", closedTurn).maybeSingle();
              if (existingChapter) continue;

              const playerEvents = confirmedEvents.filter((e: any) => e.player === p.player_name || e.player === "Systém");
              const playerDeclarations = declarations.filter((d: any) => d.player_name === p.player_name);
              if (playerEvents.length === 0 && battles.length === 0 && playerDeclarations.length === 0) continue;

              const civ = (allCivs || []).find((c: any) => c.player_name === p.player_name);
              const playerCities = (allCities || []).filter((c: any) => c.owner_player === p.player_name)
                .map((c: any) => ({ name: c.name, level: c.level, province: c.province }));
              const rivalEvents = confirmedEvents.filter((e: any) => e.player !== p.player_name && e.player !== "Systém")
                .map((e: any) => `${e.player}: ${e.event_type}${e.note ? ` — ${e.note}` : ""}`);

              try {
                const { data: pcData } = await supabase.functions.invoke("player-chronicle", {
                  body: {
                    sessionId, playerName: p.player_name, civName: civ?.civ_name,
                    events: playerEvents, playerCities,
                    playerMemories: approvedMemories.map((m: any) => m.text),
                    rivalInfo: rivalEvents, fromTurn: closedTurn, toTurn: closedTurn,
                    existingWorldEvents: existingWorldEvents || [],
                    battles, declarations: playerDeclarations,
                    completedBuildings: completedBuildings.filter((b: any) => playerCities.some((c: any) => c.name)),
                    rumors,
                  },
                });
                if (pcData?.chapterText) {
                  await supabase.from("player_chronicle_chapters").insert({
                    session_id: sessionId, player_name: p.player_name,
                    chapter_title: pcData.chapterTitle || `Rok ${closedTurn}`,
                    chapter_text: pcData.chapterText, from_turn: closedTurn, to_turn: closedTurn,
                    epoch_style: session.epoch_style || "kroniky", references: [],
                  });
                }
              } catch (pcErr) { console.error(`Player chronicle for ${p.player_name} error:`, pcErr); }
            }
            } // end shouldRunPC else
          } catch (pcAllErr) { console.error("Auto player-chronicles error:", pcAllErr); }

          // World History — Wave 1: only on epoch boundary OR canon/battle events
          try {
            const { data: existingHistory } = await supabase.from("world_history_chapters")
              .select("id").eq("session_id", sessionId)
              .gte("to_turn", closedTurn).lte("from_turn", closedTurn).maybeSingle();

            if (!existingHistory) {
              const canonEvents = confirmedEvents.filter((e: any) => e.truth_state === "canon");
              const isEpoch = closedTurn % 10 === 0;
              const hasCanonOrBattle = canonEvents.length > 0 || battles.length > 0;

              if (!isEpoch && !hasCanonOrBattle) {
                logAISkip("commit-turn", "world-history", "not_epoch_no_major", { turn: closedTurn });
              } else {
                const { data: existingWorldEvents } = await supabase.from("world_events")
                  .select("id, title, date, summary").eq("session_id", sessionId);
                const { data: whData } = await supabase.functions.invoke("world-history", {
                  body: {
                    sessionId, events: canonEvents,
                    worldMemories: approvedMemories.map((m: any) => m.text),
                    fromTurn: closedTurn, toTurn: closedTurn,
                    existingWorldEvents: existingWorldEvents || [], ...enrichment,
                  },
                });
                if (whData?.chapterText) {
                  await supabase.from("world_history_chapters").insert({
                    session_id: sessionId, chapter_title: whData.chapterTitle || `Rok ${closedTurn}`,
                    chapter_text: whData.chapterText, from_turn: closedTurn, to_turn: closedTurn,
                    epoch_style: session.epoch_style || "kroniky", references: [],
                  });
                }
              }
            }
          } catch (whErr) { console.error("Auto world-history error:", whErr); }
        }
      } catch (chronErr) { console.error("Chronicle auto-generation error:", chronErr); }

      // ═══ 8. WIKI EVENT REFS ═══
      try {
        const closedTurnForRefs = turnNumber;
        const [
          { data: turnEventsForRefs },
          { data: turnBattlesForRefs },
          { data: turnUprisings },
        ] = await Promise.all([
          supabase.from("game_events").select("id, event_type, city_id, location, note, importance, player")
            .eq("session_id", sessionId).eq("turn_number", closedTurnForRefs).eq("confirmed", true),
          supabase.from("field_battles").select(FIELD_BATTLE_HISTORY_COLS)
            .eq("session_id", sessionId).eq("started_turn", closedTurnForRefs).eq("status", "finished"),
          supabase.from("city_uprisings").select("id, city_id, status, escalation_level")
            .eq("session_id", sessionId).eq("turn_triggered", closedTurnForRefs),
        ]);

        const refsToInsert: any[] = [];
        const impactScores: Record<string, number> = {};
        const IMPACT_MAP: Record<string, number> = {
          battle: 5, uprising: 4, founding: 3, conquest: 5,
          wonder_built: 4, famine: 3, disaster: 4, trade: 1,
          build: 1, explore: 1, expand: 2, diplomacy: 2,
        };

        for (const evt of (turnEventsForRefs || [])) {
          if (evt.city_id) {
            refsToInsert.push({
              session_id: sessionId, entity_id: evt.city_id, entity_type: "city",
              ref_type: "event", ref_id: evt.id,
              ref_label: `${evt.event_type}: ${(evt.note || "").substring(0, 80)}`,
              turn_number: closedTurnForRefs, impact_score: IMPACT_MAP[evt.event_type] || 1,
              meta: { event_type: evt.event_type, importance: evt.importance },
            });
            impactScores[evt.city_id] = (impactScores[evt.city_id] || 0) + (IMPACT_MAP[evt.event_type] || 1);
          }
        }
        for (const battle of fieldBattlesHistory(turnBattlesForRefs)) {
          if (battle.defender_city_id) {
            refsToInsert.push({
              session_id: sessionId, entity_id: battle.defender_city_id, entity_type: "city",
              ref_type: "battle", ref_id: battle.id, ref_label: `Bitva: ${battle.result}`,
              turn_number: closedTurnForRefs, impact_score: 5,
              meta: { result: battle.result, casualties_a: battle.casualties_attacker, casualties_d: battle.casualties_defender },
            });
            impactScores[battle.defender_city_id] = (impactScores[battle.defender_city_id] || 0) + 5;
          }
        }
        for (const uprising of (turnUprisings || [])) {
          refsToInsert.push({
            session_id: sessionId, entity_id: uprising.city_id, entity_type: "city",
            ref_type: "uprising", ref_id: uprising.id,
            ref_label: `Vzpoura (eskalace ${uprising.escalation_level})`,
            turn_number: closedTurnForRefs, impact_score: 4,
            meta: { status: uprising.status, escalation: uprising.escalation_level },
          });
          impactScores[uprising.city_id] = (impactScores[uprising.city_id] || 0) + 4;
        }

        if (refsToInsert.length > 0) {
          await supabase.from("wiki_event_refs").upsert(refsToInsert, {
            onConflict: "session_id,entity_id,ref_type,ref_id", ignoreDuplicates: true,
          });
        }

        // Wiki enrichment
        const { data: enrichCfgData } = await supabase.from("server_config")
          .select("economic_params").eq("session_id", sessionId).maybeSingle();
        const enrichCfg = (enrichCfgData as any)?.economic_params?.narrative?.enrichment || {};
        const autoEnrich = enrichCfg.auto_enrich !== false;
        const impactThreshold = enrichCfg.impact_threshold || 3;
        const minEvents = enrichCfg.min_events_for_trigger || 3;
        const triggerTypes = enrichCfg.trigger_types || ["battle", "uprising", "founding", "conquest", "wonder_built", "famine", "disaster"];

        if (autoEnrich) {
          const enrichTargets: string[] = [];
          for (const [entityId, score] of Object.entries(impactScores)) {
            if (score >= impactThreshold) {
              const { data: wiki } = await supabase.from("wiki_entries")
                .select("last_enriched_turn").eq("session_id", sessionId).eq("entity_id", entityId).maybeSingle();
              const lastEnriched = (wiki as any)?.last_enriched_turn || 0;
              // Wave 1: 3-turn cooldown per entity. First enrichment (lastEnriched===0) NOT blocked.
              if (lastEnriched && (closedTurnForRefs - lastEnriched) < 3) {
                logAISkip("commit-turn", "wiki-enrich", "cooldown",
                  { entity: entityId, last: lastEnriched, turn: closedTurnForRefs });
                continue;
              }
              const { count: newRefsCount } = await supabase.from("wiki_event_refs")
                .select("id", { count: "exact", head: true })
                .eq("session_id", sessionId).eq("entity_id", entityId).gt("turn_number", lastEnriched);
              const hasTriggerEvent = (turnEventsForRefs || []).some((e: any) =>
                e.city_id === entityId && triggerTypes.includes(e.event_type)
              ) || (turnBattlesForRefs || []).some((b: any) => b.defender_city_id === entityId)
                || (turnUprisings || []).some((u: any) => u.city_id === entityId);
              if ((newRefsCount || 0) >= minEvents || hasTriggerEvent) enrichTargets.push(entityId);
            }
          }
          for (const entityId of enrichTargets.slice(0, 5)) {
            try {
              await supabase.functions.invoke("wiki-enrich", {
                body: { sessionId, entityId, entityType: "city", turnNumber: closedTurnForRefs },
              });
            } catch (e) { console.error(`Wiki enrich for ${entityId} failed:`, e); }
          }
        }
      } catch (e) { console.error("Wiki event refs error:", e); }

      // ═══ 8b. RUMOR GENERATION ═══
      if (!skipNarrative) {
        try {
          await supabase.functions.invoke("rumor-generate", {
            body: { sessionId, turnNumber, playerName },
          });
        } catch (e) { console.error("Rumor generation error:", e); }
      }

      // ═══ 8b-bis. WIKI BACKFILL — fill empty wiki entries (3 oldest per turn) ═══
      // Many auto-created entries (academy, country, region, province, city) never
      // get a triggering event, so they sit empty forever. Pick a small batch each
      // turn so ChroWiki gradually fills out.
      if (!skipNarrative) {
        try {
          const { data: emptyEntries } = await supabase.from("wiki_entries")
            .select("id, entity_type, entity_id, entity_name, summary, ai_description")
            .eq("session_id", sessionId)
            .or("summary.is.null,summary.eq.")
            .or("ai_description.is.null,ai_description.eq.")
            .neq("generation_status", "generating")
            .order("created_at", { ascending: true })
            .limit(3);
          for (const e of (emptyEntries || [])) {
            const hasContent = ((e as any).summary && (e as any).summary.length > 50)
              || ((e as any).ai_description && (e as any).ai_description.length > 10);
            if (hasContent) continue;
            try {
              await supabase.functions.invoke("wiki-orchestrator", {
                body: {
                  action: "ensure",
                  session_id: sessionId,
                  entity_type: (e as any).entity_type,
                  entity_id: (e as any).entity_id,
                  entity_name: (e as any).entity_name,
                },
              });
            } catch (we) { console.error(`Wiki backfill ${(e as any).entity_name} failed:`, we); }
          }
        } catch (e) { console.error("Wiki backfill error:", e); }
      }

      // ═══ 8c. GAMES & FESTIVALS ═══
      try {
        const nextTurn = turnNumber + 1;
        const OLYMPIC_PERIOD = 20;

        if (nextTurn > 0 && nextTurn % OLYMPIC_PERIOD === 0) {
          const { data: activeGlobal } = await supabase.from("games_festivals")
            .select("id").eq("session_id", sessionId).eq("is_global", true)
            .in("status", ["candidacy", "announced", "nomination", "qualifying", "finals"])
            .maybeSingle();
          if (!activeGlobal) {
            try {
              await supabase.functions.invoke("games-announce", {
                body: { session_id: sessionId, player_name: playerName, type: "olympic", turn_number: nextTurn },
              });
            } catch (gaErr) { console.error("Auto games-announce error:", gaErr); }
          }
        }

        // Auto-bid AI factions
        const { data: candidacyFestivals } = await supabase.from("games_festivals")
          .select("id, candidacy_deadline_turn")
          .eq("session_id", sessionId).eq("status", "candidacy");

        for (const cf of (candidacyFestivals || [])) {
          const { data: aiFacs } = await supabase.from("ai_factions")
            .select("faction_name").eq("session_id", sessionId).eq("is_active", true);

          for (const fac of (aiFacs || [])) {
            const { count: existingBid } = await supabase.from("games_bids")
              .select("id", { count: "exact", head: true })
              .eq("festival_id", cf.id).eq("player_name", fac.faction_name);
            if (existingBid && existingBid > 0) continue;

            const { data: facCities } = await supabase.from("cities")
              .select("id, name, influence_score, development_level, city_stability, population_total, hosting_count, owner_player")
              .eq("session_id", sessionId).eq("owner_player", fac.faction_name)
              .in("status", ["ok", "active"]).order("influence_score", { ascending: false });

            const bestCity = (facCities || [])[0];
            if (!bestCity) continue;

            const { data: arena } = await supabase.from("city_buildings")
              .select("id").eq("city_id", bestCity.id).eq("session_id", sessionId)
              .eq("status", "completed").eq("is_arena", true).maybeSingle();

            const arenaBonus = arena ? 30 : -20;
            const culturalScore = bestCity.influence_score * 2;
            const logisticsScore = bestCity.development_level * 10 + bestCity.city_stability;
            const legacyBonus = (bestCity.hosting_count || 0) * 8;
            const popBonus = Math.log((bestCity.population_total || 1) + 1) * 3;
            const totalBidScore = Math.max(1, culturalScore + logisticsScore + arenaBonus + legacyBonus + popBonus);

            await supabase.from("games_bids").insert({
              session_id: sessionId, festival_id: cf.id, player_name: fac.faction_name,
              city_id: bestCity.id, gold_invested: 0,
              pitch_text: `${bestCity.name} se uchází o pořadatelství Velkých her jménem ${fac.faction_name}.${arena ? "" : " (bez arény)"}`,
              cultural_score: culturalScore, logistics_score: logisticsScore,
              stability_score: bestCity.city_stability, hosting_legacy_bonus: legacyBonus,
              total_bid_score: totalBidScore, is_winner: false,
            });
          }
        }

        // Auto-select host
        for (const cf of (candidacyFestivals || [])) {
          if (cf.candidacy_deadline_turn && turnNumber >= cf.candidacy_deadline_turn) {
            try {
              await supabase.functions.invoke("games-select-host", {
                body: { session_id: sessionId, festival_id: cf.id, turn_number: turnNumber },
              });
            } catch (shErr) { console.error(`Auto select-host ${cf.id}:`, shErr); }
          }
        }

        // Auto-qualify AI factions
        const { data: nominationFestivals } = await supabase.from("games_festivals")
          .select("id, announced_turn, finals_turn")
          .eq("session_id", sessionId).eq("status", "nomination");

        for (const nf of (nominationFestivals || [])) {
          const { data: allSessionPlayers } = await supabase.from("realm_resources")
            .select("player_name").eq("session_id", sessionId);

          for (const sp of (allSessionPlayers || [])) {
            if (sp.player_name === playerName) continue;
            const { count: existingCount } = await supabase.from("games_participants")
              .select("id", { count: "exact", head: true })
              .eq("festival_id", nf.id).eq("player_name", sp.player_name);
            if (existingCount && existingCount > 0) continue;

            try {
              const { data: simData } = await supabase.functions.invoke("games-qualify", {
                body: { session_id: sessionId, player_name: sp.player_name, festival_id: nf.id, action: "simulate" },
              });
              if (simData?.results && simData.results.length > 0) {
                const top3 = simData.results.slice(0, 3).map((r: any) => r.student_id);
                await supabase.functions.invoke("games-qualify", {
                  body: { session_id: sessionId, player_name: sp.player_name, festival_id: nf.id, action: "select", selected_student_ids: top3 },
                });
              }
            } catch (qErr) { console.error(`Auto-qualify ${sp.player_name}:`, qErr); }
          }
        }

        // Advance festivals to finals
        const { data: festivalsToAdvance } = await supabase.from("games_festivals")
          .select("id, is_global, announced_turn, finals_turn")
          .eq("session_id", sessionId).in("status", ["nomination", "qualifying"]);
        for (const fest of (festivalsToAdvance || [])) {
          const resolveAt = fest.finals_turn || (fest.announced_turn + 2);
          if (turnNumber >= resolveAt) {
            try { await supabase.from("games_festivals").update({ status: "finals" }).eq("id", fest.id); }
            catch (grErr) { console.error(`Games advance ${fest.id}:`, grErr); }
          }
        }
      } catch (e) { console.error("Games processing error:", e); }

      // ═══ 8d-pre. SPHAERA LEAGUE ═══
      try {
        const { count: activeTeamCount } = await supabase.from("league_teams")
          .select("id", { count: "exact", head: true })
          .eq("session_id", sessionId).eq("is_active", true);
        if (activeTeamCount && activeTeamCount >= 2) {
          await supabase.functions.invoke("league-play-batch", {
            body: { session_id: sessionId, player_name: playerName, rounds: 5 },
          });
        }
      } catch (e) { console.error("League play-batch error:", e); }

      // ═══ 8d. ACADEMY TICK ═══
      try {
        const { data: academyPlayers } = await supabase.from("game_players")
          .select("player_name").eq("session_id", sessionId);
        const { data: academyAIFactions } = await supabase.from("ai_factions")
          .select("faction_name").eq("session_id", sessionId).eq("is_active", true);
        const academyEntities = new Set<string>();
        for (const p of (academyPlayers || [])) academyEntities.add(p.player_name);
        for (const f of (academyAIFactions || [])) academyEntities.add(f.faction_name);
        for (const pName of academyEntities) {
          try {
            await supabase.functions.invoke("academy-tick", {
              body: { session_id: sessionId, player_name: pName, turn_number: turnNumber + 1 },
            });
          } catch (atErr) { console.error(`Academy tick for ${pName}:`, atErr); }
        }
      } catch (e) { console.error("Academy tick error:", e); }

      // ═══ 9. AI HISTORY COMPRESSION ═══
      if (isAIMode) {
        try {
          await supabase.functions.invoke("ai-compress-history", {
            body: { sessionId, currentTurn: turnNumber + 1, tier: session.tier || "free" },
          });
        } catch (e) { console.error("History compression error:", e); }
      }

      // ═══ 10. VICTORY CHECK ═══
      try {
        await supabase.functions.invoke("check-victory", {
          body: { sessionId, playerName },
        });
      } catch (e) { console.error("Victory check error:", e); }
    };

    // Schedule background work — function returns immediately
    // @ts-ignore: EdgeRuntime is available in Supabase Edge Functions
    if (typeof (globalThis as any).EdgeRuntime !== "undefined" && (globalThis as any).EdgeRuntime.waitUntil) {
      (globalThis as any).EdgeRuntime.waitUntil(backgroundWork());
    } else {
      // Fallback: run inline (for testing/older runtime)
      try { await backgroundWork(); } catch (e) { console.error("Background work error:", e); }
    }

    const totalMs = Date.now() - tCommit;
    const completed=aggregationOk&&!economyFailed&&!pipelineFailed&&!results.economySnapshot?.error&&!results.worldTick?.error;

    console.log(`[commit-turn] DONE turn=${turnNumber} player=${playerName} critical=${totalMs}ms (background scheduled)`);
    return new Response(JSON.stringify({
      ok: completed,
      turnClosed: turnNumber,
      newTurn: turnNumber + 1,
      results,
      backgroundScheduled: true,
      criticalMs: totalMs,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

  } catch (err) {
    if(execution)try{await execution.client.from('turn_execution_guards').update({status:'failed',finished_at:new Date().toISOString(),report:results,error:(err as Error).message}).eq('session_id',execution.session).eq('turn_number',execution.turn).eq('execution_token',execution.token).eq('status','running');}catch{/* Existing running guard still blocks replay. */}
    console.error("commit-turn error:", err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// ═══════════════════════════════════════════════════════════════
// WORLD TICK — EVENT EMITTER (compute + append events, NO direct mutations)
// ═══════════════════════════════════════════════════════════════

async function runWorldTickEvents(supabase: any, sessionId: string, turnNumber: number) {
  const results: Record<string, any> = {};
  const emittedEvents: any[] = [];

  // ── Fetch all game state ──
  const [
    { data: players },
    { data: cities },
    { data: militaryStacks },
    { data: declarations },
    { data: treaties },
    { data: laws },
    { data: provinces },
    { data: prevInfluence },
    { data: aiFactions },
    { data: cityStates },
    { data: civilizations },
    { data: entityTraits },
    { data: civIdentities },
  ] = await Promise.all([
    supabase.from("game_players").select("*").eq("session_id", sessionId),
    supabase.from("cities").select("*").eq("session_id", sessionId),
    supabase.from("military_stacks").select("*, military_stack_composition(*)").eq("session_id", sessionId).eq("is_active", true),
    supabase.from("declarations").select("*").eq("session_id", sessionId).eq("status", "published"),
    supabase.from("game_events").select("*").eq("session_id", sessionId).in("event_type", ["treaty", "alliance", "war", "betrayal"]),
    supabase.from("laws").select("*").eq("session_id", sessionId).eq("is_active", true),
    supabase.from("provinces").select("*").eq("session_id", sessionId),
    supabase.from("civ_influence").select("*").eq("session_id", sessionId).eq("turn_number", turnNumber - 1),
    supabase.from("ai_factions").select("*").eq("session_id", sessionId).eq("is_active", true),
    supabase.from("city_states").select("*").eq("session_id", sessionId),
    supabase.from("civilizations").select("*").eq("session_id", sessionId),
    supabase.from("entity_traits").select("*").eq("session_id", sessionId).eq("is_active", true),
    supabase.from("civ_identity").select("*").eq("session_id", sessionId),
  ]);

  // Build unified civ modifier lookup: prefer civ_identity (AI-generated), fallback to civ_bonuses
  const civIdentityMap: Record<string, any> = {};
  for (const ci of (civIdentities || [])) {
    civIdentityMap[ci.player_name] = ci;
  }
  const civBonusMap: Record<string, Record<string, number>> = {};
  for (const civ of (civilizations || [])) {
    const legacy = (civ.civ_bonuses as Record<string, number>) || {};
    const ci = civIdentityMap[civ.player_name];
    // Compute structural bonuses from urban_style, society_structure, etc.
    const structural = computeStructuralBonuses(ci as any);
    // Merge: numeric + structural bonuses combined ADDITIVELY
    // Production multipliers are handled by process-turn with unified logic
    civBonusMap[civ.player_name] = {
      growth_modifier: (ci?.pop_growth_modifier ?? ci?.grain_modifier ?? legacy.growth_modifier ?? 0) + structural.pop_growth_bonus,
      stability_modifier: (ci?.stability_modifier ?? legacy.stability_modifier ?? 0) + structural.stability_bonus,
      legitimacy_base: (legacy.legitimacy_base ?? 0) + structural.legitimacy_bonus,
      diplomacy_modifier: ci?.diplomacy_modifier ?? (ci?.trade_modifier ? ci.trade_modifier * 50 : legacy.diplomacy_modifier ?? 0),
      trade_modifier: ci?.wealth_modifier ?? ci?.trade_modifier ?? legacy.trade_modifier ?? 0,
      morale_modifier: (ci?.morale_modifier ?? legacy.morale_modifier ?? 0) + structural.morale_bonus,
      fortification_bonus: (ci?.fortification_bonus ?? legacy.fortification_bonus ?? 0) + structural.defense_bonus,
      cavalry_bonus: ci?.cavalry_bonus ?? 0,
      research_modifier: ci?.research_modifier ?? 0,
      siege_bonus: structural.siege_bonus,
    };
  }

  // Build trait lookup by entity_name (player_name / city name)
  const traitsByActor: Record<string, any[]> = {};
  for (const t of (entityTraits || [])) {
    const key = t.entity_name || "";
    if (!traitsByActor[key]) traitsByActor[key] = [];
    traitsByActor[key].push(t);
  }

  const playerNames = (players || []).map((p: any) => p.player_name);
  const aiFactionNames = (aiFactions || []).map((f: any) => f.faction_name);
  const allActorNames = [...new Set([...playerNames, ...aiFactionNames])];

  // ═══ SETTLEMENT GROWTH + CITY↔CITY MIGRATION → emit events ═══
  // CANONICAL POPULATION WRITER (turn-based resolution). See
  // docs/architecture/economy-contract.md — INVARIANT 4.
  //
  // Order matters: natural change first, then migration redistributes the
  // post-growth population. Migration only MOVES people (INVARIANT 1), so the
  // realm total after this block equals total after natural change.
  const cityEvents: any[] = [];
  const worldPopulation: Record<string, ReturnType<typeof populationAfterMigration>> = {};
  const runningStability = new Map<string, number>();
  const runningLegitimacy = new Map<string, number>();
  const growthInfo: Record<string, {
    city: any; beforePop: number; afterGrowth: number; delta: number;
    stability: number; legitimacy: number; dev: number; housing: number;
    growthModifier: number;
  }> = {};

  // Housing capacity per city (districts + buildings) for migration headroom.
  const [{ data: allDistricts }, { data: allBuildings }] = await Promise.all([
    supabase.from("city_districts").select("city_id, population_capacity, status").eq("session_id", sessionId),
    supabase.from("city_buildings").select("city_id, effects, status").eq("session_id", sessionId),
  ]);
  const districtsByCity: Record<string, any[]> = {};
  for (const d of (allDistricts || [])) (districtsByCity[d.city_id] = districtsByCity[d.city_id] || []).push(d);
  const buildingsByCity: Record<string, any[]> = {};
  for (const b of (allBuildings || [])) (buildingsByCity[b.city_id] = buildingsByCity[b.city_id] || []).push(b);

  // Canonical post-trade need satisfaction (same rows process-turn reads) — latest turn ≤ current.
  const needsByCity: Record<string, { food?: number; water?: number; turn: number }> = {};
  {
    const { data: nb } = await supabase.from("city_market_baskets")
      .select("city_id, basket_key, turn_number, domestic_satisfaction")
      .eq("session_id", sessionId).in("basket_key", ["staple_food", "drinking_water"])
      .lte("turn_number", turnNumber).gte("turn_number", turnNumber - 1);
    for (const r of (nb || []) as any[]) {
      const cur = needsByCity[r.city_id];
      if (cur && cur.turn > r.turn_number) continue;
      const e: { food?: number; water?: number; turn: number } = (cur && cur.turn === r.turn_number) ? cur : (needsByCity[r.city_id] = { turn: r.turn_number });
      const v = Math.max(0, Math.min(1, Number(r.domestic_satisfaction)));
      if (r.basket_key === "staple_food") e.food = v; else e.water = v;
    }
  }
  for (const city of (cities || [])) {
    // Civ DNA growth bonus is now an EXPLICIT growth-rate modifier.
    const ownerBonuses = civBonusMap[city.owner_player] || {};
    const growthBonus = ownerBonuses.growth_modifier || 0;

    const growth = computeSettlementGrowth(city as CityForGrowth, {
      growthModifier: growthBonus, needs: needsByCity[city.id],
    });

    const adjustedNewPop = Math.max(POPULATION_FLOOR, growth.newPop);
    const adjustedDelta = adjustedNewPop - city.population_total;

    // Apply civ stability bonus
    const civStabBonus = ownerBonuses.stability_modifier || 0;
    const adjustedStability = Math.max(0, Math.min(100, growth.newStability + civStabBonus));

    // Apply civ legitimacy bonus
    const civLegitBonus = ownerBonuses.legitimacy_base || 0;
    const currentLegitimacy = city.legitimacy ?? 50;
    const adjustedLegitimacy = Math.max(0, Math.min(100, currentLegitimacy + Math.round(civLegitBonus * 0.1)));

    runningStability.set(city.id, adjustedStability);
    runningLegitimacy.set(city.id, adjustedLegitimacy);
    growthInfo[city.id] = {
      city,
      beforePop: city.population_total,
      afterGrowth: adjustedNewPop,
      delta: adjustedDelta,
      stability: adjustedStability,
      legitimacy: adjustedLegitimacy,
      dev: growth.newDev,
      housing: computeHousingCapacity({
        settlement_level: city.settlement_level || "HAMLET",
        districts: districtsByCity[city.id] || [],
        buildings: buildingsByCity[city.id] || [],
      }),
      growthModifier: growthBonus,
    };
  }

  // ── City↔city migration over post-growth populations ──
  const migration = computeIntercityMigration(
    (cities || []).map((c: any) => {
      const info = growthInfo[c.id];
      return {
        id: c.id,
        name: c.name,
        owner_player: c.owner_player,
        population_total: info?.afterGrowth ?? c.population_total,
        city_stability: info?.stability ?? (c.city_stability ?? 70),
        famine_turn: !!c.famine_turn || needsDistress(needsByCity[c.id]),
        housing_capacity: info?.housing ?? 400,
        // TODO(Phase E): wire demographic policies (open/closed gates) from
        // city_policies once they have a canonical owner. No column today.
        demo_policy: undefined,
      };
    }),
  );
  results.migrationFlows = migration.flows;

  // Rural state and city transfers are buffered in the SAME atomic world phase.
  const loadAll = async (table: string) => {
    const out: any[] = [];
    for (let from=0;;from+=1000) {
      const {data,error}=await supabase.from(table).select('*').eq('session_id',sessionId).order('id').range(from,from+999);
      if(error)throw error; out.push(...(data||[])); if((data||[]).length<1000)return out;
    }
  };
  const [ruralCells,ruralExisting,settlementNodes,{data:ruralSession},{data:priorEconomy,error:priorError},{data:ruralRoads,error:ruralRoadError}] = await Promise.all([
    loadAll('province_hexes'),loadAll('hex_population'),loadAll('province_nodes'),
    supabase.from('game_sessions').select('world_seed').eq('id',sessionId).single(),
    supabase.from('economy_turn_ledgers').select('labor:committed_result->labor').eq('session_id',sessionId)
      .eq('committed',true).lt('turn_number',turnNumber).order('turn_number',{ascending:false}).limit(1).maybeSingle(),
    supabase.from('road_segments').select('owner_player,from_x,from_y,to_x,to_y,status').eq('session_id',sessionId).eq('status','completed'),
  ]);
  if(priorError)throw priorError;
  if(ruralRoadError)throw ruralRoadError;
  const local = ruralTurn(String(ruralSession?.world_seed??sessionId),ruralCells,ruralExisting,(cities||[]).map((c:any)=>{
    const i=growthInfo[c.id];
    return {id:c.id,owner:c.owner_player,cell:`${c.grid_x??c.province_q},${c.grid_y??c.province_r}`,province_id:c.province_id??null,
      population:i.afterGrowth-(migration.emigration[c.id]||0)+(migration.immigration[c.id]||0),housing:i.housing,
      stability:i.stability,food:needsByCity[c.id]?.food??1,water:needsByCity[c.id]?.water??1,
      vacancies:Number(priorEconomy?.labor?.find((l:any)=>l.city===c.id)?.vacancies_total||0)};
  }),turnNumber,(ruralRoads||[]) as any[]);
  for(const row of local.rows) {
    const old=ruralExisting.find((r:any)=>r.q===row.q&&r.r===row.r);
    if(old?.last_resolved_turn>=turnNumber)continue;
    await supabase.from('hex_population').upsert({session_id:sessionId,...row},{onConflict:'session_id,q,r'});
  }
  for(const flow of local.flows) {
    const node=settlementNodes.filter((n:any)=>n.city_id===flow.city&&n.is_active!==false).sort((a:any,b:any)=>a.id.localeCompare(b.id))[0];
    if(node)await supabase.from('node_migrations').insert({session_id:sessionId,turn_number:turnNumber,from_node:null,to_node:node.id,population_delta:flow.people,reason:`Venkov ${flow.q},${flow.r}`});
    emittedEvents.push({session_id:sessionId,turn_number:turnNumber,player:'Systém',actor_type:'system',event_type:'migration',confirmed:true,truth_state:'canon',city_id:flow.city,
      note:`${flow.people} venkovských obyvatel se přistěhovalo do města.`,reference:{...flow,source:'rural'}});
  }
  results.ruralPopulation={cells:local.rows.length,immigration:local.immigration};
  const populationLedger: any[] = [];
  for (const city of (cities || [])) {
    const info = growthInfo[city.id];
    if (!info) continue;
    const emigration = migration.emigration[city.id] || 0;
    const immigration = migration.immigration[city.id] || 0;
    const finalPop = Math.max(POPULATION_FLOOR, info.afterGrowth - emigration + immigration + (local.immigration[city.id]||0));
    const natural = splitNaturalChange(info.delta, {
      population_total: info.beforePop,
      city_stability: city.city_stability,
      famine_turn: !!city.famine_turn,
      overcrowding_ratio: computeOvercrowdingRatio(info.beforePop, info.housing),
      epidemic_active: !!city.epidemic_active,
    });

    populationLedger.push({
      session_id: sessionId,
      city_id: city.id,
      turn_number: turnNumber,
      population_before: info.beforePop,
      population_after: finalPop,
      births: natural.births,
      deaths: natural.deaths,
      local_immigration: local.immigration[city.id] || 0,
      intercity_immigration: immigration,
      emigration,
      extraordinary_losses: 0, // famine/battle losses are applied by their own paths
    });

    const localIn = local.immigration[city.id] || 0;
    const layers = populationAfterMigration(city, info.afterGrowth, emigration, immigration, localIn);
    worldPopulation[city.id] = layers; // Preserve every city BEFORE the unchanged shortcut.
    const changed = worldCityChanged(city, layers, info.stability, info.legitimacy, info.dev, immigration + localIn, emigration);
    if (!changed) continue;

    cityEvents.push({
      cityId: city.id,
      updates: {
        ...layers,
        city_stability: info.stability,
        legitimacy: info.legitimacy,
        development_level: info.dev,
        last_migration_in: immigration + (local.immigration[city.id]||0),
        last_migration_out: emigration,
      },
    });

    if (finalPop !== info.beforePop) {
      const delta = finalPop - info.beforePop;
      emittedEvents.push({
        session_id: sessionId, turn_number: turnNumber,
        player: "Systém", actor_type: "system",
        event_type: "city_growth", confirmed: true, truth_state: "canon",
        city_id: city.id,
        note: `Populace ${city.name}: ${info.beforePop} → ${finalPop} (${delta > 0 ? "+" : ""}${delta}).`
          + (immigration || emigration ? ` Přistěhovalo ${immigration}, odešlo ${emigration}.` : ""),
        importance: "normal",
        reference: {
          cityId: city.id, cityName: city.name,
          oldPop: info.beforePop, newPop: finalPop, delta,
          births: natural.births, deaths: natural.deaths,
          intercity_immigration: immigration, emigration,
          growthModifier: info.growthModifier,
        },
      });
    }
  }

  for (const flow of migration.flows) {
    emittedEvents.push({
      session_id: sessionId, turn_number: turnNumber,
      player: "Systém", actor_type: "system",
      event_type: "migration", confirmed: true, truth_state: "canon",
      city_id: flow.to_city_id,
      note: `${flow.migrants} obyvatel se přestěhovalo z ${flow.from_city_name} do ${flow.to_city_name} (${flow.reason}).`,
      importance: "normal",
      reference: flow,
    });
  }

  results.cityEvents = cityEvents;
  results.growthCount = cityEvents.length;
  results.populationLedger = populationLedger;


  // ═══ INFLUENCE → compute with trait + civ DNA modifiers ═══
  const influenceRecords: any[] = [];
  for (const pName of allActorNames) {
    const prev = (prevInfluence || []).find((i: any) => i.player_name === pName);
    const inf = computeInfluence({
      playerName: pName,
      cities: cities || [],
      stacks: militaryStacks || [],
      laws: laws || [],
      provinces: provinces || [],
      treaties: treaties || [],
      previousReputation: prev ? Number(prev.reputation_score) : 0,
    });

    // Apply trait-based influence modifiers
    const actorTraits = traitsByActor[pName] || [];
    const traitMods = computeTraitInfluenceModifier(actorTraits);
    inf.diplomatic_score += traitMods.diplomatic;
    inf.military_score += traitMods.military;
    inf.trade_score += traitMods.trade;
    inf.reputation_score += traitMods.reputation;

    // Apply civ DNA diplomacy/trade bonuses to influence
    const civBonus = civBonusMap[pName] || {};
    if (civBonus.diplomacy_modifier) inf.diplomatic_score += civBonus.diplomacy_modifier;
    if (civBonus.trade_modifier) inf.trade_score += Math.round(inf.trade_score * civBonus.trade_modifier);
    if (civBonus.morale_modifier) inf.military_score += civBonus.morale_modifier;

    // Recalculate total
    inf.total_influence =
      inf.military_score * 0.25 +
      inf.trade_score * 0.2 +
      inf.diplomatic_score * 0.15 +
      inf.territorial_score * 0.2 +
      inf.law_stability_score * 0.1 +
      inf.reputation_score * 0.1;
    inf.total_influence = Math.round(inf.total_influence * 10) / 10;

    influenceRecords.push({ session_id: sessionId, turn_number: turnNumber, ...inf });
  }
  results.influenceRecords = influenceRecords;

  // ═══ TENSION → compute, emit events for crises/wars ═══
  const tensionRecords: any[] = [];
  const reputationDeltas: Record<string, number> = {};

  // Process recent key events for reputation
  const { data: recentKeyEvents } = await supabase.from("game_events")
    .select("*").eq("session_id", sessionId).eq("turn_number", turnNumber)
    .eq("confirmed", true).in("event_type", ["alliance", "betrayal", "treaty"]);

  for (const evt of (recentKeyEvents || [])) {
    if (evt.event_type === "alliance") {
      reputationDeltas[evt.player] = (reputationDeltas[evt.player] || 0) + REPUTATION_DELTAS.alliance;
      emittedEvents.push({
        session_id: sessionId, turn_number: turnNumber,
        player: "Systém", actor_type: "system",
        event_type: "memory_link", confirmed: true, truth_state: "canon",
        caused_by_event_id: evt.id,
        note: `Aliance: ${evt.note || evt.player}`,
        importance: "normal",
        reference: { sourceEventId: evt.id, memoryCategory: "tradice" },
      });
    }
    if (evt.event_type === "betrayal") {
      reputationDeltas[evt.player] = (reputationDeltas[evt.player] || 0) + REPUTATION_DELTAS.betrayal;
      emittedEvents.push({
        session_id: sessionId, turn_number: turnNumber,
        player: "Systém", actor_type: "system",
        event_type: "memory_link", confirmed: true, truth_state: "canon",
        caused_by_event_id: evt.id,
        note: `Zrada: ${evt.note || evt.player}`,
        importance: "critical",
        reference: { sourceEventId: evt.id, memoryCategory: "historická jizva" },
      });
    }
    if (evt.event_type === "treaty") {
      reputationDeltas[evt.player] = (reputationDeltas[evt.player] || 0) + REPUTATION_DELTAS.treaty;
    }
  }

  for (let i = 0; i < allActorNames.length; i++) {
    for (let j = i + 1; j < allActorNames.length; j++) {
      const pA = allActorNames[i];
      const pB = allActorNames[j];
      const citiesA = (cities || []).filter((c: any) => c.owner_player === pA);
      const citiesB = (cities || []).filter((c: any) => c.owner_player === pB);
      const milA = influenceRecords.find(r => r.player_name === pA)?.military_score || 0;
      const milB = influenceRecords.find(r => r.player_name === pB)?.military_score || 0;
      const brokenTreatyCount = (treaties || []).filter((e: any) =>
        e.event_type === "betrayal" &&
        ((e.player === pA && e.note?.includes(pB)) || (e.player === pB && e.note?.includes(pA)))
      ).length;
      const embargoCount = (declarations || []).filter((d: any) =>
        d.declaration_type === "embargo" &&
        ((d.player_name === pA && d.original_text?.includes(pB)) ||
         (d.player_name === pB && d.original_text?.includes(pA)))
      ).length;

      const tension = computeTension({
        sessionId, turnNumber, playerA: pA, playerB: pB,
        citiesA, citiesB, militaryScoreA: milA, militaryScoreB: milB,
        brokenTreatyCount, embargoCount,
      });

      // Apply trait-based tension modifiers
      const traitTensionMod = computeTraitTensionModifier(
        traitsByActor[pA] || [], traitsByActor[pB] || [], pA, pB
      );
      tension.total_tension = Math.max(0, tension.total_tension + traitTensionMod);
      // Re-evaluate crisis/war thresholds with trait modifier
      tension.crisis_triggered = tension.total_tension >= 65;
      tension.war_roll_triggered = tension.total_tension >= 88;
      if (tension.war_roll_triggered && !tension.war_roll_result) {
        const seed = turnNumber * 31 + pA.length * 7 + pB.length * 13;
        tension.war_roll_result = (seed % 100) / 100;
      }

      tensionRecords.push({ session_id: sessionId, turn_number: turnNumber, ...tension });

      if (tension.crisis_triggered) {
        emittedEvents.push({
          session_id: sessionId, turn_number: turnNumber,
          player: "Systém", actor_type: "system",
          event_type: "crisis", confirmed: true, truth_state: "canon",
          note: `Diplomatická krize mezi ${pA} a ${pB}! Tenze: ${Math.round(tension.total_tension)}.`,
          importance: "critical",
          reference: { playerA: pA, playerB: pB, tension: tension.total_tension },
        });
        reputationDeltas[pA] = (reputationDeltas[pA] || 0) + REPUTATION_DELTAS.crisis_participant;
        reputationDeltas[pB] = (reputationDeltas[pB] || 0) + REPUTATION_DELTAS.crisis_participant;
      }

      if (tension.war_roll_triggered && tension.war_roll_result !== null && tension.war_roll_result > 0.7) {
        emittedEvents.push({
          session_id: sessionId, turn_number: turnNumber,
          player: "Systém", actor_type: "system",
          event_type: "war", confirmed: true, truth_state: "canon",
          note: `Válka mezi ${pA} a ${pB}! Tenze: ${Math.round(tension.total_tension)}.`,
          importance: "critical",
          reference: { playerA: pA, playerB: pB, tension: tension.total_tension, warRoll: tension.war_roll_result },
        });
        reputationDeltas[pA] = (reputationDeltas[pA] || 0) + REPUTATION_DELTAS.war_aggressor;
        reputationDeltas[pB] = (reputationDeltas[pB] || 0) + REPUTATION_DELTAS.war_defender;
      }
    }
  }
  results.tensionRecords = tensionRecords;

  // ═══ LAW EFFECTS → emit events ═══
  const lawEvents: any[] = [];
  for (const law of (laws || [])) {
    const effects = law.structured_effects as any[];
    if (!Array.isArray(effects)) continue;
    for (const effect of effects) {
      if (effect.type === "tax_change" && effect.value) {
        const targetCities = (cities || []).filter((c: any) => c.owner_player === law.player_name);
        for (const city of targetCities) {
          const stabilityChange = effect.value > 0 ? -2 : 1;
          const newStability = clampCityValue(runningStability.get(city.id)! + stabilityChange);
          runningStability.set(city.id, newStability);
          cityEvents.push({ cityId: city.id, updates: { city_stability: newStability } });
          lawEvents.push({ law: law.law_name, city: city.name, effect: effect.type });
        }
      }
      if (effect.type === "civil_reform") {
        const targetCities = (cities || []).filter((c: any) => c.owner_player === law.player_name);
        for (const city of targetCities) {
          const newStability = clampCityValue(runningStability.get(city.id)! + 3);
          runningStability.set(city.id, newStability);
          cityEvents.push({ cityId: city.id, updates: { city_stability: newStability } });
          lawEvents.push({ law: law.law_name, city: city.name, effect: effect.type });
        }
      }
      if (effect.type === "military_funding" && effect.value) {
        const stacks = (militaryStacks || []).filter((s: any) => s.player_name === law.player_name);
        for (const stack of stacks) {
          await supabase.from("military_stacks").update({
            morale: Math.min(100, (stack.morale || 70) + 3),
          }).eq("id", stack.id);
        }
        lawEvents.push({ law: law.law_name, effect: effect.type });
      }
    }
  }
  results.lawEvents = lawEvents;

  // ═══ TREATY STABILITY → emit break events ═══
  const activeTreaties = (treaties || []).filter((e: any) => e.event_type === "treaty" || e.event_type === "alliance");
  for (const treaty of activeTreaties) {
    const partyA = treaty.player;
    const partyB = allActorNames.find(n => n !== partyA && treaty.note?.includes(n));
    if (!partyB) continue;

    const tensionBetween = tensionRecords.find(t =>
      (t.player_a === partyA && t.player_b === partyB) ||
      (t.player_a === partyB && t.player_b === partyA)
    );
    const tensionLevel = tensionBetween ? tensionBetween.total_tension : 0;

    if (tensionLevel > 50) {
      const breakSeed = turnNumber * 17 + partyA.length * 3 + partyB.length * 11;
      const breakRoll = (breakSeed % 100) / 100;
      const breakThreshold = tensionLevel > 70 ? 0.3 : 0.6;
      if (breakRoll < breakThreshold) {
        emittedEvents.push({
          session_id: sessionId, turn_number: turnNumber,
          player: "Systém", actor_type: "system",
          event_type: "betrayal", confirmed: true, truth_state: "canon",
          note: `Smlouva mezi ${partyA} a ${partyB} se rozpadla (tenze: ${Math.round(tensionLevel)}).`,
          importance: "critical",
          reference: { partyA, partyB, tension: tensionLevel, treatyBroken: true },
        });
        reputationDeltas[partyA] = (reputationDeltas[partyA] || 0) - 10;
        reputationDeltas[partyB] = (reputationDeltas[partyB] || 0) - 10;
      }
    }
  }

  // ═══ REBELLION → emit events ═══
  for (const city of (cities || [])) {
    const rebellion = evaluateRebellion(city, turnNumber);
    if (rebellion && rebellion.rebelled) {
      // Eligibility/roll/loss basis remain the opening snapshot; losses hit post-migration classes.
      const ledgerIndex = populationLedger.findIndex(row => row.city_id === city.id);
      if (!worldPopulation[city.id] || ledgerIndex < 0) throw new Error(`Missing world population for ${city.id}`);
      const { loss, ledger } = applyWorldRebellion(worldPopulation[city.id], rebellion.popLoss, populationLedger[ledgerIndex]);
      worldPopulation[city.id] = loss;
      populationLedger[ledgerIndex] = ledger;
      const oldStability = runningStability.get(city.id)!;
      const newStability = Math.max(5, oldStability - REBELLION_STABILITY_LOSS);
      runningStability.set(city.id, newStability);
      cityEvents.push({
        cityId: city.id,
        updates: {
          city_stability: newStability,
          population_total: loss.population_total,
          population_peasants: loss.population_peasants,
          population_burghers: loss.population_burghers,
          population_clerics: loss.population_clerics,
          population_warriors: loss.population_warriors,
        },
      });

      emittedEvents.push({
        session_id: sessionId, turn_number: turnNumber,
        player: "Systém", actor_type: "system",
        event_type: "rebellion", confirmed: true, truth_state: "canon",
        city_id: city.id, location: city.name,
        note: `Vzpoura v ${city.name}! Ztráta ${loss.actualLoss} obyvatel.`,
        importance: "critical",
        reference: { cityId: city.id, cityName: city.name, popLoss: loss.actualLoss, oldStability, newStability },
      });
      reputationDeltas[city.owner_player] = (reputationDeltas[city.owner_player] || 0) + REPUTATION_DELTAS.rebellion_owner;
    }
  }

  // ═══ NPC CITY-STATE DIPLOMACY ═══
  const cityStateUpdates: any[] = [];
  for (const cs of (cityStates || [])) {
    const sortedInfluence = [...influenceRecords].sort((a, b) => b.total_influence - a.total_influence);
    if (sortedInfluence.length >= 2) {
      const drift = Math.round(sortedInfluence[0].total_influence * 0.02);
      const updates: any = {};
      if (sortedInfluence[0].player_name === playerNames[0]) {
        updates.influence_p1 = Math.min(100, (cs.influence_p1 || 0) + drift);
      } else {
        updates.influence_p2 = Math.min(100, (cs.influence_p2 || 0) + drift);
      }
      const avgTension = tensionRecords.length > 0
        ? tensionRecords.reduce((s: number, t: any) => s + t.total_tension, 0) / tensionRecords.length
        : 0;
      if (avgTension > 60) updates.mood = "Nepokojný";
      else if (avgTension > 30) updates.mood = "Opatrný";
      else updates.mood = "Neutrální";
      cityStateUpdates.push({ id: cs.id, updates });
    }
  }
  results.cityStateUpdates = cityStateUpdates;

  // ═══ APPLY REPUTATION TO INFLUENCE RECORDS ═══
  for (const [pName, delta] of Object.entries(reputationDeltas)) {
    if (delta === 0) continue;
    const inf = influenceRecords.find((r: any) => r.player_name === pName);
    if (inf) {
      inf.reputation_score = Math.max(-100, Math.min(100, (inf.reputation_score || 0) + delta));
      inf.total_influence = inf.total_influence + (delta * 0.1);
    }
  }

  // ═══ MYTH ALIGNMENT → LEGITIMACY ═══
  const mythResults: any[] = [];
  for (const pName of playerNames) {
    const civ = (civilizations || []).find((c: any) => c.player_name === pName);
    if (!civ?.core_myth) continue;

    const playerTraits = traitsByActor[pName] || [];
    const recentPlayerEvents = (recentKeyEvents || []).filter((e: any) => e.player === pName);

    const mythDelta = evaluateMythAlignment(civ.core_myth, playerTraits, recentPlayerEvents);
    if (mythDelta !== 0) {
      // Apply legitimacy change to all player's cities
      const playerCities = (cities || []).filter((c: any) => c.owner_player === pName);
      for (const city of playerCities) {
        const newLeg = clampCityValue(runningLegitimacy.get(city.id)! + mythDelta);
        runningLegitimacy.set(city.id, newLeg);
        cityEvents.push({ cityId: city.id, updates: { legitimacy: newLeg } });
      }
      mythResults.push({ player: pName, mythDelta });

      if (Math.abs(mythDelta) >= 5) {
        emittedEvents.push({
          session_id: sessionId, turn_number: turnNumber,
          player: "Systém", actor_type: "system",
          event_type: "myth_alignment", confirmed: true, truth_state: "canon",
          note: mythDelta > 0
            ? `Činy ${pName} resonují s jejich zakladatelským mýtem. Legitimita stoupá (+${mythDelta}).`
            : `Činy ${pName} se odchylují od jejich zakladatelského mýtu. Legitimita klesá (${mythDelta}).`,
          importance: "normal",
          reference: { player: pName, mythDelta, coreMíth: civ.core_myth?.substring(0, 100) },
        });
      }
    }
  }
  results.mythAlignment = mythResults;

  // ═══ TRAIT DECAY (intensity -1 for old traits without reinforcement) ═══
  const traitDecayResults: any[] = [];
  for (const t of (entityTraits || [])) {
    if (t.intensity <= 1) continue; // Don't decay below 1
    const traitAge = turnNumber - (t.source_turn || 0);
    if (traitAge < TRAIT_DECAY_GRACE_TURNS) continue; // Grace period

    // Decay: reduce intensity by TRAIT_DECAY_PER_TURN
    const newIntensity = Math.max(1, t.intensity - TRAIT_DECAY_PER_TURN);
    if (newIntensity !== t.intensity) {
      await supabase.from("entity_traits").update({ intensity: newIntensity }).eq("id", t.id);
      traitDecayResults.push({ traitId: t.id, entity: t.entity_name, trait: t.trait_text, oldIntensity: t.intensity, newIntensity });
    }
  }
  // Deactivate traits that have been at intensity 1 for too long
  for (const t of (entityTraits || [])) {
    if (t.intensity > 1) continue;
    const traitAge = turnNumber - (t.source_turn || 0);
    if (traitAge > TRAIT_DECAY_GRACE_TURNS * 3) {
      await supabase.from("entity_traits").update({ is_active: false }).eq("id", t.id);
      traitDecayResults.push({ traitId: t.id, entity: t.entity_name, trait: t.trait_text, deactivated: true });
    }
  }
  results.traitDecay = traitDecayResults;

  // Finalize the WORLD ledger only after rebellion, inside the existing journal.atomic('world').
  results.populationLedger = populationLedger;
  if (populationLedger.length) {
    const { error } = await supabase.from('city_population_ledger').upsert(populationLedger, { onConflict: 'session_id,city_id,turn_number' });
    if (error) throw error;
  }

  // ═══ PERSIST ALL EMITTED EVENTS ═══
  if (emittedEvents.length > 0) {
    const { error: evtErr } = await supabase.from("game_events").insert(emittedEvents);
    if (evtErr) console.error("Failed to insert tick events:", evtErr);
  }
  results.emittedEventsCount = emittedEvents.length;

  return results;
}

// ═══════════════════════════════════════════════════════════════
// PROJECTION FUNCTIONS (deterministic, idempotent)
// ═══════════════════════════════════════════════════════════════

async function projectCityUpdates(supabase: any, cityEvents: any[]) {
  // Merge updates per city (last write wins for same field)
  const merged: Record<string, any> = {};
  for (const evt of cityEvents) {
    if (!merged[evt.cityId]) merged[evt.cityId] = {};
    Object.assign(merged[evt.cityId], evt.updates);
  }
  for (const [cityId, updates] of Object.entries(merged)) {
    await supabase.from("cities").update(updates).eq("id", cityId);
  }
}

async function projectInfluenceUpdates(supabase: any, sessionId: string, turnNumber: number, records: any[]) {
  for (const record of records) {
    await supabase.from("civ_influence").upsert(record, {
      onConflict: "session_id,player_name,turn_number",
    });
  }
}

async function projectTensionUpdates(supabase: any, sessionId: string, turnNumber: number, records: any[]) {
  for (const record of records) {
    await supabase.from("civ_tensions").upsert(record, {
      onConflict: "session_id,player_a,player_b,turn_number",
    });
  }
}

async function projectCityStateUpdates(supabase: any, updates: any[]) {
  for (const u of updates) {
    await supabase.from("city_states").update(u.updates).eq("id", u.id);
  }
}

// ═══════════════════════════════════════════════════════════════
// DIPLOMATIC RELATIONS PROJECTION
// ═══════════════════════════════════════════════════════════════

/**
 * Projects multi-dimensional diplomatic relations from:
 * - existing tensions
 * - diplomatic pacts
 * - diplomatic memory
 * - trade routes
 * - war declarations
 */
async function projectDiplomaticRelations(
  supabase: any, sessionId: string, turnNumber: number,
  tensionRecords: any[], influenceRecords: any[], hasNewEvents: boolean,
) {
  // Load all current data sources
  const [
    { data: pacts },
    { data: wars },
    { data: memories },
    { data: tradeRoutes },
    { data: existingRelations },
    { data: allFactions },
  ] = await Promise.all([
    supabase.from("diplomatic_pacts").select("*").eq("session_id", sessionId).eq("status", "active"),
    supabase.from("war_declarations").select("*").eq("session_id", sessionId).eq("status", "active"),
    supabase.from("diplomatic_memory").select("*").eq("session_id", sessionId).eq("is_active", true),
    supabase.from("trade_routes").select("*").eq("session_id", sessionId).eq("status", "active"),
    supabase.from("diplomatic_relations").select("*").eq("session_id", sessionId),
    supabase.from("ai_factions").select("faction_name").eq("session_id", sessionId).eq("is_active", true),
  ]);

  // Collect all actor names from influence records
  const allActors = [...new Set(influenceRecords.map((r: any) => r.player_name))];
  const factionNames = new Set((allFactions || []).map((f: any) => f.faction_name));

  // Build relations for every pair
  for (let i = 0; i < allActors.length; i++) {
    for (let j = i + 1; j < allActors.length; j++) {
      const fA = allActors[i];
      const fB = allActors[j];

      // Get existing relation or create base
      const existing = (existingRelations || []).find((r: any) =>
        (r.faction_a === fA && r.faction_b === fB) || (r.faction_a === fB && r.faction_b === fA)
      );

      let trust = existing?.trust ?? 0;
      let fear = existing?.fear ?? 0;
      let grievance = existing?.grievance ?? 0;
      let dependency = existing?.dependency ?? 0;
      let ideological_alignment = existing?.ideological_alignment ?? 0;
      let cooperation_score = existing?.cooperation_score ?? 0;
      let betrayal_score = existing?.betrayal_score ?? 0;

      // ── Pact effects on trust/cooperation ──
      const pairPacts = (pacts || []).filter((p: any) =>
        (p.party_a === fA && p.party_b === fB) || (p.party_a === fB && p.party_b === fA)
      );
      for (const p of pairPacts) {
        switch (p.pact_type) {
          case "alliance": trust += 15; cooperation_score += 10; fear -= 5; break;
          case "defense_pact": trust += 10; cooperation_score += 8; fear -= 3; break;
          case "open_borders": trust += 5; cooperation_score += 5; break;
          case "embargo": trust -= 15; grievance += 10; cooperation_score -= 10; break;
          case "condemnation": trust -= 10; grievance += 5; break;
        }
      }

      // ── War effects ──
      const atWar = (wars || []).some((w: any) =>
        (w.declaring_player === fA && w.target_player === fB) ||
        (w.declaring_player === fB && w.target_player === fA)
      );
      if (atWar) {
        trust -= 30;
        fear += 15;
        grievance += 20;
        cooperation_score -= 20;
      }

      // ── Trade routes = dependency + cooperation ──
      const pairTrades = (tradeRoutes || []).filter((t: any) =>
        (t.from_player === fA && t.to_player === fB) || (t.from_player === fB && t.to_player === fA)
      );
      dependency += pairTrades.length * 5;
      cooperation_score += pairTrades.length * 3;
      trust += pairTrades.length * 2;

      // ── Memory effects ──
      const pairMemories = (memories || []).filter((m: any) =>
        (m.faction_a === fA && m.faction_b === fB) || (m.faction_a === fB && m.faction_b === fA)
      );
      for (const m of pairMemories) {
        const weight = m.importance || 1;
        // Decay: reduce effective weight based on age
        const age = turnNumber - (m.turn_number || 0);
        const decayedWeight = Math.max(0.1, weight - (age * (m.decay_rate || 0.05)));

        switch (m.memory_type) {
          case "betrayal": betrayal_score += Math.round(decayedWeight * 10); trust -= Math.round(decayedWeight * 8); grievance += Math.round(decayedWeight * 5); break;
          case "broken_promise": betrayal_score += Math.round(decayedWeight * 5); trust -= Math.round(decayedWeight * 5); grievance += Math.round(decayedWeight * 3); break;
          case "aid": trust += Math.round(decayedWeight * 8); cooperation_score += Math.round(decayedWeight * 5); grievance -= Math.round(decayedWeight * 2); break;
          case "cooperation": cooperation_score += Math.round(decayedWeight * 5); trust += Math.round(decayedWeight * 3); break;
          case "refused_help": trust -= Math.round(decayedWeight * 3); grievance += Math.round(decayedWeight * 3); break;
          case "threat": fear += Math.round(decayedWeight * 8); trust -= Math.round(decayedWeight * 3); break;
          case "war": grievance += Math.round(decayedWeight * 10); fear += Math.round(decayedWeight * 5); trust -= Math.round(decayedWeight * 10); break;
          case "peace": trust += Math.round(decayedWeight * 5); grievance -= Math.round(decayedWeight * 3); break;
          case "trade_success": cooperation_score += Math.round(decayedWeight * 3); trust += Math.round(decayedWeight * 2); dependency += Math.round(decayedWeight * 2); break;
          case "trade_refusal": trust -= Math.round(decayedWeight * 2); break;
        }
      }

      // ── Tension effects on fear ──
      const tensionRec = tensionRecords.find((t: any) =>
        (t.from_player === fA && t.to_player === fB) || (t.from_player === fB && t.to_player === fA)
      );
      if (tensionRec) {
        fear += Math.round((tensionRec.total_tension || 0) * 0.3);
      }

      // ── Military imbalance = fear for weaker party ──
      const infA = influenceRecords.find((r: any) => r.player_name === fA);
      const infB = influenceRecords.find((r: any) => r.player_name === fB);
      const milDiff = Math.abs((infA?.military_score || 0) - (infB?.military_score || 0));
      fear += Math.round(milDiff * 0.1);

      // Clamp all values to [-100, 100]
      const clamp = (v: number) => Math.max(-100, Math.min(100, v));
      trust = clamp(trust);
      fear = clamp(fear);
      grievance = clamp(grievance);
      dependency = clamp(dependency);
      ideological_alignment = clamp(ideological_alignment);
      cooperation_score = clamp(cooperation_score);
      betrayal_score = clamp(betrayal_score);

      // Compute overall disposition as weighted sum
      const overall_disposition = clamp(Math.round(
        trust * 0.3 + cooperation_score * 0.2 - grievance * 0.2 - fear * 0.1 - betrayal_score * 0.15 + dependency * 0.05
      ));

      // Upsert relation
      const canonicalA = fA < fB ? fA : fB;
      const canonicalB = fA < fB ? fB : fA;

      await supabase.from("diplomatic_relations").upsert({
        session_id: sessionId,
        faction_a: canonicalA,
        faction_b: canonicalB,
        trust, fear, grievance, dependency,
        ideological_alignment, cooperation_score, betrayal_score,
        overall_disposition,
        last_updated_turn: turnNumber,
      }, { onConflict: "session_id,faction_a,faction_b" });
    }
  }
}

/**
 * Populate diplomatic_memory from multiple sources:
 * 1. game_events with bilateral references
 * 2. diplomatic_pacts created/broken this turn
 * 3. war_declarations created this turn
 * 4. diplomacy_messages with diplomatic actions (ultimata, proposals)
 */
async function populateDiplomaticMemory(supabase: any, sessionId: string, turnNumber: number) {
  const memoryEntries: any[] = [];

  // ── 1. Game events with bilateral references ──
  const { data: events } = await supabase.from("game_events")
    .select("id, event_type, player, note, reference, turn_number, importance")
    .eq("session_id", sessionId).eq("turn_number", turnNumber).eq("confirmed", true)
    .in("event_type", ["war", "betrayal", "alliance", "treaty", "crisis", "trade", "diplomacy", "conquest", "peace"]);

  for (const evt of (events || [])) {
    const ref = evt.reference as any || {};
    const memoryTypeMap: Record<string, string> = {
      war: "war", betrayal: "betrayal", alliance: "cooperation",
      treaty: "cooperation", crisis: "threat", trade: "trade_success",
      conquest: "war", peace: "peace", diplomacy: "cooperation",
    };
    const memType = memoryTypeMap[evt.event_type] || "neutral";
    const importanceMap: Record<string, number> = { critical: 3, major: 2, normal: 1 };
    const imp = importanceMap[evt.importance] || 1;
    const partyA = ref.playerA || ref.partyA || ref.declaring_player || evt.player;
    const partyB = ref.playerB || ref.partyB || ref.target_player;
    if (!partyA || !partyB || partyA === "Systém") continue;
    memoryEntries.push({
      session_id: sessionId, faction_a: partyA, faction_b: partyB,
      memory_type: memType, detail: (evt.note || "").substring(0, 500),
      turn_number: turnNumber, importance: imp,
      decay_rate: memType === "betrayal" ? 0.02 : memType === "war" ? 0.03 : 0.05,
      source_event_id: evt.id,
    });
  }

  // ── 2. Diplomatic pacts created this turn ──
  const { data: recentPacts } = await supabase.from("diplomatic_pacts")
    .select("id, party_a, party_b, pact_type, status, created_at")
    .eq("session_id", sessionId);

  for (const p of (recentPacts || [])) {
    // Check if created within last few minutes (same turn cycle)
    const createdAt = new Date(p.created_at).getTime();
    const now = Date.now();
    if (now - createdAt > 5 * 60 * 1000) continue; // skip old pacts

    const pactMemType: Record<string, string> = {
      alliance: "cooperation", defense_pact: "cooperation",
      open_borders: "cooperation", embargo: "threat",
      condemnation: "threat", trade: "trade_success",
    };
    const memType = pactMemType[p.pact_type] || "cooperation";
    const importance = p.pact_type === "alliance" ? 2 : 1;

    // Check if memory already exists for this pact
    const existingKey = `pact_${p.id}`;
    const alreadyExists = memoryEntries.some(m =>
      m.faction_a === p.party_a && m.faction_b === p.party_b && m.detail?.includes(p.pact_type)
    );
    if (alreadyExists) continue;

    memoryEntries.push({
      session_id: sessionId, faction_a: p.party_a, faction_b: p.party_b,
      memory_type: memType, detail: `Uzavřen pakt: ${p.pact_type} mezi ${p.party_a} a ${p.party_b}`,
      turn_number: turnNumber, importance,
      decay_rate: p.pact_type === "alliance" ? 0.02 : 0.04,
    });
  }

  // ── 3. War declarations this turn ──
  const { data: wars } = await supabase.from("war_declarations")
    .select("id, declaring_player, target_player, declared_turn, status")
    .eq("session_id", sessionId).eq("declared_turn", turnNumber);

  for (const w of (wars || [])) {
    memoryEntries.push({
      session_id: sessionId, faction_a: w.declaring_player, faction_b: w.target_player,
      memory_type: "war", detail: `${w.declaring_player} vyhlásil válku ${w.target_player}`,
      turn_number: turnNumber, importance: 3,
      decay_rate: 0.02,
    });
  }

  // ── 4. Diplomacy messages with action tags ──
  // Cursor-based: only messages not yet projected to memory (processed_for_memory_turn IS NULL)
  // Per-room limit (20) + extended tag dictionary; návrhy nemají memory dopad (jen [PŘIJATO]/[ODMÍTNUTO] ano)
  const { data: rooms } = await supabase.from("diplomacy_rooms")
    .select("id, participant_a, participant_b")
    .eq("session_id", sessionId);

  const processedMsgIds: string[] = [];
  if (rooms?.length) {
    for (const room of rooms) {
      const { data: msgs } = await supabase.from("diplomacy_messages")
        .select("id, sender, message_text, action_tag")
        .eq("room_id", room.id)
        .is("processed_for_memory_turn", null)
        .order("created_at", { ascending: true })
        .limit(20);

      for (const msg of (msgs || [])) {
        processedMsgIds.push(msg.id);
        const otherParty = room.participant_a === msg.sender ? room.participant_b : room.participant_a;
        const text: string = msg.message_text || "";
        // Prefer explicit action_tag column; fallback parse [TAG] in text
        const tag: string = (msg.action_tag || (text.match(/^\s*\[([A-ZÁ-Ž _]+)\]/)?.[1] || "")).toUpperCase().trim();
        if (!tag) continue;

        const push = (memory_type: string, importance: number, decay_rate: number, prefix: string) => {
          memoryEntries.push({
            session_id: sessionId, faction_a: msg.sender, faction_b: otherParty,
            memory_type, detail: `${prefix}: ${text.substring(0, 200)}`,
            turn_number: turnNumber, importance, decay_rate,
          });
        };

        switch (tag) {
          case "ULTIMÁTUM":
          case "ULTIMATUM":
            push("threat", 3, 0.03, "Ultimátum"); break;
          case "VAROVÁNÍ":
          case "WARNING":
            push("threat", 2, 0.04, "Varování"); break;
          case "ODSOUZENÍ":
          case "CONDEMN":
            push("refused_help", 2, 0.04, "Odsouzení"); break;
          case "PŘIJATO":
          case "ACCEPT":
            push("cooperation", 3, 0.03, "Přijetí dohody"); break;
          case "ODMÍTNUTO":
          case "REJECT":
            push("refused_help", 2, 0.04, "Odmítnutí dohody"); break;
          case "KONDOLENCE":
          case "PODPORA":
          case "SUPPORT":
            push("aid", 1, 0.05, "Vyjádření podpory"); break;
          case "MÍR":
          case "PEACE":
            push("peace", 3, 0.02, "Nabídka míru"); break;
          // Pure proposals — log only, no memory impact (anti-spam)
          case "OBCHODNÍ DOHODA":
          case "OBRANNÝ PAKT":
          case "ALIANCE":
          case "NÁVRH":
          default:
            break;
        }
      }
    }
  }

  // Processed-message IDs are returned to the caller, which marks them with the
  // real client after the atomic phase commits (diplomacy_messages is not a
  // fiscal table and must not go through the buffered writer).

  // Deduplicate by faction_a + faction_b + memory_type (keep highest importance)
  const dedupMap = new Map<string, any>();
  for (const m of memoryEntries) {
    const key = `${m.faction_a}|${m.faction_b}|${m.memory_type}|${m.turn_number}`;
    const existing = dedupMap.get(key);
    if (!existing || m.importance > existing.importance) {
      dedupMap.set(key, m);
    }
  }

  const finalEntries = Array.from(dedupMap.values());
  if (finalEntries.length > 0) {
    await supabase.from("diplomatic_memory").insert(finalEntries);
  }
  return processedMsgIds;
}

/**
 * Sync ai_factions.disposition from diplomatic_relations for backwards compatibility.
 */
async function syncDispositionFromRelations(supabase: any, sessionId: string) {
  const { data: aiFactions } = await supabase.from("ai_factions")
    .select("id, faction_name, disposition")
    .eq("session_id", sessionId).eq("is_active", true);

  if (!aiFactions?.length) return;

  const { data: relations } = await supabase.from("diplomatic_relations")
    .select("faction_a, faction_b, overall_disposition")
    .eq("session_id", sessionId);

  for (const ai of aiFactions) {
    const newDisp: Record<string, number> = { ...(ai.disposition as Record<string, number> || {}) };

    for (const rel of (relations || [])) {
      if (rel.faction_a === ai.faction_name) {
        newDisp[rel.faction_b] = rel.overall_disposition;
      } else if (rel.faction_b === ai.faction_name) {
        newDisp[rel.faction_a] = rel.overall_disposition;
      }
    }

    await supabase.from("ai_factions").update({ disposition: newDisp }).eq("id", ai.id);
  }
}
