// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { loadEdgeFunction } from './engine/loadEdgeFunction';
import { stabilityAfterBonus, stabilityAfterFood, stabilityAfterNeeds, populationAfterMigration, worldCityChanged, applyWorldRebellion } from '../../supabase/functions/_shared/turnCityState';
import { requireTurnAccounts, priorCitySettlements, isPolisTier } from '../../supabase/functions/_shared/turnSettlement';
import { applyPopulationLoss } from '../../supabase/functions/_shared/demographics';
import { computeSettlementGrowth, evaluateRebellion } from '../../supabase/functions/_shared/physics';
import { computeWorkforceBreakdown, soldiersByGoodsCity, workforceLawModifiers } from '../../supabase/functions/_shared/manpower';
import { computeCanonicalEconomy } from '../../supabase/functions/_shared/economyAdapter';
import { resolveGoodsEconomy, produced, type City, type Good, type Producer, type Snapshot } from '../../supabase/functions/_shared/goodsEconomy';
import { recipeByKey } from '../../supabase/functions/_shared/productionCatalog';
import { settleWages } from '../../supabase/functions/_shared/wageSettlement';
import { foodShortageImpact } from '../../supabase/functions/_shared/foodShortage';
import { waterShortageImpact } from '../../supabase/functions/_shared/demandModel';

const row = (id='a', overrides: any = {}) => ({ id, session_id:'s', name:id.toUpperCase(), owner_player:'p', status:'ok',
  population_total:1000, population_peasants:1000, population_burghers:0, population_clerics:0, population_warriors:0,
  city_stability:60, legitimacy:0, development_level:1, grid_x:0, grid_y:0, settlement_level:'CITY', ...overrides });
const sumClasses = (c: any) => ['peasants','burghers','clerics','warriors'].reduce((s,k)=>s+c[`population_${k}`],0);
const needs = (food=1, water=1) => [{ basket_key:'staple_food', satisfaction_score:food, quantity_needed:100 }, { basket_key:'drinking_water', satisfaction_score:water, quantity_needed:100 }];
const equation = (l: any) => l.population_before+l.births-l.deaths+l.local_immigration+l.intercity_immigration-l.emigration-l.extraordinary_losses;

/** Isolated persistence boundary. Runs real handlers/planners, applies only their buffered plans.
 * No network, deployment, SQL or gameplay. JSON field selection mirrors PostgREST. */
function memoryDb(tables: Record<string, any[]> = {}) {
  const calls: any[]=[]; const failures=new Set<string>(); const phases=new Map<string,any>();
  const db: any = { tables, calls, failures, phases,
    from(table: string) {
      let action='select', values:any, cols='*', single=false, lo=0, hi=Infinity, limit=Infinity;
      const filters: ((r:any)=>boolean)[]=[]; const sort: any[]=[];
      const q: any={
        select(c='*'){cols=c;return q;}, single(){single=true;return q;}, maybeSingle(){single=true;return q;},
        eq(k:string,v:any){filters.push(r=>r[k]===v);return q;}, neq(k:string,v:any){filters.push(r=>r[k]!==v);return q;},
        lt(k:string,v:any){filters.push(r=>r[k]<v);return q;}, lte(k:string,v:any){filters.push(r=>r[k]<=v);return q;},
        gt(k:string,v:any){filters.push(r=>r[k]>v);return q;}, gte(k:string,v:any){filters.push(r=>r[k]>=v);return q;},
        in(k:string,v:any[]){filters.push(r=>v.includes(r[k]));return q;}, is(k:string,v:any){filters.push(r=>r[k]===v);return q;},
        not(){return q;}, or(){return q;}, order(k:string,o:any={}){sort.push([k,o.ascending!==false]);return q;},
        range(a:number,b:number){lo=a;hi=b;return q;}, limit(n:number){limit=n;return q;},
        update(v:any){action='update';values=v;return q;}, insert(v:any){action='insert';values=v;return q;},
        upsert(v:any){action='upsert';values=v;return q;}, delete(){action='delete';return q;},
        then(resolve:any,reject:any) { return Promise.resolve().then(()=>{
          calls.push({table,action,cols});
          if(failures.has(`${table}:${action}`)) return {data:null,error:{message:`Injected ${table} ${action} failure`}};
          if(table==='turn_phase_journal') tables[table]=[...phases].map(([phase,result])=>({session_id:'s',turn_number:1,phase,result}));
          let source=(tables[table]??[]).filter(r=>filters.every(f=>f(r)));
          if(action==='update') source.forEach(r=>Object.assign(r,structuredClone(values)));
          if(action==='insert'||action==='upsert'){source=(Array.isArray(values)?values:[values]).map(v=>structuredClone(v));tables[table]=[...(tables[table]??[]),...source];}
          for(const [k,asc] of sort.slice().reverse()) source.sort((a,b)=>(a[k]>b[k]?1:a[k]<b[k]?-1:0)*(asc?1:-1));
          source=source.slice(lo,Math.min(hi+1,lo+limit));
          const project=(r:any)=>cols==='*'||cols.includes('(')?structuredClone(r):Object.fromEntries(cols.split(',').map(c=>{
            const [alias,path]=c.trim().split(':');return [alias, path?path.split('->').reduce((v,k)=>v?.[k],r):r[alias]];
          }));
          return {data:single?source[0]?project(source[0]):null:source.map(project),error:null,count:source.length};
        }).then(resolve,reject); },
      };return q;
    },
    functions:{invoke:async()=>({data:{ok:true},error:null})},
    async rpc(name:string,args:any={}) {
      calls.push({name,args:structuredClone(args)});
      if(failures.has(name))return {data:null,error:{message:`Injected ${name} failure`}};
      if(name==='begin_turn_resolution')return {data:'token',error:null};
      if(name==='apply_atomic_turn_phase'&&phases.has(args.p_phase))return {data:phases.get(args.p_phase),error:null};
      if(name==='apply_goods_fiscal_plan') {
        const realm=tables.realm_resources?.find(r=>r.player_name===args.p_player);
        if(realm.last_processed_turn>=args.p_turn)return {data:false,error:null};
        applyWrites(args.p_writes); Object.assign(realm,structuredClone(args.p_patch));
        return {data:true,error:null};
      }
      if(name==='apply_atomic_turn_phase'){applyWrites(args.p_writes); phases.set(args.p_phase,structuredClone(args.p_result));return {data:args.p_result,error:null};}
      if(name==='complete_turn_phase')phases.set(args.p_phase,args.p_result);
      return {data:null,error:null};
    },
  };
  function applyWrites(writes:any[]) {
    for(const w of writes){const rs=tables[w.table]??=[];
      const matches=(r:any)=>w.filters.every((f:any)=>f.op==='eq'?r[f.column]===f.value:f.op==='in'?f.value.includes(r[f.column]):f.op==='lt'?r[f.column]<f.value:true);
      if(w.action==='update')rs.filter(matches).forEach(r=>Object.assign(r,structuredClone(w.values)));
      if(w.action==='insert')rs.push(...structuredClone(Array.isArray(w.values)?w.values:[w.values]));
      if(w.action==='upsert')for(const v of Array.isArray(w.values)?w.values:[w.values]){
        const old=w.conflict?rs.find(r=>w.conflict.split(',').every((k:string)=>r[k]===v[k])):null;
        if(old)Object.assign(old,structuredClone(v));else rs.push(structuredClone(v));
      }
    }
  }
  return db;
}
function fiscalDb(cities=[row()], baskets:any[]|null=needs()) {
  return memoryDb({game_sessions:[{id:'s',current_turn:1}],cities,
    realm_resources:[{id:'realm',session_id:'s',player_name:'p',last_processed_turn:0,gold_reserve:100,faith:40}],
    realm_infrastructure:[{id:'infra',session_id:'s',player_name:'p'}],
    economy_turn_ledgers:[{session_id:'s',turn_number:1,result:{cityAccounts:cities.filter(c=>c.status==='ok').map(c=>({city:c.id,producer_payroll:10,goods_value_added:8,city_gdp:8,physical_need_coverage:1})),prices:[],balances:[],snapshot:{producers:[]},diagnostics:[]}}],
    province_nodes:cities.map(c=>({id:`n-${c.id}`,session_id:'s',city_id:c.id,controlled_by:'p',production_output:0})),
    city_market_baskets:cities.map(c=>({session_id:'s',turn_number:1,city_id:c.id,basket_key:'staple_food',local_demand:100,local_supply:100,unmet_demand:0})),
    demand_baskets:baskets?cities.flatMap(c=>baskets.map(b=>({session_id:'s',city_id:`n-${c.id}`,...b}))):[],
  });
}
const process = (db:any) => loadEdgeFunction('process-turn',{createClient:()=>db})(new Request('https://isolated',{method:'POST',body:JSON.stringify({sessionId:'s',playerName:'p',allowCapexAccrual:true})}));
const fiscalCall=(db:any)=>db.calls.find((c:any)=>c.name==='apply_goods_fiscal_plan');

// STAB, TIER, PAY: verify the actual buffered fiscal persistence path, not just a replacement formula.
describe('TURN-01–05 fiscal persistence',()=>{
  it.each([[0,2],[60,62],[100,100]])('preserves opening stability %s with full needs → %s',async(start,next)=>{
    const db=fiscalDb([row('a',{city_stability:start})]);const r=await process(db);expect(await r.json()).toMatchObject({ok:true});
    expect(db.tables.cities[0].city_stability).toBe(next);
    const writes=fiscalCall(db).args.p_writes.filter((w:any)=>w.table==='cities'&&w.values.city_stability!=null);
    expect(writes).toHaveLength(start===next?0:1);
  });
  it('bonus +2 and full needs produce 64 and capital reads final stability',async()=>{
    const db=fiscalDb([row('a',{labor_allocation:{farming:25,crafting:25,scribes:25,maintenance:45}})]);
    expect((await process(db)).status).toBe(200);expect(db.tables.cities[0].city_stability).toBe(64);
    expect(db.tables.city_capital_stock[0].detail).toBeDefined();
  });
  it.each([['needs',true,53],['no baskets',false,55]])('cumulative food loss with %s → %s',async(_,withNeeds,expected)=>{
    const db=fiscalDb([row()],withNeeds?needs(0,1):null);db.tables.city_market_baskets[0].unmet_demand=100;
    db.tables.city_market_baskets[0].local_supply=0;
    expect((await process(db)).status).toBe(200);expect(db.tables.cities[0].city_stability).toBe(expected);
    expect(db.tables.cities[0].population_total).toBe(950);
  });
  it.each(['missing market','failed basket fetch'])('food penalty survives %s',async(mode)=>{
    const db=fiscalDb();db.tables.city_market_baskets[0].unmet_demand=100;
    if(mode==='missing market')db.tables.province_nodes=[];
    else {
      db.failures.add('demand_baskets:select');
      expect((await process(db)).status).toBe(500);
      expect(fiscalCall(db)).toBeUndefined();
      expect(db.tables.cities[0].city_stability).toBe(60);
      db.failures.clear();
      db.tables.demand_baskets=[]; // retry with a successful empty read
    }
    expect((await process(db)).status).toBe(200);expect(db.tables.cities[0].city_stability).toBe(55);
  });
  it('isolates two cities, including rationing and zero needs drift',async()=>{
    const db=fiscalDb([row(),row('b',{city_stability:30})],needs(0.6,1));
    db.tables.city_market_baskets[0].unmet_demand=10;
    expect((await process(db)).status).toBe(200);expect(db.tables.cities.map((c:any)=>c.city_stability)).toEqual([59,30]);
    expect(db.tables.cities[0].famine_turn).toBe(false);
  });
  it('applies the independent water penalty at 80% even with zero aggregate drift',async()=>{
    const db=fiscalDb([row()],needs(0.8,0.8));
    expect((await process(db)).status).toBe(200);
    expect(db.tables.cities[0].city_stability).toBe(58);
  });
  it.each([50,51])('food then water report only actual losses at opening %s',async(pop)=>{
    const db=fiscalDb([row('a',{population_total:pop,population_peasants:pop})],needs(0,0));
    db.tables.city_market_baskets[0].unmet_demand=100;
    const response=await process(db);expect(response.status).toBe(200);
    const city=db.tables.cities[0];expect(city.population_total).toBe(50);expect(sumClasses(city)).toBe(50);
    const famine=db.tables.game_events.find((e:any)=>e.event_type==='famine');
    const water=db.tables.game_events.find((e:any)=>e.reference?.basket==='drinking_water');
    expect(famine.reference.death_toll).toBe(pop-50);expect(water.reference.death_toll).toBe(0);
    expect(city.famine_turn).toBe(true);expect(city.city_stability).toBe(42);
  });
  it('consecutive food and water apply water to the planned post-famine population',async()=>{
    const db=fiscalDb([row('a',{population_total:100,population_peasants:100})],needs(0,0));db.tables.city_market_baskets[0].unmet_demand=100;
    expect((await process(db)).status).toBe(200);expect(db.tables.cities[0].population_total).toBe(93);
    const deaths=db.tables.game_events.filter((e:any)=>e.reference?.death_toll!=null).map((e:any)=>e.reference.death_toll);
    expect(deaths).toEqual([5,2]);
  });
  it.each(['current','prior'])('failed %s ledger read blocks all fiscal writes and marker; retry pays once',async(which)=>{
    const db=fiscalDb(); // same DB returns errors for both mandatory reads; separate missing-prior test below
    db.failures.add('economy_turn_ledgers:select');expect((await process(db)).status).toBe(500);
    expect(fiscalCall(db)).toBeUndefined();expect(db.tables.realm_resources[0].last_processed_turn).toBe(0);
    db.failures.clear();expect((await process(db)).status).toBe(200);expect((await process(db)).status).toBe(200);
    expect(db.calls.filter((c:any)=>c.name==='apply_goods_fiscal_plan')).toHaveLength(1);
    expect(db.tables.realm_resources[0].computed_modifiers.wage_settlement.cities[0]).toMatchObject({wages_paid:8,arrears_closing:2});
  });
  it.each([null,{}, {cityAccounts:[]}, {cityAccounts:[{city:'a',producer_payroll:'oops',goods_value_added:8}]}])('rejects missing/malformed eligible account %j',async(result)=>{
    const db=fiscalDb();db.tables.economy_turn_ledgers[0].result=result;
    expect((await process(db)).status).toBe(500);expect(fiscalCall(db)).toBeUndefined();
  });
  it.each(['POLIS','polis','metropolis','CITY'])('tier %s preserves expected prestige/tax eligibility',async(tier)=>{
    const db=fiscalDb([row('a',{settlement_level:tier,population_total:10000,population_peasants:10000})]);
    expect((await process(db)).status).toBe(200);
    expect(fiscalCall(db).args.p_patch.cultural_prestige).toBe(tier==='CITY'?0:5);
    expect(fiscalCall(db).args.p_patch.tax_population).toBe(tier==='CITY'?20:22);
  });
  it.each([[0.5,0,false],[0.1,200,true]])('ceiling %s, active soldiers %s: actual pressure %s',async(rate,soldiers,pressure)=>{
    const db=fiscalDb();db.tables.realm_resources[0].mobilization_rate=rate;
    db.tables.military_stacks=[{id:'army',session_id:'s',owner_player:'p',is_active:true,soldiers}];
    expect((await process(db)).status).toBe(200);
    const event=db.tables.game_events?.find((e:any)=>e.event_type==='mobilization_pressure');
    expect(!!event).toBe(pressure);if(pressure){expect(event.reference.actual_rate).toBe(0.4);expect(event.reference.mobilization_rate).toBe(0.1);expect(event.note).toContain('40%');}
  });
  it.each(['0.1',0.1])('law modifier %s is normalized and applied once',async(modifier)=>{
    const db=fiscalDb();db.tables.laws=[{session_id:'s',player_name:'p',is_active:true,structured_effects:[{type:'active_pop_modifier',value:modifier}]}];
    expect((await process(db)).status).toBe(200);expect(fiscalCall(db).args.p_patch.manpower_pool).toBe(600);
  });
  it('failed fiscal commit leaves population/stability/marker intact, retry does not compound losses',async()=>{
    const db=fiscalDb([row()],needs(0,0));db.tables.city_market_baskets[0].unmet_demand=100;
    db.failures.add('apply_goods_fiscal_plan');expect((await process(db)).status).toBe(500);
    expect(db.tables.cities[0].population_total).toBe(1000);expect(db.tables.cities[0].city_stability).toBe(60);
    db.failures.clear();expect((await process(db)).status).toBe(200);expect((await process(db)).status).toBe(200);
    expect(db.tables.cities[0].population_total).toBe(930);expect(db.tables.cities[0].city_stability).toBe(42);
  });
});

describe('TURN-01–05 production helpers',()=>{
  it('bonus threshold/rounding and bounds are unchanged',()=>{
    expect(stabilityAfterBonus(60,0.05)).toBe(60);expect(stabilityAfterBonus(60,0.1)).toBe(60);
    expect(stabilityAfterBonus(60,0.6)).toBe(61);expect(stabilityAfterBonus(99,20)).toBe(100);
    expect(stabilityAfterNeeds(stabilityAfterFood(0,5),needs(0,0),8).stability).toBe(0);
  });
  it('zero stability enters severe rebellion branch and zero legitimacy stays zero',()=>{
    const c=row('a',{city_stability:0});expect(evaluateRebellion(c,1)).toMatchObject({rebelled:true,stability:0,popLoss:100});
    expect(computeSettlementGrowth(c).newStability).toBe(1);
  });
  it.each([50,51])('all three population loss paths respect floor at %s',pop=>{
    const c=row('a',{population_total:pop,population_peasants:pop});
    for(const requested of [5,foodShortageImpact(pop,100,100).deaths,waterShortageImpact(pop,0).deaths]){
      const loss=applyPopulationLoss(c,requested);expect(loss.actualLoss).toBe(pop-50);expect(sumClasses(loss)).toBe(50);
    }
    const l={population_before:pop,births:0,deaths:0,local_immigration:0,intercity_immigration:0,emigration:0,extraordinary_losses:0};
    const result=applyWorldRebellion(c,5,l);expect(result.ledger.extraordinary_losses).toBe(pop-50);
  });
  it('1000 natural -30 rural +20 rebellion 100 → 890, preserving peasants and ledger identity',()=>{
    const c=row('a',{population_peasants:500,population_burghers:500});const after=populationAfterMigration(c,970,0,0,20);
    expect(after.population_total).toBe(990);expect(after.population_peasants).toBe(505);
    const l={population_before:1000,births:0,deaths:30,local_immigration:20,intercity_immigration:0,emigration:0,extraordinary_losses:0};
    const {loss,ledger}=applyWorldRebellion(after,100,l);expect(loss.population_total).toBe(890);expect(sumClasses(loss)).toBe(890);expect(equation(ledger)).toBe(890);
  });
  it.each([[30,10,0,100],[0,0,20,0],[25,40,12,50]])('mixed migration/outflow %s/%s/%s and rebellion %s reconcile', (out,inn,local,requested)=>{
    const after=populationAfterMigration(row(),970,out,inn,local);
    const l={population_before:1000,births:0,deaths:30,local_immigration:local,intercity_immigration:inn,emigration:out,extraordinary_losses:0};
    const result=applyWorldRebellion(after,requested,l);expect(sumClasses(result.loss)).toBe(equation(result.ledger));
  });
  it('development-only changes and stale migration counter reset persist; true no-op stays no-op',()=>{
    const c=row();expect(worldCityChanged(c,c,60,0,2,0,0)).toBe(true);
    expect(worldCityChanged({...c,last_migration_in:20,last_migration_out:10},c,60,0,1,0,0)).toBe(true);
    expect(worldCityChanged(c,c,60,0,1,0,0)).toBe(false);
  });
  it('excluded/cityless realms and zero payroll are distinct from missing required accounts',()=>{
    const read=(data:any)=>({data,error:null});
    expect(requireTurnAccounts(read(null),read(null),[]).eligible).toHaveLength(0);
    expect(requireTurnAccounts(read(null),read(null),[row('a',{status:'ruined'})]).eligible).toHaveLength(0);
    expect(requireTurnAccounts(read({cityAccounts:[{city:'a',producer_payroll:0,goods_value_added:0}]}),read(null),[row()]).accounts.get('a').producer_payroll).toBe(0);
    expect(()=>requireTurnAccounts(read(null),read(null),[row()])).toThrow();
    expect(()=>requireTurnAccounts(read({cityAccounts:[]}),{error:new Error('prior failed')},[])).toThrow('prior failed');
  });
  it('POLIS/polis/metropolis share predicate, CITY is excluded',()=>{
    expect(['POLIS','polis','metropolis','METROPOLIS'].every(isPolisTier)).toBe(true);expect(isPolisTier('CITY')).toBe(false);
  });
});

function worldDb(cities:any[], extra:Record<string,any[]>={}) {
  return memoryDb({game_sessions:[{id:'s',current_turn:1,game_mode:'tb_single_manual'}],cities,
    game_players:[],civilizations:[],province_hexes:[],hex_population:[],...extra});
}
const world = (db:any) => loadEdgeFunction('commit-turn',{createClient:()=>db,fetch:(async()=>new Response(JSON.stringify({ok:true}))) as typeof fetch})(
  new Request('https://isolated',{method:'POST',headers:{Authorization:'Bearer test-value'},body:JSON.stringify({sessionId:'s',playerName:'p',expectedTurn:1,skipNarrative:true})}));

describe('TURN-01–05 world journal persistence',()=>{
  it('growth, tax and reform compose to 61; development-only and migration reset survive',async()=>{
    const db=worldDb([row('a',{last_migration_in:20,last_migration_out:20})],{
      city_market_baskets:[{session_id:'s',city_id:'a',turn_number:1,basket_key:'staple_food',domestic_satisfaction:0}],
      laws:[{session_id:'s',player_name:'p',is_active:true,structured_effects:[{type:'tax_change',value:10},{type:'civil_reform'}]}],
    });
    const r=await world(db);expect(await r.json()).toMatchObject({ok:true});
    expect(db.tables.cities[0]).toMatchObject({population_total:1000,city_stability:61,legitimacy:0,development_level:2,last_migration_in:0,last_migration_out:0});
    const phase=db.calls.find((c:any)=>c.name==='apply_atomic_turn_phase'&&c.args.p_phase==='world');
    expect(phase.args.p_writes.filter((w:any)=>w.table==='city_population_ledger')).toHaveLength(1);
  });
  it('rebellion uses final migration classes; ledger, event and projected city match and replay once',async()=>{
    const db=worldDb([row('a',{city_stability:0}),row('b',{city_stability:85,grid_x:1})]);
    const r=await world(db);expect(await r.json()).toMatchObject({ok:true});
    const phase=db.phases.get('world');expect(phase.populationLedger).toHaveLength(2);
    for(const ledger of phase.populationLedger){const c=db.tables.cities.find((c:any)=>c.id===ledger.city_id);
      expect(c.population_total).toBe(equation(ledger));expect(sumClasses(c)).toBe(c.population_total);
      expect(db.tables.city_population_ledger.find((l:any)=>l.city_id===c.id)).toEqual(ledger);
    }
    const rebellion=db.tables.game_events.find((e:any)=>e.event_type==='rebellion');
    expect(rebellion.reference.popLoss).toBe(100);expect(rebellion.reference.newStability).toBe(db.tables.cities[0].city_stability);
    const before=structuredClone(db.tables.cities);expect((await world(db)).status).toBe(200);expect(db.tables.cities).toEqual(before);
    expect(db.calls.filter((c:any)=>c.name==='apply_atomic_turn_phase'&&c.args.p_phase==='world')).toHaveLength(1);
  });
  it('world transaction failure persists neither population nor ledger and never journals completion',async()=>{
    const db=worldDb([row('a',{city_stability:0})]);db.failures.add('apply_atomic_turn_phase');
    expect((await world(db)).status).toBe(500);expect(db.tables.cities[0].population_total).toBe(1000);
    expect(db.tables.city_population_ledger).toBeUndefined();expect(db.phases.has('world')).toBe(false);
  });
});

// WORK/PAY: actual adapter as well as shared primitives.
describe('TURN-01–05 eligible workers and coherent prior settlement',()=>{
  it.each([false,true])('soldiers conserve total with second city eligible=%s',both=>{
    const cities=[row(),row('b',{status:both?'ok':'ruined'})];const allocation=soldiersByGoodsCity(cities,[{owner_player:'p',soldiers:100,is_active:true},{owner_player:'p',soldiers:900,is_active:false}]);
    expect([...allocation.values()].reduce((a,b)=>a+b,0)).toBe(100);
    expect(allocation.get('a')).toBe(both?50:100);
    const free=[...allocation].reduce((n,[id,men])=>n+computeWorkforceBreakdown([cities.find(c=>c.id===id)],0.1,0,0,men).workforce,0);
    expect(free).toBe(both?900:400);
  });
  const realm=(id:string,turn:number,account:any,owner='p')=>({id,player_name:owner,last_processed_turn:turn,computed_modifiers:{wage_settlement:{turn,cities:[account]}}});
  it('newest committed city settlement wins in either row order without stale rural fields',()=>{
    const old=realm('old',1,{city:'a',wages_paid:5,rural_wages_paid:3,ownership_income_paid:2});
    const fresh=realm('new',2,{city:'a',wages_paid:20});
    for(const rs of [[old,fresh],[fresh,old]])expect(priorCitySettlements(rs,[{id:'a',owner:'p'}],3).get('a')).toEqual({city:'a',wages_paid:20});
  });
  it('future/in-progress excluded; equal-turn current owner wins; deterministic key breaks ties',()=>{
    const records=[realm('b',2,{city:'a',wages_paid:20}),realm('a',2,{city:'a',wages_paid:0}),realm('x',2,{city:'a',wages_paid:55},'other'),realm('future',3,{city:'a',wages_paid:99}),{...realm('pending',2,{city:'a',wages_paid:88}),last_processed_turn:1}];
    for(const rs of [records,records.slice().reverse()])expect(priorCitySettlements(rs,[{id:'a',owner:'p'}],3).get('a').wages_paid).toBe(0);
  });
  it('bootstrap and settle retry preserve genuine zero and arrears',()=>{
    expect(priorCitySettlements([],[],1).size).toBe(0);
    const s=settleWages(1,[{city:'a',producer_payroll:10,goods_value_added:8}]);expect(s.cities[0]).toMatchObject({wages_paid:8,arrears_closing:2});
    expect(settleWages(1,[{city:'a',producer_payroll:10,goods_value_added:8}],s).cities).toEqual(s.cities);
    expect(settleWages(2,[{city:'a',producer_payroll:0,goods_value_added:2}],s).cities[0].arrears_closing).toBe(0);
  });
  it('adapter maps one settlement across wages, rural, ownership, diagnostics in either input order',async()=>{
    for(const reversed of [false,true]){
      const realms=[{session_id:'s',...realm('old',1,{city:'a',wages_paid:5,rural_wages_paid:3,ownership_income_paid:2})}, {session_id:'s',...realm('new',2,{city:'a',wages_paid:20})}];
      const db=memoryDb({game_sessions:[{id:'s',current_turn:3}],cities:[row(),row('b',{status:'ruined'})],realm_resources:reversed?realms.reverse():realms,
        military_stacks:[{session_id:'s',owner_player:'p',soldiers:100,is_active:true}]});
      await computeCanonicalEconomy(db,'s',{atomicPublish:reversed});
      const snap=db.calls.find((c:any)=>c.name===(reversed?'publish_goods_projection':'replace_goods_economy_projection')).args.p_payload.result.snapshot;
      expect(snap.cities).toHaveLength(1);expect(snap.cities[0].soldiers).toBe(100);expect(snap.settledWages.a).toBe(20);
      expect(snap.settledRuralWages.a).toBeUndefined();expect(snap.settledOwnership.a).toBeUndefined();
      expect(snap.settlement.a.rural_arrears_closing).toBe(0);
    }
  });
});

const good=(key:string,basket='staple_food'):Good=>({key,basket,price:1,stage:'final',storable:true,bulk:1,density:30,perishability:0,storageLoss:0,storageCost:0,substitutability:1,strategic:0,prestige:0,transshipment:0,finalUse:true});
const city=(id:string,x=0):City=>({id,owner:'p',name:id,cell:`${x},0`,population:800,classes:{peasants:800},soldiers:500,stability:1,irrigation:0,labor:{},market:2,storage:10,admin:0,security:1,guild:0,ideology:'open_merchant',coastal:false});
const householdSnapshot=(stock:number,sub=false):Snapshot=>({turn:2,cities:[city('a')],goods:[good('raw_grain'),...(sub?[good('baked_staples')]:[])],producers:[],edges:[],fame:[],opening:[{city:'a',good:sub?'baked_staples':'raw_grain',qty:stock,quality:0}]});
function expectConservation(r:ReturnType<typeof resolveGoodsEconomy>){
  expect(r.balances.length).toBeGreaterThan(0);
  for(const b of r.balances){
    const supply=b.opening+produced(b)+b.imported;
    const uses=b.exported+b.consumed_household+b.consumed_state+b.consumed_as_input+b.lost_spoilage+b.stored+b.capex;
    expect(Math.abs(supply-uses)).toBeLessThanOrEqual(1e-6);
  }
}
describe('TURN-01–05 household physical need vs state-first consumption',()=>{
  it.each([[2,0],[6,0.5],[10,1]])('stock %s: household coverage %s, military served first', (stock,coverage)=>{
    const r=resolveGoodsEconomy(householdSnapshot(stock));const b=r.balances[0];expect(b.demand).toBe(10);
    expect(b.consumed_state).toBe(2);expect(b.consumed_household).toBe(stock-2);
    expect(r.cityAccounts[0].physical_need_coverage).toBeCloseTo(coverage,6);expectConservation(r);
  });
  it('pure household case covers actual physical consumption',()=>{
    const s=householdSnapshot(4);s.cities[0].soldiers=0;const r=resolveGoodsEconomy(s);
    expect(r.cityAccounts[0].physical_need_coverage).toBe(0.5);expectConservation(r);
  });
  it.each([2,6,10])('substitutes at stock %s preserve channels, state priority and physical conservation',stock=>{
    const r=resolveGoodsEconomy(householdSnapshot(stock,true));
    expectConservation(r);
    expect(r.balances.reduce((n,b)=>n+b.consumed_household+b.consumed_state,0)).toBeCloseTo(stock,6);
    const totals=r.demand.reduce((n,d)=>({need:n.need+d.channels.household_need,military:n.military+d.channels.military}),{need:0,military:0});
    expect(totals.need).toBeCloseTo(8,6);expect(totals.military).toBeCloseTo(2,6);
    expect(r.cityAccounts[0].physical_need_coverage).toBeGreaterThanOrEqual(0);expect(r.cityAccounts[0].physical_need_coverage).toBeLessThanOrEqual(1);
  });
});

// COST-01 / COST-02 / PROD-01: producer accounting over the canonical solver (no second ledger).
const accountingGoods=(flourPrice=1):Good[]=>[good('raw_grain'),{...good('flour'),stage:'processed',finalUse:false,price:flourPrice},
  good('metalwork_tools','tools'),good('baked_staples'),good('peat','fuel'),good('charcoal','fuel')];
const facility=(id:string,recipe:string,jobs:number):Producer=>{const c=recipeByKey.get(recipe)!;return {id,city:'a',channel:'facility',capacity:10,jobs,
  recipe:{key:recipe,good:c.output,qty:c.qty,inputs:c.inputs,labor:1,quality:0,minQuality:0},allocation:1,staffing:1,logistics:1,mastery:1,source:false,distinctive:false};};
const accountingSnapshot=(producers:Producer[],opening:[string,number][],flourPrice=1):Snapshot=>({turn:2,cities:[{...city('a'),soldiers:0}],
  goods:accountingGoods(flourPrice),producers,edges:[],fame:[],opening:opening.filter(([,qty])=>qty>0).map(([g,qty])=>({city:'a',good:g,qty,quality:1}))});
const bal=(r:ReturnType<typeof resolveGoodsEconomy>,g:string)=>r.balances.find(b=>b.good===g)!;
const diag=(r:ReturnType<typeof resolveGoodsEconomy>,id:string)=>r.diagnostics.find(d=>d.producer===id)! as any;
const lotOf=(d:any,g:string)=>(d.input_lots as any[]).find(l=>l.good===g);
const surplusSum=(r:ReturnType<typeof resolveGoodsEconomy>)=>r.diagnostics.reduce((t,d:any)=>t+(d.margin?d.margin.operating_surplus:0),0);
function expectSoundAccounts(r:ReturnType<typeof resolveGoodsEconomy>){
  expectConservation(r);
  for(const b of r.balances)expect(b.stored).toBeGreaterThanOrEqual(0);
  for(const d of r.diagnostics as any[])if(d.margin)expect(d.margin.payroll).toBeGreaterThanOrEqual(0);
  expect(r.cityAccounts[0].producer_payroll).toBeGreaterThanOrEqual(0);
}

describe('COST-02 actual B factor wear in producer cost',()=>{
  // [tools in stock, actual wear, flour produced, grain left] — physical columns pinned from the pre-change solver.
  it.each([[0,0,6,83],[0.01,0.01,6.008,82.988],[5,0.25,10,77]])('tools %s: wear %s is what the margin charges',(tools,wear,flour,grainLeft)=>{
    const r=resolveGoodsEconomy(accountingSnapshot([facility('m','mill_grain',4)],[['raw_grain',100],['metalwork_tools',tools]]));
    const d=diag(r,'m'),line=d.margin.inputs.find((l:any)=>l.good==='metalwork_tools');
    expect(bal(r,'metalwork_tools').consumed_as_input).toBeCloseTo(wear,9);
    expect(line.qty).toBeCloseTo(wear,9);
    expect(lotOf(d,'metalwork_tools')?.qty??0).toBeCloseTo(wear,9);
    expect(d.margin.capital_wear).toBeCloseTo(wear*line.price,9);
    if(wear===0){expect(d.margin.capital_wear).toBe(0);expect(lotOf(d,'metalwork_tools')).toBeUndefined();}
    // The breakdown is the lines: nothing is charged beside them.
    expect(d.margin.cost).toBeCloseTo(d.margin.inputs.reduce((t:number,l:any)=>t+l.qty*l.price,0),9);
    // Physical production, stock and wage are untouched by the accounting change.
    expect(d.realized).toBeCloseTo(flour,9);expect(bal(r,'flour').stored).toBeCloseTo(flour,9);
    expect(bal(r,'raw_grain').consumed_as_input).toBeCloseTo(flour*1.5,9);expect(bal(r,'raw_grain').stored).toBeCloseTo(grainLeft,9);
    expect(bal(r,'metalwork_tools').stored).toBeCloseTo(tools-wear,9);
    expect(r.labor[0].wage_rate).toBeCloseTo(0.02172,9);
    expectSoundAccounts(r);
  });
});

describe('COST-01 signed city producer operating surplus',()=>{
  const run=(jobs:[number,number])=>resolveGoodsEconomy(accountingSnapshot([facility('m1','mill_grain',jobs[0]),facility('m2','mill_grain',jobs[1])],
    [['raw_grain',100],['metalwork_tools',20]],1.9));
  it('a loss-making mill offsets a profitable one: the city result is negative and equals the producer sum',()=>{
    const r=run([4,100]),parts=[diag(r,'m1').margin.operating_surplus,diag(r,'m2').margin.operating_surplus];
    expect(parts[0]).toBeGreaterThan(0);expect(parts[1]).toBeLessThan(0);
    const total=r.cityAccounts[0].producer_operating_surplus;
    expect(total).toBeLessThan(0);expect(Math.abs(total-(parts[0]+parts[1]))).toBeLessThanOrEqual(1e-6);
    expect(Math.abs(total-surplusSum(r))).toBeLessThanOrEqual(1e-6);
    // Unchanged physical result and wage (pinned from the pre-change solver).
    expect(bal(r,'flour').stored).toBeCloseTo(20,9);expect(bal(r,'raw_grain').stored).toBeCloseTo(62,9);
    expect(bal(r,'metalwork_tools').stored).toBeCloseTo(19,9);expect(r.labor[0].wage_rate).toBeCloseTo(0.02472,9);
    expectSoundAccounts(r);
  });
  it('control: all producers at a loss',()=>{
    const r=run([100,100]);for(const id of ['m1','m2'])expect(diag(r,id).margin.operating_surplus).toBeLessThan(0);
    const total=r.cityAccounts[0].producer_operating_surplus;
    expect(total).toBeLessThan(0);expect(Math.abs(total-surplusSum(r))).toBeLessThanOrEqual(1e-6);expectSoundAccounts(r);
  });
  it('control: all producers profitable',()=>{
    const r=run([4,4]);for(const id of ['m1','m2'])expect(diag(r,id).margin.operating_surplus).toBeGreaterThan(0);
    const total=r.cityAccounts[0].producer_operating_surplus;
    expect(total).toBeGreaterThan(0);expect(Math.abs(total-surplusSum(r))).toBeLessThanOrEqual(1e-6);expectSoundAccounts(r);
  });
});

describe('PROD-01 input lot history across passes',()=>{
  // [peat, flour consumed, bread produced] — physical columns pinned from the pre-change solver.
  it.each([[0,9.375,7.5],[2,8.375,7.5]])('bake_staples with peat %s: flour lots equal physical flour consumption',(peat,flourUsed,bread)=>{
    const r=resolveGoodsEconomy(accountingSnapshot([facility('b','bake_staples',4)],[['flour',100],['peat',peat]]));
    const d=diag(r,'b'),flour=lotOf(d,'flour'),used=bal(r,'flour').consumed_as_input;
    expect(used).toBeCloseTo(flourUsed,6);expect(d.realized).toBeCloseTo(bread,6);
    expect(d.fuel.batch).toBeGreaterThan(d.realized); // the open hearth needed more than one pass
    expect(flour.qty).toBeCloseTo(used,9);
    expect(Object.values(flour.origins as Record<string,number>).reduce((t,q)=>t+q,0)).toBeCloseTo(flour.qty,9);
    expect(flour.origins).toEqual({a:flour.qty});
    expect((d.input_lots as any[]).filter(l=>l.good==='flour')).toHaveLength(1); // one entry per good, each draw once
    expect(lotOf(d,'peat')?.qty??0).toBeCloseTo(bal(r,'peat').consumed_as_input,9);
    expect(bal(r,'peat').consumed_as_input).toBeCloseTo(peat,9);
    expect(d.margin.capital_wear).toBe(0);
    expect(bal(r,'flour').stored).toBeCloseTo(100-flourUsed,6);
    expectSoundAccounts(r);
  });
});
