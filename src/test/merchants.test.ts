// @vitest-environment node
import {describe,it,expect} from 'vitest';
import {resolveGoodsEconomy,produced,type Snapshot,type Good,type City} from '../../supabase/functions/_shared/goodsEconomy';
import {assignMerchants} from '../../supabase/functions/_shared/merchants';
const good=(key:string,basket='staple_food'):Good=>({key,basket,price:1,stage:'final',storable:true,bulk:1,density:30,perishability:0,storageLoss:0,storageCost:0,substitutability:1,strategic:0,prestige:0,transshipment:0,finalUse:true});
const city=(id:string,x=0):City=>({id,owner:'p',name:id,cell:`${x},0`,population:800,classes:{peasants:800},soldiers:500,stability:1,irrigation:0,labor:{},market:2,storage:10,admin:0,security:1,guild:0,ideology:'open_merchant',coastal:false});
function expectConservation(r:ReturnType<typeof resolveGoodsEconomy>){
  expect(r.balances.length).toBeGreaterThan(0);
  for(const b of r.balances){
    const supply=b.opening+produced(b)+b.imported;
    const uses=b.exported+b.consumed_household+b.consumed_state+b.consumed_as_input+b.lost_spoilage+b.stored+b.capex;
    expect(Math.abs(supply-uses)).toBeLessThanOrEqual(1e-6);
  }
}
function world(domestic=50):Snapshot {
  const cities=['seller','hub','buyer'].map((id,i)=>({...city(id,i),owner:id}));
  return {cities,turn:2,goods:[{...good('raw_grain'),price:20,perishability:.1}],producers:[],fame:[],
    opening:[{city:'seller',good:'raw_grain',qty:100,quality:1}],
    edges:[0,1].map(i=>({id:String(i),from:cities[i].cell,to:cities[i+1].cell,cost:1,capacity:8,mode:'road' as const,risk:0,toll:0,border:0})),
    merchants:['seller','buyer'].map(partner=>({city:'hub',owner:'hub',partner,domestic}))};
}
describe('merchant dispatch',()=>{
  it('splits capacity and accounts for both legs and losses',()=>{
    const r=resolveGoodsEconomy(world());
    expectConservation(r);
    const find=(reason:string)=>r.flows.find(f=>f.reason===reason)!;
    expect(find('merchant_home').qty).toBeCloseTo(4);
    expect(find('merchant_in').qty).toBeCloseTo(4);
    expect(find('merchant_resale').qty).toBeCloseTo(3.6);
    expect(find('merchant_resale').delivered).toBeCloseTo(3.24);
    expect(find('merchant_resale').expected_margin).toBeGreaterThan(0);
  });
  it.each([0,100])('honours %s percent domestic',pct=>{
    const r=resolveGoodsEconomy(world(pct));expectConservation(r);
    expect(r.flows.some(f=>f.reason==='merchant_home')).toBe(pct===100);
    expect(r.flows.some(f=>f.reason==='merchant_resale')).toBe(pct===0);
  });
  it('no speculative purchase when buyer at war with seller or outbound leg severed',()=>{
    for(const mode of ['war','road','reach','invalid','ownership','no demand','price']){
      const s=world(0);
      if(mode==='war')s.blockedTrade=[['buyer','seller']];
      if(mode==='road')s.edges[1].capacity=0;
      if(mode==='reach')s.edges[1].cost=100;
      if(mode==='invalid')s.merchants![0].domestic=-1;
      if(mode==='ownership')s.cities[1].owner='other';
      if(mode==='no demand')s.opening.push({...s.opening[0],city:'buyer'});
      if(mode==='price')s.goods[0].price=.01;
      const r=resolveGoodsEconomy(s);expectConservation(r);
      expect(r.flows.some(f=>f.reason.startsWith('merchant_')),mode).toBe(false);
    }
  });
  it('neutral posts require connected markets',()=>{
    const s=world();s.cities[1].owner='Neutral:hub';s.edges[1].capacity=0;
    expect(assignMerchants(s.cities,s.edges,[],[]).get('hub')).toEqual([{city:'hub',partner:'seller',owner:'Neutral:hub',domestic:100}]);
  });
});
it('a hungry neutral hub prioritizes its own needs and preserves seller reserves',()=>{
  const s=world();
  s.cities[1].owner='Neutral:hub';s.cities[0].ideology='customary_local';
  s.opening[0].qty=18;
  s.merchants=[];
  const r=resolveGoodsEconomy(s);expectConservation(r);
  expect(r.flows.find(f=>f.reason==='merchant_home')?.qty).toBeCloseTo(5.5);
  expect(r.flows.some(f=>f.reason==='merchant_in')).toBe(false);
});
