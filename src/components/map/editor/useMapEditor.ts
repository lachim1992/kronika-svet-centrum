// State machine of the on-map editor: tool, local draft with undo/redo, gestures, server preview/apply.
// It never writes while drawing; "Použít" sends the whole draft to `editor-apply` as one batch.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { EMPTY_DRAFT, draftTerrain, flattenDraft, pushStep, redoStep, undoStep, type EditorDraft } from "@/lib/mapEditorDraft";
import { areSubRoadNeighbours, subRoadDetour, subRoadPathBetween, type SubRoadCell } from "@/lib/tileRoads";
import { ARMY_UNIT_TYPES, EDITOR_TILE_MAX_MEN, brushMicros, paintReason, type EditorIssue, type EditorOp } from "../../../../supabase/functions/_shared/mapEditorOps";
import { subBiomeDefinition } from "../../../../supabase/functions/_shared/tileParcels";
import { MICRO_PER_TILE, microKey, tileOfMicro, type Micro } from "../../../../supabase/functions/_shared/microMovement";
import { templateSiteRole } from "../../../../supabase/functions/_shared/ruralSites";

export type EditorTool = "select" | "brush" | "building" | "road" | "army";
/** Somebody objects can be added for: a human seat, an AI faction or a neutral city. */
export type EditorOwner = { key: string; label: string; neutral: boolean };
export type EditorArmyOnTile = { owner: string; men: number; parcelIndex: number | null };
export const ownerLabel = (key: string, cityName?: string) => key.startsWith("Neutral:") ? `${cityName || key.slice(8)} (neutrální město)` : key;
export type EditorTemplate = { id: string; name: string; category: string; description: string; effects: unknown };
export type EditorParcel = { cityId: string; cityName: string; owner: string | null; status: string; claimKind: string | null; buildable: boolean; capacity: number; used: number };
export type MicroInfo = {
  micro: Micro; gridX: number; gridY: number; parcelIndex: number;
  tile: { biome: string; owner: string | null; province: string | null; passable: boolean; river: boolean; coastal: boolean; height: number | null } | null;
  subBiome: string | null; parcel: EditorParcel | null;
  objects: Array<{ kind: string; label: string; detail?: string }>;
};
export type EditorChange = { opIndex: number; kind: string; label: string; before: string; after: string; note?: string };
export type EditorReview = { ok: boolean; changes: EditorChange[]; issues: EditorIssue[]; stateToken?: string };

type Options = {
  active: boolean; sessionId: string; currentTurn: number; playerName: string;
  baseSubBiome: (m: Micro) => string | null;
  parcelAt: (m: Micro) => EditorParcel | null;
  isPassable: (cell: SubRoadCell) => boolean;
  templates: EditorTemplate[];
  /** Owners of the cities on the map; neutral cities are owners too although they hold no seat. */
  cityOwners: Array<{ owner: string; cityName: string }>;
  armiesAt: (gridX: number, gridY: number) => EditorArmyOnTile[];
  subBiomeLabel: (key: string) => string;
  onApplied: () => Promise<void>;
};

const subOfMicro = (m: Micro): SubRoadCell => {
  const t = tileOfMicro(m);
  return { gridX: t.gridX, gridY: t.gridY, parcelX: t.parcelIndex % MICRO_PER_TILE, parcelY: Math.floor(t.parcelIndex / MICRO_PER_TILE) };
};
export const microOfSub = (c: SubRoadCell): Micro => ({ x: c.gridX * MICRO_PER_TILE + c.parcelX, y: c.gridY * MICRO_PER_TILE + c.parcelY });
const isTyping = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return !!el && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable);
};

export function templateBlockReason(template: EditorTemplate): string | null {
  const keys = (template.effects as { recipe_keys?: string[] } | null)?.recipe_keys;
  return templateSiteRole(keys) === "rural" ? "Venkovský provoz (těžba, pole) vyžaduje průzkum a ložisko — přijde v další etapě editoru." : null;
}

export function useMapEditor(o: Options) {
  const [tool, setToolState] = useState<EditorTool>("select");
  const [draft, setDraft] = useState<EditorDraft>(EMPTY_DRAFT);
  const [brush, setBrush] = useState("grassland");
  const [brushSize, setBrushSize] = useState(1);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [roadLevel, setRoadLevel] = useState(1);
  const [owner, setOwner] = useState(o.playerName);
  const [armyName, setArmyName] = useState("");
  const [armyUnits, setArmyUnits] = useState<Record<string, number>>({ MILITIA: 200 });
  const [roadTrace, setRoadTrace] = useState<SubRoadCell[]>([]);
  const [selected, setSelected] = useState<Micro | null>(null);
  const [hover, setHover] = useState<Micro | null>(null);
  const [stroke, setStroke] = useState<Micro[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [review, setReview] = useState<EditorReview | null>(null);
  const [busy, setBusy] = useState<"preview" | "apply" | null>(null);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const gesture = useRef<{ startX: number; startY: number; moved: boolean; last: string; micros: Map<string, Micro>; traceBefore: SubRoadCell[] } | null>(null);
  const pointers = useRef(new Set<number>());
  const opts = useRef(o); opts.current = o;

  const { data: players = [] } = useQuery({
    queryKey: ["map-editor-players", o.sessionId], enabled: o.active,
    queryFn: async () => {
      const { data, error } = await supabase.from("game_players").select("player_name").eq("session_id", o.sessionId).order("player_number");
      if (error) throw error;
      return (data || []).map(p => String(p.player_name));
    },
  });

  const owners = useMemo((): EditorOwner[] => {
    const cityOf = new Map(o.cityOwners.map(c => [c.owner, c.cityName]));
    const keys = [...new Set([o.playerName, ...players, ...o.cityOwners.map(c => c.owner)])].filter(Boolean);
    return keys.map(key => ({ key, label: ownerLabel(key, cityOf.get(key)), neutral: key.startsWith("Neutral:") }))
      .sort((a, b) => Number(a.neutral) - Number(b.neutral) || a.label.localeCompare(b.label, "cs"));
  }, [players, o.cityOwners, o.playerName]);
  const ownerName = owners.find(x => x.key === owner)?.label ?? owner;

  const terrain = useMemo(() => draftTerrain(draft), [draft]);
  const operations = useMemo(() => flattenDraft(draft), [draft]);
  // One request id per draft content: retrying the same save can never write twice.
  const requestId = useMemo(() => crypto.randomUUID(), [operations]);
  useEffect(() => { setReview(null); }, [operations]);
  const effectiveSubBiome = useCallback((m: Micro) => terrain.get(microKey(m))?.subBiome ?? opts.current.baseSubBiome(m), [terrain]);
  const draftBuildings = useMemo(() => operations.filter((op): op is Extract<EditorOp, { kind: "place_building" }> => op.kind === "place_building"), [operations]);
  const draftRoads = useMemo(() => operations.filter((op): op is Extract<EditorOp, { kind: "build_road" }> => op.kind === "build_road"), [operations]);
  const draftArmies = useMemo(() => operations.filter((op): op is Extract<EditorOp, { kind: "place_army" }> => op.kind === "place_army"), [operations]);
  const armyMen = useMemo(() => ARMY_UNIT_TYPES.reduce((sum, type) => sum + Math.max(0, Math.floor(armyUnits[type] || 0)), 0), [armyUnits]);
  const template = o.templates.find(t => t.id === templateId) ?? null;

  const cancelGesture = useCallback(() => {
    const g = gesture.current; gesture.current = null; setStroke([]);
    if (g && opts.current.active) setRoadTrace(g.traceBefore);
  }, []);
  const setTool = useCallback((next: EditorTool) => { cancelGesture(); setNotice(null); setToolState(next); }, [cancelGesture]);

  const extendRoad = useCallback((m: Micro) => {
    const next = subOfMicro(m); const passable = opts.current.isPassable;
    setRoadTrace(current => {
      const last = current[current.length - 1];
      const same = (a: SubRoadCell, b: SubRoadCell) => a.gridX === b.gridX && a.gridY === b.gridY && a.parcelX === b.parcelX && a.parcelY === b.parcelY;
      if (!passable(next)) { setNotice("Tímto políčkem cesta vést nemůže (moře nebo neprůchodný terén)."); return current; }
      if (!last) return [next];
      const index = current.findIndex(item => same(item, next));
      if (index >= 0 && index === current.length - 2) return current.slice(0, -1);
      if (index >= 0) return current;
      let filled: SubRoadCell[] = [];
      if (areSubRoadNeighbours(last, next)) filled = [next];
      else {
        const straight = subRoadPathBetween(last, next);
        filled = straight.every(passable) ? straight : (subRoadDetour(last, next, passable) ?? []);
        if (!filled.length) { setNotice("Mezi těmito políčky nevede průchodná trasa."); return current; }
      }
      setNotice(null);
      return [...current, ...filled];
    });
  }, []);

  const finishRoad = useCallback(() => {
    if (roadTrace.length < 2) { setNotice("Cesta potřebuje alespoň dvě sousední políčka."); return; }
    setDraft(d => pushStep(d, `Cesta (${roadTrace.length} políček) · ${ownerName}`, [{ kind: "build_road", tempId: crypto.randomUUID(), owner, level: roadLevel, subPath: roadTrace }]));
    setRoadTrace([]); setNotice(null);
  }, [roadTrace, owner, ownerName, roadLevel]);

  /** Same rules the server repeats: passable land, own large square only, 200 men per micro square. */
  const placeArmy = useCallback((m: Micro) => {
    const t = tileOfMicro(m);
    const units = ARMY_UNIT_TYPES.map(type => ({ type: type as string, men: Math.max(0, Math.floor(armyUnits[type] || 0)) })).filter(u => u.men > 0);
    const men = units.reduce((sum, u) => sum + u.men, 0);
    const sub = opts.current.baseSubBiome(m);
    const here = [
      ...opts.current.armiesAt(t.gridX, t.gridY),
      ...draftArmies.filter(a => a.gridX === t.gridX && a.gridY === t.gridY).map(a => ({ owner: a.owner, men: a.units.reduce((sum, u) => sum + u.men, 0), parcelIndex: a.parcelIndex as number | null })),
    ];
    const foreign = [...new Set(here.filter(a => a.owner !== owner).map(a => a.owner))];
    const before = here.reduce((sum, a) => sum + a.men, 0);
    const reason = !men ? "Nejdřív v paletě zadej počty mužů."
      : sub == null ? "Tady armáda stát nemůže: políčko leží mimo mapu."
      : !opts.current.isPassable(subOfMicro(m)) ? "Tady armáda stát nemůže: moře nebo neprůchodné pole."
      : subBiomeDefinition(sub)?.water ? "Tady armáda stát nemůže: vodní políčko."
      : foreign.length ? `Na tomto poli už stojí armáda jiného vlastníka (${foreign.join(", ")}). Postav ji na sousední pole.`
      : here.some(a => a.parcelIndex === t.parcelIndex) ? "Na tomto políčku už táboří jiná armáda."
      : before + men > EDITOR_TILE_MAX_MEN ? `Pole unese nejvýš ${EDITOR_TILE_MAX_MEN} mužů (200 na políčko); už jich tu je ${before}.` : null;
    if (reason) { setNotice(reason); return; }
    const name = armyName.trim() || `Armáda ${ownerName}`.slice(0, 60);
    setDraft(d => pushStep(d, `${name} (${men} mužů) · ${ownerName}`, [{ kind: "place_army", tempId: crypto.randomUUID(), owner, name, gridX: t.gridX, gridY: t.gridY, parcelIndex: t.parcelIndex, units }]));
    setNotice(null);
  }, [armyUnits, armyName, owner, ownerName, draftArmies]);

  const placeBuilding = useCallback((m: Micro) => {
    if (!template) { setNotice("Nejdřív v paletě vyber stavbu."); return; }
    const blocked = templateBlockReason(template);
    if (blocked) { setNotice(blocked); return; }
    const parcel = opts.current.parcelAt(m);
    const reason = !parcel ? "Tady stavět nelze: políčko nepatří žádnému městu."
      : parcel.owner !== owner ? `Parcela patří městu ${parcel.cityName} (${ownerLabel(parcel.owner ?? "nikdo", parcel.cityName)}). Nahoře v paletě přepni „Přidávám za“.`
      : parcel.claimKind === "worked" ? "Tady stavět nelze: městská stavba nepatří na využívanou půdu."
      : !["claimed", "occupied"].includes(parcel.status) ? "Tady stavět nelze: parcela není držena městem."
      : !parcel.buildable ? "Tady stavět nelze: parcela je nezastavitelná."
      : parcel.used + draftBuildings.filter(b => microKey({ x: b.gridX * MICRO_PER_TILE + b.parcelIndex % MICRO_PER_TILE, y: b.gridY * MICRO_PER_TILE + Math.floor(b.parcelIndex / MICRO_PER_TILE) }) === microKey(m)).length >= parcel.capacity
        ? "Tady stavět nelze: parcela je plná." : null;
    if (reason) { setNotice(reason); return; }
    const t = tileOfMicro(m);
    setDraft(d => pushStep(d, `${template.name} · ${parcel!.cityName}`, [{ kind: "place_building", tempId: crypto.randomUUID(), cityId: parcel!.cityId, gridX: t.gridX, gridY: t.gridY, parcelIndex: t.parcelIndex, templateId: template.id }]));
    setNotice(null);
  }, [template, draftBuildings, owner]);

  const commitStroke = useCallback((micros: Micro[]) => {
    let skipped = 0; const ops: EditorOp[] = [];
    for (const m of micros) {
      const base = opts.current.baseSubBiome(m);
      if (base == null) continue;
      if (paintReason(base, brush)) { skipped += 1; continue; }
      if ((terrain.get(microKey(m))?.subBiome ?? base) === brush) continue;
      const t = tileOfMicro(m);
      ops.push({ kind: "paint_micro", gridX: t.gridX, gridY: t.gridY, parcelIndex: t.parcelIndex, subBiome: brush, expected: terrain.get(microKey(m))?.expected ?? base });
    }
    if (ops.length) setDraft(d => pushStep(d, `Štětec: ${opts.current.subBiomeLabel(brush)} (${ops.length})`, ops));
    setNotice(skipped ? `${skipped} políček přeskočeno: vodu mění nástroj Voda (další etapa).` : null);
  }, [brush, terrain]);

  /** True while the primary button belongs to the editor instead of panning the map. */
  const capturesDrag = o.active && (tool === "brush" || tool === "road") && !spaceHeld;

  const pointerDown = useCallback((m: Micro, e: { pointerId: number; button: number; clientX: number; clientY: number; altKey: boolean }) => {
    pointers.current.add(e.pointerId);
    if (pointers.current.size > 1) { cancelGesture(); return; } // second finger: the gesture becomes a pinch
    if (e.button !== 0 || spaceHeld || busy) return;
    if (tool === "brush" && e.altKey) { const s = effectiveSubBiome(m); if (s && !paintReason(s, s)) setBrush(s); return; }
    gesture.current = { startX: e.clientX, startY: e.clientY, moved: false, last: microKey(m), micros: new Map(), traceBefore: roadTrace };
    if (tool === "brush") { brushMicros(m, brushSize).forEach(b => gesture.current!.micros.set(microKey(b), b)); setStroke([...gesture.current.micros.values()]); }
    if (tool === "road") extendRoad(m);
  }, [tool, spaceHeld, brushSize, roadTrace, effectiveSubBiome, extendRoad, cancelGesture, busy]);

  const pointerMove = useCallback((m: Micro, e: { clientX: number; clientY: number; buttons: number }) => {
    setHover(h => (h && h.x === m.x && h.y === m.y ? h : m));
    const g = gesture.current; if (!g) return;
    if (Math.abs(e.clientX - g.startX) + Math.abs(e.clientY - g.startY) > 5) g.moved = true;
    if (e.buttons !== 1 || g.last === microKey(m)) return;
    g.last = microKey(m);
    if (tool === "brush") { brushMicros(m, brushSize).forEach(b => g.micros.set(microKey(b), b)); setStroke([...g.micros.values()]); }
    if (tool === "road") extendRoad(m);
  }, [tool, brushSize, extendRoad]);

  const pointerUp = useCallback((m: Micro, e: { pointerId: number }) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current; gesture.current = null; setStroke([]);
    if (!g) return;
    if (tool === "brush") commitStroke([...g.micros.values()]);
    else if (g.moved) return; // a drag in select/building mode panned the map
    else if (tool === "select") setSelected(m);
    else if (tool === "building") { setSelected(m); placeBuilding(m); }
    else if (tool === "army") { setSelected(m); placeArmy(m); }
  }, [tool, commitStroke, placeBuilding, placeArmy]);

  const pointerLost = useCallback((e: { pointerId: number }) => { pointers.current.delete(e.pointerId); cancelGesture(); setHover(null); }, [cancelGesture]);

  const undo = useCallback(() => setDraft(undoStep), []);
  const redo = useCallback(() => setDraft(redoStep), []);
  const discard = useCallback(() => { setDraft(EMPTY_DRAFT); setRoadTrace([]); setReview(null); setNotice(null); }, []);

  useEffect(() => {
    if (!o.active) return;
    const down = (e: KeyboardEvent) => {
      if (isTyping(e.target) || busy) return;
      if (e.code === "Space") { setSpaceHeld(true); e.preventDefault(); return; }
      if (e.key === "Escape") { if (gesture.current) cancelGesture(); else if (roadTrace.length) setRoadTrace([]); else setSelected(null); return; }
      if (e.key === "Enter" && tool === "road") { finishRoad(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    };
    const up = (e: KeyboardEvent) => { if (e.code === "Space") setSpaceHeld(false); };
    const blur = () => { setSpaceHeld(false); cancelGesture(); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, [o.active, tool, roadTrace.length, cancelGesture, finishRoad, undo, redo, busy]);

  const send = useCallback(async (mode: "preview" | "apply") => {
    if (!operations.length) return;
    if (mode === "apply" && !review?.stateToken) { setNotice("Nejdřív ověř návrh."); return; }
    setBusy(mode);
    const { data, error } = await supabase.functions.invoke("editor-apply", {
      body: { sessionId: opts.current.sessionId, expectedTurn: opts.current.currentTurn, requestId, mode, operations, stateToken: mode === "apply" ? review?.stateToken : undefined },
    });
    let body: any = data;
    if (error) { try { body = await (error as { context?: Response }).context?.json(); } catch { body = null; } }
    setBusy(null);
    if (!body) { setNotice(`Server neodpověděl: ${error?.message ?? "neznámá chyba"}. Návrh zůstává.`); return; }
    if (Array.isArray(body.changes) || Array.isArray(body.issues)) setReview({ ok: !!body.ok, changes: body.changes ?? [], issues: body.issues ?? [], stateToken: body.stateToken });
    if (!body.ok) { if (body.conflict) setReview(null); setNotice(body.error ?? "Návrh obsahuje chyby — nic nebylo uloženo."); return; }
    if (mode === "preview") { setNotice("Návrh je v pořádku. Tlačítkem Použít ho uložíš do hry."); return; }
    setDraft(EMPTY_DRAFT); setRoadTrace([]);
    await opts.current.onApplied();
    setNotice(body.result?.idempotent ? "Tento návrh už byl uložen dříve; nic se nezdvojilo." : "Změny jsou uložené ve hře.");
  }, [operations, requestId, review]);

  return {
    tool, setTool, draft, operations, terrain, brush, setBrush, brushSize, setBrushSize, templateId, setTemplateId, template,
    roadLevel, setRoadLevel, owner, setOwner, owners, ownerName, roadTrace, setRoadTrace, finishRoad, players,
    armyName, setArmyName, armyUnits, setArmyUnits, armyMen, draftArmies,
    selected, setSelected, hover, stroke, notice, setNotice, review, busy, spaceHeld, capturesDrag,
    draftBuildings, draftRoads, effectiveSubBiome,
    pointerDown, pointerMove, pointerUp, pointerLost, undo, redo, discard,
    preview: () => send("preview"), apply: () => send("apply"),
    canUndo: draft.steps.length > 0, canRedo: draft.redo.length > 0,
  };
}
export type MapEditor = ReturnType<typeof useMapEditor>;
