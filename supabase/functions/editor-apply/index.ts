// editor-apply: preview and atomic save for the admin map editor.
// Admin JWT only. The client sends typed operations (never tables or SQL); this function loads the
// world, plans every row with the shared game rules and writes the whole batch through ONE SQL
// transaction (`apply_editor_batch`: session lock, turn guard, idempotent request id, audit).
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { AuthError, bearer, isAdminUser } from "../_shared/sessionAuth.ts";
import { parseEditorRequest, type EditorOp } from "../_shared/mapEditorOps.ts";
import { generateTileParcels, TILE_PARCEL_COUNT } from "../_shared/tileParcels.ts";
import { parseRoadPath, roadTileBounds } from "../_shared/roadPlan.ts";
import { parcelKey, planEditorBatch, type EditorWorld, type ParcelRow } from "./plan.ts";
import { syncRealmMilitaryLedger } from "../_shared/manpower.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function fetchAll(build: (from: number, to: number) => any): Promise<any[]> {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(from, from + 999);
    if (error) throw error;
    out.push(...(data || []));
    if ((data || []).length < 1000) return out;
  }
}
const TILE_COLS = "grid_x, grid_y, biome_family, mean_height, has_river, river_direction, coastal, is_passable, owner_player, resource_deposits";
const asTerrain = (row: any) => ({ biome_family: row.biome_family, elevation: row.mean_height, has_river: row.has_river,
  river_direction: row.river_direction, is_coastal: row.coastal, is_passable: row.is_passable });

async function loadWorld(db: any, sessionId: string, operations: EditorOp[]): Promise<EditorWorld> {
  const cells = new Map<string, { x: number; y: number; paint: boolean }>();
  const want = new Set<string>(); // tiles needed for rules
  const cityIds = new Set<string>(); const templateIds = new Set<string>(); const armyCells = new Set<string>();
  for (const op of operations) {
    if (op.kind === "place_army") { want.add(`${op.gridX},${op.gridY}`); armyCells.add(`${op.gridX},${op.gridY}`); continue; }
    if (op.kind === "build_road") {
      const road = parseRoadPath({ subPathCells: op.subPath, level: op.level });
      if (!("error" in road)) {
        const b = roadTileBounds(road.path);
        if ((b.maxX - b.minX + 1) * (b.maxY - b.minY + 1) <= 20000) for (let x = b.minX; x <= b.maxX; x += 1) for (let y = b.minY; y <= b.maxY; y += 1) want.add(`${x},${y}`);
      }
      continue;
    }
    const key = `${op.gridX},${op.gridY}`;
    const prev = cells.get(key);
    cells.set(key, { x: op.gridX, y: op.gridY, paint: (prev?.paint ?? false) || op.kind === "paint_micro" });
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) want.add(`${op.gridX + dx},${op.gridY + dy}`);
    if (op.kind === "place_building") { cityIds.add(op.cityId); templateIds.add(op.templateId); }
  }

  const [cityRes, templateRes, playerRes] = await Promise.all([
    cityIds.size ? db.from("cities").select("id, name, owner_player, settlement_level, grid_x, grid_y, province_q, province_r, updated_at").eq("session_id", sessionId).in("id", [...cityIds]).order("id") : { data: [], error: null },
    templateIds.size ? db.from("building_templates").select("*").in("id", [...templateIds]).order("id") : { data: [], error: null },
    db.from("game_players").select("player_name").eq("session_id", sessionId).order("player_name"),
  ]);
  for (const r of [cityRes, templateRes, playerRes]) if (r.error) throw r.error;
  // Owners an object may be added for: human seats, AI factions and neutral city owners.
  const [factionRes, ownerCityRes] = await Promise.all([
    db.from("ai_factions").select("faction_name").eq("session_id", sessionId).order("faction_name"),
    fetchAll((from, to) => db.from("cities").select("id, owner_player").eq("session_id", sessionId).order("id").range(from, to)).then(data => ({ data, error: null })),
  ]);
  if (factionRes.error) throw factionRes.error;
  const owners = new Set<string>([...(playerRes.data || []).map((p: any) => String(p.player_name)),
    ...(factionRes.data || []).map((f: any) => String(f.faction_name)),
    ...(ownerCityRes.data || []).map((c: any) => c.owner_player).filter(Boolean).map(String)]);
  const armies = armyCells.size
    ? (await fetchAll((from, to) => db.from("military_stacks").select("id, name, player_name, soldiers, grid_x, grid_y, hex_q, hex_r, parcel_index")
        .eq("session_id", sessionId).eq("is_active", true).eq("is_deployed", true).order("id").range(from, to)))
        .map((a: any) => ({ id: a.id, name: a.name, player_name: a.player_name, soldiers: Number(a.soldiers) || 0, grid_x: a.grid_x ?? a.hex_q, grid_y: a.grid_y ?? a.hex_r, parcel_index: a.parcel_index }))
        .filter((a: any) => armyCells.has(`${a.grid_x},${a.grid_y}`))
    : [];
  for (const c of cityRes.data || []) want.add(`${c.grid_x ?? c.province_q},${c.grid_y ?? c.province_r}`);

  // Tiles by bounding box of everything the rules read (paged; never a silent 1000-row cut).
  const coords = [...want].map(k => k.split(",").map(Number));
  let tiles: any[] = [];
  if (coords.length) {
    const xs = coords.map(c => c[0]), ys = coords.map(c => c[1]);
    tiles = await fetchAll((from, to) => db.from("province_hexes").select(TILE_COLS).eq("session_id", sessionId)
      .gte("grid_x", Math.min(...xs)).lte("grid_x", Math.max(...xs)).gte("grid_y", Math.min(...ys)).lte("grid_y", Math.max(...ys))
      .order("grid_x").order("grid_y").range(from, to));
  }
  const tileAt = new Map<string, any>(tiles.map(t => [`${t.grid_x},${t.grid_y}`, t]));

  const parcels = new Map<string, ParcelRow>();
  for (const cell of cells.values()) {
    if (!tileAt.has(`${cell.x},${cell.y}`)) continue; // outside the map: operations on it fail in the planner
    const read = () => db.from("tile_parcels")
      .select("id, grid_x, grid_y, parcel_index, sub_biome, elevation, buildable, build_cost_multiplier, capacity_slots, status, city_id, owner_player, claim_kind, updated_at")
      .eq("session_id", sessionId).eq("grid_x", cell.x).eq("grid_y", cell.y).order("parcel_index");
    let { data: stored, error } = await read();
    if (error) throw error;
    for (const row of stored || []) parcels.set(parcelKey(row.grid_x, row.grid_y, row.parcel_index), row as ParcelRow);
    if ((stored || []).length < TILE_PARCEL_COUNT) {
      const tile = tileAt.get(`${cell.x},${cell.y}`);
      const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dy]) => {
        const n = tileAt.get(`${cell.x + dx},${cell.y + dy}`);
        return n ? [{ dx, dy, terrain: asTerrain(n) }] : [];
      });
      for (const spec of generateTileParcels(sessionId, cell.x, cell.y, asTerrain(tile), neighbours)) {
        const key = parcelKey(cell.x, cell.y, spec.parcelIndex);
        if (!parcels.has(key)) parcels.set(key, { id: null, grid_x: cell.x, grid_y: cell.y, parcel_index: spec.parcelIndex, sub_biome: spec.subBiome,
          elevation: spec.elevation, buildable: spec.buildable, build_cost_multiplier: spec.buildCostMultiplier, capacity_slots: spec.capacitySlots, status: spec.buildable ? "wild" : "blocked" });
      }
    }
  }

  const parcelIds = [...parcels.values()].map(p => p.id).filter(Boolean) as string[];
  const usedSlots = new Map<string, number>();
  for (let i = 0; i < parcelIds.length; i += 200) {
    const { data, error } = await db.from("tile_parcel_contents").select("parcel_id, slots_used").in("parcel_id", parcelIds.slice(i, i + 200)).order("id");
    if (error) throw error;
    for (const row of data || []) usedSlots.set(row.parcel_id, (usedSlots.get(row.parcel_id) || 0) + Number(row.slots_used || 0));
  }
  const cityBuildings = new Map<string, any[]>();
  if (cityIds.size) {
    const rows = await fetchAll((from, to) => db.from("city_buildings").select("id, city_id, name, template_id, status").in("city_id", [...cityIds]).order("id").range(from, to));
    for (const row of rows) cityBuildings.set(row.city_id, [...(cityBuildings.get(row.city_id) || []), row]);
  }
  const roadSegments = operations.some(op => op.kind === "build_road")
    ? await fetchAll((from, to) => db.from("road_segments").select("id, from_x, from_y, to_x, to_y, level, status").eq("session_id", sessionId).order("id").range(from, to))
    : [];
  return {
    parcels, usedSlots, tiles, roadSegments, cityBuildings,
    cities: new Map((cityRes.data || []).map((c: any) => [c.id, c])),
    templates: new Map((templateRes.data || []).map((t: any) => [t.id, t])),
    players: owners, armies,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const token = bearer(req);
    if (!token) throw new AuthError("Authentication required", 401);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: u, error: uErr } = await db.auth.getUser(token);
    if (uErr || !u?.user) throw new AuthError("Invalid or expired session", 401);
    if (!(await isAdminUser(db, u.user.id))) throw new AuthError("Admin role required", 403);

    const parsed = parseEditorRequest(await req.json().catch(() => null));
    if ("error" in parsed) return json({ ok: false, error: parsed.error }, 400);
    const { sessionId, expectedTurn, requestId, mode, operations, stateToken } = parsed;

    const { data: session, error: sErr } = await db.from("game_sessions").select("id, current_turn, resolving_turn").eq("id", sessionId).maybeSingle();
    if (sErr) throw sErr;
    if (!session) return json({ ok: false, error: "Hra neexistuje" }, 404);
    if (mode === "apply") {
      const { data: done } = await db.from("editor_batches").select("result").eq("session_id", sessionId).eq("request_id", requestId).maybeSingle();
      if (done) return json({ ok: true, mode, turn: session.current_turn, changes: [], issues: [], result: { ...(done.result as object), idempotent: true } });
    }
    if (session.resolving_turn != null) return json({ ok: false, conflict: true, error: "Právě se zpracovává tah — návrh zůstává, ulož ho po dokončení tahu." }, 409);
    if (session.current_turn !== expectedTurn) return json({ ok: false, conflict: true, error: `Hra mezitím postoupila do tahu ${session.current_turn}. Návrh zůstává; ověř ho znovu.` }, 409);

    const world = await loadWorld(db, sessionId, operations);
    const { plan, changes, issues } = planEditorBatch(sessionId, operations, world);
    // Fingerprint the exact rows/rules the preview read. Apply refuses a different snapshot.
    const snapshot = {
      parcels: [...world.parcels.values()].filter(p => p.id), slots: [...world.parcels.values()].filter(p => p.id).map(p => [p.id, world.usedSlots.get(p.id!) || 0]),
      cities: [...world.cities.values()], templates: [...world.templates.values()], buildings: [...world.cityBuildings.values()].flat(),
      tiles: world.tiles, roads: world.roadSegments, players: [...world.players].sort(), armies: world.armies || [],
    };
    const bytes = new TextEncoder().encode(JSON.stringify(snapshot));
    const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))).map(x => x.toString(16).padStart(2, "0")).join("");
    // Materialize all missing sub-parcels INSIDE the same SQL transaction, not while loading/previewing.
    (plan as any).seeds = [...world.parcels.values()].filter(p => !p.id).map(p => ({ ...p, parcel_x: p.parcel_index % 6, parcel_y: Math.floor(p.parcel_index / 6) }));
    (plan as any).guards = snapshot;
    if (mode === "preview") return json({ ok: issues.length === 0, mode, turn: session.current_turn, changes, issues, stateToken: fingerprint });
    if (issues.length) return json({ ok: false, conflict: issues.some(i => i.conflict), error: "Návrh obsahuje chyby — nic nebylo uloženo.", changes, issues }, issues.some(i => i.conflict) ? 409 : 422);

    if (stateToken !== fingerprint) return json({ ok: false, conflict: true, error: "Stav světa se od kontroly změnil — ověř návrh znovu. Nic nebylo uloženo." }, 409);
    const { data: result, error: applyErr } = await db.rpc("apply_editor_batch", {
      p_session: sessionId, p_user: u.user.id, p_request: requestId, p_expected_turn: expectedTurn, p_plan: plan });
    if (applyErr) {
      const conflict = /EDITOR_CONFLICT/.test(applyErr.message);
      await db.from("admin_audit_log").insert({ session_id: sessionId, user_id: u.user.id, table_name: "editor_batch", action: "apply",
        payload: { requestId, operations: operations.length }, ok: false, error: applyErr.message, rows_affected: 0 });
      return json({ ok: false, conflict, error: applyErr.message.replace(/^EDITOR_(CONFLICT|ERROR): /, "") + " Nic nebylo uloženo." }, conflict ? 409 : 400);
    }
    // HUD military fields (mobilized men, upkeep) are a projection of the stacks: refresh them for
    // owners that keep a realm ledger. Neutral cities without one simply have nothing to refresh.
    const militaryLedger: Record<string, string> = {};
    for (const owner of new Set(plan.armies.map(a => a.owner_player))) {
      try { await syncRealmMilitaryLedger(db, sessionId, owner); militaryLedger[owner] = "refreshed"; }
      catch (e) { militaryLedger[owner] = (e as Error).message === "Realm not found" ? "no_realm" : `pending: ${(e as Error).message}`; }
    }
    return json({ ok: true, mode, turn: session.current_turn, changes, issues: [], result, militaryLedger });
  } catch (e) {
    if (e instanceof AuthError) return json({ ok: false, error: e.message }, e.status);
    return json({ ok: false, error: (e as Error).message }, 500);
  }
});
