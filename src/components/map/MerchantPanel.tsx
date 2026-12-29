import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type Market = {id:string; name:string; cost:number|null; reach:number; capacity:number; reason:string|null};
type Receipt = {
  origin:string; partner:string|null; good:string; qty:number; shipped:number;
  purchase:number; freight:number; fees:number; revenue:number|null; margin:number|null; expected:number|null;
};
type Panel = {markets:Market[]; orders:Record<string,number>; receipts:Receipt[]};
const fmt = new Intl.NumberFormat("cs-CZ",{maximumFractionDigits:4}).format;
function TradeHistory({panel,turn}:{panel:Panel; turn:number}){
  const name=(id:string)=>panel.markets.find(m=>m.id===id)?.name??"Bývalý trh";
  const receipts=panel.receipts??[];
  return <section className="space-y-2 border-y py-2">
    <strong>Vyúčtování za tah {turn}</strong>
    {!receipts.length && <p>Žádné dokončené nákupy ani reexporty.</p>}
    {receipts.map((r,i)=><details key={i}>
      <summary className="cursor-pointer">{r.good} · {name(r.origin)} → {r.partner?name(r.partner):"domů"} · {fmt(r.qty)}</summary>
      <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-3 tabular-nums">
        <dt>Odesláno / doručeno</dt><dd>{fmt(r.shipped)} / {fmt(r.qty)}</dd>
        <dt>Nákup</dt><dd>{fmt(r.purchase)}</dd>
        <dt>Doprava</dt><dd>{fmt(r.freight)}</dd>
        <dt>Mýto a cla</dt><dd>{fmt(r.fees)}</dd>
        {r.revenue!==null && <><dt>Tržba</dt><dd>{fmt(r.revenue)}</dd></>}
        {r.margin!==null && <><dt>Marže před tržní daní</dt><dd>{fmt(r.margin)}</dd></>}
        {r.expected!==null && <><dt>Odhad včetně rizika</dt><dd>{fmt(r.expected)}</dd></>}
      </dl>
    </details>)}
    {receipts.some(r=>r.partner) && <p>Tržby vstupují do základu tržní daně. Marže patří obchodníkovi, stát ji nedostává celou.</p>}
  </section>;
}
type Props = {sessionId:string; cityId:string; currentTurn:number};

export function MerchantPanel({sessionId,cityId,currentTurn}:Props) {
  const [open,setOpen]=useState(false);
  const [onlyActive,setOnlyActive]=useState(false);
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  const [draft,setDraft]=useState<Record<string,number>>({});
  const params={p_session:sessionId,p_city:cityId,p_turn:currentTurn};
  const query=useQuery<Panel|null>({
    queryKey:["city-merchants",sessionId,cityId,currentTurn],enabled:open,retry:false,
    queryFn:async()=>{
      const {data,error}=await (supabase as any).rpc("city_merchant_panel",params);
      if(error)throw error;
      return data;
    },
  });
  const panel=query.data;
  async function save(id:string,value:number|null){
    setBusy(true);setFailed(false);
    try {
      const {error}=await (supabase as any).rpc("set_city_merchant",{...params,p_partner:id,p_domestic:value});
      if(error)throw error;
      setDraft(prev=>{const next={...prev};delete next[id];return next;});
      await query.refetch();
    }catch{setFailed(true);}finally{setBusy(false);}
  }
  return <details className="my-3 rounded border border-border p-3 text-xs" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">Obchodníci a reexport</summary>
    {open && (query.isError?<p role="alert">Trhy nelze načíst. Při zpracování tahu jsou uzamčené.</p>:
      query.isLoading?<p>Načítám trhy…</p>:!panel?<p>Čeká se na výpočet sítě novou verzí ekonomiky.</p>:<>
      <p className="my-2">Prvním obchodníkem přepneš nákupy města z automatiky na vybrané trhy a zapneš obchodníky neutrálních měst ve světě. Výroba nakupuje dál samostatně.</p>
      <p className="mb-2">Podíl určuje rozdělení dostupného nákladu u dodavatele. Reexport potřebuje druhý obsazený trh, poptávku a kladnou marži. Nevyužitý podíl zůstává u dodavatele.</p>
      <TradeHistory panel={panel} turn={currentTurn}/>
      {failed && <p role="alert">Příkaz se nepodařilo potvrdit. Obnov přehled trhů.</p>}
      <label className="my-2 flex items-center gap-2"><input type="checkbox" checked={onlyActive} onChange={e=>setOnlyActive(e.target.checked)}/>Jen obsazené trhy ({Object.keys(panel.orders).length})</label>
      {Object.keys(panel.orders).length===1 && <p>Pro reexport chybí druhý trh.</p>}
      {panel.markets.filter(m=>!onlyActive||panel.orders[m.id]!==undefined).map(m=>{
        const active=panel.orders[m.id]!==undefined;
        const pct=draft[m.id]??panel.orders[m.id]??70;
        return <div key={m.id} className="mt-2 space-y-1 border-t pt-2">
          <strong>{m.name}{active?" · obsazeno":""}</strong>
          <p>{m.reason && m.reason+" · "}Náročnost {m.cost?.toFixed(2)??"—"} / dosah {m.reach.toFixed(2)} · kapacita {m.capacity.toFixed(1)}</p>
          {!m.reason && <><label className="block">Doma {pct} % · reexport {100-pct} %
            <input aria-label={"Domácí podíl pro "+m.name} className="w-full" type="range" min={0} max={100} step={5} value={pct}
              onChange={e=>setDraft({...draft,[m.id]:Number(e.target.value)})}/></label>
            <Button size="sm" disabled={busy||pct===panel.orders[m.id]} onClick={()=>save(m.id,pct)}>{active?"Uložit":"Nasadit obchodníka"}</Button></>}
          {active && <Button size="sm" variant="outline" disabled={busy} onClick={()=>save(m.id,null)}>Odvolat</Button>}
        </div>;
      })}
    </>)}
  </details>;
}
