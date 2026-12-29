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

export function assignMerchants(cities:Port[],edges:RouteEdge[],wars:[string,string][]|undefined,orders:Assignment[],
  relief?:(home:string,source:string)=>number){
  const network=merchantNetwork(cities,edges,wars);
  const out=new Map<string,Assignment[]>();
  for(const c of cities){
    const ai=c.owner.startsWith('Neutral:');
    const mine=orders.filter(o=>o.city===c.id&&o.owner===c.owner&&Number.isInteger(o.domestic)&&o.domestic>=0&&o.domestic<=100);
    if(!ai&&!mine.length)continue;
    const reachable=network(c).filter(x=>!x.reason);
    // Evaluate each candidate once. Stable ties preserve freight cost / id order.
    if(ai&&relief){
      const scores=new Map(reachable.map(x=>[x.id,relief(c.id,x.id)]));
      reachable.sort((a,b)=>scores.get(b.id)!-scores.get(a.id)!);
    }
    const selected=ai?reachable.slice(0,C.neutralMerchantLimit).map(x=>({city:c.id,partner:x.id,owner:c.owner,
      domestic:reachable.length>1?C.neutralDomesticPct:100})):reachable.flatMap(x=>mine.filter(o=>o.partner===x.id).slice(0,1));
    if(selected.length||mine.length)out.set(c.id,selected);
  }
  return out;
}

type Shipment = {
  source:string; destination:string; good:string; qty:number; delivered:number;
  source_price:number; gross_value:number; transport_cost:number; tolls:number; expected_margin:number; reason:string;
};

// Owner-only view over the physical journal. This neither credits the treasury
// nor posts a second sale. The fiscal planner already taxes market turnover.
export function merchantReceipts(flows:Shipment[], labels:Map<string,string>){
  const receipts=new Map<string,Array<{
    origin:string; partner:string|null; good:string; shipped:number; qty:number;
    purchase:number; freight:number; fees:number; revenue:number|null;
    margin:number|null; expected:number|null;
  }>>();
  for(let i=0;i<flows.length;i++){
    const buy=flows[i];
    if(buy.reason!=='merchant_in'&&buy.reason!=='merchant_home')continue;
    const hub=buy.destination;
    const sale=buy.reason==='merchant_in'?flows[++i]:null;
    if(buy.reason==='merchant_in'&&(!sale||sale.reason!=='merchant_resale'||sale.source!==hub||
        sale.good!==buy.good||Math.abs(sale.qty-buy.delivered)>C.epsilon))throw Error('Unpaired merchant shipment');
    const purchase=buy.reason==='merchant_home'?
      buy.qty*buy.source_price:buy.gross_value;
    const fees=buy.tolls+(sale?.tolls??0),freight=buy.transport_cost+(sale?.transport_cost??0);
    const rows=receipts.get(hub)??[];
    rows.push({origin:buy.source,partner:sale?.destination??null,good:labels.get(buy.good)??buy.good,
      shipped:buy.qty,qty:sale?.delivered??buy.delivered,purchase,fees,freight,revenue:sale?.gross_value??null,
      margin:sale?sale.gross_value-purchase-fees-freight:null,expected:sale?.expected_margin??null});
    receipts.set(hub,rows);
  }
  return receipts;
}
