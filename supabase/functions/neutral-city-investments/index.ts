/**
 * Real neutral investments, executed AFTER a successful completed game turn.
 * No AI credits, no direct money/stock/parcel updates. All physical state and reserve
 * debits go through command-dispatch's existing validated service-authorized commands.
 * The planner only emits intentions; this executor executes at most two per closed turn.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isTrustedInternalRequest } from "../_shared/internalActor.ts";
import { planNeutralVillage } from "../_shared/neutralVillagePlanner.ts";
import { allocateNeutralInvestmentSlots, rankNeutralInvestmentPlans } from "../_shared/neutralInvestmentPriority.ts";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const reply = (o: unknown, status=200) =>
  new Response(JSON.stringify(o),{status,headers:{...headers,"Content-Type":"application/json"}});

function number(v:unknown) { const n=Number(v);return Number.isFinite(n)?Math.max(0,n):0; }
function sufficient(realm:{gold_reserve:unknown;production_reserve:unknown},
  quote:{quote_gold:unknown;quote_production:unknown}) {
  return number(realm.gold_reserve)>=number(quote.quote_gold)+10
    && number(realm.production_reserve)>=number(quote.quote_production)+5;
}
interface NeutralPlan {
  session_id:string;turn_number:number;city_id:string;owner_player:string;
  action:string;template_id:string;parcel_id:string;requires_claim:boolean;
  quote_gold:number;quote_production:number;status:string;
  command_id_claim:string|null;command_id_build:string|null;
  reason?:{chosen_template?:string}|null;
}
Deno.serve(async (req:Request)=>{
  if(req.method==="OPTIONS")return new Response(null,{headers});
  if(req.method!=="POST")return reply({ok:false,error:"POST required"},405);
  if(!isTrustedInternalRequest(req))return reply({ok:false,error:"service role required"},403);
  const {sessionId,closedTurn}=await req.json().catch(()=>({}));
  if(typeof sessionId!=="string"||!Number.isInteger(closedTurn)||closedTurn<1)
    return reply({ok:false,error:"sessionId and closedTurn required"},400);

  const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:session,error:sessionError}=await db.from("game_sessions")
    .select("current_turn,resolving_turn").eq("id",sessionId).maybeSingle();
  if(sessionError||!session)return reply({ok:false,error:"Session not found"},404);
  if(session.resolving_turn!==null||session.current_turn!==closedTurn+1)
    return reply({ok:false,error:"Neutral investments only after a closed turn"},409);

  const {data:plans,error:plansError}=await db.from("neutral_city_investment_plans").select("*")
    .eq("session_id",sessionId).eq("turn_number",closedTurn)
    .in("status",["ready","saving"]).order("city_id").limit(100);
  if(plansError) return reply({ok:false,error:plansError.message},500);
  const results:Array<{cityId:string;owner:string;status:string;reason?:string}>=[];
  let actions=0;
  // Prioritize only shortages belonging to an ACTUALLY committed economic turn.
  // Reading any uncommitted basket rows would make an interrupted calculation
  // affect real construction decisions. Never use the current provisional turn.
  const {data:ledger,error:ledgerError}=await db.from("economy_turn_ledgers")
    .select("turn_number").eq("session_id",sessionId).eq("committed",true)
    .lte("turn_number",closedTurn).order("turn_number",{ascending:false})
    .limit(1).maybeSingle();
  let needs: Array<{
    city_id:string;turn_number:number;basket_key:string;
    local_demand:number|string|null;unmet_demand:number|string|null;
  }> = [];
  if(!ledgerError && ledger) {
    const {data:observed,error:observedError}=await db.from("city_market_baskets")
      .select("city_id,turn_number,basket_key,local_demand,unmet_demand")
      .eq("session_id",sessionId).eq("turn_number",ledger.turn_number)
      .in("basket_key",["drinking_water","staple_food","fuel"])
      .limit(10000);
    if(!observedError)needs=observed||[];
  }
  // Missing committed evidence => fair rotation, NEVER a fabricated deficit.
  const rotating=rankNeutralInvestmentPlans(
    (plans||[]) as NeutralPlan[], needs, closedTurn
  );
  // One shared strategy allocation for construction and territorial expansion.
  // Check existing proposals only: neither selection nor ranking creates resources.
  const {data:plannedExpansion,error:plannedExpansionError}=await db
    .from("neutral_city_expansion_plans").select("city_id")
    .eq("session_id",sessionId).eq("turn_number",closedTurn)
    .eq("status","ready").limit(1);
  const allocation=allocateNeutralInvestmentSlots(
    rotating, needs, closedTurn,
    !plannedExpansionError && (plannedExpansion?.length||0)>0,
  );
  const buildingLimit=allocation.buildingLimit;
  // Slot 2 is the only expansion slot. Unused slots may fund villages.
  // Reserve before locking a plan: losing workers must not strand plans in "executing".
  // A refused or interrupted attempt still consumes its slot (a survey may have been paid).
  async function reserve(kind:"building"|"expansion"|"village", key:string) {
    const slots=kind==="expansion"?[2]:kind==="building"&&buildingLimit===1?[1]:[1,2];
    for(const slot of slots) {
      const {error}=await db.from("neutral_investment_slots").insert({
        session_id:sessionId,closed_turn:closedTurn,slot,kind,action_key:key
      });
      if(!error)return true;
      if(error.code!=="23505")throw new Error("Cannot reserve neutral investment: "+error.message);
    }
    return false;
  }
  for(const p of rotating) {
    if(actions>=buildingLimit)break;
    // Re-check owner, city, template and cash NOW. The plan quote is only informational;
    // command-dispatch makes the authoritative cost and permission decision.
    const [cityResult,realmResult,buildingResult,parcelResult] = await Promise.all([
      db.from("cities").select("id,name,owner_player,status,grid_x,grid_y").eq("id",p.city_id)
        .eq("session_id",sessionId).maybeSingle(),
      db.from("realm_resources").select("gold_reserve,production_reserve")
        .eq("session_id",sessionId).eq("player_name",p.owner_player).maybeSingle(),
      db.from("city_buildings").select("id,status,template_id")
        .eq("session_id",sessionId).eq("city_id",p.city_id).eq("template_id",p.template_id),
      db.from("tile_parcels").select("id,grid_x,grid_y,parcel_index,status,owner_player,city_id")
        .eq("id",p.parcel_id).eq("session_id",sessionId).maybeSingle(),
    ]);
    const city=cityResult.data,realm=realmResult.data,parcel=parcelResult.data;
    if(cityResult.error||realmResult.error||buildingResult.error||parcelResult.error){
      results.push({cityId:p.city_id,owner:p.owner_player,status:"read_failed"});continue;
    }
    if(!city||!city.owner_player.startsWith("Neutral:")||city.owner_player!==p.owner_player||
       city.status!=="ok"||!["build_well","build_structure"].includes(p.action)||!realm||!parcel) {
      results.push({cityId:p.city_id,owner:p.owner_player,status:"invalid_plan"});continue;
    }
    if((buildingResult.data||[]).some(b=>["building","completed"].includes(b.status))){
      await db.from("neutral_city_investment_plans").update({status:"completed",updated_at:new Date().toISOString()})
        .eq("session_id",sessionId).eq("turn_number",closedTurn).eq("city_id",p.city_id).eq("action",p.action);
      results.push({cityId:p.city_id,owner:p.owner_player,status:"already_built"});continue;
    }
    if(!sufficient(realm,p)){results.push({cityId:p.city_id,owner:p.owner_player,status:"saving"});continue;}

    // Compare-and-swap prevents duplicate execution if a retry/parallel worker sees the same plan.
    if(!await reserve("building",p.city_id+"|"+p.action))continue;
    const {data:locked,error:lockError}=await db.from("neutral_city_investment_plans")
      .update({status:"executing",updated_at:new Date().toISOString()})
      .eq("session_id",sessionId).eq("turn_number",closedTurn).eq("city_id",p.city_id)
      .eq("action",p.action).in("status",["ready","saving"]).select("city_id");
    if(lockError||!locked?.length)continue;
    actions++;
    const actor={name:p.owner_player,type:"ai_faction"};
    let why="";
    try {
      if(parcel.status==="wild"){
        if(!p.requires_claim||parcel.city_id||parcel.owner_player) throw Error("Cannot claim foreign parcel");
        const {data,error}=await db.functions.invoke("command-dispatch",{body:{
          sessionId,turnNumber:closedTurn+1,actor,commandType:"CLAIM_TILE_PARCEL",
          commandPayload:{cityId:p.city_id,gridX:parcel.grid_x,gridY:parcel.grid_y,parcelIndex:parcel.parcel_index},
          commandId:p.command_id_claim,
        }});
        if(error||data?.ok!==true)throw Error("CLAIM_TILE_PARCEL: "+(error?.message||data?.error||"refused"));
      } else if(parcel.city_id!==p.city_id||parcel.owner_player!==p.owner_player){
        throw Error("Parcel no longer owned by plan city");
      }

      const {data,error}=await db.functions.invoke("command-dispatch",{body:{
        sessionId,turnNumber:closedTurn+1,actor,commandType:"BUILD_BUILDING",
        commandPayload:{cityId:p.city_id,cityName:city.name,templateId:p.template_id,parcelId:p.parcel_id},
        commandId:p.command_id_build,
      }});
      if(error||data?.ok!==true)throw Error("BUILD_BUILDING: "+(error?.message||data?.error||"refused"));
      await db.from("neutral_city_investment_plans")
        .update({status:"completed",updated_at:new Date().toISOString(),
          reason:{...((p as any).reason||{}),execution:"validated_command_dispatch",actual_gold_paid_via_command:true}})
        .eq("session_id",sessionId).eq("turn_number",closedTurn).eq("city_id",p.city_id).eq("action",p.action);
      results.push({cityId:p.city_id,owner:p.owner_player,status:"building_started"});
    } catch(e) {
      why=e instanceof Error?e.message:String(e);
      await db.from("neutral_city_investment_plans")
        .update({status:"refused",updated_at:new Date().toISOString(),
          reason:{...((p as any).reason||{}),execution_error:why,
            claim_may_remain_owned:true}})
        .eq("session_id",sessionId).eq("turn_number",closedTurn).eq("city_id",p.city_id).eq("action",p.action);
      results.push({cityId:p.city_id,owner:p.owner_player,status:"refused",reason:why});
    }
  }

  // Territorial growth uses exactly the same paid survey + macro-claim commands as the
  // human player, after the municipal investments and within the common 2-action cap.
  // No direct UPDATE of province_hexes and no inferred hidden ore rewards.
  if(actions<2 && allocation.expansionLimit>0) {
    const {data:expansions,error:expError}=await db.from("neutral_city_expansion_plans")
      .select("*").eq("session_id",sessionId).eq("turn_number",closedTurn)
.in("status",["ready","saving"]).order("city_id").limit(20);
    if(expError)results.push({cityId:"",owner:"",status:"expansion_read_failed",reason:expError.message});
    else {
    const available=[...(expansions||[])].sort((a,b)=>a.city_id.localeCompare(b.city_id));
    const offset=available.length?closedTurn%available.length:0;
    let expansionsAttempted=0;
    for(const e of [...available.slice(offset),...available.slice(0,offset)]) {
      if(actions>=2||expansionsAttempted>=allocation.expansionLimit||closedTurn%3!==0)break;
      const [cityResult,realmResult,hexResult]=await Promise.all([
        db.from("cities").select("id,owner_player,status").eq("id",e.city_id)
          .eq("session_id",sessionId).maybeSingle(),
        db.from("realm_resources").select("gold_reserve").eq("session_id",sessionId)
          .eq("player_name",e.owner_player).maybeSingle(),
        db.from("province_hexes").select("owner_player,is_passable,biome_family,grid_x,grid_y")
          .eq("session_id",sessionId).eq("grid_x",e.grid_x).eq("grid_y",e.grid_y).maybeSingle(),
      ]);
      const city=cityResult.data,rr=realmResult.data,hex=hexResult.data;
      if(cityResult.error||realmResult.error||hexResult.error||!city||!rr||!hex||
          !city.owner_player.startsWith("Neutral:")||city.owner_player!==e.owner_player||
          city.status!=="ok"||hex.owner_player!==null||!hex.is_passable||
          /sea|ocean|lake|water/.test(hex.biome_family||""))continue;
      if(number(rr.gold_reserve)<number(e.quote_gold)+40)continue;
      if(!await reserve("expansion",e.city_id))break;
      expansionsAttempted++;
      const {data:locked,error:lockError}=await db.from("neutral_city_expansion_plans")
        .update({status:"executing"})
        .eq("session_id",sessionId).eq("turn_number",closedTurn).eq("city_id",e.city_id)
        .in("status",["ready","saving"]).select("city_id");
      if(lockError||!locked?.length)continue;
      actions++;
      try {
        const actor={name:e.owner_player,type:"ai_faction"};
        const {data:survey, error:surveyErr}=await db.functions.invoke("command-dispatch",{body:{
          sessionId,turnNumber:closedTurn+1,actor,commandType:"SURVEY_MACRO",
          commandPayload:{gridX:e.grid_x,gridY:e.grid_y,level:1},commandId:e.command_id_survey
        }});
        if(surveyErr||survey?.ok!==true)throw Error("SURVEY_MACRO: "+(surveyErr?.message||survey?.error||"refused"));
        const {data:claim,error:claimErr}=await db.functions.invoke("command-dispatch",{body:{
          sessionId,turnNumber:closedTurn+1,actor,commandType:"CLAIM_MACRO_TILE",
          commandPayload:{gridX:e.grid_x,gridY:e.grid_y},commandId:e.command_id_claim
        }});
        if(claimErr||claim?.ok!==true)throw Error("CLAIM_MACRO_TILE: "+(claimErr?.message||claim?.error||"refused"));
        await db.from("neutral_city_expansion_plans").update({status:"completed",
          reason:{...e.reason,execution:"paid_canonical_survey_then_macro_claim"}})
          .eq("session_id",sessionId).eq("turn_number",closedTurn).eq("city_id",e.city_id);
        results.push({cityId:e.city_id,owner:e.owner_player,status:"territory_claimed"});
      }catch(ex){
        const why=ex instanceof Error?ex.message:String(ex);
        await db.from("neutral_city_expansion_plans").update({status:"refused",
          reason:{...e.reason,execution_error:why,survey_may_be_paid:true}})
          .eq("session_id",sessionId).eq("turn_number",closedTurn).eq("city_id",e.city_id);
        results.push({cityId:e.city_id,owner:e.owner_player,status:"expansion_refused",reason:why});
      }
    }
    }
  }
  // Villages: same 2-action cap, deterministic order, executed only through the player's own
  // CREATE/UPGRADE_RURAL_SETTLEMENT commands (SQL RPC prices, ownership, idempotent command_id).
  if(actions<2) {
    const [citiesRes,villagesRes,upgradesRes,roadsRes]=await Promise.all([
      db.from("cities").select("id,name,owner_player,status,grid_x,grid_y").eq("session_id",sessionId).like("owner_player","Neutral:%").eq("status","ok").order("id"),
      (db.from as any)("rural_settlements").select("id,city_id,owner_player,grid_x,grid_y,level,founded_turn").eq("session_id",sessionId),
      (db.from as any)("rural_settlement_upgrades").select("settlement_id,turn_number").eq("session_id",sessionId),
      db.from("road_segments").select("from_x,from_y,to_x,to_y,status,owner_player").eq("session_id",sessionId),
    ]);
    if(citiesRes.error||villagesRes.error||upgradesRes.error||roadsRes.error) results.push({cityId:"",owner:"",status:"village_read_failed"});
    else {
      const list=citiesRes.data||[];const offset=list.length?closedTurn%list.length:0;
      const lastUpgradeTurn:Record<string,number>={};
      for(const u of (upgradesRes.data||[]) as any[]) lastUpgradeTurn[u.settlement_id]=Math.max(lastUpgradeTurn[u.settlement_id]??0,Number(u.turn_number)||0);
      for(const city of [...list.slice(offset),...list.slice(0,offset)]) {
        if(actions>=2)break;
        const [realmRes,parcelRes]=await Promise.all([
          db.from("realm_resources").select("gold_reserve").eq("session_id",sessionId).eq("player_name",city.owner_player).maybeSingle(),
          db.from("tile_parcels").select("id,grid_x,grid_y,parcel_index,city_id,owner_player,claim_kind").eq("session_id",sessionId).eq("city_id",city.id).eq("claim_kind","worked"),
        ]);
        if(realmRes.error||parcelRes.error||!realmRes.data)continue;
        const plan=planNeutralVillage({sessionId,closedTurn,city:city as any,gold:number(realmRes.data.gold_reserve),
          parcels:(parcelRes.data||[]) as any,villages:(villagesRes.data||[]) as any,roads:(roadsRes.data||[]) as any,lastUpgradeTurn});
        if(!plan)continue;
        if(!await reserve("village",plan.commandId))continue;
        actions++;
        const actor={name:city.owner_player,type:"ai_faction"};
        const body=plan.kind==="create"
          ?{sessionId,turnNumber:closedTurn+1,actor,commandType:"CREATE_RURAL_SETTLEMENT",commandPayload:{parcelId:plan.parcelId,name:plan.name},commandId:plan.commandId}
          :{sessionId,turnNumber:closedTurn+1,actor,commandType:"UPGRADE_RURAL_SETTLEMENT",commandPayload:{settlementId:plan.settlementId,targetLevel:plan.targetLevel},commandId:plan.commandId};
        const {data,error}=await db.functions.invoke("command-dispatch",{body});
        results.push({cityId:city.id,owner:city.owner_player,
          status:error||data?.ok===false||data?.error?"village_refused":plan.kind==="create"?"village_founded":"village_upgraded",
          reason:error?.message||data?.error||undefined});
      }
    }
  }
  return reply({ok:true,closedTurn,attempted:actions,results,allocation,
    fiscalWriter:"command-dispatch",modelCalls:0});
});
