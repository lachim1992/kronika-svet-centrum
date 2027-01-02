import { describe, it, expect } from 'vitest';
import { resolveGoodsEconomy, type Snapshot, type Good, type City, type Edge } from '../../supabase/functions/_shared/goodsEconomy';
import { computeHousingCapacity, promotedSettlementTier } from '../../supabase/functions/_shared/demographics';
import { legacyRouteSettlement, treasuryBreakdown } from '../../supabase/functions/_shared/treasury';

const good=(key:string,basket='staple_food'):Good=>({key,basket,price:1,stage:'final',storable:true,bulk:1,density:30,perishability:0,storageLoss:0,storageCost:0,substitutability:1,strategic:0,prestige:0,transshipment:0,finalUse:true});
const city=(id:string,x=0):City=>({id,owner:'p',name:id,cell:`${x},0`,population:800,classes:{peasants:800},soldiers:500,stability:1,irrigation:0,labor:{},market:2,storage:10,admin:0,security:1,guild:0,ideology:'open_merchant',coastal:false});

const edge=(id:string,from:string,to:string,capacity:number,toll=0):Edge=>({id,from,to,capacity,cost:1,toll,mode:'road',risk:0,border:0});
const ab=edge('ab','0,0','1,0',2);
const bypass=[edge('ac','0,0','0,1',100),edge('cb','0,1','1,0',100)];
const market=(edges:Snapshot['edges']):Snapshot=>({
  turn:2,cities:[city('a'),city('b',1)].map(c=>({...c,soldiers:0})),
  goods:[good('raw_grain')],producers:[],edges,fame:[],
  opening:[{city:'a',good:'raw_grain',qty:100,quality:0}]
});
describe('Trade and settlement regression',()=>{
  it('uses spare capacity without overshipping or depending on edge order',()=>{
    for(const edges of [[ab,...bypass],[...bypass,ab]]){
      const r=resolveGoodsEconomy(market(edges));
      expect(r.flows.map(f=>f.delivered)).toEqual([2,6]);
      expect(r.importBlockers.length).toBe(0);
    }
    const limited=resolveGoodsEconomy(market([ab]));
    expect(limited.importBlockers[0].reason).toBe('route_capacity');
    expect(limited.importBlockers[0].unmet).toBe(6);
  });
  it('pays a toll once, keeping freight unchanged',()=>{
    const quote=(t:number)=>resolveGoodsEconomy(market([edge('ab','0,0','1,0',100,t)])).flows[0];
    const free=quote(0),paid=quote(0.1);
    expect(paid.transport_cost).toBeCloseTo(free.transport_cost,8);
    expect(free.net_value-paid.net_value).toBeCloseTo(0.8,8);
    expect(quote(0.9).delivered).toBe(8);
  });
  it('orders only the outstanding substitute quantity',()=>{
    for(const capacity of [5,6,7,8]){
      const s=market([{...ab,capacity},edge('cb','2,0','1,0',100)]);
      s.cities.push({...city('c',2),soldiers:0});
      s.goods.push(good('baked_staples'));
      s.opening=['a','c'].map(city=>({city,good:'baked_staples',qty:100,quality:0}));
      const b=resolveGoodsEconomy(s).balances.find(x=>x.city==='b'&&x.good==='baked_staples')!;
      expect(b.imported).toBeCloseTo(8,8);
      expect(b.stored).toBeCloseTo(0,8);
    }
  });
  it('keeps tier aliases and protects unfamiliar tiers from automatic demotion',()=>{
    for(const tier of ['POLIS','polis','metropolis','METROPOLIS']){
      expect(computeHousingCapacity({settlement_level:tier,districts:[],buildings:[]})).toBe(3000);
      expect(promotedSettlementTier(tier,1000)).toBe(null);
    }
    expect(promotedSettlementTier('custom',1000)).toBe(null);
    expect(promotedSettlementTier('hamlet',1500)).toBe('TOWNSHIP');
  });
  it('records all material received across multiple batches',()=>{
    const s=market([]);
    s.cities=s.cities.slice(0,1);
    s.goods=[good('baked_staples'),{...good('flour'),stage:'processed',finalUse:false},good('peat','fuel')];
    s.opening=[{city:'a',good:'flour',qty:100,quality:1}];
    s.producers=[{id:'p',city:'a',channel:'facility',capacity:10,allocation:1,staffing:1,logistics:1,mastery:1,source:false,distinctive:false,jobs:4,
      recipe:{key:'bake',good:'baked_staples',quality:0,minQuality:0,labor:1,qty:2,inputs:[{good:'flour',qty:2},{good:'peat',kind:'operating',qty:1,fallback:0.8}]}}];
    const x=resolveGoodsEconomy(s).industrialInputs[0];
    expect(x.received).toBeCloseTo(x.used,6);
    expect(x.local).toBeCloseTo(x.used,6);
  });
  it('charges only one legacy toll and excludes food projections',()=>{
    const r={gold_per_turn:100,resource_type:'wood',amount_per_turn:20,return_amount:10};
    const s=legacyRouteSettlement(r,true,1,1,5,false);
    expect(s).toEqual({net:90,toll:5});
    expect(legacyRouteSettlement(r,false,1,1,5,false).net).toBe(100);
    expect(legacyRouteSettlement(r,true,1,1,5,true)).toEqual({net:0,toll:0});
    expect(legacyRouteSettlement({gold_per_turn:100},true,1,1,5,false).net).toBe(95);
    const t=treasuryBreakdown({opening:100,closingBeforeRounding:190,taxRevenue:0,creditedTax:0,tradeNet:s.net,tradeTolls:s.toll,prestigeBonus:0,army:0,sport:0,roads:0,insolvencyRelief:0});
    expect(t.total_income-t.total_expenses).toBe(t.turn_fiscal_delta);
  });
});
