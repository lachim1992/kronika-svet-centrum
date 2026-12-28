// Editor chrome over the map: top bar, palette, inspector and context bar. On phones the palette and
// inspector share one bottom sheet. Every control here either works or states why it cannot.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Brush, Check, ChevronDown, ChevronUp, Hammer, Loader2, MousePointer2, Redo2, Route, Search, Swords, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { landSubBiomeKeys } from "../../../../supabase/functions/_shared/tileParcels";
import type { Micro } from "../../../../supabase/functions/_shared/microMovement";
import { ARMY_UNIT_TYPES, EDITOR_TILE_MAX_MEN } from "../../../../supabase/functions/_shared/mapEditorOps";
import { UNIT_TYPE_LABELS } from "../../../../supabase/functions/_shared/unitTypes";
import { templateBlockReason, type EditorTemplate, type EditorTool, type MapEditor, type MicroInfo } from "./useMapEditor";

type Props = {
  editor: MapEditor; sessionId: string; worldName?: string; currentTurn: number;
  templates: EditorTemplate[]; info: MicroInfo | null;
  subBiomeLabel: (key: string) => string; subBiomeColor: (key: string) => string;
  onFocusMicro: (m: Micro) => void; onClose: () => void;
};

const TOOLS: Array<{ id: EditorTool; label: string; icon: typeof Brush; hint: string }> = [
  { id: "select", label: "Výběr", icon: MousePointer2, hint: "Klikni na políčko. Tažením posouváš mapu." },
  { id: "brush", label: "Štětec", icon: Brush, hint: "Tažením maluješ mikroterén. Alt + klik nabere terén pod kurzorem. Mapu posuneš mezerníkem + tažením nebo dvěma prsty." },
  { id: "building", label: "Stavba", icon: Hammer, hint: "Vyber stavbu a klikni na zvýrazněnou parcelu města." },
  { id: "road", label: "Cesta", icon: Route, hint: "Klikáním nebo tažením vyznač trasu, pak ji dokonči." },
  { id: "army", label: "Armáda", icon: Swords, hint: "Zadej složení a klikni na políčko, kde má armáda tábořit." },
];
const CATEGORY: Record<string, string> = { economic: "Hospodářství", cultural: "Kultura", infrastructure: "Infrastruktura", military: "Vojenství" };
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export default function MapEditorPanels({ editor, sessionId, worldName, currentTurn, templates, info, subBiomeLabel, subBiomeColor, onFocusMicro, onClose }: Props) {
  const isMobile = useIsMobile();
  const [query, setQuery] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(true);
  const [sheet, setSheet] = useState<"palette" | "inspector">("palette");
  const [sheetOpen, setSheetOpen] = useState(true);
  const [confirmClose, setConfirmClose] = useState(false);
  const count = editor.operations.length;
  const q = norm(query.trim());
  const subBiomes = useMemo(() => landSubBiomeKeys().filter(key => !q || norm(subBiomeLabel(key)).includes(q) || key.includes(q)), [q, subBiomeLabel]);
  const shownTemplates = useMemo(() => templates.filter(t => {
    if (!q) return true;
    const e = (t.effects || {}) as Record<string, unknown>;
    return norm(`${t.name} ${t.category} ${CATEGORY[t.category] ?? ""} ${t.description} ${JSON.stringify(e.recipe_keys ?? "")} ${JSON.stringify(e.capability_tags ?? "")}`).includes(q);
  }), [templates, q]);
  const requestClose = () => { if (count > 0 || editor.roadTrace.length > 0) setConfirmClose(true); else onClose(); };
  const tool = TOOLS.find(t => t.id === editor.tool)!;

  const palette = <div className="space-y-3 text-sm">
    <label className="block text-xs text-muted-foreground">Přidávám za
      <Select value={editor.owner} onValueChange={editor.setOwner}>
        <SelectTrigger className="mt-1" aria-label="Přidávám za"><SelectValue /></SelectTrigger>
        <SelectContent className="z-[70]">{editor.owners.map(o => <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>)}</SelectContent></Select></label>
    <div className="grid grid-cols-5 gap-1">
      {TOOLS.map(t => <Button key={t.id} size="sm" variant={editor.tool === t.id ? "default" : "outline"} className="h-auto flex-col gap-0.5 px-1 py-1.5 text-[11px]"
        aria-pressed={editor.tool === t.id} onClick={() => editor.setTool(t.id)}><t.icon className="h-4 w-4" />{t.label}</Button>)}
    </div>
    <p className="text-xs text-muted-foreground">{tool.hint}</p>
    {(editor.tool === "brush" || editor.tool === "building") && <div className="relative">
      <Search className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
      <Input aria-label="Hledat v paletě" placeholder="Hledat název, klíč, účinek…" className="pl-8" value={query} onChange={e => setQuery(e.target.value)} />
    </div>}
    {editor.tool === "brush" && <>
      <div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">Velikost</span>
        {[1, 2, 3].map(n => <Button key={n} size="sm" variant={editor.brushSize === n ? "default" : "outline"} aria-pressed={editor.brushSize === n} onClick={() => editor.setBrushSize(n)}>{n}×{n}</Button>)}</div>
      <div className="grid grid-cols-2 gap-1" role="listbox" aria-label="Mikroterén">
        {subBiomes.map(key => <button key={key} type="button" role="option" aria-selected={editor.brush === key} onClick={() => editor.setBrush(key)}
          className={`flex items-center gap-2 rounded border px-2 py-1.5 text-left text-xs ${editor.brush === key ? "border-primary bg-primary/15" : "border-border hover:bg-muted"}`}>
          <span className="h-3 w-3 shrink-0 rounded-sm border border-border" style={{ background: subBiomeColor(key) }} />{subBiomeLabel(key)}</button>)}
        {!subBiomes.length && <p className="col-span-2 text-xs text-muted-foreground">Žádný terén neodpovídá hledání.</p>}
      </div>
      <p className="text-xs text-muted-foreground">Vodu a řeky štětec nemění — přijdou s nástrojem Voda v další etapě.</p>
    </>}
    {editor.tool === "building" && <div className="space-y-1" role="listbox" aria-label="Stavby">
      {shownTemplates.map(t => { const blocked = templateBlockReason(t); return <button key={t.id} type="button" role="option" aria-selected={editor.templateId === t.id}
        onClick={() => editor.setTemplateId(t.id)}
        className={`block w-full rounded border px-2 py-1.5 text-left text-xs ${editor.templateId === t.id ? "border-primary bg-primary/15" : "border-border hover:bg-muted"} ${blocked ? "opacity-60" : ""}`}>
        <span className="font-medium">{t.name}</span> <span className="text-muted-foreground">· {CATEGORY[t.category] ?? t.category}</span>
        {blocked && <span className="mt-0.5 block text-[11px] text-destructive">{blocked}</span>}</button>; })}
      {!shownTemplates.length && <p className="text-xs text-muted-foreground">Žádná stavba neodpovídá hledání.</p>}
    </div>}
    {editor.tool === "road" && <div className="space-y-2">
      <label className="block text-xs text-muted-foreground">Typ cesty
        <Select value={String(editor.roadLevel)} onValueChange={v => editor.setRoadLevel(Number(v))}>
          <SelectTrigger className="mt-1" aria-label="Typ cesty"><SelectValue /></SelectTrigger>
          <SelectContent className="z-[70]"><SelectItem value="1">Stezka</SelectItem><SelectItem value="2">Dlážděná cesta</SelectItem></SelectContent></Select></label>
      <p className="text-xs">Vlastník cesty: <span className="font-medium">{editor.ownerName}</span></p>
      <p className="text-xs">Trasa: {editor.roadTrace.length} políček</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={editor.roadTrace.length < 2} onClick={editor.finishRoad}><Check className="mr-1 h-4 w-4" />Dokončit cestu</Button>
        <Button size="sm" variant="outline" disabled={!editor.roadTrace.length} onClick={() => editor.setRoadTrace([])}>Zrušit trasu</Button>
      </div>
    </div>}
    {editor.tool === "army" && <div className="space-y-2">
      <label className="block text-xs text-muted-foreground">Název armády
        <Input className="mt-1" aria-label="Název armády" maxLength={60} placeholder={`Armáda ${editor.ownerName}`} value={editor.armyName} onChange={e => editor.setArmyName(e.target.value)} /></label>
      <div className="grid grid-cols-[1fr_5rem] items-center gap-x-2 gap-y-1">
        {ARMY_UNIT_TYPES.map(type => <label key={type} className="contents text-xs">
          <span>{UNIT_TYPE_LABELS[type] ?? type}</span>
          <Input type="number" inputMode="numeric" min={0} max={EDITOR_TILE_MAX_MEN} step={20} className="h-7 px-2 text-right text-xs" aria-label={`${UNIT_TYPE_LABELS[type] ?? type} — počet mužů`}
            value={editor.armyUnits[type] || ""} placeholder="0"
            onChange={e => editor.setArmyUnits(u => ({ ...u, [type]: Math.max(0, Math.min(EDITOR_TILE_MAX_MEN, Math.floor(Number(e.target.value) || 0))) }))} /></label>)}
      </div>
      <p className={`text-xs ${editor.armyMen > EDITOR_TILE_MAX_MEN ? "text-destructive" : ""}`}>Celkem: {editor.armyMen} mužů · za {editor.ownerName}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => editor.setArmyUnits(Object.fromEntries(ARMY_UNIT_TYPES.map(t => [t, 40])))}>Každý druh po 40</Button>
        <Button size="sm" variant="outline" onClick={() => editor.setArmyUnits({})}>Vynulovat</Button>
      </div>
      <p className="text-xs text-muted-foreground">Na jedno velké pole se vejde nejvýš {EDITOR_TILE_MAX_MEN} mužů (200 na políčko) a jen armády jednoho vlastníka.</p>
    </div>}
    {editor.draft.steps.length > 0 && <div><p className="mb-1 text-xs font-semibold">Kroky návrhu</p>
      <ol className="max-h-28 space-y-0.5 overflow-y-auto text-xs text-muted-foreground">{editor.draft.steps.map((s, i) => <li key={s.id}>{i + 1}. {s.label}</li>)}</ol></div>}
  </div>;

  const canAdd = info && [
    { label: "Mikroterén (štětec)", reason: !info.subBiome ? "mimo mapu" : ["open_water", "river_channel", "lake"].includes(info.subBiome) ? "voda — další etapa" : null },
    { label: "Stavba města", reason: !info.parcel ? "políčko nepatří žádnému městu" : info.parcel.claimKind === "worked" ? "využívaná půda — venkovské provozy přijdou v další etapě"
      : !info.parcel.buildable ? "nezastavitelné" : info.parcel.used >= info.parcel.capacity ? "parcela je plná" : null },
    { label: "Cesta", reason: !info.tile ? "mimo mapu" : !info.tile.passable || info.tile.biome === "sea" ? "moře nebo neprůchodné pole" : null },
    { label: "Armáda", reason: !info.tile ? "mimo mapu" : !info.tile.passable || info.tile.biome === "sea" ? "moře nebo neprůchodné pole"
      : info.subBiome && ["open_water", "river_channel", "lake"].includes(info.subBiome) ? "vodní políčko" : null },
  ];
  const inspector = <div className="space-y-3 text-sm">
    {!info && <p className="text-xs text-muted-foreground">Nástrojem Výběr klikni na políčko mapy. Uvidíš vše, co na něm leží, a co sem lze přidat.</p>}
    {info && <>
      <div><p className="font-semibold">Políčko {info.micro.x}, {info.micro.y}</p>
        <p className="text-xs text-muted-foreground">Pole {info.gridX}, {info.gridY} · parcela {info.parcelIndex + 1}/36</p></div>
      {info.tile ? <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
        <dt className="text-muted-foreground">Krajina</dt><dd>{info.tile.biome}{info.tile.river ? " · řeka" : ""}{info.tile.coastal ? " · pobřeží" : ""}</dd>
        <dt className="text-muted-foreground">Mikroterén</dt><dd>{info.subBiome ? subBiomeLabel(editor.effectiveSubBiome(info.micro) ?? info.subBiome) : "—"}{editor.effectiveSubBiome(info.micro) !== info.subBiome ? " (návrh)" : ""}</dd>
        <dt className="text-muted-foreground">Vlastník pole</dt><dd>{info.tile.owner ?? "nikdo"}</dd>
        <dt className="text-muted-foreground">Provincie</dt><dd>{info.tile.province ?? "—"}</dd>
        <dt className="text-muted-foreground">Průchodné</dt><dd>{info.tile.passable ? "ano" : "ne"}</dd>
        <dt className="text-muted-foreground">Parcela</dt><dd>{info.parcel ? `${info.parcel.cityName} · ${info.parcel.claimKind === "worked" ? "využívaná půda" : "městská"} · ${info.parcel.used}/${info.parcel.capacity} slotů` : "nepatří žádnému městu"}</dd>
      </dl> : <p className="text-xs text-destructive">Toto políčko leží mimo mapu.</p>}
      <div><p className="mb-1 text-xs font-semibold">Objekty na políčku</p>
        {info.objects.length ? <ul className="space-y-0.5 text-xs">{info.objects.map((o, i) => <li key={i}><span className="text-muted-foreground">{o.kind}:</span> {o.label}{o.detail ? ` · ${o.detail}` : ""}</li>)}</ul>
          : <p className="text-xs text-muted-foreground">Nic tu nestojí.</p>}</div>
      <div><p className="mb-1 text-xs font-semibold">Co sem lze přidat</p>
        <ul className="space-y-0.5 text-xs">{canAdd!.map(item => <li key={item.label} className={item.reason ? "text-muted-foreground" : ""}>
          {item.reason ? "✕" : "✓"} {item.label}{item.reason ? ` — ${item.reason}` : ""}</li>)}</ul></div>
    </>}
    {editor.review && <div><p className="mb-1 text-xs font-semibold">Kontrola návrhu</p>
      {editor.review.issues.map((issue, i) => <button key={i} type="button" disabled={!issue.micro} onClick={() => issue.micro && onFocusMicro(issue.micro)}
        className="mb-1 flex w-full items-start gap-1.5 rounded border border-destructive/50 bg-destructive/10 px-2 py-1 text-left text-xs text-destructive">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span>{issue.conflict ? "Konflikt: " : ""}{issue.message}</span></button>)}
      <ul className="max-h-40 space-y-0.5 overflow-y-auto text-xs">{editor.review.changes.map((c, i) => <li key={i}>{c.label}: <span className="text-muted-foreground">{c.before}</span> → {c.after}{c.note ? <span className="block text-[11px] text-muted-foreground">{c.note}</span> : null}</li>)}</ul>
    </div>}
  </div>;

  return <div className="pointer-events-none absolute inset-0 z-[60]" data-map-editor>
    <header className="map-floating-control pointer-events-auto absolute left-2 right-2 top-2 flex flex-wrap items-center gap-x-2 gap-y-1 px-2 py-1.5 text-xs">
      <span className="font-display text-sm font-bold">★ {worldName || "Editor hry"}</span>
      <span className="text-muted-foreground">Tah {currentTurn}</span>
      <span className="rounded bg-destructive px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive-foreground">Živá hra</span>
      <span data-editor-count>Změn: {count}</span>
      <div className="ml-auto flex flex-wrap items-center gap-1">
        <Button size="sm" variant="ghost" disabled={!editor.canUndo || !!editor.busy} onClick={editor.undo} aria-label="Zpět"><Undo2 className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Zpět</span></Button>
        <Button size="sm" variant="ghost" disabled={!editor.canRedo || !!editor.busy} onClick={editor.redo} aria-label="Znovu"><Redo2 className="h-4 w-4 md:mr-1" /><span className="hidden md:inline">Znovu</span></Button>
        <Button size="sm" variant="outline" disabled={!count || !!editor.busy} onClick={editor.preview}>{editor.busy === "preview" && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Ověřit</Button>
        <Button size="sm" disabled={!count || !!editor.busy || !editor.review?.ok || !editor.review?.stateToken} onClick={editor.apply}>{editor.busy === "apply" && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Použít</Button>
        <Button size="sm" variant="ghost" asChild className="hidden lg:inline-flex"><Link to={`/game/${sessionId}/editor/legacy`}>Původní editor</Link></Button>
        <Button size="sm" variant="secondary" onClick={requestClose}><X className="mr-1 h-4 w-4" />Zavřít</Button>
      </div>
    </header>

    {!isMobile && <>
      <aside aria-label="Paleta editoru" className="map-floating-control pointer-events-auto absolute left-2 top-14 w-64 overflow-hidden">
        <button type="button" className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold" aria-expanded={paletteOpen} onClick={() => setPaletteOpen(v => !v)}>
          Paleta {paletteOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</button>
        {paletteOpen && <div className="max-h-[calc(100vh-16rem)] overflow-y-auto px-3 pb-3">{palette}</div>}
      </aside>
      <aside aria-label="Inspektor" className="map-floating-control pointer-events-auto absolute right-2 top-14 max-h-[calc(100%-8rem)] w-72 overflow-y-auto p-3">{inspector}</aside>
    </>}
    {isMobile && <aside aria-label="Editor" className="map-floating-control pointer-events-auto absolute inset-x-2 bottom-2">
      <div className="flex items-center gap-1 px-2 py-1.5">
        <Button size="sm" variant={sheet === "palette" ? "default" : "ghost"} onClick={() => { setSheet("palette"); setSheetOpen(true); }}>Paleta</Button>
        <Button size="sm" variant={sheet === "inspector" ? "default" : "ghost"} onClick={() => { setSheet("inspector"); setSheetOpen(true); }}>Inspektor</Button>
        <Button size="sm" variant="ghost" className="ml-auto" aria-expanded={sheetOpen} aria-label={sheetOpen ? "Uvolnit mapu" : "Otevřít editor"} onClick={() => setSheetOpen(v => !v)}>
          {sheetOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}</Button>
      </div>
      {editor.notice && <p role="status" className="px-3 pb-1 text-xs text-primary">{editor.notice}</p>}
      {sheetOpen && <div className="max-h-[38vh] overflow-y-auto px-3 pb-3">{sheet === "palette" ? palette : inspector}</div>}
    </aside>}

    {!isMobile && <footer className="map-floating-control pointer-events-auto absolute bottom-3 left-1/2 flex max-w-[min(70vw,760px)] -translate-x-1/2 flex-wrap items-center gap-x-3 gap-y-0.5 px-3 py-1.5 text-xs">
      <span>{editor.hover ? `Políčko ${editor.hover.x}, ${editor.hover.y}` : "Najeď na mapu"}</span>
      <span className="text-muted-foreground">{tool.label}{editor.tool === "brush" ? ` · ${subBiomeLabel(editor.brush)} · ${editor.brushSize}×${editor.brushSize}` : ""}{editor.tool === "building" && editor.template ? ` · ${editor.template.name}` : ""}{editor.tool === "army" ? ` · ${editor.armyMen} mužů` : ""} · za {editor.ownerName}</span>
      {(editor.tool === "building" || editor.tool === "road" || editor.tool === "army") && <span className="text-muted-foreground">Zásah správce: bez nákladů, hotovo ihned.</span>}
      {editor.notice && <span role="status" className="basis-full text-primary">{editor.notice}</span>}
    </footer>}

    <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Zavřít editor s rozpracovaným návrhem?</AlertDialogTitle>
          <AlertDialogDescription>Návrh má {count} neuložených změn. Do hry se zatím nic nezapsalo.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setConfirmClose(false)}>Pokračovat v úpravách</Button>
          <Button variant="secondary" onClick={() => { setConfirmClose(false); onClose(); }}>Ponechat koncept</Button>
          <Button variant="destructive" onClick={() => { editor.discard(); setConfirmClose(false); onClose(); }}>Zahodit návrh</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
