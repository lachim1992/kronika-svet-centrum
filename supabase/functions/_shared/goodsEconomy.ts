import { assignMerchants, type Assignment } from './merchants.ts';
import { allocateRuralLabor, RURAL_WORKFORCE_SHARE } from './ruralGameplay.ts';
import { fuelGuidance } from './fuelGuidance.ts';
import { assertPhysicalTradeJournal } from './physicalTradeJournal.ts';
import { buildRouteGraph, shortestTree, tracePath, usablePath, routeFrictionClass, type RoutePath } from './landedRoute.ts';
import { ECONOMY as C, IDEOLOGIES, BASKET_SECTOR, BASKET_TIER, DEMAND_WEIGHTS, type Sector } from './economyConfig.ts';
import { isFactor, isStaged, fallbackOf, kindOf, wearOf, consumedPerBatch, factorMultiplier, type KindedInput } from './inputKinds.ts';
import { computeWorkforceBreakdown } from './manpower.ts';
import { demandShares, functionalValue, substitutionEfficiency, discretionaryBudgetScale, cityAccounts, recipeMargin, localWage, producerAccount, productMeta, landedInputCost, outputQuality, tradeServiceVolumes, tradeServiceValue, prosperityIndex, capitalStockDelta, PRODUCT_MARKET, type CityAccounts } from './productMarket.ts';
import { BASKET_KEYS, DEMAND_CHANNELS, basketDemandChannels, basketSpec, channelTotal, emptyChannels,
  toolIntensityOf, toolProductivityMultiplier, DEMAND, type DemandChannel, type DemandInput } from './demandModel.ts';

/** Priority order for the labour pass: food+water up to full household need, then fuel minimum. */
export const SUBSISTENCE_TIERS:{baskets:string[];share:number}[]=[{baskets:['staple_food','drinking_water'],share:1},{baskets:['fuel'],share:0.8}];
export type Channel = 'household' | 'node' | 'facility' | 'district';
export interface Good {
  key: string; basket: string; price: number; stage: string; storable: boolean;
  bulk: number; density: number; perishability: number; storageLoss: number; storageCost: number;
  substitutability: number; strategic: number; prestige: number; transshipment: number;
  finalUse?: boolean; household?: boolean;
}
export interface City {
  id: string; owner: string; name: string; cell: string; province_id?: string | null; population: number;
  /** Market-catchment population; persisted urban population remains separate. */
  urbanPopulation?: number; ruralPopulation?: number; urbanClasses?: Record<string, number>;
  classes: Record<string, number>; soldiers: number; stability: number; irrigation: number;
  labor: Partial<Record<Sector, number>>; market: number; storage: number; admin: number;
  security: number; guild: number; /** Active building sites / projects: the only driver of construction demand. */
  constructionProjects?: number; ideology: keyof typeof IDEOLOGIES; coastal: boolean;
  activePopModifier?: number; maxMobModifier?: number;
  /** Informal part of market+storage (settlement baseline) — creates no service jobs. */
  commercialBaseline?: number;
  /** Housing headroom 0..1 (free housing / capacity), for the prosperity index only. */
  housingHeadroom?: number;
  /** Persisted city capital stock (written only by process-turn); read-only here. */
  capitalStock?: number; devastated?: boolean;
}
export interface Recipe { key: string; good: string; qty: number; inputs: KindedInput[]; labor: number; quality: number; minQuality: number }
export interface Producer { id: string; city: string; node?: string; cell?: string; channel: Channel; capacity: number;
  parcel?: { id: string; grid_x: number; grid_y: number; index: number; sub_biome: string; potential: number; reservoir: number; renewable: boolean; water: boolean };
  recipe: Recipe; allocation: number; staffing: number; logistics: number; mastery: number; source: boolean; distinctive: boolean;
  ruralLabor?: { cell: string; population: number };
  /** Workers this facility can employ at full capacity. Derived from capacity × recipe labour when absent. */
  jobs?: number;
  /** Explicit craftsmanship from level/master craft (productMarket.craftsmanship); falls back to city guild. */
  craft?: number;
  /** AUTO diagnostic: emergency_unprofitable_production when an essential recipe runs at a loss. */
  autoFlag?: string|null;
  /** Expected margin ratio at previous committed prices (proxy, not a landed-cost forecast). */
  expectedMarginProxy?: number;
  /** Player production order mode for this structure (loss warnings only; never changes it). */
  order?: 'auto'|'prefer'|'lock'; baseAllocation?:number }
/** Canonical labour-market readout of one city. Derived, never a second population writer. */
export interface CityLabor { city: string; population: number; urban_population?: number; rural_population?: number; economically_active: number; available_workforce: number;
  employed_total: number; unemployed_total: number; jobs_capacity: number; vacancies_total: number;
  rural_available_workforce?: number; rural_employed?: number; rural_unemployed?: number; rural_jobs_capacity?: number; rural_vacancies?: number; rural_employment_rate?: number;
  employment_rate: number; unemployment_rate: number;
  /** Local wage per employed worker (productMarket.localWage). */
  wage_rate?: number;
  /** Share of idle labour that can cross sectors this turn (guilds, administration, market, stability). */
  labor_mobility?: number;
  /** Workers who actually retrained into another sector this turn. */
  retrained?: number;
  /** Idle people while jobs stand empty — the sector mismatch, not a general labour shortage. */
  structural_unemployed?: number;
  /** Workers placed first on food/water (then fuel minimum) up to household need. */
  critical_priority_employed?: number;
  /** Declared jobs intentionally left idle above non-storable local need + reserveTurns. */
  perishable_demand_limited_jobs?: number;
  sectors: Record<string, { labor_supply: number; jobs_capacity: number; employed: number; vacancies: number; labor_shortage: number; transferred_in?: number; service_jobs?: number; service_employed?: number }>;
  /** Trade-service jobs from formal commercial infrastructure (logistics sector, filled after goods producers). */
  service?: { infrastructure: number; jobs: number; employed: number; staffing: number } }
export interface Edge { id: string; from: string; to: string; cost: number; capacity: number;
  mode: 'road'|'river'|'sea'|'spur'; risk: number; toll: number; border: number }
export interface Fame { city: string; good: string; name: string; streak: number; fame: number; quality: number; created: number|null; turn: number }
export interface OpeningLot { qty: number; quality: number; origin: string }
/** `lots` (optional) carries the previous turn's closing batch composition; must sum to qty. */
export interface Opening { city: string; good: string; qty: number; quality: number; lots?: OpeningLot[] }
export interface Snapshot { merchants?:Assignment[]; turn: number; goods: Good[]; cities: City[]; producers: Producer[]; edges: Edge[]; opening: Opening[]; fame: Fame[]; blockedTrade?: [string,string][];
  /** Last COMMITTED turn's consumption share per city × good (read-only history, never written by refresh). */
  familiarity?: Record<string, Record<string, number>>;
  /** Last COMMITTED turn's city budget ratios; absent → bootstrap (unconstrained, flagged). */
  budget?: Record<string, { discretionary_ratio: number; affordability: number; discretionary_budget?: number; rural_discretionary_budget?: number; urban_discretionary_budget?: number; rural_affordability?: number }>;
  /** Last COMMITTED local prices per `city::good` (product choice + budget reference; never same pass). */
  priorPrices?: Record<string, number>;
  /** Household tax wedge per owner (realm tax rates), for city accounts only. */
  householdTaxRate?: Record<string, number>;
  /** Wages paid per city in the last COMMITTED turn (wage_settlement); diagnostic only. */
  settledWages?: Record<string, number>;
  /** Rural subset of last committed wages, paid to rural crews in the city's catchment. */
  settledRuralWages?: Record<string, number>;
  /** Ownership income actually paid last committed turn; absent for legacy settlements. */
  settledOwnership?: Record<string, number>;
  settlement?: Record<string, { arrears_closing: number; producer_retained: number; producer_cash_closing?: number; ownership_income_paid?: number; rural_arrears_closing?: number }> }
export interface Balance { city: string; good: string; opening: number; produced_household: number; produced_node: number;
  produced_facility: number; produced_district: number; consumed_household: number; consumed_state: number;
  consumed_as_input: number; imported: number; exported: number; stored: number; lost_spoilage: number;
  /** Decomposition of lost_spoilage (the three sum to it): natural storage decay on opening stock,
   *  physical transport/delivery losses, and warehouse-capacity discard of unstorable surplus. */
  lost_decay: number; lost_transport: number; lost_discard: number;
  /** Subset of lost_transport: haul between a producer's remote site and its city (not a trade flow). */
  lost_site_delivery?: number;
  /** Closing batch composition of `stored` (sums to stored); next turn's Opening.lots. */
  stored_lots?: OpeningLot[];
  unmet_demand: number; demand: number; quality: number; gross_output_value: number; intermediate_value: number;
  extraction_value: number; capex: number;
  /** Diagnostic only: closing physical inventory / this turn's physical outflow, never revenue. */
  inventory_cover_turns?: number | null;
  /** Physical inventory + discarded volume, not an estimate of unsold sales. */
  surplus_overhang?: number;
  /** Gross production-to-realised-throughput ratio, null when no throughput. */
  production_to_outflow_ratio?: number | null;
  /** capex stays a physical sink. These are normalized construction points, not goods. */
  construction_points?: number; construction_efficiency?: number }
/** Observational A-material demand; never a physical balance or an extra consumption channel. */
export interface IndustrialInput { producer:string; city:string; good:string; planned:number; local:number; imported:number; received:number; used:number; unmet:number; supplier:string|null; landed_unit_cost:number|null; blocked:string|null }
export interface Flow { good: string; source: string; destination: string; qty: number; delivered: number; quality: number;
  gross_value: number; transport_cost: number; tolls: number; net_value: number; reason: string;
  path: string[]; edges: string[]; via_hubs: string[]; famous: string|null;
  source_price: number; destination_price: number; destination_wtp?: number; expected_margin: number }
/** Endogenous local market price, derived from the physical ledger only. */
export interface PriceRow { city: string; good: string; base_price: number; local_price: number;
  scarcity_factor: number; quality_factor: number; fame_factor: number; coverage: number;
  demand: number; supply: number; imported: number; substitutability: number }

const n = (x: number | undefined | null) => typeof x === "number" && Number.isFinite(x) ? Math.max(0,x) : 0;
const clamp = (x: number) => Math.max(0,Math.min(1,x));
const key = (city: string, good: string) => `${city}::${good}`;
export const produced = (b: Balance) => b.produced_household+b.produced_node+b.produced_facility+b.produced_district;

/** Pure deterministic physical ledger. No DB/time/random state, no fiscal mutations. */
export function resolveGoodsEconomy(snapshot: Snapshot) {
  const cities=[...snapshot.cities].sort((a,b)=>a.id.localeCompare(b.id));
  const goods=[...snapshot.goods].sort((a,b)=>a.key.localeCompare(b.key));
  const cityById=new Map(cities.map(c=>[c.id,c])); const goodByKey=new Map(goods.map(g=>[g.key,g]));
  const balances=new Map<string,Balance>(); const flows: Flow[]=[];
  const industrialInputs:IndustrialInput[]=[];
  const importBlockers: {city:string; good:string; unmet:number; reason:string; source:string|null}[]=[];
  const diagnostics: {producer:string; good:string; capacity:number; realized:number; factors:Record<string,number>;
    jobs_capacity?:number; employed?:number; staffing_ratio?:number; potential_output?:number;
    rural_population?:number; rural_workforce?:number; rural_workforce_employed?:number; labor_origin?:'rural';
    inputs?:{good:string;required:number;supplied:number}[]; bottleneck?:string|null;
    blocked:string|null; delivery_path?:string[];
    /** Observational: quality and origin city of the lots this producer actually consumed. */
    input_lots?:{good:string;qty:number;quality:number;origins:Record<string,number>;kind?:string}[];
    /** Staged fuel (C with fallback): physical coverage of the batch and output lost to the fallback. */
    fuel?:{coverage:number;fallback:number;batch:number;fueled:number;unfueled:number;lost_output:number;consumed:Record<string,number>}}[]=[];
  const priorFame=new Map(snapshot.fame.map(f=>[key(f.city,f.good),f]));
  // Same mutable rows, indexed by city and product without allocating a composite
  // string for each lookup. Keep balances in first-touch order for settlement.
  const stockByCity=new Map(cities.map(c=>[c.id,new Map<string,Balance>()]));
  const stock=(city:string,good:string):Balance=>{
    const local=stockByCity.get(city);
    const cached=local?.get(good);
    if(cached)return cached;
    if(!local||!goodByKey.has(good)) throw Error(`Invalid economy reference ${city}/${good}`);
    const b:Balance={city,good,opening:0,produced_household:0,produced_node:0,produced_facility:0,produced_district:0,
      consumed_household:0,consumed_state:0,consumed_as_input:0,imported:0,exported:0,stored:0,lost_spoilage:0,
      lost_decay:0,lost_transport:0,lost_discard:0,lost_site_delivery:0,
      unmet_demand:0,demand:0,quality:1,gross_output_value:0,intermediate_value:0,extraction_value:0,capex:0};
    local.set(good,b);
    balances.set(key(city,good),b);
    return b;
  };
  const available=(b:Balance)=>Math.max(0,b.opening+produced(b)+b.imported-b.exported-b.consumed_household-b.consumed_state-b.consumed_as_input-b.lost_spoilage);
  // QUALITY LOTS: an in-pass composition of each balance's physical stock (not a second ledger —
  // quantities always equal available(b)). Each lot keeps its quality and origin city. Drains that
  // are not lot-aware (households, state, spoilage) remove proportionally; producers and exports
  // draw actual lots FIFO, so consumed quality is that of the batch used, not the city average.
  type Lot={qty:number;quality:number;origin:string};
  const lots=new Map<Balance,Lot[]>();
  const syncLots=(b:Balance)=>{const l=lots.get(b)||[];lots.set(b,l);const total=l.reduce((s,x)=>s+x.qty,0),avail=available(b);
    if(total>C.epsilon&&Math.abs(total-avail)>1e-12){const f=avail/total;for(const x of l)x.qty*=f;}
    else if(total<=C.epsilon&&avail>C.epsilon){l.length=0;l.push({qty:avail,quality:b.quality,origin:b.city});}
    for(let i=l.length-1;i>=0;i--)if(l[i].qty<=1e-12)l.splice(i,1);return l;};
  const requality=(b:Balance)=>{const l=lots.get(b)||[],t=l.reduce((s,x)=>s+x.qty,0);
    if(t>C.epsilon)b.quality=l.reduce((s,x)=>s+x.qty*x.quality,0)/t;};
  /** Call BEFORE the ledger counters change: adds a lot to the current composition. */
  const pushLot=(b:Balance,qty:number,quality:number,origin:string)=>{if(qty<=0)return;const l=syncLots(b);
    const same=l.find(x=>x.origin===origin&&Math.abs(x.quality-quality)<1e-12);if(same)same.qty+=qty;else l.push({qty,quality,origin});
    const t=l.reduce((s,x)=>s+x.qty,0);b.quality=l.reduce((s,x)=>s+x.qty*x.quality,0)/t;};
  /** Call BEFORE the ledger counters change: removes `amount` FIFO and returns the drawn lots. */
  /** FIFO among lots with quality ≥ minQ (default: all lots). */
  const drawLots=(b:Balance,amount:number,minQ=-Infinity):Lot[]=>{const l=syncLots(b),out:Lot[]=[];let rest=amount;
    for(let i=0;rest>1e-12&&i<l.length;){const x=l[i];if(x.quality<minQ-1e-12){i++;continue;}
      const take=Math.min(x.qty,rest);out.push({...x,qty:take});x.qty-=take;rest-=take;if(x.qty<=1e-12)l.splice(i,1);else i++;}
    if(rest>1e-12)out.push({qty:rest,quality:b.quality,origin:b.city});return out;};
  /** Physical quantity in lots meeting a recipe's minimum quality (the actual allocatable batch). */
  const eligibleQty=(b:Balance,minQ:number)=>minQ<=0?available(b):syncLots(b).reduce((t,x)=>t+(x.quality>=minQ-1e-12?x.qty:0),0);
  const lotQuality=(d:Lot[],fallback:number)=>{const t=d.reduce((s,x)=>s+x.qty,0);return t>0?d.reduce((s,x)=>s+x.qty*x.quality,0)/t:fallback;};
  const add=(b:Balance,qty:number,quality:number,channel:Channel,source=false)=>{
    pushLot(b,qty,quality,b.city);
    b[`produced_${channel}`]+=qty;b.gross_output_value+=qty*goodByKey.get(b.good)!.price*(1+quality*C.qualityPremium);
    if(source)b.extraction_value+=qty*goodByKey.get(b.good)!.price*(1+quality*C.qualityPremium);
  };
  // Lookup indexes (pure performance; same rows, same order as the former linear filters).
  const goodsByBasket=new Map<string,Good[]>();for(const g of goods)goodsByBasket.set(g.basket,[...(goodsByBasket.get(g.basket)||[]),g]);
  let industrialIndex:Map<string,any[]>|null=null,industrialIndexed=-1;
  const industrialInputsOf=(city:string,good:string)=>{if(!industrialIndex||industrialIndexed!==industrialInputs.length){industrialIndex=new Map();
    for(const x of industrialInputs){const k=`${x.city}::${x.good}`;let a=industrialIndex.get(k);if(!a){a=[];industrialIndex.set(k,a);}a.push(x);}industrialIndexed=industrialInputs.length;}
    return industrialIndex.get(`${city}::${good}`)||[];};
  /** Bounded endogenous price. Reads the ledger, never creates or destroys physical units. */
  const priceDetail=(city:string,good:string):PriceRow=>{
    const b=stock(city,good),g=goodByKey.get(good)!,c=cityById.get(city)!;
    const supply=b.opening+produced(b)+b.imported-b.lost_spoilage;
    const material=industrialInputsOf(city,good);
    const need=b.demand+material.reduce((t,x)=>t+x.planned,0)+Math.max(0,b.consumed_as_input-material.reduce((t,x)=>t+x.used,0));
    const coverage=need>C.epsilon?supply/need:(supply>C.epsilon?2:1);
    let substitutes=0;
    for(const s of goodsByBasket.get(g.basket)||[]){
      if(s.key!==good&&s.substitutability>0)substitutes+=available(stock(city,s.key));
    }
    const relief=1/(1+substitutes*Math.max(0.01,g.substitutability)/Math.max(1,need))
      /(1+n(c.storage)*C.priceStorageRelief);
    const shortage=Math.max(0,1-Math.min(1,coverage)),glut=Math.min(1,Math.max(0,coverage-1));
    const scarcity=Math.min(C.priceCeiling,Math.max(C.priceFloor,
      1+C.priceScarcityGain*shortage*relief/Math.max(0.25,g.substitutability)-C.priceGlutRelief*glut));
    const fame=priorFame.get(key(city,good));
    const fameFactor=fame?.created!=null&&fame.fame>0?1+C.famePremium*fame.fame/100:1;
    const qualityFactor=1+b.quality*C.qualityPremium;
    return {city,good,base_price:g.price,local_price:g.price*scarcity*qualityFactor*fameFactor,
      scarcity_factor:scarcity,quality_factor:qualityFactor,fame_factor:fameFactor,coverage,
      demand:need,supply,imported:b.imported,substitutability:g.substitutability};
  };
  const priceOf=(city:string,good:string)=>priceDetail(city,good).local_price;

  for(const o of snapshot.opening){const b=stock(o.city,o.good),g=goodByKey.get(o.good)!;
    const ol=(o.lots||[]).filter(x=>n(x.qty)>0),olq=ol.reduce((s,x)=>s+n(x.qty),0);
    // Carried lots are trusted only when they reconcile with the canonical quantity; else one lot.
    if(ol.length&&Math.abs(olq-n(o.qty))<=1e-6*Math.max(1,n(o.qty)))for(const x of ol){const q=n(x.qty)*n(o.qty)/olq;pushLot(b,q,n(x.quality),x.origin||o.city);b.opening+=q;}
    else{pushLot(b,n(o.qty),n(o.quality),o.city);b.opening+=n(o.qty);}
    const decay=n(o.qty)*clamp(g.storageLoss/(1+cityById.get(o.city)!.storage));b.lost_spoilage+=decay;b.lost_decay+=decay;}
  const workforce=new Map(cities.map(c=>{const urban=c.urbanClasses??c.classes;return [c.id,computeWorkforceBreakdown([{
    population_peasants:urban.peasants,population_burghers:urban.burghers,
    population_clerics:urban.clerics,population_warriors:urban.warriors}],0.1,c.activePopModifier??0,c.maxMobModifier??0,c.soldiers)];}));
  const sectorFactor=(c:City,sector:Sector)=>{
    const raw={...C.sectors,...c.labor};const sum=Object.values(raw).reduce((a,b)=>a+n(b),0);
    return sum>0 ? n(raw[sector])/Math.max(1,sum)/C.sectors[sector] : 0;
  };
  const stateDemand=new Map<string,number>();
  const laborUsed=new Map<string,number>();
  // Demand components are filled after the labour market, because operational and civic demand
  // depend on how many jobs are actually staffed. See the DEMAND PASS below.
  const demandComponents=new Map<string,Record<DemandChannel,number>>();
  const choice:any[]=[];
  const budgetCaps=new Map<string,{planned_spend:number;budget:number|null;scale:number;funded_spend:number;constrained:boolean;mode:string;rural_planned_spend?:number;rural_budget?:number|null;rural_funded_spend?:number;rural_scale?:number;urban_planned_spend?:number;urban_budget?:number|null;urban_funded_spend?:number;urban_scale?:number}>();
  const componentsOf=(city:string,good:string)=>{const k=key(city,good);let c=demandComponents.get(k);
    if(!c){c=emptyChannels();demandComponents.set(k,c);}return c;};
  const addChannel=(city:string,good:string,channel:DemandChannel,qty:number)=>{
    if(!(qty>0))return;const c=componentsOf(city,good);c[channel]+=qty;};
  /** Substitution moves unmet demand in the same state-first order as physical consumption. */
  const shiftChannels=(city:string,from:string,to:string,removed:number,added:number,stateRemoved:number)=>{
    const src=componentsOf(city,from),dst=componentsOf(city,to);
    const householdChannels=new Set<DemandChannel>(['household_need','household_discretionary','fame']);
    for(const household of [false,true]){
      const channels=DEMAND_CHANNELS.filter(ch=>householdChannels.has(ch)===household);
      const total=channels.reduce((sum,ch)=>sum+src[ch],0);
      const moved=household?removed-stateRemoved:stateRemoved;
      if(total<=C.epsilon||moved<=0)continue;
      for(const ch of channels){const amount=moved*src[ch]/total;
        src[ch]=Math.max(0,src[ch]-amount);dst[ch]+=amount*added/removed;}
    }
  };

  const graph=buildRouteGraph(snapshot.edges);const reserved=new Map<string,number>();
  type Path=RoutePath<Edge>;
  const edgeById=new Map(snapshot.edges.map((e:any)=>[e.id,e]));
  const routeCache=new Map<string,Path|null>();
  const routeTrees=new Map<string,{dist:Map<string,number>;prev:Map<string,Edge>}>();
  // Shared landed-route model (landedRoute.ts): the same path/cost AUTO planning estimates with.
  const route=(from:string,to:string,g:Good,ignoreReservations=false):Path|null=>{
    const frictionClass=routeFrictionClass(g);
    const k=`${from}>${to}:${frictionClass}`;
    let p=routeCache.get(k);
    if(p===undefined){const treeKey=`${from}:${frictionClass}`;let tree=routeTrees.get(treeKey);
      if(!tree){tree=shortestTree(graph,from,g);routeTrees.set(treeKey,tree);}
      p=tracePath(tree,from,to,g);routeCache.set(k,p);}
    if(p===null)return null;
    return {...p,capacity:Math.min(...p.edges.map(e=>(e.capacity-(ignoreReservations?0:reserved.get(e.id)||0))/Math.max(1,g.bulk)),Infinity)};
  };
  const bestFame=(dst:City,g:Good)=>{let best={fame:0,origin:null as string|null};
    for(const f of snapshot.fame)if(f.good===g.key&&f.created!=null&&f.fame>best.fame&&fameReachable(f,dst,g))best={fame:f.fame,origin:f.city};return best;};
  const tradeBlocked=(a:City,b:City)=>!!snapshot.blockedTrade?.some(([x,y])=>(a.owner===x&&b.owner===y)||(a.owner===y&&b.owner===x));
  /** Origin-specific, route-reachable fame: an unreachable or war-blocked brand never shapes demand. */
  const fameReachable=(f:Fame,dst:City,g:Good)=>{if(f.city===dst.id)return true;const o=cityById.get(f.city);
    return !!o&&!tradeBlocked(o,dst)&&usablePath(route(o.cell,dst.cell,g,true));};
  const service=(c:City)=>c.market*C.marketPull+c.storage*C.storagePull+c.admin*C.adminPull+(graph.get(c.cell)?.length||0)*C.centralityPull;
  const hubs=new Map<string,string>();
  // Hub scores only use the friction class and static city data. Keep
  // per-good assignments in their original order for the public ledger.
  const freightClasses=new Map(goods.map(g=>[g.key,routeFrictionClass(g)]));
  const childrenByHub=new Map<string,Set<string>>();
  for(const c of cities){
    const nearest=new Map<string,string>();
    for(const g of goods){
      const group=freightClasses.get(g.key)!;
      let best=nearest.get(group);
      if(best===undefined){
        best=c.id;
        let score=0;
        for(const h of cities){
          if(h.id===c.id||service(h)<=service(c))continue;
          const p=route(c.cell,h.cell,g,true);
          if(!p)continue;
          const a=service(h)*Math.max(0.1,h.security)/Math.pow(1+p.cost,C.hubDistanceExponent);
          if(a>score&&p.cost<C.regionalReach){best=h.id;score=a;}
        }
        nearest.set(group,best);
      }
      if(best===c.id)continue;
      hubs.set(key(c.id,g.key),best);
      let children=childrenByHub.get(best);
      if(!children)childrenByHub.set(best,children=new Set());
      children.add(c.id);
    }
  }
  /** Quality of the lots a FIFO draw of `amount` (only lots ≥ minQ) would take — read-only peek. */
  const peekQuality=(b:Balance,amount:number,minQ=-Infinity)=>{let rest=amount,q=0,t=0;
    for(const x of syncLots(b)){if(rest<=1e-12)break;if(x.quality<minQ-1e-12)continue;const take=Math.min(rest,x.qty);q+=take*x.quality;t+=take;rest-=take;}
    return t>C.epsilon?q/t:b.quality;};
  /** Canonical LANDED cost of one delivered unit of g from src to dst (productMarket.landedInputCost).
   *  Factory input: the source price is valued at the quality of the lots that would actually ship
   *  (eligible ≥ minQ, FIFO), NOT the city average, and never carries fame (fame = consumer WTP only).
   *  base × scarcity × (1 + eligibleQuality × premium): quality applied exactly once. */
  const landed=(src:City,dst:City,g:Good,minQ=-Infinity,wanted=Infinity)=>{const p=route(src.cell,dst.cell,g);if(!p||p.loss>=1||p.capacity<=0)return null;
    const policy=IDEOLOGIES[src.ideology]||IDEOLOGIES.customary_local,targetPolicy=IDEOLOGIES[dst.ideology]||IDEOLOGIES.customary_local;
    const sd=priceDetail(src.id,g.key),eq=peekQuality(stock(src.id,g.key),wanted,minQ),qf=1+eq*C.qualityPremium;
    return {...landedInputCost({sourcePrice:sd.base_price*sd.scarcity_factor*qf,transport:p.cost*policy.merchantFriction,tolls:p.tolls,
      tariffRate:targetPolicy.tariff,destinationPrice:priceOf(dst.id,g.key),risk:p.risk,loss:p.loss}),
      eligible_quality:eq,source_scarcity_factor:sd.scarcity_factor,source_quality_factor:qf};};
  /** Why the last household-ward transfer into a city×good was refused; diagnostics only, never alters stock. */
  type TradeRefusal='trade_blocked'|'route_unreachable'|'beyond_reach'|'margin_unprofitable'|'route_capacity'|'source_retained'|'source_empty';
  const tradeRefusals=new Map<string,{reason:TradeRefusal;source:string}>();
  /** Last refusal a factory input pull got from a source that actually held stock (diagnostics only). */
  const inputRefusals=new Map<string,TradeRefusal|'landed_cost_cap'|'haul_exceeds_value'>();
  const refuse=(src:City,dst:City,g:Good,why:string,r:TradeRefusal)=>{
    // A source that holds nothing must not overwrite the refusal of a real holder.
    if(why==='production_input'){if(available(stock(src.id,g.key))>C.minLot)inputRefusals.set(key(dst.id,g.key),r);return 0;}
    if(why!=='household_consumption'&&why!=='regional_redistribution')return 0;
    const k=key(dst.id,g.key),prev=tradeRefusals.get(k);
    const empty=available(stock(src.id,g.key))<=C.minLot;
    if(!prev||!empty||prev.reason==='source_empty')tradeRefusals.set(k,{reason:empty?'source_empty':r,source:empty?null as any:src.id});
    return 0;};
  const transfer=(src:City,dst:City,g:Good,wanted:number,reason:string,via:string[]=[],keep=0,minQ=-Infinity)=>{
    // Exact fast path: from an empty source every branch below ends in refuse(), and refuse() of an
    // empty source records the same outcome whatever the reason — skip routing/pricing entirely.
    if(available(stock(src.id,g.key))<=C.minLot){if(!tradeBlocked(src,dst)&&(src.id===dst.id||wanted<C.minLot))return 0;return refuse(src,dst,g,reason,'source_empty');}
    if(tradeBlocked(src,dst))return refuse(src,dst,g,reason,'trade_blocked');
    if(src.id===dst.id||wanted<C.minLot)return 0;const p=route(src.cell,dst.cell,g);if(!p||p.loss>=1)return refuse(src,dst,g,reason,'route_unreachable');
    const policy=IDEOLOGIES[src.ideology]||IDEOLOGIES.customary_local;
    const targetPolicy=IDEOLOGIES[dst.ideology]||IDEOLOGIES.customary_local;
    const b=stock(src.id,g.key),db=stock(dst.id,g.key);const fame=priorFame.get(key(src.id,g.key));
    const branded=fame?.created!=null&&fame.fame>0;
    const premium=branded?C.famePremium*fame!.fame/100:0;
    // Acquisition value at origin NEVER carries fame: fame acts on destination WTP only.
    const unit=g.price*(1+b.quality*C.qualityPremium);
    // Industrial inputs are pulled by factories, not by shoppers: they reach further.
    const reach=(C.localReach+g.density+g.strategic*C.regionalReach+g.prestige*C.regionalReach+(branded?fame!.fame:0))
      *(reason==='production_input'?C.inputReachBonus:1);
    const transport=p.cost*policy.merchantFriction;
    if(p.cost>reach*policy.reach)return refuse(src,dst,g,reason,'beyond_reach');
    const sd=priceDetail(src.id,g.key),sourcePrice=branded?sd.local_price/Math.max(C.epsilon,sd.fame_factor):sd.local_price,dd=priceDetail(dst.id,g.key),destinationPrice=dd.local_price;
    const risk=p.edges.reduce((a,e)=>a+n(e.risk),0)*C.priceRiskCost*destinationPrice;
    // Origin-specific WTP: destination base valuation × the good's OWN origin fame premium
    // (destination's own fame factor removed). A factory buying an input pays no fame premium.
    const baseWTP=branded?dd.local_price/Math.max(C.epsilon,dd.fame_factor):destinationPrice;
    const destinationWTP=branded&&reason!=='production_input'?baseWTP*(1+premium):baseWTP;
    // ONE economics for every guard: sourcePrice + destination WTP + transport + tolls + tariff + risk.
    const margin=destinationWTP*(1-p.loss)*(1-targetPolicy.tariff)-sourcePrice-transport-p.tolls-risk;
    if(reason!=='production_input'&&margin<=g.price*C.arbitrageMargin)return refuse(src,dst,g,reason,'margin_unprofitable');
    // Factories are cost-driven: the physical haul must be worth the good, and the landed cost is capped.
    if(reason==='production_input'){
      // Two distinct guards, two distinct diagnostics (same formulas as before):
      // haul_exceeds_value = delivered value after loss/tolls/tariff ≤ freight; landed_cost_cap = landed > cap × base.
      const haulBad=(1-p.loss)*unit-transport-p.tolls-unit*targetPolicy.tariff<=0;
      const capBad=!haulBad&&(landed(src,dst,g,minQ,wanted)?.landed??Infinity)>g.price*PRODUCT_MARKET.maxLandedInputMultiple;
      if(haulBad||capBad){if(available(b)>C.minLot)inputRefusals.set(key(dst.id,g.key),haulBad?'haul_exceeds_value':'landed_cost_cap');return 0;}}
    // Realised sale value per delivered unit (gross trade — never GDP; only service margin is VA).
    const saleUnit=reason==='production_input'?unit:destinationWTP;
    // Quality-filtered sourcing: only lots meeting the buyer recipe's minQuality may be shipped.
    const shippable=minQ>0?Math.min(available(b)-keep,eligibleQty(b,minQ)):available(b)-keep;
    const qty=Math.min(Math.max(0,shippable),wanted/(1-p.loss),p.capacity)*targetPolicy.imports;
    if(qty<C.minLot){const r:TradeRefusal=available(b)<=keep+C.minLot?(available(b)<=C.minLot?'source_empty':'source_retained'):'route_capacity';return refuse(src,dst,g,reason,r);}const delivered=qty*(1-p.loss),before=available(db);
    void before;const drawn=drawLots(b,qty,minQ),shippedQuality=lotQuality(drawn,b.quality);
    for(const x of drawn)pushLot(db,x.qty*delivered/qty,x.quality,x.origin); // lots keep origin + quality in transit
    b.exported+=qty;db.imported+=delivered;requality(b);
    // Lost transport quantity is recorded at destination as import+loss for conservation.
    db.imported+=qty-delivered;db.lost_spoilage+=qty-delivered;db.lost_transport+=qty-delivered;
    for(const e of p.edges)reserved.set(e.id,(reserved.get(e.id)||0)+qty*Math.max(1,g.bulk));
    const tolls=qty*(p.tolls+saleUnit*targetPolicy.tariff);
    flows.push({good:g.key,source:src.id,destination:dst.id,qty,delivered,quality:shippedQuality,gross_value:delivered*saleUnit,
      transport_cost:qty*transport,tolls,net_value:delivered*saleUnit-qty*transport-tolls,reason:branded&&reason==='household_consumption'?'famous_good_demand':reason,
      path:p.cells,edges:p.edges.map(e=>e.id),via_hubs:via.filter(id=>p.cells.includes(cityById.get(id)?.cell||'')),famous:branded?key(src.id,g.key):null,
      source_price:sourcePrice,destination_price:destinationPrice,destination_wtp:destinationWTP,expected_margin:margin*delivered});return delivered;

  };
  // Resolve upstream recipes before their customers, independently of database UUIDs.
  // Repeated passes still handle alternative/cyclic recipes with opening inventories.
  const depths=new Map<string,number>();
  const depth=(good:string,seen=new Set<string>()):number=>{
    if(depths.has(good))return depths.get(good)!;
    if(seen.has(good))return Infinity;
    const next=new Set(seen).add(good),recipes=snapshot.producers.filter(p=>p.recipe.good===good);
    const value=recipes.length?Math.min(...recipes.map(p=>p.recipe.inputs.length?
      1+Math.max(...p.recipe.inputs.map(i=>depth(i.good,next))):0)):0;
    if(Number.isFinite(value))depths.set(good,value);
    return value;
  };
  const producers=[...snapshot.producers].sort((a,b)=>Number(b.source)-Number(a.source)||
    depth(a.recipe.good)-depth(b.recipe.good)||a.id.localeCompare(b.id));
  const pending=new Map(producers.map(p=>[p.id,p]));
  const realized=new Map<string,number>();
  // ── LABOUR MARKET ────────────────────────────────────────────────────────────────────
  // Structures declare jobs; the city fills them from the civilian workforce of the sector.
  // No worker is counted twice, employment never exceeds supply nor declared jobs.
  const producerSector=(p:Producer)=>BASKET_SECTOR[goodByKey.get(p.recipe.good)?.basket||'']||'crafting';
  /** One coefficient for both the labour planner and the production ledger.
   * A planner assuming the old penalty reserves too many critical-source workers,
   * crowding out fuel/processing/exports after output is recalibrated. */
  const producerStability=(p:Producer,c:City,g:Good)=>p.source &&
    ['staple_food','drinking_water','fuel'].includes(g.basket)
      ? Math.max(C.criticalSourceStabilityFloor,
          C.criticalSourceAutonomy+(1-C.criticalSourceAutonomy)*clamp(c.stability))
      : clamp(c.stability);
  /**
   * HEADCOUNT. A producing structure declares its crew (ECONOMY.structureJobsBase at level 1,
   * doubling per level). Jobs are split between its recipe lines by allocation, so a structure
   * never employs more people than it declares, whatever recipes it happens to run.
   */
  const jobsOf=(p:Producer)=>{
    const declared=p.jobs!==undefined?n(p.jobs):(n(p.capacity)>0?C.structureJobsBase:0);
    return declared*clamp(p.allocation)*clamp(p.staffing);
  };

  /** Household need of a basket (same formula as basketDemandChannels.household_need). */
  const subsistenceNeed=(c:City,basket:string)=>{
    const weightedPop=Object.entries(DEMAND_WEIGHTS[basket]||{}).reduce((s,[k,w])=>s+n(c.classes[k])*w,0);
    return basketDemandChannels(basket,{weightedPop,populationRate:C.populationDemand} as DemandInput).household_need||0;};
  const referencePrice=(c:City,g:Good)=>snapshot.priorPrices?.[key(c.id,g.key)]??g.price*(1+stock(c.id,g.key).quality*C.qualityPremium);
  /** One product-choice calculation, shared by household demand and the perishable labour ceiling. */
  const productChoiceCache=new Map<string,{options:Good[];shares:ReturnType<typeof demandShares>}>();
  const productDemandChoice=(c:City,basket:string)=>{
    const cacheKey=key(c.id,basket),cached=productChoiceCache.get(cacheKey);if(cached)return cached;
    const options=goods.filter(g=>g.basket===basket&&(g.finalUse??g.stage!=='intermediate'));
    const budget=snapshot.budget?.[c.id],afford=budget?clamp(budget.affordability):1;
    const offer=options.map(g=>stock(c.id,g.key).opening+producers.filter(p=>p.city===c.id&&p.recipe.good===g.key).reduce((s,p)=>s+n(p.capacity)*clamp(p.allocation),0));
    const offerTotal=offer.reduce((a,b)=>a+b,0),avgPrice=options.length?options.reduce((a,g)=>a+referencePrice(c,g),0)/options.length:0;
    const shares=demandShares(options.map((g,i)=>({good:g.key,basket,referencePrice:referencePrice(c,g),basketAveragePrice:avgPrice,
      quality:stock(c.id,g.key).quality,fame:bestFame(c,g).fame,
      familiarity:snapshot.familiarity?.[c.id]?.[g.key]??0,prevalence:offerTotal>0?offer[i]/offerTotal:1/options.length,
      coastal:c.coastal,affordability:afford,substitutability:g.substitutability})));
    const result={options,shares};productChoiceCache.set(cacheKey,result);return result;
  };
  /** One output-per-worker estimate for both subsistence priority and the perishable demand ceiling. */
  const subsistenceOutputPerJob=(p:Producer,c:City)=>{
    const jobs=jobsOf(p),g=goodByKey.get(p.recipe.good);if(jobs<=C.epsilon||!g)return 0;
    return n(p.capacity)*clamp(p.allocation)*producerStability(p,c,g)*clamp(p.logistics)*DEMAND.toolProductivityFloor/jobs;
  };
  const laborSupply=(c:City,sector:Sector)=>workforce.get(c.id)!.workforce*C.sectors[sector]*sectorFactor(c,sector);
  const ruralProducers=producers.filter(p=>p.ruralLabor);
  const ruralEmployed=allocateRuralLabor(new Map(ruralProducers.map(p=>[p.ruralLabor?.cell||'',p.ruralLabor?.population||0])),
    ruralProducers.map(p=>({id:p.id,cell:p.ruralLabor?.cell||'',jobs:jobsOf(p)})));
  const employed=new Map<string,number>(ruralEmployed);
  const ruralLaborByCity=new Map<string,{available:number;employed:number;jobs:number;cells:Set<string>}>();
  for(const p of ruralProducers){
    const stat=ruralLaborByCity.get(p.city)||{available:0,employed:0,jobs:0,cells:new Set<string>()};
    const cell=p.ruralLabor!.cell;
    if(!stat.cells.has(cell)){stat.cells.add(cell);stat.available+=Math.floor(n(p.ruralLabor!.population)*RURAL_WORKFORCE_SHARE);}
    stat.employed+=ruralEmployed.get(p.id)||0; stat.jobs+=jobsOf(p);
    ruralLaborByCity.set(p.city,stat);
  }
  const laborMetrics:CityLabor[]=[];
  const serviceLabor=new Map<string,{infrastructure:number;jobs:number;employed:number;staffing:number}>();
  /**
   * LABOUR MOBILITY. Share of idle labour able to cross into another sector this turn. Guilds,
   * administration, markets and stability raise it, so structural unemployment is a problem the
   * player can act on instead of an invisible rounding rule.
   */
  const mobilityOf=(c:City)=>{const m=C.laborMobility;
    return Math.max(0,Math.min(m.max,m.base+n(c.guild)*m.guild+n(c.admin)*m.admin+Math.max(0,n(c.market))*m.market+clamp(c.stability)*m.stability));};
  for(const c of cities){
    const sectors:CityLabor['sectors']={};let jobsTotal=0,employedTotal=0,supplyTotal=0;
    // When merchants are active, prefer a locally supplied chain over a
    // high-output kitchen with no ingredients. This only ranks existing jobs.
    // Outside suppliers remain eligible and the production pass alone draws stock.
    const crewRank=new Map<string,number>();
    if(snapshot.merchants?.length){
      const local=producers.filter(p=>p.city===c.id&&jobsOf(p)>C.epsilon&&p.capacity>C.epsilon&&p.logistics>C.epsilon);
      const inputs=new Map(local.map(p=>[p,p.recipe.inputs.filter(i=>!isFactor(i)&&!isStaged(i)&&i.qty>C.epsilon)]));
      const supported=new Set<string>();
      for(const p of local)for(const i of inputs.get(p)!){
        if(stock(c.id,i.good).opening>C.epsilon)supported.add(i.good);
      }
      // Expand from real opening lots and direct sources. A circular chain
      // without a seed never qualifies for priority.
      for(let depth=0;depth<C.maxProductionPasses;depth++){
        const next=new Set<string>();
        for(const p of local){
          if(crewRank.has(p.id)||!inputs.get(p)!.every(i=>supported.has(i.good)))continue;
          crewRank.set(p.id,depth+1);
          next.add(p.recipe.good);
        }
        if(!next.size)break;
        for(const good of next)supported.add(good);
      }
    }
    const crewOrder=(a:{p:Producer;per:number},b:{p:Producer;per:number})=>
      (crewRank.get(a.p.id)??Infinity)-(crewRank.get(b.p.id)??Infinity)||b.per-a.per||a.p.id.localeCompare(b.p.id);
    // Pass 1: every sector's own labour pool and its own jobs (goods lines + trade services).
    const plan=(Object.keys(C.sectors) as Sector[]).map(sector=>{
      const supply=laborSupply(c,sector);
      const own=producers.filter(p=>p.city===c.id&&!p.ruralLabor&&producerSector(p)===sector);
      const goodsJobs=own.reduce((s,p)=>s+jobsOf(p),0);
      // TRADE SERVICES: formal market/warehouse/port capacity creates service jobs; they are filled
      // from logistics labour left after goods producers (one labour market, deterministic order).
      const infra=sector==='logistics'?Math.max(0,n(c.market)+n(c.storage)-n(c.commercialBaseline)):0;
      const serviceJobs=infra*PRODUCT_MARKET.serviceJobsPerCapacity;
      return {sector,supply,own,goodsJobs,serviceJobs,infra,jobs:goodsJobs+serviceJobs,transferred:0};
    });
    /**
     * Pass 2: RETRAINING. Idle labour in oversupplied sectors covers vacancies elsewhere, but only
     * up to the city's mobility. What stays idle next to an empty workshop is structural
     * unemployment — reported explicitly so it can be fixed, not silently hidden.
     */
    const mobility=mobilityOf(c);
    const surplus=plan.reduce((s,r)=>s+Math.max(0,r.supply-r.jobs),0);
    const deficit=plan.reduce((s,r)=>s+Math.max(0,r.jobs-r.supply),0);
    const moved=Math.min(surplus*mobility,deficit);
    if(moved>C.epsilon&&deficit>C.epsilon)for(const r of plan)r.transferred=moved*Math.max(0,r.jobs-r.supply)/deficit;
    /**
     * Pass 2b: CRITICAL RETRAINING. If a sector cannot crew its food/water/fuel-minimum jobs from its
     * own pool, workers above other sectors' own critical needs may cross over — still bounded by the
     * city's mobility, each person moved once (donor supply falls by exactly what the recipient gains).
     * Discretionary node/industry jobs never outrank a hungry, thirsty or cold household.
     */
    const critJobsOf=(r:typeof plan[number])=>{let jobs=0;
      for(const tier of SUBSISTENCE_TIERS)for(const basket of tier.baskets){let need=subsistenceNeed(c,basket)*tier.share;
        const cands=r.own.filter(p=>goodByKey.get(p.recipe.good)?.basket===basket&&jobsOf(p)>C.epsilon)
          .map(p=>({p,per:subsistenceOutputPerJob(p,c)}))
          .filter(x=>x.per>C.epsilon).sort(crewOrder);
        for(const {p,per} of cands){if(need<=C.epsilon)break;const take=Math.min(jobsOf(p),need/per);jobs+=take;need-=take*per;}}
      return jobs;};
    const crit=plan.map(r=>critJobsOf(r));
    const shortfall=plan.map((r,i)=>Math.max(0,crit[i]-r.supply-r.transferred));
    // Donors are sectors with no idle surplus (idle surplus already moves in pass 2), so nobody moves twice.
    const donor=plan.map((r,i)=>r.supply<=r.jobs+C.epsilon?Math.max(0,r.supply-crit[i])*mobility:0);
    const needCrit=shortfall.reduce((a,b)=>a+b,0),canGive=donor.reduce((a,b)=>a+b,0);
    const critMoved=Math.min(needCrit,canGive);
    const critOut=plan.map(()=>0);
    if(critMoved>C.epsilon)plan.forEach((r,i)=>{critOut[i]=critMoved*donor[i]/canGive;r.supply-=critOut[i];r.transferred+=critMoved*shortfall[i]/needCrit;});
    let priorityEmployed=0,perishableLimited=0;
    for(const r of plan){
      const available=r.supply+r.transferred;
      // PERISHABLE DEMAND CEILING. The subsistence pass still fills food/water first. Above
      // local need + one reserveTurns buffer, however, non-storable source output would be
      // guaranteed discard. Leave those declared jobs idle and give the remaining workers to
      // other producers in the SAME sector. Capacity, jobs and output per worker stay unchanged.
      const perishableCaps=new Map<string,number>();
      for(const tier of SUBSISTENCE_TIERS)for(const basket of tier.baskets){
        let target=subsistenceNeed(c,basket)*tier.share*(1+C.reserveTurns);
        const cands=r.own.filter(p=>p.source&&goodByKey.get(p.recipe.good)?.basket===basket&&goodByKey.get(p.recipe.good)?.storable===false&&jobsOf(p)>C.epsilon)
          .map(p=>({p,per:subsistenceOutputPerJob(p,c)}))
          .filter(x=>x.per>C.epsilon).sort(crewOrder);
        for(const {p,per} of cands){const cap=Math.min(jobsOf(p),Math.max(0,target)/per);
          perishableCaps.set(p.id,cap);target-=cap*per;}
      }
      const employmentJobs=(p:Producer)=>Math.max(0,Math.min(jobsOf(p),perishableCaps.get(p.id)??jobsOf(p)));
      for(const p of r.own)if(perishableCaps.has(p.id))perishableLimited+=Math.max(0,jobsOf(p)-employmentJobs(p));
      const goodsUsed=Math.min(available,r.own.reduce((s,p)=>s+employmentJobs(p),0));
      // SUBSISTENCE PRIORITY: inside the sector, crews for food and drinking water (then a fuel
      // minimum) are filled first, only up to the jobs needed for the city's household need;
      // the rest of the sector's workers are shared proportionally. Same people, same jobs —
      // output per worker is unchanged, nobody is counted twice.
      const assigned=new Map<string,number>();let left=goodsUsed,priority=0;
      for(const tier of SUBSISTENCE_TIERS){
        for(const basket of tier.baskets){
          let need=subsistenceNeed(c,basket)*tier.share;
          const cands=r.own.filter(p=>goodByKey.get(p.recipe.good)?.basket===basket&&jobsOf(p)>C.epsilon)
            .map(p=>({p,per:subsistenceOutputPerJob(p,c)}))
            .filter(x=>x.per>C.epsilon).sort(crewOrder);
          for(const {p,per} of cands){if(left<=C.epsilon||need<=C.epsilon)break;
            const take=Math.min(left,employmentJobs(p)-(assigned.get(p.id)||0),need/per);if(take<=C.epsilon)continue;
            assigned.set(p.id,(assigned.get(p.id)||0)+take);left-=take;need-=take*per;priority+=take;}
        }
      }
      const restJobs=r.own.reduce((s,p)=>s+Math.max(0,employmentJobs(p)-(assigned.get(p.id)||0)),0);
      const fill=restJobs>C.epsilon?Math.min(1,left/restJobs):0;
      for(const p of r.own)employed.set(p.id,(assigned.get(p.id)||0)+Math.max(0,employmentJobs(p)-(assigned.get(p.id)||0))*fill);
      priorityEmployed+=priority;
      const serviceEmployed=Math.min(r.serviceJobs,Math.max(0,available-goodsUsed));
      const filled=goodsUsed+serviceEmployed;
      if(r.sector==='logistics')serviceLabor.set(c.id,{infrastructure:r.infra,jobs:r.serviceJobs,employed:serviceEmployed,
        staffing:r.serviceJobs>C.epsilon?serviceEmployed/r.serviceJobs:0});
      sectors[r.sector]={labor_supply:r.supply,jobs_capacity:r.jobs,employed:filled,
        vacancies:Math.max(0,r.jobs-filled),labor_shortage:Math.max(0,r.jobs-available),
        transferred_in:r.transferred,
        ...(r.sector==='logistics'?{service_jobs:r.serviceJobs,service_employed:serviceEmployed}:{})};
      jobsTotal+=r.jobs;employedTotal+=filled;supplyTotal+=r.supply+critOut[plan.indexOf(r)];
    }
    const active=workforce.get(c.id)!.effectiveActivePop;
    const unemployed=Math.max(0,supplyTotal-employedTotal),vacancies=Math.max(0,jobsTotal-employedTotal);
    // Intentional perishable overcapacity is not labour-market demand: it must neither
    // masquerade as structural mismatch nor suppress the local wage through false vacancies.
    const marketVacancies=Math.max(0,vacancies-perishableLimited);
    const ruralStat=ruralLaborByCity.get(c.id)||{available:0,employed:0,jobs:0,cells:new Set<string>()};
    const ruralVacancies=Math.max(0,ruralStat.jobs-ruralStat.employed);
    laborMetrics.push({city:c.id,population:c.population,urban_population:c.urbanPopulation??c.population,rural_population:c.ruralPopulation??0,economically_active:active,
      available_workforce:workforce.get(c.id)!.workforce,employed_total:employedTotal,
      unemployed_total:unemployed,jobs_capacity:jobsTotal,vacancies_total:vacancies,
      rural_available_workforce:ruralStat.available,rural_employed:ruralStat.employed,
      rural_unemployed:Math.max(0,ruralStat.available-ruralStat.employed),rural_jobs_capacity:ruralStat.jobs,
      rural_vacancies:ruralVacancies,rural_employment_rate:ruralStat.available>0?ruralStat.employed/ruralStat.available:0,
      labor_mobility:mobility,retrained:moved+critMoved,
      // People idle while jobs stand empty: the mismatch itself, not a general labour shortage.
      structural_unemployed:Math.min(unemployed,marketVacancies),
      critical_priority_employed:priorityEmployed,perishable_demand_limited_jobs:perishableLimited,
      employment_rate:supplyTotal>C.epsilon?employedTotal/supplyTotal:0,
      unemployment_rate:supplyTotal>C.epsilon?Math.max(0,1-employedTotal/supplyTotal):0,sectors,
      wage_rate:localWage({supply:supplyTotal,vacancies:marketVacancies,unemployed}),service:serviceLabor.get(c.id)});
  }
  /** employed / jobs_capacity, clamped. Automated producers without declared labour run at their own staffing. */
  const staffingRatio=(p:Producer)=>{const jobs=jobsOf(p);
    return jobs>C.epsilon?clamp((employed.get(p.id)||0)/jobs):clamp(p.staffing)*(n(p.recipe.labor)>0?0:1);};
  // ── DEMAND PASS ──────────────────────────────────────────────────────────────────────
  // ONE canonical demand solver. Population creates NEEDS (and a little discretionary
  // consumption); everything else is demanded because the settlement actually does something:
  // staffed industry wears tools, building sites consume construction goods, institutions need
  // supplies, soldiers need military supply. Demand is a need budget per basket, not one full
  // demand for every substitute inside it.
  // A producer with an explicit B tools factor wears its own factor stock: never also city-level wear.
  const hasToolFactor=(p:Producer)=>p.recipe.inputs.some(i=>isFactor(i)&&goodByKey.get(i.good)?.basket==='tools');
  /** DERIVED B-factor demand (physical units of tools): expected wear at staffed capacity plus the gap
   *  between the factor requirement and opening stock. Expressed through the same industrial_operational
   *  channel, so tools explicitly declared as a factor still create replacement demand — exactly once. */
  const factorToolDemandOf=(c:City)=>{const need=new Map<string,{req:number;wear:number}>();
    for(const p of producers)if(p.city===c.id)for(const f of p.recipe.inputs)if(isFactor(f)&&goodByKey.get(f.good)?.basket==='tools'){
      const per=n(p.capacity)*clamp(p.allocation)*f.qty/Math.max(C.epsilon,p.recipe.qty),e=need.get(f.good)||{req:0,wear:0};
      e.req+=per;e.wear+=per*staffingRatio(p)*wearOf(f);need.set(f.good,e);}
    let total=0;for(const [g,e] of need)total+=e.wear+Math.max(0,e.req-stock(c.id,g).opening);return total;};
  const toolWearOf=(c:City)=>producers.filter(p=>p.city===c.id&&!hasToolFactor(p)).reduce((sum,p)=>{
    const basket=goodByKey.get(p.recipe.good)?.basket||'';
    return sum+n(p.capacity)*clamp(p.allocation)*staffingRatio(p)*toolIntensityOf(basket);},0)+factorToolDemandOf(c)/DEMAND.toolMaintenanceRate;
  const stockVolumeOf=(c:City)=>goods.reduce((sum,g)=>sum+stock(c.id,g.key).opening*Math.max(1,g.bulk),0);
  for(const c of cities){
    const labor=laborMetrics.find(l=>l.city===c.id);
    const input:DemandInput={
      weightedPop:0,populationRate:C.populationDemand,
      affluentShare:c.population>0?(n(c.classes.burghers)+n(c.classes.clerics))/c.population:0,
      market:n(c.market),toolWear:toolWearOf(c),
      adminWorkers:labor?.sectors.administration?.employed??0,adminInstitutions:n(c.admin),
      logisticsWorkers:labor?.sectors.logistics?.employed??0,
      stockVolume:stockVolumeOf(c),constructionProjects:n(c.constructionProjects),soldiers:n(c.soldiers),
    };
    // PASS 1 — plan every basket: functional need (channels) and two-level product shares.
    const budget=snapshot.budget?.[c.id],afford=budget?clamp(budget.affordability):1;
    const refPrice=(g:Good)=>snapshot.priorPrices?.[key(c.id,g.key)]??g.price*(1+stock(c.id,g.key).quality*C.qualityPremium);
    const plans:{basket:string;spec:any;options:Good[];shareOf:Map<string,number>;channels:ReturnType<typeof basketDemandChannels>}[]=[];
    for(const basket of BASKET_KEYS){
      const spec=basketSpec(basket)!;
      // Industrial intermediates receive demand from downstream recipes only.
      if(spec.class==='intermediate_only')continue;
      const {options,shares}=productDemandChoice(c,basket);if(!options.length)continue;
      // PRODUCT CHOICE: preference, region, familiarity, novelty, quality, fame and PREVIOUS
      // COMMITTED local price (bootstrap: base × quality). Shares split the functional need only.
      for(const s of shares)choice.push({city:c.id,basket,...s,fame_origin:bestFame(c,goodByKey.get(s.good)!).origin,reference_price:refPrice(goodByKey.get(s.good)!),functional_value:functionalValue(s.good,basket)});
      const weightedPop=Object.entries(DEMAND_WEIGHTS[basket]||{}).reduce((s,[k,w])=>s+n(c.classes[k])*w,0);
      plans.push({basket,spec,options,shareOf:new Map(shares.map(s=>[s.good,s.share])),channels:basketDemandChannels(basket,{...input,weightedPop})});
    }
    // PASS 2 — one hard monetary cap for household_discretionary + fame at reference prices.
    let householdPlanned=0;
    for(const pl of plans)for(const g of pl.options)householdPlanned+=pl.channels.household_discretionary*(pl.shareOf.get(g.key)??0)/functionalValue(g.key,pl.basket)*refPrice(g);
    let famePlanned=0;
    if(c.market>0)for(const f of snapshot.fame.filter(f=>f.created!=null&&f.fame>0&&f.city!==c.id)){const g=goodByKey.get(f.good);if(!g||!cityById.has(f.city)||!fameReachable(f,c,g))continue;
      famePlanned+=c.population*C.fameDemand*f.fame/100*refPrice(g)*(1+C.famePremium*f.fame/100);}
    const planned=householdPlanned+famePlanned;
    const ruralShare=c.population>0?clamp((c.ruralPopulation??0)/c.population):0;
    const ruralPlanned=householdPlanned*ruralShare;
    const urbanHouseholdPlanned=householdPlanned-ruralPlanned;
    const ruralBudget=budget?.rural_discretionary_budget??(budget?.discretionary_budget==null?null:budget.discretionary_budget*ruralShare);
    const urbanBudget=budget?.urban_discretionary_budget??(budget?.discretionary_budget==null?null:budget.discretionary_budget*(1-ruralShare));
    const ruralCap=discretionaryBudgetScale(ruralPlanned,ruralBudget);
    const urbanPlanned=urbanHouseholdPlanned+famePlanned;
    const urbanCap=discretionaryBudgetScale(urbanPlanned,urbanBudget);
    const householdScale=householdPlanned>0
      ? (ruralPlanned*ruralCap.scale+urbanHouseholdPlanned*urbanCap.scale)/householdPlanned : 1;
    const funded=ruralPlanned*ruralCap.scale+urbanPlanned*urbanCap.scale;
    const combinedBudget=ruralBudget==null||urbanBudget==null?budget?.discretionary_budget??null:ruralBudget+urbanBudget;
    const budgetMode=ruralPlanned<=0?urbanCap.mode:urbanPlanned<=0?ruralCap.mode:ruralCap.mode===urbanCap.mode?ruralCap.mode:'split_household_budgets';
    budgetCaps.set(c.id,{planned_spend:planned,budget:combinedBudget,scale:planned>0?funded/planned:1,
      funded_spend:funded,constrained:(ruralPlanned>0&&ruralCap.constrained)||(urbanPlanned>0&&urbanCap.constrained),mode:budgetMode,
      rural_planned_spend:ruralPlanned,rural_budget:ruralBudget,rural_funded_spend:ruralPlanned*ruralCap.scale,rural_scale:ruralCap.scale,
      urban_planned_spend:urbanPlanned,urban_budget:urbanBudget,urban_funded_spend:urbanPlanned*urbanCap.scale,urban_scale:urbanCap.scale});
    for(const {basket,spec,options,shareOf,channels} of plans){
      channels.household_discretionary*=householdScale;
      const total=channelTotal(channels);
      if(total<=0)continue;
      // Non-household channels (industry, institutions, construction, army) are state-side
      // consumption in the ledger; households consume needs and discretionary goods.
      const household=channels.household_need+channels.household_discretionary;
      // Functional need → physical units per product (÷ functional_value).
      for(const g of options){const share=shareOf.get(g.key)??0,b=stock(c.id,g.key),fv=functionalValue(g.key,basket);
        b.demand=total*share/fv;
        stateDemand.set(key(c.id,g.key),(total-household)*share/fv);
        for(const channel of DEMAND_CHANNELS)addChannel(c.id,g.key,channel,channels[channel]*share/fv);
      }
      // Population is NOT a goods producer. It supplies labour and demand only. The legacy
      // household emission stays behind an explicit flag for regression comparisons.
      if(C.householdProduction&&(C.householdBaskets as readonly string[]).includes(basket)){
        const baseline=options.find(g=>g.household===true)||options.find(g=>g.household===undefined&&g.stage==='household');
        if(baseline){let qty=(c.urbanPopulation??c.population)*C.householdRate*spec.intensity*workforce.get(c.id)!.workforceRatio*
          sectorFactor(c,BASKET_SECTOR[basket]||'crafting')*clamp(c.stability)*
          (BASKET_SECTOR[basket]==='farming'?1+c.irrigation*C.irrigationGain:1);
          const sector=BASKET_SECTOR[basket]||'crafting',lk=key(c.id,sector);
          const pool=workforce.get(c.id)!.workforce*C.sectors[sector]*sectorFactor(c,sector);
          qty=Math.min(qty,Math.max(0,pool-(laborUsed.get(lk)||0)));
          add(stock(c.id,baseline.key),qty,0,'household');
          laborUsed.set(lk,(laborUsed.get(lk)||0)+qty);}
      }
    }
  }
  /**
   * TOOL COVERAGE. Tools are durable operational support, not a hard recipe input: coverage
   * scales productivity softly between the configured floor and 1, so zero tools never means
   * zero production and no settlement can enter a tool death spiral.
   */
  const toolCoverage=new Map<string,number>();
  for(const c of cities){
    const toolGoods=goods.filter(g=>g.basket==='tools'&&(g.finalUse??g.stage!=='intermediate'));
    const demand=toolGoods.reduce((s,g)=>s+stock(c.id,g.key).demand,0);
    const supply=toolGoods.reduce((s,g)=>s+available(stock(c.id,g.key)),0);
    toolCoverage.set(c.id,demand>C.epsilon?Math.min(1,supply/demand):1);
  }
  const toolFactor=(p:Producer)=>!hasToolFactor(p)&&toolIntensityOf(goodByKey.get(p.recipe.good)?.basket||'')>0
    ?toolProductivityMultiplier(toolCoverage.get(p.city)??1):1;

  // Factories may use food surplus, never the last edible stock needed by residents.
  // The same rule applies to local processing and to industrial exports.
  const foodReserve=(c:City,g:Good)=>{
    if(g.basket!=='staple_food'||!(g.finalUse??g.stage!=='intermediate'))return 0;
    const edible=goods.filter(s=>s.basket==='staple_food'&&(s.finalUse??s.stage!=='intermediate'));
    const own=stock(c.id,g.key),ownNeed=Math.max(0,own.demand-own.consumed_household-own.consumed_state);
    // Nutrition equivalence, one canonical rule shared with household substitution:
    // need and supply are compared in functional-value units, so preference friction
    // (substitutability) never steals calories from the reserve. All edible goods today
    // have functional_value 1, i.e. one physical unit feeds the same regardless of taste.
    const fv=(s:Good)=>functionalValue(s.key,s.basket);
    const needNu=edible.filter(s=>s.key!==g.key).reduce((sum,s)=>{const b=stock(c.id,s.key);return sum+Math.max(0,b.demand-b.consumed_household-b.consumed_state)*fv(s);},0);
    const otherNu=edible.filter(s=>s.key!==g.key).reduce((sum,s)=>sum+available(stock(c.id,s.key))*fv(s),0);
    return ownNeed+Math.max(0,needNu-otherNu)/Math.max(C.epsilon,fv(g));
  };
  // Hubs and route costs are fixed for this solve. Never cache stock,
  // prices, or remaining freight capacity: transfer checks those live.
  const sourceOrder=new Map<string,City[]>();
  const inputSources=(c:City,g:Good)=>{
    const cacheKey=key(c.id,freightClasses.get(g.key)!);
    const cached=sourceOrder.get(cacheKey);
    if(cached)return cached;
    const hub=hubs.get(key(c.id,g.key));
    // Only direct hinterland siblings/parent/children are considered in local clearing.
    const ordered=cities.filter(s=>s.id!==c.id&&(s.id===hub||hubs.get(key(s.id,g.key))===c.id||
      (hub&&hubs.get(key(s.id,g.key))===hub))).sort((a,b)=>(route(a.cell,c.cell,g)?.cost??Infinity)-(route(b.cell,c.cell,g)?.cost??Infinity)||a.id.localeCompare(b.id));
    sourceOrder.set(cacheKey,ordered);
    return ordered;
  };
  /**
   * Stage two of industrial input sourcing: any reachable center on the same canonical route
   * graph, ranked by delivered economics. Raw and processed goods therefore travel long
   * distance to factories without needing household demand of their own.
   */
  const distantInputSources=(c:City,g:Good)=>{
    const local=new Set(inputSources(c,g).map(s=>s.id));
    return cities.filter(s=>s.id!==c.id&&!local.has(s.id)&&available(stock(s.id,g.key))>C.minLot&&!!route(s.cell,c.cell,g))
      .map(s=>({city:s,path:route(s.cell,c.cell,g)!,surplus:available(stock(s.id,g.key))}))
      .filter(x=>x.path.capacity>0&&x.path.loss<1)
      .sort((a,b)=>(a.path.cost+a.path.tolls)-(b.path.cost+b.path.tolls)||b.surplus-a.surplus||a.city.id.localeCompare(b.city.id))
      .map(x=>x.city);
  };
  // OBSERVATIONAL ONLY (diagnostic v2): per-unit landed components accumulated from the same
  // landed() values already used for ranking/costing. Never read by any decision.
  const LANDED_PARTS=['source','transport','tolls','tariff','risk','loss_cost'] as const;
  type LandedParts=Record<typeof LANDED_PARTS[number],number>;
  const acquisition=new Map<string,Map<string,{qty:number;cost:number;suppliers:any[];chosen:string|null;parts:LandedParts}>>();
  /** B factors: required stock = capacity × qty/batch; coverage claimed per city/good so two
   *  producers cannot both count the same tools. Saturating multiplier (floor..1), computed once. */
  const factorClaims=new Map<string,number>(),capitalCache=new Map<string,{mult:number;coverage:Record<string,number>}>();
  const capitalFactor=(p:Producer)=>{const hit=capitalCache.get(p.id);if(hit)return hit.mult;let mult=1;const coverage:Record<string,number>={};
    const c=cityById.get(p.city)!;
    for(const f of p.recipe.inputs.filter(isFactor)){
      const ig=goodByKey.get(f.good);
      if(!ig)throw Error(`Unknown factor input ${f.good}`);
      const k=key(p.city,f.good),req=n(p.capacity)*clamp(p.allocation)*f.qty/Math.max(C.epsilon,p.recipe.qty);
      if(req<=C.epsilon)continue;
      const claimed=factorClaims.get(k)||0;
      let free=Math.max(0,available(stock(p.city,f.good))-claimed);
      // Class B is durable productive capital: import the MISSING STOCK before claiming it,
      // using the same quality-aware, capacity-limited and diplomatic route as class A.
      // The transfer itself is NOT intermediate consumption; only subsequent wear is.
      let missing=Math.max(0,req-free);
      if(missing>=C.minLot&&staffingRatio(p)>C.epsilon){
        const suppliers=[...inputSources(c,ig),...distantInputSources(c,ig)]
          .map(s=>({s,cost:landed(s,c,ig,0,missing)})).filter(x=>!!x.cost)
          .sort((a,b)=>a.cost!.landed-b.cost!.landed||a.s.id.localeCompare(b.s.id));
        const acq=acquisition.get(p.id)||new Map();acquisition.set(p.id,acq);
        const rec=acq.get(f.good)||{qty:0,cost:0,suppliers:suppliers.slice(0,3).map(x=>({city:x.s.id,landed:x.cost!.landed,...x.cost})),chosen:null as string|null,
          parts:{source:0,transport:0,tolls:0,tariff:0,risk:0,loss_cost:0}};acq.set(f.good,rec);
        for(const {s,cost} of suppliers){
          if(missing<C.minLot)break;
          const sb=stock(s.id,ig.key);
          const keep=Math.max(foodReserve(s,ig),sb.demand-sb.consumed_household-sb.consumed_state,0);
          const got=transfer(s,c,ig,missing,'production_input',[],keep);
          if(got>0){
            rec.qty+=got;rec.cost+=got*cost!.landed;rec.chosen ??= s.id;
            for(const part of LANDED_PARTS)rec.parts[part]+=got*cost![part];
            missing-=got;
          }
        }
        free=Math.max(0,available(stock(p.city,f.good))-claimed);
      }
      const cov=Math.min(1,free/req);
      factorClaims.set(k,claimed+Math.min(free,req));
      coverage[f.good]=cov;mult=Math.min(mult,factorMultiplier(cov));
    }
    capitalCache.set(p.id,{mult,coverage});return mult;};
  // Register staffed active BOM demand ONCE, before sourcing. Missing stock must not erase
  // scarcity. B acquisition and C alternatives remain separate; no new physical demand channel.
  for(const p of producers){const c=cityById.get(p.city);if(!c)continue;
    const sector=BASKET_SECTOR[goodByKey.get(p.recipe.good)?.basket||'']||'crafting';
    const potential=n(p.capacity)*clamp(p.allocation)*staffingRatio(p)*clamp(c.stability)*clamp(p.logistics)*n(p.mastery)*toolFactor(p)*
      (sector==='farming'?1+c.irrigation*C.irrigationGain:1);
    for(const i of p.recipe.inputs)if(kindOf(i)==='material')industrialInputs.push({producer:p.id,city:p.city,good:i.good,
      planned:potential*i.qty/Math.max(C.epsilon,p.recipe.qty),local:0,imported:0,received:0,used:0,unmet:0,supplier:null,landed_unit_cost:null,blocked:null});
  }
  // Rural labour metadata on EVERY diagnostic (also early blocked/zero-output exits), so the
  // regional settlement projection never loses a cell's population or a blocked rural site.
  const ruralMeta=(p:Producer)=>p.ruralLabor?{rural_population:p.ruralLabor.population,rural_workforce:Math.floor(p.ruralLabor.population*RURAL_WORKFORCE_SHARE),rural_workforce_employed:employed.get(p.id)||0,labor_origin:'rural' as const}:{};
  for(let pass=0;pending.size&&pass<C.maxProductionPasses;pass++){
    let progress=false;
    for(const [id,p] of pending){const c=cityById.get(p.city),g=goodByKey.get(p.recipe.good);if(!c||!g)throw Error(`Invalid producer ${id}`);
      const remote=!!p.cell&&p.cell!==c.cell,delivery=remote?route(p.cell!,c.cell,g):null;
      if(remote&&(!delivery||delivery.loss>=1||delivery.capacity<=0)){
        if(!realized.has(id))diagnostics.push({producer:id,good:g.key,capacity:p.capacity,realized:0,factors:{logistics:0},jobs_capacity:jobsOf(p),employed:employed.get(id)||0,staffing_ratio:staffingRatio(p),...ruralMeta(p),blocked:'missing_local_delivery_route'});
        pending.delete(id);continue;
      }
      const sector=BASKET_SECTOR[g.basket]||'crafting';
      const jobs=jobsOf(p),staffed=staffingRatio(p);
      // POTENTIAL OUTPUT: what the staffed facility could make if supplied with its inputs.
      // Basic physical extraction can continue during a governance crisis. Stability
      // still penalises industry and discretionary goods normally; this limited floor
      // prevents essential production from collapsing harder as famine lowers stability.
      // Finite parcel harvest limits and actual staffed labour remain unchanged.
      const stability=producerStability(p,c,g);
      const factors={staffing:staffed,stability,logistics:clamp(p.logistics),mastery:n(p.mastery),
        infrastructure:sector==='farming'?1+c.irrigation*C.irrigationGain:1,tools:toolFactor(p),capital:capitalFactor(p)};
      const target=n(p.capacity)*clamp(p.allocation)*Object.values(factors).reduce((a,b)=>a*b,1);
      const desired=Math.max(0,target-(realized.get(id)||0));
      const labor={jobs_capacity:jobs,employed:employed.get(p.id)||0,staffing_ratio:staffed,potential_output:target,...ruralMeta(p)};
      let qty=desired;
      const inputPaths=new Map<string,Path>();
      const loadByEdge=new Map<string,number>();
      if(delivery)for(const edge of delivery.edges)loadByEdge.set(edge.id,Math.max(1,g.bulk));
      const flowInputs=p.recipe.inputs.filter(i=>!isFactor(i));
      if(remote)for(const i of flowInputs){const ig=goodByKey.get(i.good);if(!ig)throw Error(`Unknown input ${i.good}`);
        const path=route(c.cell,p.cell!,ig);if(!path||path.loss>=1){if(isStaged(i))continue;qty=0;break;}inputPaths.set(i.good,path);
        for(const e of path.edges)loadByEdge.set(e.id,(loadByEdge.get(e.id)||0)+i.qty/Math.max(C.epsilon,p.recipe.qty)*Math.max(1,ig.bulk)/(1-path.loss));
      }
      for(const [edge,load] of loadByEdge){const e=edgeById.get(edge)!;qty=Math.min(qty,Math.max(0,e.capacity-(reserved.get(edge)||0))/load);}
      if(!p.source&&!p.recipe.inputs.length){diagnostics.push({producer:id,good:g.key,capacity:p.capacity,realized:0,factors,...labor,inputs:[],blocked:'missing_recipe_inputs'});pending.delete(id);continue;}
      // INDUSTRIAL INPUT DEMAND scales from potential output, not from realized output: a staffed
      // mill demands grain before the grain arrives, through the canonical route engine.
      const inputs:{good:string;required:number;supplied:number}[]=[];
      let bottleneck:string|null=null;let stagedCovered=0;
      for(const i of flowInputs){const ig=goodByKey.get(i.good);if(!ig)throw Error(`Unknown input ${i.good}`);
        const staged=isStaged(i);if(staged&&p.cell&&p.cell!==c.cell&&!inputPaths.has(i.good))continue;
        const iq=kindOf(i)==='material'?p.recipe.minQuality:0; // C operating inputs are not quality-gated
        const deliveryRatio=1-(inputPaths.get(i.good)?.loss||0);
        const b=stock(c.id,i.good),required=(staged?Math.max(0,desired-stagedCovered):desired)*i.qty/Math.max(C.epsilon,p.recipe.qty)/deliveryRatio;
        // minQuality is checked on the lots that would actually be allocated, not the city average.
        const usable=()=>Math.max(0,Math.min(available(b)-foodReserve(c,ig),eligibleQty(b,iq)));
        const industrial=industrialInputsOf(c.id,i.good).find(x=>x.producer===id);
        if(industrial)industrial.local=Math.max(industrial.local,Math.min(industrial.planned,usable()));
        let missing=Math.max(0,required-usable());
        // SOURCING: every eligible supplier (hinterland + reachable centers) ranked by LANDED cost,
        // subject to route capacity, source reserve, quality and diplomacy inside transfer().
        // Ranked at the price of the lots that would actually ship (eligible ≥ minQuality), not the city average.
        const minQ=iq;
        // The first pass records diagnostic quotes even for empty sources.
        // On retries an empty source cannot supply a lot. Recheck live stock
        // before pricing, so newly produced inputs are still eligible.
        const quoted=acquisition.get(id)?.has(i.good);
        const suppliers=quoted&&missing<C.minLot?[]:[...inputSources(c,ig),...distantInputSources(c,ig)]
          .filter(s=>(!quoted&&minQ<=0)||eligibleQty(stock(s.id,ig.key),minQ)>=C.minLot)
          .map(s=>({s,cost:landed(s,c,ig,minQ,Math.max(missing,C.minLot))})).filter(x=>!!x.cost)
          .sort((a,b)=>a.cost!.landed-b.cost!.landed||a.s.id.localeCompare(b.s.id));
        const acq=acquisition.get(id)||new Map();acquisition.set(id,acq);
        const rec=acq.get(i.good)||{qty:0,cost:0,suppliers:suppliers.slice(0,3).map(x=>({city:x.s.id,landed:x.cost!.landed,...x.cost})),chosen:null as string|null,parts:{source:0,transport:0,tolls:0,tariff:0,risk:0,loss_cost:0}};acq.set(i.good,rec);
        for(const {s,cost} of suppliers){if(missing<C.minLot)break;
          const sb=stock(s.id,ig.key);if(eligibleQty(sb,minQ)<C.minLot)continue;
          // LOCAL PROCESSOR PRIORITY: a source keeps the input its own still-pending staffed
          // processors plan to use this pass (no transport) before exporting it (live TEST02 t26:
          // Pole's mill flour was shipped away while Pole's own bakeries idled).
          const localIndustrial=industrialInputsOf(s.id,ig.key).reduce((a,x)=>a+(pending.has(x.producer)?Math.max(0,x.planned-x.used):0),0);
          const got=transfer(s,c,ig,missing,'production_input',hubs.has(key(s.id,ig.key))?[hubs.get(key(s.id,ig.key))!]:[],Math.max(foodReserve(s,ig),sb.demand-sb.consumed_household-sb.consumed_state,0)+localIndustrial,minQ);
          if(got>0){rec.qty+=got;rec.cost+=got*cost!.landed;rec.chosen ??= s.id;for(const part of LANDED_PARTS)rec.parts[part]+=got*cost![part];}
          missing-=got;}
        const supplied=Math.min(required,usable());
        inputs.push({good:i.good,required,supplied});
        const allowed=usable()*p.recipe.qty/Math.max(C.epsilon,i.qty)*deliveryRatio;
        // Staged fuel never gates output: shortfall runs on the fallback (consumption below).
        if(staged){stagedCovered+=allowed;continue;}
        if(allowed<qty-C.epsilon)bottleneck=i.good;
        qty=Math.min(qty,allowed);
      }
      // Input imports above may reserve the same road as the local delivery.
      for(const [edge,load] of loadByEdge){const e=edgeById.get(edge)!;qty=Math.min(qty,Math.max(0,e.capacity-(reserved.get(edge)||0))/load);}
      if(qty<=C.epsilon){if(desired<=C.epsilon){diagnostics.push({producer:id,good:g.key,capacity:p.capacity,realized:0,factors,...labor,inputs,
        blocked:jobs>C.epsilon&&staffed<=C.epsilon?'no_workers':'capacity_labor_or_staffing'});pending.delete(id);}continue;}
      let inputValue=0,minQuality=Infinity;const inputLots:NonNullable<typeof diagnostics[number]['input_lots']>=[];
      // STAGED FUEL: the batch share covered by physical fuel (alternatives in order); the rest runs on
      // the fallback, so the same materials yield less output. Only stock actually present is drawn.
      const stagedInputs=flowInputs.filter(isStaged);let unfueled=qty;const fuelUse=new Map<KindedInput,number>();
      for(const i of stagedInputs){const ig=goodByKey.get(i.good)!,b=stock(c.id,i.good),lossF=1-(inputPaths.get(i.good)?.loss||0);
        const cover=Math.min(unfueled,Math.max(0,available(b)-foodReserve(c,ig))*p.recipe.qty/Math.max(C.epsilon,i.qty)*lossF);
        fuelUse.set(i,cover*i.qty/p.recipe.qty);unfueled-=cover;}
      const fallback=stagedInputs.length?Math.max(...stagedInputs.map(i=>fallbackOf(i)!)):1;
      const batch=qty;
      for(const i of flowInputs){const staged=isStaged(i),b=stock(c.id,i.good),amount=staged?(fuelUse.get(i)||0):qty*i.qty/p.recipe.qty,mat=kindOf(i)==='material';
        if(staged&&amount<=C.epsilon)continue;
        const shipped=amount/(1-(inputPaths.get(i.good)?.loss||0));
        // Quality of the batch actually drawn (FIFO lots), not the average of all city stock.
        const drawn=drawLots(b,shipped,mat?p.recipe.minQuality:-Infinity),usedQuality=lotQuality(drawn,b.quality),origins:Record<string,number>={};
        for(const x of drawn)origins[x.origin]=(origins[x.origin]||0)+x.qty;
        inputLots.push({good:i.good,qty:shipped,quality:usedQuality,origins,kind:kindOf(i)});
        const industrial=industrialInputsOf(c.id,i.good).find(x=>x.producer===id);if(industrial)industrial.used+=amount;
        b.consumed_as_input+=amount;b.lost_spoilage+=shipped-amount;b.lost_transport+=shipped-amount;b.lost_site_delivery=(b.lost_site_delivery||0)+shipped-amount;requality(b);if(mat)minQuality=Math.min(minQuality,usedQuality);
        inputValue+=shipped*goodByKey.get(i.good)!.price*(1+usedQuality*C.qualityPremium);}
      // B factor wear: only wear × qty per output unit is physically consumed (never the whole stock).
      for(const f of p.recipe.inputs.filter(isFactor)){const b=stock(c.id,f.good),w=Math.min(available(b),qty*f.qty*wearOf(f)/p.recipe.qty);
        if(w<=C.epsilon)continue;const drawn=drawLots(b,w),wq=lotQuality(drawn,b.quality),origins:Record<string,number>={};
        for(const x of drawn)origins[x.origin]=(origins[x.origin]||0)+x.qty;
        inputLots.push({good:f.good,qty:w,quality:wq,origins,kind:'factor'});
        b.consumed_as_input+=w;requality(b);inputValue+=w*goodByKey.get(f.good)!.price*(1+wq*C.qualityPremium);}
      const lostOutput=stagedInputs.length?unfueled*(1-fallback):0;
      qty=batch-lostOutput;
      const fuelPrev=(diagnostics.find(d=>d.producer===id) as any)?.fuel;
      const fuel=stagedInputs.length?(()=>{const consumed:Record<string,number>={...(fuelPrev?.consumed||{})};
        for(const [i,v] of fuelUse)consumed[i.good]=(consumed[i.good]||0)+v;
        const bt=(fuelPrev?.batch||0)+batch,un=(fuelPrev?.unfueled||0)+unfueled;
        return {coverage:bt>C.epsilon?(bt-un)/bt:1,fallback,batch:bt,fueled:bt-un,unfueled:un,lost_output:(fuelPrev?.lost_output||0)+lostOutput,consumed};})():undefined;
      const quality=outputQuality({recipeBonus:p.recipe.quality,craft:p.craft??c.guild,source:p.source,
        minInputQuality:Number.isFinite(minQuality)?minQuality:0,craftFactor:IDEOLOGIES[c.ideology]?.quality||1});
      const b=stock(c.id,g.key);add(b,qty,quality,p.channel,p.source);b.intermediate_value+=inputValue;
      const inTransitLoss=qty*(delivery?.loss||0);b.lost_spoilage+=inTransitLoss;b.lost_transport+=inTransitLoss;b.lost_site_delivery=(b.lost_site_delivery||0)+inTransitLoss;
      for(const [edge,load] of loadByEdge)reserved.set(edge,(reserved.get(edge)||0)+qty*load);
      const total=(realized.get(id)||0)+qty;realized.set(id,total);
      const diagnostic={producer:id,good:g.key,capacity:p.capacity,realized:total,factors:{...factors,inputs:target?total/target:0},
        ...labor,inputs,input_lots:inputLots,bottleneck:total>=target-C.epsilon?null:bottleneck,delivery_path:delivery?.cells,blocked:null,...(fuel?{fuel}:{})};
      const index=diagnostics.findIndex(d=>d.producer===id);
      if(index>=0)diagnostics[index]=diagnostic;else diagnostics.push(diagnostic);
      if(total>=target-C.epsilon)pending.delete(id);
      progress=true;
    }
    if(!progress)break;
  }
  /**
   * A producer left pending never got its inputs. Say which reason honestly: the goods do not
   * exist anywhere in reach ("missing_inputs"), or they exist but no route carries them
   * ("missing_input_route"). Guessing "inputs or route" hides which problem to solve.
   */
  for(const [id,p] of pending)if(!realized.has(id)){
    const c=cityById.get(p.city)!;
    const unreachable=p.recipe.inputs.filter(i=>!isFactor(i)).some(i=>{const ig=goodByKey.get(i.good);if(!ig)return false;
      const holders=cities.filter(s=>available(stock(s.id,ig.key))>C.minLot);
      return holders.length>0&&!holders.some(s=>s.id===c.id||!!route(s.cell,c.cell,ig));});
    diagnostics.push({producer:id,good:p.recipe.good,capacity:p.capacity,realized:0,factors:{},
      jobs_capacity:jobsOf(p),employed:employed.get(id)||0,staffing_ratio:staffingRatio(p),...ruralMeta(p),
      inputs:p.recipe.inputs.filter(i=>!isFactor(i)).map(i=>({good:i.good,required:i.qty,supplied:available(stock(p.city,i.good))})),
      blocked:unreachable?'missing_input_route':'missing_inputs'});
  }

  for(const x of industrialInputs){const a=acquisition.get(x.producer)?.get(x.good);
    x.imported=a?.qty??0;x.supplier=a?.chosen??null;x.landed_unit_cost=a&&a.qty>0?a.cost/a.qty:null;
    x.received=Math.min(x.planned,x.local+x.imported);x.unmet=Math.max(0,x.planned-x.received);
    if(x.unmet>C.epsilon){const c=cityById.get(x.city),g=goodByKey.get(x.good);
      if(!c||!g)continue;
      const holders=cities.filter(s=>s.id!==c.id&&available(stock(s.id,g.key))>C.minLot);
      const peaceful=holders.filter(s=>!tradeBlocked(s,c));
      const reachable=peaceful.filter(s=>usablePath(route(s.cell,c.cell,g,true)));
      const surplus=reachable.filter(s=>available(stock(s.id,g.key))>foodReserve(s,g)+C.minLot);
      // Planned demand excludes B capital; if the producer's own B factor caps the batch it
      // could not use more input even with a surplus next door — say so, not "landed cost".
      const pr=producers.find(q=>q.id===x.producer);const capital=pr?capitalFactor(pr):1;
      // Supply existed this pass but other buyers took it all: contention, not a missing producer.
      const suppliedThisPass=cities.some(s=>produced(stock(s.id,g.key))>C.minLot);
      x.blocked=capital<1-C.epsilon&&x.received>=x.planned*capital-C.minLot?'b_factor_limited':
        !holders.length?(suppliedThisPass?'supply_exhausted':'missing_supplier'):!peaceful.length?'trade_blocked':!reachable.length?'route_unreachable':
        !surplus.length?'source_retained':surplus.every(s=>(route(s.cell,c.cell,g)?.capacity??0)<C.minLot)?'route_capacity':(inputRefusals.get(key(c.id,g.key))??'landed_cost_or_partial_supply');
    }
  }

  // Claimed B factors remain productive capital after this turn: industrial demand may
  // request their acquisition, but must NOT consume their entire stock as household goods.
  // Only explicit B wear above may destroy them. Other tools without B claims still
  // fulfill normal industrial operational consumption.
  const uncommittedStock=(b:Balance)=>Math.max(0,available(b)-(factorClaims.get(key(b.city,b.good))||0));
  const consume=(c:City,g:Good)=>{const b=stock(c.id,g.key),missing=Math.max(0,b.demand-b.consumed_household-b.consumed_state);
    const qty=Math.min(uncommittedStock(b),missing),state=Math.min(qty,Math.max(0,(stateDemand.get(key(c.id,g.key))||0)-b.consumed_state));
    b.consumed_state+=state;b.consumed_household+=qty-state;};
  for(const c of cities)for(const g of goods)consume(c,g);
  // Substitution debits actual goods, transfers unmet need, never creates physical units.
  // Same candidate order as goods.filter(...) per good, computed once (pure performance).
  const finalSubstitutes=new Map<string,Good[]>(goods.map(g=>[g.key,goods.filter(s=>s.key!==g.key&&s.basket===g.basket&&s.substitutability>0&&(s.finalUse??s.stage!=='intermediate'))]));
  const substitute=(only?:City)=>{for(const c of only?[only]:cities)for(const g of goods){const b=stock(c.id,g.key);let missing=Math.max(0,b.demand-b.consumed_household-b.consumed_state);
    // missing never grows inside the loop and qty=min(missing/eff,…)≤0 skips every candidate, so this is an exact shortcut.
    if(!(missing>0))continue;
    for(const sub of finalSubstitutes.get(g.key)!){
      // Need units of g covered per physical unit of sub: substitutability × functional value ratio.
      // Critical needs (staple_food) substitute by pure nutrition so preference friction never starves anyone.
      const efficiency=substitutionEfficiency(g,sub,{nutritionOnly:basketSpec(g.basket)?.class==='critical_need'});if(efficiency<=0)continue;
      const sb=stock(c.id,sub.key),qty=Math.min(missing/efficiency,uncommittedStock(sb));if(qty<=0)continue;
      const fulfilled=qty*efficiency,stateNeed=Math.min(fulfilled,Math.max(0,(stateDemand.get(key(c.id,g.key))||0)-b.consumed_state));
      const stateQty=stateNeed/efficiency;
      sb.consumed_state+=stateQty;sb.consumed_household+=qty-stateQty;
      stateDemand.set(key(c.id,g.key),Math.max(0,(stateDemand.get(key(c.id,g.key))||0)-stateNeed));
      stateDemand.set(key(c.id,sub.key),(stateDemand.get(key(c.id,sub.key))||0)+stateQty);
      sb.demand+=qty;b.demand-=fulfilled;shiftChannels(c.id,g.key,sub.key,fulfilled,qty,stateNeed);missing-=fulfilled;}
  }};
  substitute();
  // Optional per-world merchant layer. Manufacturing still sources its own inputs.
  const deficit=(c:City,g:Good)=>{const b=stock(c.id,g.key);
    return Math.max(0,b.demand-b.consumed_household-b.consumed_state-uncommittedStock(b));};
  const policyOf=(c:City)=>IDEOLOGIES[c.ideology]||IDEOLOGIES.customary_local;
  const essentials=goods.filter(g=>SUBSISTENCE_TIERS[0].baskets.includes(g.basket));
  const surplusFor=(src:City,g:Good,essential:boolean)=>{
    const b=stock(src.id,g.key);
    return uncommittedStock(b)*(essential?1:1-policyOf(src).retention)-b.demand*C.reserveTurns;
  };
  // Rank neutral suppliers by fraction of outstanding basic needs they can cover.
  // This is a quote only. Real reservations and prices are checked again at dispatch.
  const relief=(home:string,source:string)=>{
    const hub=cityById.get(home)!,src=cityById.get(source)!;
    let score=0;
    for(const g of essentials){
      const need=deficit(hub,g);
      if(need<C.minLot)continue;
      const excess=surplusFor(src,g,true);
      if(excess<C.minLot)continue;
      const path=route(src.cell,hub.cell,g);
      if(!usablePath(path))continue;
      const offered=Math.min(excess,path.capacity)*(1-path.loss)*policyOf(hub).imports;
      if(offered>=C.minLot)score+=Math.min(1,offered/need)/(1+path.cost);
    }
    return score;
  };
  const posts=snapshot.merchants?assignMerchants(cities,snapshot.edges,snapshot.blockedTrade,snapshot.merchants,relief):new Map<string,Assignment[]>();
  for(const [id,orders] of posts){
    const hub=cityById.get(id)!;
    for(const order of orders){
      const src=cityById.get(order.partner)!;
      for(const g of goods){
        const b=stock(src.id,g.key);
        // Local consumption is settled. Preserve the same emergency reserve as
        // regional redistribution, without stacking hub retention on essential goods.
        const essential=SUBSISTENCE_TIERS[0].baskets.includes(g.basket);
        const surplus=surplusFor(src,g,essential);
        if(surplus<C.minLot)continue;
        const first=route(src.cell,hub.cell,g);
        if(!usablePath(first))continue;
        const critical=essential&&hub.owner.startsWith('Neutral:');
        const allotment=Math.min(surplus,first.capacity),share=critical&&deficit(hub,g)>C.minLot?1:order.domestic/100;
        const local=Math.min(deficit(hub,g),allotment*share*(1-first.loss));
        if(local>=C.minLot){
          transfer(src,hub,g,local,'merchant_home',[],available(b)-allotment*share);
          consume(hub,g);
        }
        let remaining=allotment*(1-share);
        if(remaining<C.minLot)continue;
        const reach=C.localReach+g.density+(g.strategic+g.prestige)*C.regionalReach;
        if(first.cost>reach*policyOf(src).reach)continue;
        // Preflight both legs. Never buy speculative stock, loop back through the
        // origin, cross a blockade or count a shared segment's capacity twice.
        const cost=priceOf(src.id,g.key),inbound=first.cost*policyOf(src).merchantFriction;
        const landed=(cost+inbound+first.tolls+cost*(policyOf(hub).tariff+first.risk*C.priceRiskCost))/(1-first.loss);
        const bids=orders.flatMap(target=>{
          const dst=cityById.get(target.partner)!;
          if(src===dst||tradeBlocked(src,dst)||deficit(dst,g)<C.minLot)return [];
          const path=route(hub.cell,dst.cell,g);
          if(!usablePath(path)||path.cost>reach*policyOf(hub).reach||path.cells.slice(1).some(cell=>first.cells.includes(cell)))return [];
          const sale=priceOf(dst.id,g.key),freight=path.cost*policyOf(hub).merchantFriction;
          const unit=sale*(1-path.loss)*(1-policyOf(dst).tariff)-landed-freight-path.tolls-sale*path.risk*C.priceRiskCost;
          return unit>g.price*C.arbitrageMargin?[{dst,unit,sale,freight}]:[];
        }).sort((a,b)=>b.unit-a.unit||a.dst.id.localeCompare(b.dst.id));
        for(const {dst,unit,sale,freight} of bids){
          if(remaining<C.minLot)break;
          const a=route(src.cell,hub.cell,g),z=route(hub.cell,dst.cell,g);
          if(!usablePath(a)||!usablePath(z))continue;
          const mid=Math.min(Math.min(remaining,a.capacity,uncommittedStock(b))*(1-a.loss)*policyOf(hub).imports,
            z.capacity,deficit(dst,g)/(1-z.loss)*policyOf(dst).imports);
          if(mid<C.minLot)continue;
          const qty=mid/(1-a.loss),end=mid*(1-z.loss),db=stock(dst.id,g.key),hb=stock(id,g.key);
          const drawn=drawLots(b,qty),quality=lotQuality(drawn,b.quality);
          // Cross-dock only these lots. Hub opening lots never replace this shipment.
          for(const x of drawn)pushLot(db,x.qty*end/qty,x.quality,x.origin);
          remaining-=qty;b.exported+=qty;requality(b);hb.exported+=mid;
          const post=(from:City,to:City,path:Path,sent:number,received:number,price:number,wtp:number,transport:number,fees:number,reason:string,profit:number)=>{
            const dest=stock(to.id,g.key);
            dest.imported+=sent;dest.lost_transport+=sent-received;dest.lost_spoilage+=sent-received;
            for(const e of path.edges)reserved.set(e.id,(reserved.get(e.id)||0)+sent*Math.max(1,g.bulk));
            flows.push({source:from.id,destination:to.id,good:g.key,qty:sent,delivered:received,quality,reason,
              path:path.cells,edges:path.edges.map(e=>e.id),via_hubs:[id],famous:null,
              source_price:price,destination_price:wtp,destination_wtp:wtp,expected_margin:profit,
              gross_value:received*wtp,transport_cost:sent*transport,tolls:fees,net_value:received*wtp-sent*transport-fees});
          };
          post(src,hub,a,qty,mid,cost,cost/(1-a.loss),inbound,qty*(a.tolls+cost*policyOf(hub).tariff),'merchant_in',0);
          post(hub,dst,z,mid,end,landed,sale,freight,mid*z.tolls+end*sale*policyOf(dst).tariff,'merchant_resale',unit*mid);
          consume(dst,g);
        }
      }
    }
  }
  // Aggregate only for reachable downstream demand, retaining local reserves first.
  for(const c of [...cities].sort((a,b)=>service(a)-service(b)||a.id.localeCompare(b.id)))for(const g of goods){
    const hubId=hubs.get(key(c.id,g.key));if(!hubId||posts.has(hubId)||posts.has(c.id))continue;const h=cityById.get(hubId)!;
    const downstream=cities.filter(d=>d.id===hubId||hubs.get(key(d.id,g.key))===hubId);
    let ancestor=hubs.get(key(hubId,g.key));const visited=new Set(downstream.map(d=>d.id));
    while(ancestor&&!visited.has(ancestor)){visited.add(ancestor);downstream.push(cityById.get(ancestor)!);ancestor=hubs.get(key(ancestor,g.key));}
    const demand=downstream.reduce((a,d)=>{const b=stock(d.id,g.key);return a+Math.max(0,b.demand-b.consumed_household-b.consumed_state-available(b));},0);
    const b=stock(c.id,g.key),policy=IDEOLOGIES[c.ideology]||IDEOLOGIES.customary_local;
    transfer(c,h,g,demand,'hub_aggregation',[h.id],b.demand*C.reserveTurns+available(b)*policy.retention);
  }
  for(const c of cities){for(const g of goods){consume(c,g);if(posts.has(c.id))continue;const b=stock(c.id,g.key);let missing=Math.max(0,b.demand-b.consumed_household-b.consumed_state);
    for(const s of inputSources(c,g)){if(missing<C.minLot)break;const sb=stock(s.id,g.key);
      missing-=transfer(s,c,g,missing,'regional_redistribution',[s.id],sb.demand*C.reserveTurns);consume(c,g);}
    // Long distance is restricted to center-to-center trade, not every producer × city.
    if(c.market>0&&missing>C.minLot)for(const s of cities.filter(s=>s.market>0&&s.id!==c.id)){
      const sb=stock(s.id,g.key);missing-=transfer(s,c,g,missing,'household_consumption',[],sb.demand*C.reserveTurns);consume(c,g);if(missing<C.minLot)break;}

  }}
  // Imports can satisfy a different final good in the same basket too.
  substitute();
  // Basket-level subsistence trade: a city still short of a CRITICAL or BASIC need may import
  // a substitute from reachable sources. Nutrition equivalence remains exclusive to critical
  // needs; fuel/clothing retain preference friction. transfer() enforces routes, capacity,
  // reserves, margins and losses; nothing is created, and substitute() settles imported units
  // against the deficit with shifted demand provenance (no double counting).
  for(const c of cities)for(const g of goods){
    if(posts.has(c.id))continue;
    const demandClass=basketSpec(g.basket)?.class;
    if(demandClass!=='critical_need'&&demandClass!=='basic_need')continue;
    let missing=Math.max(0,stock(c.id,g.key).demand-stock(c.id,g.key).consumed_household-stock(c.id,g.key).consumed_state);
    if(missing<C.minLot)continue;
    for(const sub of finalSubstitutes.get(g.key)!){
      if(missing<C.minLot)break;
      const eff=substitutionEfficiency(g,sub,{nutritionOnly:demandClass==='critical_need'});if(eff<=0)continue;
      const wanted=missing/eff;
      for(const s of inputSources(c,sub)){if(missing<C.minLot)break;const sb=stock(s.id,sub.key);
        missing-=transfer(s,c,sub,wanted,'regional_redistribution',[s.id],sb.demand*C.reserveTurns)*eff;}
      if(c.market>0&&missing>C.minLot)for(const s of cities.filter(s=>s.market>0&&s.id!==c.id)){
        const sb=stock(s.id,sub.key);
        missing-=transfer(s,c,sub,wanted,'household_consumption',[],sb.demand*C.reserveTurns)*eff;
        if(missing<C.minLot)break;}
    }
    // Settle this city's substitutes right away so a later city cannot re-export
    // the units this one just imported to cover its own needs. Only city c's imports changed;
    // every other city was already settled and transfers only lowered its stock, so re-running
    // them is a no-op — settling c alone is equivalent and avoids an O(cities²·goods²) loop.
    substitute(c);
  }
  substitute();
  // Reputation creates origin-specific additional demand, fulfilled only by that brand.
  for(const f of snapshot.fame.filter(f=>f.created!=null&&f.fame>0)){
    const origin=cityById.get(f.city),g=goodByKey.get(f.good);if(!origin||!g)continue;
    for(const c of cities.filter(c=>c.id!==origin.id&&c.market>0&&fameReachable(f,c,g))){
      const wanted=c.population*C.fameDemand*f.fame/100*(budgetCaps.get(c.id)?.urban_scale??1);
      const b=stock(c.id,g.key);b.demand+=wanted;addChannel(c.id,g.key,'fame',wanted);
      const delivered=transfer(origin,c,g,wanted,'famous_good_demand',[],stock(origin.id,g.key).demand*C.reserveTurns);
      b.consumed_household+=delivered;
    }
  }
  // Production has settled. Calculate city totals once, in ledger order.
  const cityTotals=new Map<string,number>();
  for(const b of balances.values())cityTotals.set(b.city,(cityTotals.get(b.city)??0)+produced(b));
  const distinctGoods=new Set(producers.filter(p=>p.distinctive).map(p=>key(p.city,p.recipe.good)));
  const famous: Fame[]=[];
  for(const c of cities)for(const g of goods){const b=stock(c.id,g.key),old=priorFame.get(key(c.id,g.key));
    const output=produced(b)-b.produced_household,cityOutput=cityTotals.get(c.id)??0;
    const distinctive=distinctGoods.has(key(c.id,g.key));
    // Export is NOT a gate: sustained, specialised, high-quality local production can become famous.
    const eligible=output>=C.fameMinOutput&&b.quality>=C.fameMinQuality&&c.guild>0&&distinctive&&output/Math.max(1,cityOutput)>=C.fameSpecialization;
    if(!old&&!eligible)continue;
    // Re-resolving the same turn (refresh/retry) never advances the brand: keep the committed row.
    if(old&&old.turn===snapshot.turn){famous.push(old);continue;}
    // Streak counts only consecutive COMMITTED turns.
    const streak=eligible?(old?.turn===snapshot.turn-1?old.streak+1:1):0;
    const active=old?.created!=null&&old.fame>0;
    let fame:number,created:number|null;
    if(active){fame=Math.max(0,Math.min(100,old!.fame+(eligible?C.fameGain:-C.fameDecay)));created=fame>0?old!.created:null;}
    else{created=streak>=C.fameTurns?snapshot.turn:null;fame=created!=null?Math.min(100,C.fameGain):0;}
    if(created==null&&streak===0)continue; // fully deactivated brand: no premium, no branded demand
    famous.push({city:c.id,good:g.key,name:old?.name||`${c.name}: ${g.key}`,streak,fame,quality:b.quality,created,turn:snapshot.turn});
  }
  const metrics=cities.map(c=>{const own=[...stockByCity.get(c.id)!.values()];
    const inbound=flows.filter(f=>f.destination===c.id),outbound=flows.filter(f=>f.source===c.id);
    const transit=flows.filter(f=>f.source!==c.id&&f.destination!==c.id&&f.path.includes(c.cell));
    const children=cities.filter(d=>childrenByHub.get(c.id)?.has(d.id));
    const sum=(a:Flow[])=>a.reduce((s,f)=>s+f.gross_value,0),agg=sum(inbound.filter(f=>f.reason==='hub_aggregation'));
    const reexport=goods.reduce((value,g)=>value+Math.min(sum(inbound.filter(f=>f.good===g.key)),sum(outbound.filter(f=>f.good===g.key))),0);const production=own.reduce((s,b)=>s+b.gross_output_value,0);
    const roles:string[]=[];if(production>0)roles.push('producer');if(c.market>0)roles.push('local_market');if(agg>0)roles.push('collection_center');
    if(own.some(b=>b.intermediate_value>0))roles.push('processing_center');if(children.length>1&&agg>0)roles.push('regional_hub');
    if(transit.length)roles.push('transit_hub');if(c.admin>0)roles.push('administrative_center');
    if(outbound.some(f=>cityById.get(f.destination)?.owner!==c.owner))roles.push('export_gateway');
    return {city:c.id,roles,tier:roles.includes('export_gateway')?4:roles.includes('regional_hub')?3:agg>0?2:c.market>0?1:0,
      production_importance:production,aggregation_importance:agg,transit_importance:sum(transit),strategic_importance:service(c),
      demand_importance:own.reduce((s,b)=>s+b.demand*goodByKey.get(b.good)!.price,0),administrative_importance:c.admin,
      handled_trade_value:sum(inbound)+sum(outbound),reexport_value:reexport,local_value_added:own.reduce((s,b)=>s+b.gross_output_value-b.intermediate_value,0),
      trade_services:tradeServiceValue({...tradeServiceVolumes({inbound,outbound,transit,
        basePrices:Object.fromEntries(goods.map(g=>[g.key,g.price])),
        localExchange:own.reduce((s,b)=>s+b.consumed_household*goodByKey.get(b.good)!.price,0)}),
        infrastructure:serviceLabor.get(c.id)?.infrastructure??0,staffing:serviceLabor.get(c.id)?.staffing??0}),
      hinterland_population:children.reduce((s,d)=>s+d.population,0),network_centrality:graph.get(c.cell)?.length||0};});
  for(const c of cities){let storage=n(c.storage)*C.warehouseCapacity;for(const g of goods){const b=stock(c.id,g.key);
    b.unmet_demand=Math.max(0,b.demand-b.consumed_household-b.consumed_state);
    // Diagnostic: why a still-hungry city did not import this good (last attempted source's refusal).
    if(b.unmet_demand>C.minLot){const ref=tradeRefusals.get(key(c.id,g.key));
      importBlockers.push({city:c.id,good:g.key,unmet:b.unmet_demand,reason:ref?.reason??'no_source_attempted',source:ref?.source??null});}
    b.capex=(C.capexGoods as readonly string[]).includes(g.key)?Math.max(0,available(b)-b.demand*C.reserveTurns):0;
    const rawEfficiency=C.rawConstruction[g.key as keyof typeof C.rawConstruction];
    // Opt-in parcel worlds only. Active project demand, factory inputs and exports already
    // consumed physical units above; never reward those again or raid the closing reserve.
    if(rawEfficiency && snapshot.producers.some(p=>p.city===c.id&&p.parcel))
      b.capex=Math.min(Math.max(0,available(b)-b.demand*C.reserveTurns)*C.rawConstructionSurplusShare,
        Math.max(0,c.population)/100*C.rawConstructionUnitsPer100);
    b.construction_efficiency=rawEfficiency??1;
    b.construction_points=b.capex*b.construction_efficiency;
    const remaining=available(b)-b.capex;b.stored=g.storable?Math.min(remaining,storage/Math.max(1,g.bulk)):0;storage-=b.stored*Math.max(1,g.bulk);
    { const l=syncLots(b),avail=available(b),f=avail>C.epsilon?b.stored/avail:0; // capex/spoilage drain proportionally
      b.stored_lots=b.stored>0?l.map(x=>({qty:x.qty*f,quality:x.quality,origin:x.origin})).filter(x=>x.qty>1e-12):[]; }
    const discard=Math.max(0,remaining-b.stored);b.lost_spoilage+=discard;b.lost_discard+=discard;
    // Stock pressure indicators are physical diagnostics, NOT receipts or taxable sales.
    // Exports are a source-city outflow; imports are excluded to prevent double counting.
    const outflow=b.consumed_household+b.consumed_state+b.consumed_as_input+b.exported+b.capex;
    b.inventory_cover_turns=outflow>C.epsilon?b.stored/outflow:(b.stored>C.epsilon?null:0);
    b.surplus_overhang=b.stored+b.lost_discard;
    b.production_to_outflow_ratio=outflow>C.epsilon?produced(b)/outflow:(produced(b)>C.epsilon?null:0);
    const residual=b.opening+produced(b)+b.imported-b.exported-b.consumed_household-b.consumed_state-b.consumed_as_input-b.lost_spoilage-b.stored-b.capex;
    if(Math.abs(residual)>1e-6)throw Error(`Goods conservation failed ${key(c.id,g.key)}: ${residual}`);
    // Provenance must always add up to the canonical demand: no demand without a driver.
    const provenance=channelTotal(componentsOf(c.id,g.key));
    if(Math.abs(provenance-b.demand)>1e-6)throw Error(`Demand provenance mismatch ${key(c.id,g.key)}: ${provenance} vs ${b.demand}`);
  }}
  // Fail closed if the transport journal and the single physical ledger diverge.
  // This is read-only and does not create a parallel inventory or fiscal writer.
  assertPhysicalTradeJournal([...balances.values()], flows);
  const prices:PriceRow[]=cities.flatMap(c=>goods.map(g=>priceDetail(c.id,g.key)));
  // COST ≠ MARKET VALUE: producer margin at local prices, inputs valued at the processing city.
  const recipeOf=new Map(snapshot.producers.map(p=>[p.id,p]));
  // Imported units are valued at their LANDED acquisition cost, own stock at the local price.
  for(const d of diagnostics){const p=recipeOf.get(d.producer);if(!p||!(d.realized>0))continue;
    const acq=acquisition.get(p.id);
    const fuelD=(d as any).fuel,base=fuelD?fuelD.batch:d.realized;
    const lines=p.recipe.inputs.map(i=>{const qty=isStaged(i)?(fuelD?.consumed?.[i.good]||0):base*consumedPerBatch(i)/Math.max(C.epsilon,p.recipe.qty),a=acq?.get(i.good);
      const imported=Math.min(qty,a?.qty||0),landedUnit=a&&a.qty>0?a.cost/a.qty:null,local=priceOf(p.city,i.good);
      const cost=imported*(landedUnit??local)+(qty-imported)*local;
      const cheaper=a?.suppliers.find(x=>x.city!==a.chosen&&landedUnit!=null&&x.landed<landedUnit-C.epsilon)||null;
      return {good:i.good,qty,price:qty>0?cost/qty:local,local_price:local,imported_qty:imported,landed_unit_cost:landedUnit,
        chosen_supplier:a?.chosen??null,cheaper_supplier:cheaper?{city:cheaper.city,landed:cheaper.landed}:null,
        landed_parts:a&&a.qty>0?Object.fromEntries(LANDED_PARTS.map(k=>[k,a.parts[k]/a.qty])):null,
        ranked_suppliers:a?a.suppliers.map(x=>({city:x.city,landed:x.landed,source:x.source,transport:x.transport,tolls:x.tolls,tariff:x.tariff,risk:x.risk,loss_cost:x.loss_cost,eligible_quality:x.eligible_quality,source_scarcity_factor:x.source_scarcity_factor,source_quality_factor:x.source_quality_factor})):null};});
    const outPrice=priceOf(p.city,p.recipe.good);
    const m=recipeMargin(d.realized,outPrice,lines);
    const sumKind=(f:(i:any)=>boolean)=>lines.filter((_,k)=>f(p.recipe.inputs[k])).reduce((t,l)=>t+l.qty*l.price,0);
    const capitalWear=sumKind(isFactor),operating=sumKind(i=>kindOf(i)==='operating'),material=sumKind(i=>kindOf(i)==='material');
    const wage=laborMetrics.find(l=>l.city===p.city)?.wage_rate??0;
    const account=producerAccount({realized:d.realized,revenue:m.revenue,intermediate:m.cost,capitalWear,employed:employed.get(p.id)||0,wage,material,operating,fuel:fuelD});
    (d as any).margin={...m,...account,unit_output_price:outPrice,unit_input_cost:d.realized>0?m.cost/d.realized:0,inputs:lines,
      diagnostic_version:3,order:p.order||'auto',loss_warning:m.margin<0,auto_flag:p.autoFlag??null,expected_margin_proxy:p.expectedMarginProxy??null};}
  // CITY ACCOUNTS (derived flows; no private wealth stock, no fiscal writes).
  const producerById=new Map(producers.map(p=>[p.id,p]));
  const marginRowsOf=(cid:string)=>diagnostics.filter(d=>recipeOf.get(d.producer)?.city===cid&&(d as any).margin);
  const marginOf=(cid:string)=>marginRowsOf(cid).map(d=>(d as any).margin);
  const producerPayroll=(cid:string)=>marginOf(cid).reduce((t:number,m:any)=>t+n(m.payroll),0);
  const ruralProducerPayroll=(cid:string)=>marginRowsOf(cid).reduce((t:number,d:any)=>producerById.get(d.producer)?.ruralLabor?t+n(d.margin.payroll):t,0);
  const producerSurplus=(cid:string)=>marginOf(cid).reduce((t:number,m:any)=>t+n(m.operating_surplus),0);
  const accounts=cities.map(c=>{const own=goods.map(g=>({g,b:stock(c.id,g.key)}));
    const comp=(g:Good)=>componentsOf(c.id,g.key);
    const needs=own.filter(({g})=>basketSpec(g.basket)?.class==='critical_need'||basketSpec(g.basket)?.class==='basic_need')
      .map(({g,b})=>{const ch=comp(g),hh=ch.household_need,household=hh+ch.household_discretionary+ch.fame;
        return {good:g.key,qty:hh,localPrice:priceOf(c.id,g.key),basePrice:g.price,consumed:household>0?b.consumed_household*hh/household:0};})
      .filter(x=>x.qty>0);
    const wish=own.reduce((s,{g})=>s+(comp(g).household_discretionary+comp(g).fame)*priceOf(c.id,g.key),0);
    const basketConsumption:Record<string,number[]>={};
    for(const {g,b} of own){if(!(g.finalUse??g.stage!=='intermediate'))continue;(basketConsumption[g.basket] ||= []).push(b.consumed_household+b.consumed_state);}
    const goodsVA=own.reduce((s,{b})=>s+b.gross_output_value-b.intermediate_value,0);
    const services=metrics.find(m=>m.city===c.id)!.trade_services;
    const taxRate=snapshot.householdTaxRate?.[c.owner]??0.1;
    const acc=cityAccounts({city:c.id,valueAdded:goodsVA+services.service_value_added,
      householdTaxRate:taxRate,needs,discretionaryWish:wish,basketConsumption,
      population:c.population,ruralPopulation:c.ruralPopulation??0,producerPayroll:producerPayroll(c.id),
      ruralProducerPayroll:ruralProducerPayroll(c.id),settledWageIncome:snapshot.settledWages?.[c.id]??null,
      settledRuralWageIncome:snapshot.settledRuralWages?.[c.id]??null,settledOwnershipIncome:snapshot.settledOwnership?.[c.id]??null});
    const lab=laborMetrics.find(l=>l.city===c.id);
    const prosperity=prosperityIndex({realPurchasingPowerPerCapita:c.population>0?acc.real_purchasing_power/c.population:0,
      employment:lab?lab.employment_rate:1,needCoverage:acc.physical_need_coverage,housingHeadroom:c.housingHeadroom??0.5,
      stability:c.stability,marketAccess:Math.min(1,n(c.market)/5)});
    // Candidate only: process-turn is the single writer that persists the stock.
    const capital=capitalStockDelta({stock:n(c.capitalStock),valueAdded:acc.city_gdp,needCoverage:acc.physical_need_coverage,
      stability:c.stability,taxRate,devastated:!!c.devastated});
    return {...acc,goods_value_added:goodsVA,service_value_added:services.service_value_added,trade_services:services,
      prosperity:prosperity.index,prosperity_parts:prosperity.parts,discretionary_cap:budgetCaps.get(c.id)??null,capital_stock:n(c.capitalStock),capital_candidate:capital,
      // Imputed producer payroll (sum of margin.payroll); household labour income uses SETTLED wages
      // (snapshot.settledWages) when present. UI labels: src/lib/economyFieldContract.ts.
      producer_payroll:producerPayroll(c.id),rural_producer_payroll:ruralProducerPayroll(c.id),
      producer_operating_surplus:producerSurplus(c.id),wage_rate:lab?.wage_rate??null,
      // Echo of the last COMMITTED process-turn settlement (read-only; never recomputed here).
      settled_wage_arrears:snapshot.settlement?.[c.id]?.arrears_closing??null,
      settled_producer_retained:snapshot.settlement?.[c.id]?.producer_retained??null,
      settled_producer_cash:snapshot.settlement?.[c.id]?.producer_cash_closing??null,
      settled_ownership_income:snapshot.settlement?.[c.id]?.ownership_income_paid??null};});
  const demand=[...demandComponents.entries()].map(([k,channels])=>({city:k.split('::')[0],good:k.split('::')[1],
    channels:{...channels},total:channelTotal(channels)}));
  // Read-only fuel guidance from the same ledger (both views + AI); never alters stock.
  const fuelAdvice=fuelGuidance(snapshot,{balances:[...balances.values()],diagnostics});
  return {industrialInputs,fuelGuidance:fuelAdvice,balances:[...balances.values()],flows,metrics,famous,diagnostics,prices,importBlockers,hinterlands:[...hubs].map(([k,hub])=>({city:k.split('::')[0],good:k.split('::')[1],hub})),
    workforce:Object.fromEntries(workforce),labor:laborMetrics,demand,
    toolCoverage:Object.fromEntries(toolCoverage),productChoice:choice,cityAccounts:accounts,
    budgetMode:snapshot.budget?'previous_committed_turn':'bootstrap_unconstrained'};

}
