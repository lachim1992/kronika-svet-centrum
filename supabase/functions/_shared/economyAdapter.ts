import { specializeNeutralProduction } from './neutralProduction.ts';
import { merchantNetwork, merchantReceipts } from './merchants.ts';
import { priorCitySettlements } from './turnSettlement.ts';
import { villageStorageForCity } from './ruralSettlement.ts';
import { constructionPointsByMaterial } from './constructionMaterials.ts';
import { aggregateRuralPopulationByCity, ruralCatchments } from './ruralGameplay.ts';
import { catalogDirectUse } from './goodsFunction.ts';
import { depositKey } from './ruralSites.ts';
import { STARTER_RESERVE_GOODS } from './starterEconomy.ts';
import { suppressStarterLandExtraction } from './starterParcelPolicy.ts';
import { parcelProducers, parcelClosing, parcelWorkshops } from './parcelEconomy.ts';
import { resolveGoodsEconomy, produced, type Snapshot, type City, type Good, type Producer, type Edge } from './goodsEconomy.ts';
import { isGoodsCity, soldiersByGoodsCity, workforceLawModifiers } from './manpower.ts';
import { staffingCapacity } from './cityDistricts.ts';
import { ratedNodeCapacity } from './nodeCapacity.ts';
import { IDEOLOGIES, BASKET_TIER, ECONOMY, normalizeLabor, INDUSTRIAL_INPUTS, HOUSEHOLD_GOODS, GOOD_FINAL_USE, GOOD_HOUSEHOLD } from './economyConfig.ts';
import { buildManagementReport } from './management.ts';
import { BASKET_KEYS, basketSpec, needBand, alertPriority, shortageEffect, basketSeverity } from './demandModel.ts';
import {spurWalk,spurCapacity,nodeCatchmentRadius,cityCatchmentRadius,SPUR_COST_PER_TILE} from './roadCatchment.ts';
import { parseInputItem, consumedPerBatch, isFactor, isStaged } from './inputKinds.ts';
import { DISTINCTIVE_RECIPE_KEYS } from './productionCatalog.ts';
import { buildRouteGraph, shortestTree, tracePath, usablePath, routeFrictionClass } from './landedRoute.ts';
import { autoAllocationDetail, inventoryBackpressure, craftsmanship, expectedInputCost, PRODUCT_MARKET } from './productMarket.ts';

const nonnegative=(v:unknown)=>Math.max(0,Number(v)||0);
/** Baseline market/granary capability that any inhabited settlement has by its size alone. */
const settlementBaseline=(population:unknown)=>{const p=nonnegative(population);
  return p>=8000?3:p>=4000?2:p>=1500?1:p>0?0.5:0;};
/**
 * A Postgres statement timeout (57014) is a transient load symptom, not a broken economy: the same
 * read succeeds moments later. Retry it a couple of times with backoff, and keep failing closed on
 * every other error so a partial read can never masquerade as an empty economy.
 */
async function query<T>(label:string,run:()=>Promise<{data:T;error:any}>):Promise<T>{
  for(let attempt=1;;attempt++){
    const r=await run();
    if(!r.error)return r.data;
    if(attempt>=3||r.error.code!=='57014')throw Error(`${label}: ${r.error.message}`);
    console.warn(`[economy] ${label}: databáze nestíhala (${attempt}. pokus), opakuji`);
    await new Promise(resolve=>setTimeout(resolve,600*attempt));
  }
}
/** Fail closed: pagination and DB failures must never masquerade as an empty economy. */
async function rows(sb:any,table:string,session?:string){
  const out:any[]=[];
  // Tables without an id column page by their natural key (macro_deposits: one row per grid cell).
  const orderBy=table==='goods'?['key']:table==='production_recipes'?['recipe_key']:table==='node_production_orders'?['node_id']:table==='macro_deposits'?['grid_x','grid_y']:table==='food_specializations'?['site_parcel_id']:['id'];
  for(let start=0;;start+=1000){
    const page=await query<any[]>(table,()=>{let q=sb.from(table).select('*');for(const col of orderBy)q=q.order(col,{ascending:true});q=q.range(start,start+999);if(session)q=q.eq('session_id',session);return q;});
    out.push(...page);if(page.length<1000)return out;}
}
/**
 * LEGACY ROLE COMPATIBILITY lives in productionContract.ts (one shared normalizer). Saved
 * structures from before zero-input extraction became 'source' (wells, aqueducts, peat cuts)
 * declare only 'producer'; their whitelisted zero-input source recipes stay legal. Arbitrary
 * factories still cannot create goods from nothing — the recipe itself must be a zero-input source.
 */
export { normalizeStructureRoles, normalizeProductionContract, auditProductionContracts } from './productionContract.ts';
import { CROP_RECIPE, isMature } from './cropSpread.ts';
import { foodSiteRecipes, establishTurns, FOOD_BYPRODUCT_RECIPES } from './foodSpecialization.ts';
import { foodResourceByKey, foodResourceByHarvest } from './foodResources.ts';
import { certainMicroResources } from './microResources.ts';
import { normalizeStructureRoles, normalizeProductionContract } from './productionContract.ts';
const remap:Record<string,string>={basic_material:'metalwork',textile:'basic_clothing',ritual:'luxury_clothing',prestige:'luxury_clothing'};
const basket=(v:string)=>remap[v]||v;
/** Refresh report fiscal fields after the fiscal transaction, without rerunning production. */
export async function finalizeManagementReports(sb:any,session:string,turn:number){
  const ledger=await query<any>('economy_turn_ledgers',()=>sb.from('economy_turn_ledgers').select('result,committed').eq('session_id',session).eq('turn_number',turn).single());
  if(ledger?.committed)return; // A retry after commit must preserve the frozen management report.
  const result=ledger?.result;if(!result?.snapshot)throw new Error('Missing physical snapshot');
  // Only last turn's management section is needed for the trend columns, never the whole ledger.
  const previous=await query<any>('economy_turn_ledgers',()=>sb.from('economy_turn_ledgers')
    .select('management:committed_result->management').eq('session_id',session).eq('turn_number',turn-1).eq('committed',true).maybeSingle());
  const realms=await rows(sb,'realm_resources',session);
  const reports=Object.fromEntries(realms.map(realm=>[realm.player_name,buildManagementReport(result.snapshot,result,realm,(previous?.management??previous?.committed_result?.management)?.[realm.player_name])]));
  const saved=await sb.rpc('update_goods_management_reports',{p_session:session,p_turn:turn,p_reports:reports});
  if(saved.error)throw saved.error;
}
export async function computeCanonicalEconomy(sb:any,session:string,options:{parcelPreview?:any[];readOnly?:boolean;atomicPublish?:boolean;onStage?:(stage:string)=>void}={}){
  options.onStage?.('load');
  const names=['goods','production_recipes','cities','province_nodes','city_buildings','building_templates','city_districts','military_stacks','realm_resources','road_segments','province_hexes','node_production_orders','structure_production_orders','laws','war_declarations','node_projects','hex_population'];
  const loaded=await Promise.all(names.map(t=>rows(sb,t,['goods','production_recipes','building_templates'].includes(t)?undefined:session)));
  const db=Object.fromEntries(names.map((name,i)=>[name,loaded[i]]));
  const sess=await query<any>('game_sessions',()=>sb.from('game_sessions').select('current_turn,resolving_turn,parcel_economy_version').eq('id',session).single());
  const parcelMode=Number(sess.parcel_economy_version??0)>=1||!!options.parcelPreview;
  if(parcelMode)db.tile_parcels=options.parcelPreview??await rows(sb,'tile_parcels',session);
  const turn=sess.resolving_turn??sess.current_turn;
  /**
   * The committed ledger is a very large JSON document (flows, diagnostics, per-good balances of
   * every city). Only five of its sections are ever read here, so ask Postgres for those sections
   * instead of the whole document — the full read is what pushes this query into a statement timeout.
   */
  const previous=await query<any>('economy_turn_ledgers',()=>sb.from('economy_turn_ledgers')
    .select('prices:committed_result->prices,balances:committed_result->balances,cityAccounts:committed_result->cityAccounts,famous:committed_result->famous,management:committed_result->management,parcelEcology:committed_result->parcelEcology')
    .eq('session_id',session).lt('turn_number',turn).eq('committed',true).order('turn_number',{ascending:false}).limit(1).maybeSingle());
  // PostgREST returns the requested sections directly; a client that ignores column selection
  // returns the whole document, so accept both shapes.
  const prior=previous?.committed_result??previous??null;
  const current=await query<any>('economy_turn_ledgers',()=>sb.from('economy_turn_ledgers')
    .select('opening:result->opening').eq('session_id',session).eq('turn_number',turn).maybeSingle());
  options.onStage?.('assemble');
  const goods:Good[]=db.goods.map(g=>{
    const bk=basket(g.demand_basket);if(!basketSpec(bk))throw Error(`Unmapped basket for good ${g.key}: ${bk}`);
    const profile=g.friction_profile||{};
    const luxury=['luxury_clothing','feast'].includes(bk),stone=/stone|marble|brick/.test(g.key),food=bk==='staple_food'||bk==='feast';
    return {key:g.key,basket:bk,price:nonnegative(g.base_price_numeric),stage:g.production_stage,storable:g.storable,
      // Catalogue goods: goodsFunction decides direct basket purchase; DB may only restrict it.
      finalUse:catalogDirectUse(g.key,profile.final_use)??profile.final_use??GOOD_FINAL_USE[g.key]??!INDUSTRIAL_INPUTS.includes(g.key),
      household:profile.household??GOOD_HOUSEHOLD[g.key]??(HOUSEHOLD_GOODS[bk]||[]).includes(g.key),
      bulk:profile.bulk_factor??(stone?12:luxury?0.2:1),density:profile.value_density??(luxury?30:stone?0.1:3),
      perishability:profile.perishability??(food?0.01:0),storageLoss:profile.storage_loss??(food?0.03:0.001),
      storageCost:profile.storage_cost??0,substitutability:profile.substitutability??1,strategic:profile.strategic_priority??(bk==='military_supply'?1:0),
      prestige:profile.prestige_factor??(luxury?1:0),transshipment:profile.transshipment_penalty??0.1};
  });
  const goodMap=new Map(goods.map(g=>[g.key,g]));
  const role=(r:any)=>r.required_role==='producer'?(goodMap.get(r.output_good_key)?.stage==='raw'?'source':'processing'):r.required_role;
  // Persisted city capital stock (process-turn is its only writer); tolerate a missing table.
  const capitalRows=await sb.from('city_capital_stock').select('city_id,stock').eq('session_id',session);
  const capitalByCity=new Map<string,number>((capitalRows.error?[]:capitalRows.data||[]).map((r:any)=>[r.city_id,nonnegative(r.stock)]));
  const allocatedSoldiers = soldiersByGoodsCity(db.cities, db.military_stacks);
  const cities:City[]=db.cities.filter(isGoodsCity).map(c=>{
    const realm=db.realm_resources.find(r=>r.player_name===c.owner_player)||{};
    const lawModifiers=workforceLawModifiers(db.laws.filter(l=>l.player_name===c.owner_player));
    const buildings=db.city_buildings.filter(b=>b.city_id===c.id&&b.status==='completed');
    const effects=buildings.map(b=>({...db.building_templates.find(t=>t.id===b.template_id)?.effects,...b.effects}));
    return {id:c.id,name:c.name,owner:c.owner_player,cell:`${c.grid_x??c.province_q},${c.grid_y??c.province_r}`,province_id:c.province_id??null,population:nonnegative(c.population_total),
      activePopModifier:lawModifiers.active,maxMobModifier:lawModifiers.maxMobilization,
      classes:{peasants:nonnegative(c.population_peasants),burghers:nonnegative(c.population_burghers),clerics:nonnegative(c.population_clerics),warriors:nonnegative(c.population_warriors)},
      soldiers:allocatedSoldiers.get(c.id) ?? 0,stability:nonnegative(c.city_stability??50)/100,
      irrigation:nonnegative(c.irrigation_level),labor:normalizeLabor(c.labor_allocation||{}),
      // Every inhabited settlement keeps a baseline marketplace and granary even before dedicated
      // buildings exist; without it all surplus spoils and no trade can ever start.
      market:nonnegative(c.market_level)+settlementBaseline(c.population_total),
      storage:effects.reduce((s,e)=>s+nonnegative(e.storage_capacity??e.warehouse_level),0)+settlementBaseline(c.population_total),
      admin:nonnegative(c.temple_level),commercialBaseline:2*settlementBaseline(c.population_total),
      housingHeadroom:nonnegative(c.housing_capacity)>0?Math.max(0,Math.min(1,1-nonnegative(c.population_total)/nonnegative(c.housing_capacity))):0.5,
      capitalStock:capitalByCity.get(c.id)||0,
      // Construction demand exists only while something is actually being built.
      constructionProjects:db.city_buildings.filter(b=>b.city_id===c.id&&b.status!=='completed').length+
        db.city_districts.filter(d=>d.city_id===c.id&&d.status!=='completed').length+
        db.node_projects.filter(p=>!['completed','cancelled'].includes(p.status)&&
          db.province_nodes.some(n=>n.id===p.node_id&&n.city_id===c.id)).length,

      security:nonnegative(c.city_stability??50)/100,guild:Math.max(0,...db.province_nodes.filter(n=>n.city_id===c.id).map(n=>nonnegative(n.guild_level))),
      ideology:realm.trade_ideology||'customary_local',coastal:!!db.province_hexes.find(h=>(h.grid_x??h.q)===(c.grid_x??c.province_q)&&(h.grid_y??h.r)===(c.grid_y??c.province_r))?.coastal};
  });
  const cityMap=new Map(cities.map(c=>[c.id,c])),nodeMap=new Map(db.province_nodes.map(n=>[n.id,n]));
  const anchor=(node:any):City|undefined=>{const seen=new Set<string>();let current=node;
    while(current&&!seen.has(current.id)){seen.add(current.id);if(current.session_id!==session||current.controlled_by!==node.controlled_by)return;
      const city=cityMap.get(current.city_id);if(city)return city.owner===node.controlled_by?city:undefined;current=nodeMap.get(current.parent_node_id);}};
    const recipe=(r:any)=>({key:r.recipe_key,good:r.output_good_key,qty:nonnegative(r.output_quantity),
    inputs:(r.input_items||[]).map((i:any)=>parseInputItem(i,nonnegative)),
    labor:nonnegative(r.labor_cost),quality:nonnegative(r.quality_output_bonus),minQuality:nonnegative(r.min_quality_input)});
  const producers:Producer[]=[];
  /**
   * PRODUCTION ORDERS (nodes, buildings and districts share one interpretation):
   *  AUTO   — legal recipes weighted by basket necessity (1/tier); never a blind even split.
   *  PREFER — the chosen good/basket gets triple weight, the rest still runs.
   *  LOCK   — only the chosen good/basket runs, if it is legal for this structure.
   */
  /**
   * AUTO PROFITABILITY. Expected margin ratio of a recipe at the PREVIOUS COMMITTED local prices
   * (catalogue base price at bootstrap) — never this pass's prices, so there is no price↔allocation loop.
   */
  const priorPrice=new Map<string,number>((prior?.prices||[]).map((p:any)=>[`${p.city}::${p.good}`,nonnegative(p.local_price)]));
  const refPrice=(city:string,good:string)=>priorPrice.get(`${city}::${good}`)||nonnegative(goodMap.get(good)?.price);
  const marginRatio=(city:string,r:any,inputCost:(city:string,good:string)=>number=refPrice)=>{const out=nonnegative(r.output_quantity)*refPrice(city,r.output_good_key);
    const cost=(r.input_items||[]).reduce((s:number,i:any)=>s+consumedPerBatch(parseInputItem(i,nonnegative))*inputCost(city,i.key??i.good_key),0); // B factors: wear only
    return out>0?(out-cost)/out:-1;};
  /** AUTO structures are finalised after the route graph exists (expected LANDED input cost). */
  const autoGroups:{city:string;candidates:any[];weights:number[];ids:string[]}[]=[];
  const essential=(r:any)=>{const b=goodMap.get(r.output_good_key)?.basket||'',cls=basketSpec(b)?.class;
    return cls==='critical_need'||cls==='basic_need'||PRODUCT_MARKET.strategicOperationalBaskets.includes(b);};
  /** AUTO weights + flags; `norm` = max(Σweights, Σnecessity) so stopped/emergency capacity stays idle. */
  const autoWeights=(city:string,candidates:any[],weights:number[],order:any)=>{
    const margins=candidates.map(r=>marginRatio(city,r));
    const base=weights.reduce((s,w)=>s+w,0);
    // PREFER/LOCK keep their weights; AUTO is provisional here and finalised by finalizeAuto().
    return {weights,norm:base,flags:candidates.map(()=>null as string|null),margins,auto:!order||order.mode==='auto'};};
  const orderMode=(order:any)=>(order?.mode||'auto') as 'auto'|'prefer'|'lock';
  const orderWeight=(r:any,order:any)=>{
    const g=goodMap.get(r.output_good_key);
    const tier=BASKET_TIER[g?.basket||'']||1,auto=1/tier;
    if(!order||order.mode==='auto')return auto;
    const match=(order.target_good_key&&r.output_good_key===order.target_good_key)||
      (order.target_basket_key&&g?.basket===basket(order.target_basket_key));
    if(order.mode==='prefer')return match?auto*3:auto;
    return match?auto:0;
  };
/** Physical throughput and headcount multiplier of a structure level. */
  const levelScale=(level:unknown)=>{const scale=ECONOMY.levelCapacityScale;
    return scale[Math.min(scale.length,Math.max(1,Math.round(Number(level)||1)))-1];};
/**
   * ROUTE ACCESS. A settlement that touches the finished road network is connected, and every
   * structure and node anchored to it inherits that connection — a built road serves the whole
   * town, not only the hex it ends on. Unconnected anchors keep their own access factor.
   */
  const roadCells=new Set(db.road_segments.filter((r:any)=>r.status==='completed')
    .flatMap((r:any)=>[`${r.from_x},${r.from_y}`,`${r.to_x},${r.to_y}`]));
  const cityConnected=(city:City)=>roadCells.has(city.cell);
  for(const node of db.province_nodes){if(node.is_active===false)continue;const c=anchor(node);if(!c)continue;
    // A province/macro node is not free extraction land. In the parcel model a source node
    // needs an explicit owned parcel anchor; its old synthetic source capacity is retired.
    // Parcel extraction already represents that resource, so a source node never duplicates it.
    if(parcelMode&&node.production_role==='source')continue;
    const order=db.node_production_orders.find(o=>o.node_id===node.id);
    const eligible=db.production_recipes.filter(r=>role(r)===node.production_role&&(r.required_tags||[]).every((tag:string)=>(node.capability_tags||[]).includes(tag)));
    const aw=autoWeights(c.id,eligible,eligible.map(r=>orderWeight(r,order)),order),weights=aw.weights,total=aw.norm;
    if(!(weights.reduce((s,n)=>s+n,0)>0))continue;
    // Nodes employ the same canonical crew as any other producing structure (Lv1 100 → doubling).
    const capacity=ratedNodeCapacity(node);
    const jobs=capacity>0?ECONOMY.structureJobsBase*levelScale(node.node_level??node.level):undefined;
    const logistics=cityConnected(c)?1:nonnegative(node.route_access_factor??1);
    if(aw.auto)autoGroups.push({city:c.id,candidates:eligible,weights,ids:eligible.map(r=>`${node.id}:${r.recipe_key}`)});
    eligible.forEach((r,i)=>{if(weights[i]<=0)return;
      producers.push({id:`${node.id}:${r.recipe_key}`,city:c.id,node:node.id,cell:`${node.grid_x??node.hex_q},${node.grid_y??node.hex_r}`,channel:'node',capacity,
        recipe:recipe(r),allocation:weights[i]/total,staffing:1,jobs,logistics,mastery:1+nonnegative(node.guild_level)*ECONOMY.guildProductivity,
        craft:craftsmanship(node.node_level??node.level,node.capability_tags||[],nonnegative(node.guild_level)),order:orderMode(order),autoFlag:aw.flags[i],expectedMarginProxy:aw.margins[i],
        source:node.production_role==='source',distinctive:DISTINCTIVE_RECIPE_KEYS.has(r.recipe_key)});});
  }

  const recipeByKey=new Map(db.production_recipes.map((r:any)=>[r.recipe_key,r]));
  const workedIds=new Set((db.tile_parcels||[]).filter((p:any)=>p.claim_kind==='worked').map((p:any)=>p.id));
  // Farm fields: only fields still worked by the farm's own city count (one physical source, no double harvest).
  const farmFieldRows=parcelMode?await rows(sb,'farm_fields',session):[];
  const parcelById=new Map((db.tile_parcels||[]).map((p:any)=>[p.id,p]));
  const liveFields=farmFieldRows.filter((f:any)=>{const a:any=parcelById.get(f.farm_parcel_id),b:any=parcelById.get(f.field_parcel_id);return a&&b&&workedIds.has(b.id)&&a.city_id===b.city_id&&a.owner_player===b.owner_player;});
  const fieldCount=new Map<string,number>();for(const f of liveFields)fieldCount.set(f.farm_parcel_id,(fieldCount.get(f.farm_parcel_id)||0)+1);
  // Planted crops yield only after they mature (MATURE_TURNS); until then their recipe on that parcel runs at zero.
  const plantings=parcelMode?await rows(sb,'crop_plantings',session):[];
  const immature=new Set<string>(plantings.filter((c:any)=>!isMature(Number(c.planted_turn),turn)&&CROP_RECIPE[c.kind as keyof typeof CROP_RECIPE]).map((c:any)=>`${c.parcel_id}:${CROP_RECIPE[c.kind as keyof typeof CROP_RECIPE]}`));
  const fieldParcels=new Set<string>(liveFields.map((f:any)=>f.field_parcel_id));
  // Food specializations: one chosen crop/herd per site, run only if the site's template offers it; yield after establishment.
  const foodSpecs=parcelMode?await rows(sb,'food_specializations',session):[];
  const foodSpecByParcel=new Map<string,any>(foodSpecs.map((f:any)=>[f.site_parcel_id,f]));
  for(const f of foodSpecs as any[]){const r=foodResourceByKey.get(f.resource_key);if(r&&turn-Number(f.chosen_turn)<establishTurns(r))immature.add(`${f.site_parcel_id}:${r.harvest}`);}
  const ruralSites=db.city_buildings.filter((b:any)=>b.status==='completed'&&b.parcel_id&&workedIds.has(b.parcel_id)).map((b:any)=>{
    const t=db.building_templates.find((x:any)=>x.id===b.template_id);
    const base=(b.effects?.recipe_keys??t?.effects?.recipe_keys??[]).map(String);
    const specKeys=(b.effects?.specialization_recipe_keys??t?.effects?.specialization_recipe_keys??[]).map(String);
    const fs=foodSpecByParcel.get(b.parcel_id);
    const owner=cities.find(c=>c.id===b.city_id)?.owner||'';
    return {parcelId:b.parcel_id,recipeKeys:fs&&fs.owner_player===owner?foodSiteRecipes(base,specKeys,fs.resource_key):base,level:Number(b.current_level||1),fields:fieldCount.get(b.parcel_id)||0,
      owner:cities.find(c=>c.id===b.city_id)?.owner||''};});
  const ruralBuildingIds=new Set(db.city_buildings.filter((b:any)=>b.parcel_id&&workedIds.has(b.parcel_id)).map((b:any)=>b.id));
  const roadEdges=db.road_segments.filter((r:any)=>r.status==='completed').map((r:any)=>({from:`${r.from_x},${r.from_y}`,to:`${r.to_x},${r.to_y}`,owner:r.owner_player??null}));
  const surveys=parcelMode?await rows(sb,'macro_surveys',session):[];
  const confirmedDeposits=new Set<string>(surveys.filter((s:any)=>s.level>=2).flatMap((s:any)=>(s.findings||[]).map((f:any)=>depositKey(s.player_name,s.grid_x,s.grid_y,f.kind))));
  // TRUE finite reserves (service-only); only deposits someone has surveyed exist as rows.
  const macroTruth=parcelMode?await rows(sb,'macro_deposits',session):[];
  const microSurveys=parcelMode?await rows(sb,'micro_surveys',session):[];
  const reserves=new Map<string,{reserve:number;grade:number}>();
  for(const m of macroTruth as any[])for(const d of (m.deposits||[]))if(d.reserve!=null)reserves.set(`${m.grid_x},${m.grid_y}|${d.kind}`,{reserve:Number(d.reserve)||0,grade:Number(d.grade)||1});
  const surveyMap=new Map(microSurveys.map((m:any)=>[`${m.player_name}|${m.micro_x},${m.micro_y}`,new Set<string>((m.findings||[]).map((f:any)=>String(f.kind)))]));
  const microFindings=new Map<string,Set<string>>();
  for (const p of db.tile_parcels||[]) {
    if (!p.city_id || !p.owner_player || p.claim_kind!=='worked') continue;
    const macro=db.province_hexes.find((h:any)=>h.grid_x===p.grid_x&&h.grid_y===p.grid_y);
    const mx=p.grid_x*6+p.parcel_index%6,my=p.grid_y*6+Math.floor(p.parcel_index/6);
    microFindings.set(p.id,new Set([
      ...certainMicroResources(p.sub_biome,macro?.biome_family),
      ...(surveyMap.get(`${p.owner_player}|${mx},${my}`) || new Set<string>())
    ]));
  }
  // Persisted villages (rural_settlements). Missing table before its migration = no villages, i.e.
  // no bonus (conservative: never more freight than the plain road graph allows).
  let villageRows:any[]=[];
  if(parcelMode){try{villageRows=await rows(sb,'rural_settlements',session);}catch(_){villageRows=[];}}
  const villages=new Map<string,{level:number;owner:string}>(villageRows.map((v:any)=>[`${v.grid_x},${v.grid_y}`,{level:Number(v.level)||1,owner:String(v.owner_player||'')}]));
  // Village granaries extend the owning city's ONE canonical storage (no village inventory).
  for(const c of cities){const extra=villageStorageForCity(villageRows.map((v:any)=>({city_id:String(v.city_id),owner_player:String(v.owner_player||''),level:Number(v.level)||1})),c);
    if(extra>0){c.storage+=extra;(c as any).villageStorage=extra;}}
  if(parcelMode)producers.push(...parcelProducers(db.tile_parcels,db.province_hexes,cities,recipeByKey,turn,prior?.parcelEcology,
    {sites:ruralSites,roads:roadEdges,villages,deposits:confirmedDeposits,reserves,fieldParcels,immature,microFindings,
      herdStock:new Map(foodSpecs.map((f:any)=>[f.site_parcel_id,f.stock_mode==='starter_kit'?'starter_kit':'found']))}),
    ...parcelWorkshops(db.tile_parcels,cities,recipeByKey));
  const ruralAttached=ruralCatchments(db.province_hexes,cities);
  const ruralByCell=new Map<string,number>();
  for(const r of db.hex_population) {
    const h=db.province_hexes.find((h:any)=>h.q===r.q&&h.r===r.r);
    const cell=`${h?.grid_x??r.q},${h?.grid_y??r.r}`;
    if(ruralAttached.has(cell))ruralByCell.set(cell,nonnegative(r.rural_population));
  }
  // Rural households consume through their one assigned city catchment. Keep the persisted
  // city population untouched; the derived market population includes hinterland peasants,
  // while the urban labour pool below remains based on the city's own residents only.
  const ruralByCity=aggregateRuralPopulationByCity(ruralAttached,ruralByCell);
  for(const c of cities) {
    const ruralPopulation=ruralByCity.get(c.id)||0;
    c.urbanPopulation=c.population;
    c.urbanClasses={...c.classes};
    c.ruralPopulation=ruralPopulation;
    c.population+=ruralPopulation;
    c.classes={...c.classes,peasants:nonnegative(c.classes.peasants)+ruralPopulation};
  }
  for(const p of producers.filter(p=>p.parcel)) {
    const cell=`${p.parcel?.grid_x},${p.parcel?.grid_y}`;
    // The shared cell pool may serve several city's parcels but is allocated once by the solver.
    p.ruralLabor={cell,population:ruralByCell.get(cell)||0};
  }

  /**
   * Explicit production contract. A structure runs either an exact recipe whitelist
   * (effects.recipe_keys) or the recipes matching its declared capability tags and roles.
   * A structure without any declared craft produces nothing — basket capacity alone is not
   * a licence to run unrelated extraction, processing or manufacturing recipes.
   *
   * CAPACITY / JOBS. Declared basket capacity is the level-1 rating; the level multiplier
   * (ECONOMY.levelCapacityScale) raises real throughput and the crew together, so the labour
   * market and the physical capacity never disagree.
   */
  const structureOrder=(id:string)=>db.structure_production_orders.find((o:any)=>o.structure_id===id);
  const structure=(id:string,city:string,channel:'facility'|'district',outputs:Record<string,number>,staffed:boolean,
    tags:string[],options:{recipeKeys?:string[];roles?:string[];allowSource?:boolean;level?:unknown;order?:any;jobs?:unknown}={})=>{
    if(!cityMap.has(city))return;
    const scale=levelScale(options.level);
    const total=Object.values(outputs).reduce((s,v)=>s+nonnegative(v),0)*scale;
    /**
     * HEADCOUNT. Every producing structure employs ECONOMY.structureJobsBase people at level 1
     * and doubles per level together with its throughput (Lv1 100, Lv2 200, Lv3 400). A declared
     * jobs_capacity is a per-structure override; the base never drops below the recipe-derived
     * crew, so labour demand and physical capacity stay one canonical interpretation.
     */
    const declared=Number(options.jobs)>0?nonnegative(options.jobs):ECONOMY.structureJobsBase;
    const jobs=total>0?declared*scale:undefined;

    const craft=craftsmanship(options.level,tags,nonnegative(cityMap.get(city)?.guild));
    const push=(candidates:any[],capacity:number)=>{
      if(!candidates.length||capacity<=0)return;
      const aw=autoWeights(city,candidates,candidates.map(r=>orderWeight(r,options.order)),options.order),weights=aw.weights,sum=aw.norm;
      if(!(weights.reduce((s,w)=>s+w,0)>0))return;
      if(aw.auto)autoGroups.push({city,candidates,weights,ids:candidates.map(r=>`${id}:${r.recipe_key}`)});
      candidates.forEach((r,i)=>{if(weights[i]<=0)return;
        producers.push({id:`${id}:${r.recipe_key}`,city,channel,capacity,recipe:recipe(r),jobs,
          allocation:weights[i]/sum,staffing:staffed?1:0,logistics:1,mastery:1,source:role(r)==='source',craft,order:orderMode(options.order),autoFlag:aw.flags[i],expectedMarginProxy:aw.margins[i],
          distinctive:DISTINCTIVE_RECIPE_KEYS.has(r.recipe_key)});});
    };
    if(options.recipeKeys?.length){
      // Exact whitelist: unknown keys are a contract error, roles/tags must still match.
      const candidates=options.recipeKeys.map(key=>{const r=recipeByKey.get(key);
        if(!r)throw Error(`Structure ${id} references unknown recipe ${key}`);return r;});
      const roles=normalizeStructureRoles(options.roles||[],candidates,role);
      const legal=candidates.filter((r:any)=>(!roles.length||roles.includes(role(r))||roles.includes(r.required_role))&&
        (r.required_tags||[]).every((tag:string)=>tags.includes(tag)));
      push(legal,total);
      return;
    }
    if(!tags.length)return;
    for(const [bk,capacity] of Object.entries(outputs)){
      const candidates=db.production_recipes.filter(r=>goodMap.get(r.output_good_key)?.basket===basket(bk)&&
        (role(r)!=='source'||options.allowSource)&&(!options.roles?.length||options.roles.includes(role(r))||options.roles.includes(r.required_role))&&
        (r.required_tags||[]).length>0&&(r.required_tags||[]).every((tag:string)=>tags.includes(tag)));
      push(candidates,nonnegative(capacity)*scale);
    }
  };
  // Legacy compatibility only: buildings saved before explicit metadata existed.
  const facilityTags=(name:string):string[]=>{
    const rules:[RegExp,string[]][]=[[/bakery|pekár/i,['baking']],[/mill|mlýn/i,['milling']],
      [/weav|tkal|silk|hedváb/i,['weaving']],[/forge|smith|ková|armory|arsenal|zbroj/i,['smithing','armoring']],
      [/lumber|woodcut|dřev/i,['logging','sawing']],[/well|aqueduct|studn|akvad/i,['farming']],
      [/script|chancell|písař/i,['crafting']],[/warehouse|granary|sklad|sýpk/i,['construction']],
      [/stonecut|kamen/i,['stonecutting']],[/winery|vinař|tavern|hostin/i,['fermenting']]];
    return rules.flatMap(([match,tags])=>match.test(name)?tags:[]);
  };
  // Food processing specializations are input-bound (never sources), so a whitelisted processor may run them on real stock.
  const specializationProcessingKeys=(effect:any)=>((effect?.specialization_recipe_keys||[]) as unknown[]).map(String)
    .filter(k=>{const r=recipeByKey.get(k);return r && role(r)!=='source' && !FOOD_BYPRODUCT_RECIPES.has(k);});
  const contractNotes:{structure:string;notes:string[]}[]=[];
  for(const b of db.city_buildings.filter(b=>b.status==='completed')){
    // Rural sites on worked parcels run as their parcel's single physical source (ruralSites.ts), never as a second structure.
    if(ruralBuildingIds.has(b.id))continue;
    // Only wild gathering/peat are replaced by land. The installed fishery and freshwater
    // intake are staffed settlement facilities, not phantom outputs from the parcel.
    if(parcelMode && b.effects?.starter_economy && suppressStarterLandExtraction(b.effects?.recipe_keys))continue;
    const template=db.building_templates.find(t=>t.id===b.template_id);
    // Old saves keep stale role metadata: reconcile it against the current recipe catalogue.
    const norm=normalizeProductionContract({...template?.effects,...b.effects},recipeByKey);
    if(norm.notes.length)contractNotes.push({structure:b.id,notes:norm.notes});
    const effect=norm.effects;
    const name=`${template?.key||''} ${template?.name||''} ${b.name||''}`;
    const tags=effect.capability_tags||facilityTags(name);
    structure(b.id,b.city_id,'facility',effect.basket_outputs||{},true,tags,
      {recipeKeys:effect.recipe_keys?[...effect.recipe_keys,...specializationProcessingKeys(effect)]:effect.recipe_keys,roles:effect.production_roles,level:b.current_level,order:structureOrder(b.id),jobs:effect.jobs_capacity,
       allowSource:!!effect.recipe_keys||/well|aqueduct|studn|akvad|woodcut|lumber|dřev/i.test(name)});
  }
  // Abstract production districts are legacy-only. Parcel worlds use physical parcels/buildings;
  // residential rows still contribute construction demand, housing and stability elsewhere.
  for(const c of parcelMode?[]:cities){const districts=db.city_districts.filter(d=>d.city_id===c.id&&d.status==='completed').sort((a,b)=>a.id.localeCompare(b.id));
    let staffed=staffingCapacity(districts.filter(d=>d.district_type==='residential'||d.type==='residential').length);
    for(const d of districts.filter(d=>d.district_type==='production')){
      const farm=/hospodářský pás|farm_belt/i.test(d.name||'');
      structure(d.id,c.id,'district',{[basket(d.basket_key)]:nonnegative(d.basket_output)},staffed-->0,
        farm?['farming','herding','gathering']:['weaving','smithing','armoring','construction','crafting','baking','spinning','smelting','stonecutting','sawing'],
        {allowSource:farm,level:d.level??d.current_level,order:structureOrder(d.id)});
    }
  }
  const edges:Edge[]=db.road_segments.filter(r=>r.status==='completed').map(r=>({id:r.id,from:`${r.from_x},${r.from_y}`,to:`${r.to_x},${r.to_y}`,
    cost:nonnegative(r.friction),capacity:nonnegative(r.capacity),mode:'road',risk:0,toll:0,border:0}));
  const rivers=new Set(db.province_hexes.filter(h=>h.has_river&&h.is_passable!==false).map(h=>`${h.grid_x??h.q},${h.grid_y??h.r}`));
  for(const cell of rivers){const [x,y]=cell.split(',').map(Number);for(const [dx,dy] of [[1,0],[0,1]]){const to=`${x+dx},${y+dy}`;
    if(rivers.has(to))edges.push({id:`river:${cell}>${to}`,from:cell,to,cost:ECONOMY.riverFriction,capacity:ECONOMY.riverCapacity,mode:'river',risk:0,toll:0,border:0});}}
  const transport=new Set([...edges.flatMap(e=>[e.from,e.to]),...cities.map(c=>c.cell)]);
  const land=new Set<string>(db.province_hexes.filter(h=>h.is_passable!==false&&!['sea','ocean'].includes(h.biome_family)).map(h=>`${h.grid_x??h.q},${h.grid_y??h.r}`));
  const feederEdges=new Set<string>();
  const attach=(cell:string,radius:number)=>{
    if(edges.some(e=>e.from===cell||e.to===cell))return;
    const targets=new Set(transport);targets.delete(cell);
    const [x,y]=cell.split(',').map(Number),hit=spurWalk(x,y,radius,targets,land);
    if(!hit)return;
    for(let i=1;i<hit.cells.length;i++){
      const [from,to]=[hit.cells[i-1],hit.cells[i]].sort(),id=`spur:${from}>${to}`;
      if(feederEdges.has(id))continue;feederEdges.add(id);
      edges.push({id,from,to,cost:SPUR_COST_PER_TILE,capacity:spurCapacity(hit.dist),mode:'spur',risk:0,toll:0,border:0});
    }
    // A spur becomes part of the transport network, so smaller outlying sites (micro wood/peat camps)
    // can feed into their parent's spur instead of failing with missing_local_delivery_route.
    for(const c of hit.cells)transport.add(c);
  };
  for(const c of db.cities){const city=cityMap.get(c.id);if(city)attach(city.cell,cityCatchmentRadius(c));}
  // Larger catchments first so micro sites can join their spurs (deterministic: radius desc, then id).
  for(const node of [...db.province_nodes].sort((a:any,b:any)=>nodeCatchmentRadius(b)-nodeCatchmentRadius(a)||String(a.id).localeCompare(String(b.id))))if(node.is_active!==false&&anchor(node))attach(`${node.grid_x??node.hex_q},${node.grid_y??node.hex_r}`,nodeCatchmentRadius(node));
  /**
   * AUTO FINALISATION. Expected margin uses the cheapest EXPECTED LANDED input cost: previous
   * committed (bootstrap: catalogue) prices at every reachable supplier + route transport ×
   * merchant friction + destination tariff (productMarket.expectedInputCost). Read-only, no
   * same-pass prices; actual sourcing in goodsEconomy remains authoritative.
   */
  {
    // Same landed-route model as actual sourcing (landedRoute.ts): good-specific bulk, perishability,
    // water efficiency, transshipment, risk, tolls, losses; zero-capacity edges are absent.
    const routeGraph=buildRouteGraph(edges);const trees=new Map<string,ReturnType<typeof shortestTree<Edge>>>();
    const pathFor=(from:string,to:string,g:any)=>{const tk=`${from}:${routeFrictionClass(g)}`;let t=trees.get(tk);
      if(!t){t=shortestTree(routeGraph,from,g);trees.set(tk,t);}return tracePath(t,from,to,g);};
    const blocked=new Set(db.war_declarations.filter(w=>['active','peace_offered'].includes(w.status)).flatMap(w=>[`${w.declaring_player}|${w.target_player}`,`${w.target_player}|${w.declaring_player}`]));
    const producedPrior=new Set((prior?.balances||[]).filter((b:any)=>produced(b)>0).map((b:any)=>`${b.city}::${b.good}`));
    const supplies=(city:string,good:string)=>producedPrior.has(`${city}::${good}`)||producers.some(p=>p.city===city&&p.recipe.good===good);
    const priorStored=new Set((prior?.balances||[]).filter((b:any)=>nonnegative(b.stored)>0).map((b:any)=>`${b.city}::${b.good}`));
    const frozenOpening=current?.result?.opening??current?.opening??[];
    for(const b of frozenOpening)if(nonnegative(b.qty)>0)priorStored.add(`${b.city}::${b.good}`);
    const costCache=new Map<string,{cost:number;source:string;available:boolean}>();
    const expectedDetail=(city:string,good:string)=>{const k=`${city}::${good}`;let v=costCache.get(k);if(v)return v;
      const dst=cityMap.get(city)!,gd=goodMap.get(good),base=nonnegative(gd?.price);
      const tariff=(IDEOLOGIES[dst.ideology]||IDEOLOGIES.customary_local).tariff;
      const suppliers=gd?cities.filter(s=>s.id!==city&&supplies(s.id,good)&&!blocked.has(`${s.owner}|${dst.owner}`)).flatMap(s=>{
        const p=pathFor(s.cell,dst.cell,gd);if(!usablePath(p))return [];
        return [{city:s.id,sourcePrice:refPrice(s.id,good),transport:p.cost*(IDEOLOGIES[s.ideology]||IDEOLOGIES.customary_local).merchantFriction,
          tolls:p.tolls,tariffRate:tariff,risk:p.risk,loss:p.loss}];}):[];
      // Local means physical local supply (producer or carried stock), not merely a quoted price.
      const hasLocal=supplies(city,good)||priorStored.has(k);
      v=expectedInputCost(hasLocal?refPrice(city,good):null,suppliers,base,refPrice(city,good));
      costCache.set(k,v);return v;};
    const expected=(city:string,good:string)=>expectedDetail(city,good).cost;
    const byId=new Map(producers.map(p=>[p.id,p]));
    // Inventory overhang is measured against last committed local demand, not new production.
    const stockHistory=new Map<string,{stored:number;demand:number}>(
      (prior?.balances||[]).map((row:any)=>[
        `${row.city}::${row.good}`,
        {stored:nonnegative(row.stored),demand:Math.max(
          nonnegative(row.demand),
          nonnegative(row.consumed_household)+nonnegative(row.consumed_state)
            +nonnegative(row.consumed_as_input)+nonnegative(row.exported))}
      ]));
    for(const g of autoGroups){
      const avail=g.candidates.map(r=>(r.input_items||[]).filter((x:any)=>!isFactor(x)&&!isStaged(x)).every((x:any)=>expectedDetail(g.city,x.key??x.good_key).available));
      const margins=g.candidates.map((r,i)=>avail[i]?marginRatio(g.city,r,expected):-1);
      const d=autoAllocationDetail(g.candidates.map((r,i)=>({key:String(i),necessity:g.weights[i],marginRatio:margins[i],essential:essential(r),inputsAvailable:avail[i]})));
      const w=g.candidates.map((r,i)=>{
        const history=stockHistory.get(`${g.city}::${r.output_good_key}`);
        return d.weights[String(i)]*(history
          ? inventoryBackpressure(history.stored,history.demand,essential(r)) : 1);
      }),norm=Math.max(w.reduce((s,x)=>s+x,0),g.weights.reduce((s,x)=>s+x,0));
      g.ids.forEach((id,i)=>{const p=byId.get(id);if(!p)return;p.allocation=norm>0?w[i]/norm:0;p.autoFlag=d.flags[String(i)];p.expectedMarginProxy=margins[i];
        (p as any).expectedInputSources=Object.fromEntries((g.candidates[i].input_items||[]).map((x:any)=>{const gk=x.key??x.good_key;return [gk,expectedDetail(g.city,gk)];}));});
    }
    for(let i=producers.length-1;i>=0;i--)if(!(producers[i].allocation>0))producers.splice(i,1);
  }
  let opening=prior?.balances?.filter((b:any)=>cityMap.has(b.city)).map((b:any)=>({city:b.city,good:b.good,qty:b.stored,quality:b.quality,lots:b.stored_lots}))??current?.result?.opening??current?.opening;
  if(!opening){
    opening=[];
    // First adoption preserves existing inventories. Subsequent refreshes reuse
    // this frozen opening, never their own newly projected closing inventories.
    for(const node of db.province_nodes){const c=anchor(node);if(!c)continue;
      for(let offset=0;;offset+=1000){const inventory=await sb.from('node_inventory').select('*').eq('node_id',node.id).range(offset,offset+999);
        if(inventory.error)throw inventory.error;
        for(const i of inventory.data)if(goodMap.has(i.good_key))opening.push({city:c.id,good:i.good_key,qty:nonnegative(i.quantity),quality:nonnegative(i.quality_band)});
        if(inventory.data.length<1000)break;
      }
    }
    // ONE-TIME STARTER RESERVE: only in this first-adoption branch (no prior/current ledger),
    // so it is read exactly once and refresh/turn retries reuse the frozen opening. Only
    // storable goods declared on the founding storehouse; tagged with provenance.
    for(const b of db.city_buildings){const r=b.status==='completed'&&b.effects?.starter_economy?b.effects?.starter_reserve:null;
      if(!r||!cityMap.has(b.city_id))continue;
      for(const [good,qty] of Object.entries(r))if(STARTER_RESERVE_GOODS.has(good)&&goodMap.has(good)&&nonnegative(qty)>0)
        opening.push({city:b.city_id,good,qty:nonnegative(qty),quality:1,provenance:'starter_reserve'});}

  }
  // Read-only history of the last COMMITTED turn: familiarity and household budget. Refresh never writes it.
  const familiarity:Record<string,Record<string,number>>={};
  const basketTotals=new Map<string,number>();
  for(const b of prior?.balances||[]){const g=goodMap.get(b.good);if(!g)continue;const k=`${b.city}::${g.basket}`;
    basketTotals.set(k,(basketTotals.get(k)||0)+nonnegative(b.consumed_household)+nonnegative(b.consumed_state));}
  for(const b of prior?.balances||[]){const g=goodMap.get(b.good);if(!g)continue;const t=basketTotals.get(`${b.city}::${g.basket}`)||0;
    if(t>0)(familiarity[b.city] ||= {})[b.good]=(nonnegative(b.consumed_household)+nonnegative(b.consumed_state))/t;}
  const budget=prior?.cityAccounts?Object.fromEntries(prior.cityAccounts.map((a:any)=>[a.city,{
    discretionary_ratio:nonnegative(a.discretionary_ratio),affordability:nonnegative(a.affordability),
    discretionary_budget:nonnegative(a.discretionary_budget),
    ...(a.rural_discretionary_budget!=null?{rural_discretionary_budget:nonnegative(a.rural_discretionary_budget)}:{}),
    ...(a.urban_discretionary_budget!=null?{urban_discretionary_budget:nonnegative(a.urban_discretionary_budget)}:{}),
    ...(a.rural_affordability!=null?{rural_affordability:nonnegative(a.rural_affordability)}:{})
  }])):undefined;
  const householdTaxRate=Object.fromEntries(db.realm_resources.map((r:any)=>[r.player_name,Math.min(0.9,nonnegative(r.tax_rate_domestic??0.1)+nonnegative(r.tax_rate_poll??0.002))]));
  // Last committed wage settlement (process-turn); refresh only reads it.
  const settledWages:Record<string,number>={};
  const settledRuralWages:Record<string,number>={};
  // Owner income only when the settlement actually recorded it (older settlements predate the payout → proxy fallback).
  const settledOwnership:Record<string,number>={};
  const settlement:Record<string,{arrears_closing:number;producer_retained:number;producer_cash_closing:number;ownership_income_paid:number;rural_arrears_closing:number}>={};
  for(const c of priorCitySettlements(db.realm_resources, cities, turn).values()){
    settledWages[c.city]=nonnegative(c.wages_paid);
    if(c.rural_wages_paid!=null&&Number.isFinite(Number(c.rural_wages_paid)))settledRuralWages[c.city]=nonnegative(c.rural_wages_paid);
    if(c.ownership_income_paid!=null&&Number.isFinite(Number(c.ownership_income_paid)))settledOwnership[c.city]=nonnegative(c.ownership_income_paid);
    settlement[c.city]={arrears_closing:nonnegative(c.arrears_closing),producer_retained:nonnegative(c.producer_retained),producer_cash_closing:nonnegative(c.producer_cash_closing),ownership_income_paid:nonnegative(c.ownership_income_paid),rural_arrears_closing:nonnegative(c.rural_arrears_closing)};
  }
const priorPrices=prior?.prices?Object.fromEntries([...priorPrice]):undefined;
  const snapshot:Snapshot={turn,goods,cities,producers,edges,opening,fame:prior?.famous||[],familiarity,budget,priorPrices,householdTaxRate,settledWages,settledRuralWages,settledOwnership,settlement,blockedTrade:db.war_declarations.filter(w=>['active','peace_offered'].includes(w.status)).map(w=>[w.declaring_player,w.target_player])};
  // A missing migration keeps the original solver. Do not mask DB failures.
  let directory:Record<string,{owner:string;markets:unknown;receipts?:unknown}>|undefined;
  if(options.atomicPublish&&!options.readOnly){
    const orders=await sb.rpc('load_city_merchants',{p_session:session});
    if(orders.error&&orders.error.code!=='PGRST202')throw orders.error;
    if(Array.isArray(orders.data)){
      if(orders.data.length)snapshot.merchants=orders.data;
      const network=merchantNetwork(cities,edges,snapshot.blockedTrade);
      directory=Object.fromEntries(cities.filter(c=>!c.owner.startsWith('Neutral:'))
        .map(c=>[c.id,{owner:c.owner,markets:network(c)}]));
    }
  }
  snapshot.producers=specializeNeutralProduction(snapshot);
  options.onStage?.('solve');
  const physical=resolveGoodsEconomy(snapshot);
  if(directory&&snapshot.merchants){
    const receipts=merchantReceipts(physical.flows,new Map(db.goods.map(g=>[g.key,g.display_name])));
    for(const [id,entry] of Object.entries(directory))entry.receipts=receipts.get(id)??[];
  }
  options.onStage?.('reports');
  const management=Object.fromEntries(db.realm_resources.map(r=>[r.player_name,buildManagementReport(snapshot,physical,r,prior?.management?.[r.player_name])]));
  options.onStage?.('project');
  const result={...physical,opening,snapshot,management,...(directory?{merchantDirectory:directory}:{}),contractNormalizations:contractNotes,
    ...(parcelMode?{parcelEcology:parcelClosing(producers,physical.diagnostics)}:{})};
  // Anchor every city on its own settlement node (node_subtype 'city'); only fall back to
  // another node of the same city when the settlement node is missing. Cities must never
  // drop out of the projection just because a workshop node was indexed first.
  const cityNode=new Map<string,string>();
  for(const node of db.province_nodes){const c=cityMap.get(node.city_id);if(!c)continue;
    if(node.node_subtype==='city'||!cityNode.has(c.id))cityNode.set(c.id,node.id);
    if(node.node_subtype==='city')cityNode.set(c.id,node.id);}
  const marketBaskets:any[]=[];
  const demandByKey=new Map((result.demand||[]).map((d:any)=>[`${d.city}::${d.good}`,d.channels]));
  for(const c of cities)for(const bk of BASKET_KEYS){const bs=result.balances.filter(b=>b.city===c.id&&goodMap.get(b.good)!.basket===bk);
    const sum=(field:string)=>bs.reduce((s,b)=>s+Number((b as any)[field]||0),0),demand=sum('demand'),unmet=sum('unmet_demand');
    const recipeSupply=sum('produced_node'),structureSupply=sum('produced_facility')+sum('produced_district');
    marketBaskets.push({session_id:session,city_id:c.id,player_name:c.owner,basket_key:bk,turn_number:turn,
      auto_supply:sum('produced_household'),recipe_bonus:recipeSupply,building_bonus:structureSupply,bonus_supply:recipeSupply+structureSupply,
      local_supply:sum('consumed_household')+sum('consumed_state'),
      local_demand:demand,unmet_demand:unmet,domestic_satisfaction:demand?1-unmet/demand:1,export_surplus:sum('stored')+sum('exported'),quality_weight:1,
      market_access:1,monetization:1,
      // Demand provenance + class-aware consequence, so the UI never re-derives economics.
      demand_detail:(()=>{const coverage=demand>0?Math.max(0,demand-unmet)/demand:1,spec=basketSpec(bk)!;
        const channels:Record<string,number>={};
        for(const b of bs)for(const [channel,qty] of Object.entries(demandByKey.get(`${c.id}::${b.good}`)||{}))
          if(Number(qty)>0)channels[channel]=(channels[channel]||0)+Number(qty);
        return {demand_class:spec.class,group:spec.group,label:spec.label,channels,coverage,
          basic_need:spec.basicNeeds,band:needBand(coverage),severity:basketSeverity(bk,coverage),
          alert:alertPriority(bk,coverage,{activeSystem:demand>0}),effect:shortageEffect(bk,coverage),
          tool_coverage:bk==='tools'?(result.toolCoverage?.[c.id]??1):undefined};})()});}
  // City columns carry cities.id; node columns carry the anchoring province_nodes.id. Never swap them.
  const tradeFlows=result.flows.filter(f=>cityNode.has(f.source)&&cityNode.has(f.destination)).map(f=>({session_id:session,good_key:f.good,
    source_city_id:f.source,target_city_id:f.destination,
    source_node_id:cityNode.get(f.source),target_node_id:cityNode.get(f.destination),
    source_player:cityMap.get(f.source)!.owner,target_player:cityMap.get(f.destination)!.owner,
    flow_type:f.reason,volume_per_turn:f.qty,quality_band:Math.floor(f.quality),effective_price:f.qty?f.gross_value/f.qty:0,status:'active',turn_created:turn,
    path_cells:f.path,transport_modes:f.edges.map((edgeId:string)=>edgeId.startsWith('river:')?'river':edgeId.startsWith('spur:')?'spur':'road'),
    provenance:f}));
  const basketFlows=result.flows.map(f=>({session_id:session,basket_key:goodMap.get(f.good)!.basket,source_city_id:f.source,target_city_id:f.destination,
    source_player:cityMap.get(f.source)!.owner,target_player:cityMap.get(f.destination)!.owner,volume:f.qty,unit_price:f.qty?f.gross_value/f.qty:0,gross_value:f.gross_value,
    fiscal_capture:0,turn_number:turn,path_cells:f.path,transport_modes:f.edges.map(edgeId=>edgeId.startsWith('river:')?'river':edgeId.startsWith('spur:')?'spur':'road')}));
  const realms=db.realm_resources.map(r=>{const owned=new Set(cities.filter(c=>c.owner===r.player_name).map(c=>c.id)),bs=result.balances.filter(b=>owned.has(b.city));
    const sum=(f:string)=>bs.reduce((s,b)=>s+Number((b as any)[f]||0),0),consumption=bs.reduce((s,b)=>s+(b.consumed_household+b.consumed_state)*goodMap.get(b.good)!.price,0);
    const channelValue=(ch:string)=>bs.reduce((s,b)=>s+Number((b as any)[`produced_${ch}`])*goodMap.get(b.good)!.price*(1+b.quality*ECONOMY.qualityPremium),0);
    return {player_name:r.player_name,goods_production_value:sum('gross_output_value'),value_added_gdp:sum('gross_output_value')-sum('intermediate_value')+result.metrics.filter(m=>owned.has(m.city)).reduce((s,m)=>s+m.trade_services.service_value_added,0),
      trade_service_value_added:result.metrics.filter(m=>owned.has(m.city)).reduce((s,m)=>s+m.trade_services.service_value_added,0),
      goods_extraction_value:sum('extraction_value'),goods_domestic_consumption_value:consumption,construction_available_for_capex:sum('construction_points'),
      goods_supply_volume:bs.reduce((s,b)=>s+produced(b),0),goods_value_detail:{auto:channelValue('household'),recipe:channelValue('node'),structures:channelValue('facility')+channelValue('district')},
      economy_detail:{produced_household:sum('produced_household'),produced_node:sum('produced_node'),produced_facility:sum('produced_facility'),produced_district:sum('produced_district'),
        market_turnover:result.flows.filter(f=>owned.has(f.source)).reduce((s,f)=>s+f.gross_value,0),
        transit_value:result.metrics.filter(m=>owned.has(m.city)).reduce((s,m)=>s+m.transit_importance,0),
        food_produced:bs.filter(b=>goodMap.get(b.good)!.basket==='staple_food').reduce((s,b)=>s+produced(b),0),
        food_stored:bs.filter(b=>goodMap.get(b.good)!.basket==='staple_food').reduce((s,b)=>s+b.stored,0),
        fame_prestige:result.famous.filter(f=>owned.has(f.city)&&f.created!=null).reduce((s,f)=>s+f.fame*ECONOMY.famePrestige,0),
        // Same points as construction_available_for_capex, attributed to their physical capex material.
        construction_by_material:constructionPointsByMaterial(bs)}};
  });
  const priceIndex=new Map(result.prices.map(p=>[`${p.city}::${p.good}`,p]));
  const summaries=result.balances.filter(b=>cityNode.has(b.city)).map(b=>{const price=priceIndex.get(`${b.city}::${b.good}`);
    return {session_id:session,turn_number:turn,
    city_node_id:cityNode.get(b.city),good_key:b.good,supply_volume:produced(b),demand_volume:b.demand,avg_quality:Math.floor(b.quality),
    // Endogenous local price; the catalogue base price stays the long-run reference in goods.
    price_numeric:price?price.local_price:goodMap.get(b.good)!.price,
    price_band:price?Math.max(1,Math.min(5,Math.round(price.scarcity_factor*2))):0,
    domestic_share:b.demand?Math.min(1,(b.consumed_household+b.consumed_state)/b.demand):1,
    import_share:(b.opening+produced(b)+b.imported)>0?b.imported/(b.opening+produced(b)+b.imported):0};});

  const marketShares=realms.flatMap(realm=>BASKET_KEYS.map(bk=>{
    const world=marketBaskets.filter(b=>b.basket_key===bk),local=world.filter(b=>b.player_name===realm.player_name);
    const exports=basketFlows.filter(f=>f.basket_key===bk&&f.source_player!==f.target_player);
    const totalExport=exports.reduce((s,f)=>s+f.volume,0),ownExport=exports.filter(f=>f.source_player===realm.player_name).reduce((s,f)=>s+f.volume,0);
    const demand=local.reduce((s,b)=>s+b.local_demand,0),unmet=local.reduce((s,b)=>s+b.unmet_demand,0);
    return {session_id:session,turn_number:turn,player_name:realm.player_name,basket_key:bk,
      auto_production:local.reduce((s,b)=>s+b.auto_supply,0),bonus_production:local.reduce((s,b)=>s+b.bonus_supply,0),
      domestic_satisfaction:demand?1-unmet/demand:1,effective_export:ownExport,global_export:totalExport,
      global_demand:world.reduce((s,b)=>s+b.local_demand,0),market_share:totalExport?ownExport/totalExport:0,quality_weight:1,wealth_generated:0};
  }));
  // demand_baskets stays a pure compatibility projection of the canonical basket ledger
  // (no second demand solver). FK: demand_baskets.city_id -> province_nodes.id.
  const demandBaskets=marketBaskets.filter(b=>cityNode.has(b.city_id)).map(b=>({session_id:session,turn_number:turn,
    city_id:cityNode.get(b.city_id),basket_key:b.basket_key,tier:BASKET_TIER[b.basket_key as keyof typeof BASKET_TIER]??1,
    quantity_needed:b.local_demand,quantity_fulfilled:Math.max(0,b.local_demand-b.unmet_demand),
    satisfaction_score:b.local_demand?Math.max(0,b.local_demand-b.unmet_demand)/b.local_demand:1,
    fulfillment_type:'canonical',min_quality:0,preferred_quality:0}));
  const payload={result,marketBaskets,demandBaskets,tradeFlows,basketFlows,realms,summaries,marketShares};
  if(options.readOnly)return payload;
  options.onStage?.('save_projection');
  const args={p_session:session,p_turn:turn,p_payload:payload};
  const published=options.atomicPublish?await sb.rpc('publish_goods_projection',args):null;
  // Only an absent RPC permits fallback. Never replay a timeout or failed transaction.
  if(!published||published.error?.code==='PGRST202'){
    const saved=await sb.rpc('replace_goods_economy_projection',args);
    if(saved.error)throw saved.error;
    options.onStage?.('save_reports');
    const reports=await sb.rpc('update_goods_management_reports',{p_session:session,p_turn:turn,p_reports:management});
    if(reports.error)throw reports.error;
  }else if(published.error)throw published.error;
  return {ok:true,turn,flows:result.flows.length,balances:result.balances.length,blocked:result.diagnostics.filter(d=>d.blocked).length};


}
