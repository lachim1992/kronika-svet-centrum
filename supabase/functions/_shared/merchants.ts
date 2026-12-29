import { buildRouteGraph, shortestTree, tracePath, type RouteEdge } from './landedRoute.ts';
import { ECONOMY as C } from './economyConfig.ts';

export interface Assignment {city:string; partner:string; domestic:number; owner:string}
type Port={id:string;name:string;cell:string;market:number;admin:number;owner:string};
const sample={bulk:1,perishability:0,transshipment:0};

// Standard freight quotes are only for eligibility. Actual cargo is priced and
// capacity reserved by goodsEconomy on its own route with its own friction.
export function merchantNetwork(cities:Port[],edges:RouteEdge[],wars:[string,string][]=[]){
  const graph=buildRouteGraph(edges);
  return (home:Port)=>{
    const tree=shortestTree(graph,home.cell,sample);
    const reach=C.merchantBaseRange+home.market*C.merchantMarketRange+home.admin*C.merchantAdminRange;
    return cities.filter(c=>c.id!==home.id).map(c=>{
      const path=tracePath(tree,home.cell,c.cell,sample);
      const war=wars.some(([a,b])=>(a===home.owner&&b===c.owner)||(b===home.owner&&a===c.owner));
      const reason=war?'válka':!path?.edges.length?'chybí spojení':path.cost>reach?'mimo dosah':null;
      return {id:c.id,name:c.name,reach,cost:path?.cost??null,capacity:path?.edges.length?path.capacity:0,reason};
    }).sort((a,b)=>Number(!!a.reason)-Number(!!b.reason)||(a.cost??Infinity)-(b.cost??Infinity)||a.id.localeCompare(b.id));
  };
}

export function assignMerchants(cities:Port[],edges:RouteEdge[],wars:[string,string][]|undefined,orders:Assignment[]){
  const network=merchantNetwork(cities,edges,wars);
  const out=new Map<string,Assignment[]>();
  for(const c of cities){
    const ai=c.owner.startsWith('Neutral:');
    const mine=orders.filter(o=>o.city===c.id&&o.owner===c.owner&&Number.isInteger(o.domestic)&&o.domestic>=0&&o.domestic<=100);
    if(!ai&&!mine.length)continue;
    const reachable=network(c).filter(x=>!x.reason);
    const selected=ai?reachable.slice(0,C.neutralMerchantLimit).map(x=>({city:c.id,partner:x.id,owner:c.owner,
      domestic:reachable.length>1?C.neutralDomesticPct:100})):reachable.flatMap(x=>mine.filter(o=>o.partner===x.id).slice(0,1));
    if(selected.length||mine.length)out.set(c.id,selected);
  }
  return out;
}
