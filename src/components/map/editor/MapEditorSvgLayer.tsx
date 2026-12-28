// Editor layer inside the map camera: one capture surface on top of every game sprite (so a click in
// edit mode can never issue a game order) plus the draft preview. Pure presentation over useMapEditor.
import { projectCell, squareDiamondPoints } from "@/lib/mapTopology";
import { microOfPaint } from "@/lib/mapEditorDraft";
import { microFromIso, microOf, type Micro, MICRO_PER_TILE } from "../../../../supabase/functions/_shared/mapEditorOps";
import { microKey } from "../../../../supabase/functions/_shared/microMovement";
import { microOfSub, type MapEditor } from "./useMapEditor";
import type { SubRoadCell } from "@/lib/tileRoads";

type Props = {
  editor: MapEditor; tileSize: number;
  subBiomeColor: (key: string) => string;
  buildable: Micro[];
};

export default function MapEditorSvgLayer({ editor, tileSize, subBiomeColor, buildable }: Props) {
  const center = (m: Micro) => projectCell("square4", { a: (m.x + .5) / MICRO_PER_TILE - .5, b: (m.y + .5) / MICRO_PER_TILE - .5 }, tileSize);
  const diamond = (m: Micro) => squareDiamondPoints(center(m), tileSize / MICRO_PER_TILE);
  const microAt = (event: React.PointerEvent<SVGRectElement>): Micro | null => {
    const ctm = event.currentTarget.getScreenCTM(); const svg = event.currentTarget.ownerSVGElement;
    if (!ctm || !svg) return null;
    const pt = svg.createSVGPoint(); pt.x = event.clientX; pt.y = event.clientY;
    const local = pt.matrixTransform(ctm.inverse());
    return microFromIso(local.x, local.y, tileSize);
  };
  const line = (cells: SubRoadCell[]) => cells.map(c => { const p = center(microOfSub(c)); return `${p.x},${p.y}`; }).join(" ");
  const issues = (editor.review?.issues ?? []).filter(i => i.micro);
  const usedByDraft = new Set(editor.draftBuildings.map(b => microKey(microOf(b.gridX, b.gridY, b.parcelIndex))));
  const cursor = editor.spaceHeld ? "grab" : editor.tool === "select" ? "pointer" : "crosshair";

  return <g data-map-editor-layer>
    {[...editor.terrain.values()].filter(op => op.subBiome !== op.expected).map(op => {
      const m = microOfPaint(op);
      return <polygon key={`t${microKey(m)}`} points={diamond(m)} fill={subBiomeColor(op.subBiome)} fillOpacity={.9}
        stroke="hsl(var(--primary))" strokeWidth={.6} pointerEvents="none" />;
    })}
    {editor.stroke.map(m => <polygon key={`s${microKey(m)}`} points={diamond(m)} fill={subBiomeColor(editor.brush)} fillOpacity={.7}
      stroke="hsl(var(--primary))" strokeWidth={.8} strokeDasharray="1.5 1" pointerEvents="none" />)}
    {editor.tool === "building" && buildable.filter(m => !usedByDraft.has(microKey(m))).map(m => <polygon key={`b${microKey(m)}`} points={diamond(m)}
      fill="hsl(var(--primary) / .18)" stroke="hsl(var(--primary))" strokeWidth={.7} pointerEvents="none" />)}
    {editor.draftRoads.map(road => <polyline key={road.tempId} points={line(road.subPath)} fill="none" stroke="hsl(var(--primary))"
      strokeWidth={road.level >= 2 ? 3 : 2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 2" pointerEvents="none" />)}
    {editor.roadTrace.length > 0 && <>
      <polyline points={line(editor.roadTrace)} fill="none" stroke="var(--map-focus)" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
      {[editor.roadTrace[0], editor.roadTrace[editor.roadTrace.length - 1]].map((c, i) => { const p = center(microOfSub(c));
        return <circle key={i} cx={p.x} cy={p.y} r={1.8} fill="var(--map-focus)" pointerEvents="none" />; })}
    </>}
    {editor.draftBuildings.map(b => { const p = center(microOf(b.gridX, b.gridY, b.parcelIndex));
      return <g key={b.tempId} pointerEvents="none">
        <rect x={p.x - 2.6} y={p.y - 4.4} width={5.2} height={4.4} rx={.6} fill="hsl(var(--primary))" stroke="hsl(var(--primary-foreground))" strokeWidth={.5} />
        <path d={`M${p.x - 3.2} ${p.y - 4.2} L${p.x} ${p.y - 7} L${p.x + 3.2} ${p.y - 4.2} Z`} fill="hsl(var(--primary))" stroke="hsl(var(--primary-foreground))" strokeWidth={.5} />
      </g>; })}
    {editor.draftArmies.map(a => { const p = center(microOf(a.gridX, a.gridY, a.parcelIndex));
      return <g key={a.tempId} data-editor-draft-army pointerEvents="none">
        <line x1={p.x} y1={p.y} x2={p.x} y2={p.y - 8} stroke="hsl(var(--primary-foreground))" strokeWidth={1.4} />
        <line x1={p.x} y1={p.y} x2={p.x} y2={p.y - 8} stroke="hsl(var(--primary))" strokeWidth={.7} />
        <path d={`M${p.x} ${p.y - 8} L${p.x + 5} ${p.y - 6.4} L${p.x} ${p.y - 4.6} Z`} fill="hsl(var(--primary))" stroke="hsl(var(--primary-foreground))" strokeWidth={.5} />
        <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={3.2} fill="hsl(var(--primary-foreground))" stroke="hsl(var(--background))" strokeWidth={.6} paintOrder="stroke">{a.name}</text>
      </g>; })}
    {editor.hover && <polygon points={diamond(editor.hover)} fill="none" stroke="var(--map-focus)" strokeWidth={.6} opacity={.7} pointerEvents="none" />}
    {editor.selected && <polygon data-editor-selected points={diamond(editor.selected)} fill="hsl(var(--primary) / .15)" stroke="var(--map-focus)" strokeWidth={1.2} pointerEvents="none" />}
    {issues.map((issue, i) => <polygon key={`i${i}`} points={diamond(issue.micro!)} fill="hsl(var(--destructive) / .3)"
      stroke="hsl(var(--destructive))" strokeWidth={1.2} pointerEvents="none" />)}
    <rect data-map-editor-capture x={-200000} y={-200000} width={400000} height={400000} fill="transparent" pointerEvents="all" style={{ cursor }}
      onPointerDown={event => { const m = microAt(event); if (m) editor.pointerDown(m, event); }}
      onPointerMove={event => { const m = microAt(event); if (m) editor.pointerMove(m, event); }}
      onPointerUp={event => { const m = microAt(event); if (m) editor.pointerUp(m, event); else editor.pointerLost(event); }}
      onPointerCancel={event => editor.pointerLost(event)}
      onPointerLeave={event => editor.pointerLost(event)}
      onClick={event => event.stopPropagation()} onDoubleClick={event => event.stopPropagation()} />
  </g>;
}
