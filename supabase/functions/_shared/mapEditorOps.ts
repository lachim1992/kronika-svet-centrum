/**
 * Admin map editor — typed operations, request shape and micro-square maths.
 * Pure and light: imported by the map UI, the `editor-apply` function and tests. The client never
 * names tables or SQL; it sends these operations and the server plans every row itself.
 */
import { MAX_MEN_PER_MICRO, MICRO_PER_TILE, microOf, tileOfMicro, type Micro } from "./microMovement.ts";
import { UNIT_TYPES as ARMY_UNIT_TYPES } from "./unitTypes.ts";
import { subBiomeDefinition } from "./tileParcels.ts";
import type { RoadSubCell } from "./roadPlan.ts";

export type PaintMicroOp = { kind: "paint_micro"; gridX: number; gridY: number; parcelIndex: number; subBiome: string; expected: string };
export type PlaceBuildingOp = { kind: "place_building"; tempId: string; cityId: string; gridX: number; gridY: number; parcelIndex: number; templateId: string };
export type BuildRoadOp = { kind: "build_road"; tempId: string; owner: string; level: number; subPath: RoadSubCell[] };
export type ArmyUnit = { type: string; men: number };
/** An army camp on one exact micro square; `owner` is a player, an AI faction or a neutral city owner. */
export type PlaceArmyOp = { kind: "place_army"; tempId: string; owner: string; name: string; gridX: number; gridY: number; parcelIndex: number; units: ArmyUnit[] };
export type EditorOp = PaintMicroOp | PlaceBuildingOp | BuildRoadOp | PlaceArmyOp;
/** One large square holds 36 micro squares of at most MAX_MEN_PER_MICRO men each. */
export const EDITOR_TILE_MAX_MEN = MICRO_PER_TILE * MICRO_PER_TILE * MAX_MEN_PER_MICRO;
export { ARMY_UNIT_TYPES };
export type EditorRequest = { sessionId: string; expectedTurn: number; requestId: string; mode: "preview" | "apply"; operations: EditorOp[]; stateToken?: string };
/** One problem tied to an operation; `micro` lets the UI centre the camera on it. */
export type EditorIssue = { opIndex: number; message: string; micro?: Micro; conflict?: boolean };

export const EDITOR_MAX_OPS = 600;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY = /^[a-z_]{2,40}$/;
const int = (v: unknown) => typeof v === "number" && Number.isInteger(v) && Math.abs(v) < 100000;
const parcelIndexOk = (v: unknown) => int(v) && (v as number) >= 0 && (v as number) < MICRO_PER_TILE * MICRO_PER_TILE;

/** Structural validation only — ownership, terrain and capacity are decided from server data. */
export function parseEditorRequest(body: unknown): EditorRequest | { error: string } {
  if (!body || typeof body !== "object") return { error: "Neplatný požadavek" };
  const b = body as Record<string, unknown>;
  if (typeof b.sessionId !== "string" || !UUID.test(b.sessionId)) return { error: "Neplatná hra" };
  if (typeof b.requestId !== "string" || !UUID.test(b.requestId)) return { error: "Neplatné číslo požadavku" };
  if (!int(b.expectedTurn) || (b.expectedTurn as number) < 0) return { error: "Neplatný očekávaný tah" };
  if (b.mode !== "preview" && b.mode !== "apply") return { error: "Neplatný režim" };
  if (!Array.isArray(b.operations) || b.operations.length === 0) return { error: "Návrh neobsahuje žádnou změnu" };
  if (b.operations.length > EDITOR_MAX_OPS) return { error: `Návrh smí mít nejvýš ${EDITOR_MAX_OPS} změn` };
  if (b.stateToken !== undefined && (typeof b.stateToken !== "string" || !/^[a-f0-9]{64}$/.test(b.stateToken))) return { error: "Neplatná verze návrhu" };
  const operations: EditorOp[] = [];
  for (const raw of b.operations as any[]) {
    if (!raw || typeof raw !== "object") return { error: "Neplatná změna" };
    if (raw.kind === "paint_micro") {
      if (!int(raw.gridX) || !int(raw.gridY) || !parcelIndexOk(raw.parcelIndex) || !KEY.test(String(raw.subBiome)) || !KEY.test(String(raw.expected))) return { error: "Neplatná změna terénu" };
      operations.push({ kind: "paint_micro", gridX: raw.gridX, gridY: raw.gridY, parcelIndex: raw.parcelIndex, subBiome: String(raw.subBiome), expected: String(raw.expected) });
    } else if (raw.kind === "place_building") {
      if (!int(raw.gridX) || !int(raw.gridY) || !parcelIndexOk(raw.parcelIndex) || !UUID.test(String(raw.cityId)) || !UUID.test(String(raw.templateId)) || !UUID.test(String(raw.tempId))) return { error: "Neplatná stavba" };
      operations.push({ kind: "place_building", tempId: String(raw.tempId), cityId: String(raw.cityId), gridX: raw.gridX, gridY: raw.gridY, parcelIndex: raw.parcelIndex, templateId: String(raw.templateId) });
    } else if (raw.kind === "build_road") {
      if (!UUID.test(String(raw.tempId)) || typeof raw.owner !== "string" || !raw.owner.trim() || raw.owner.length > 80 || !Array.isArray(raw.subPath)) return { error: "Neplatná cesta" };
      operations.push({ kind: "build_road", tempId: String(raw.tempId), owner: raw.owner, level: Number(raw.level) || 1, subPath: raw.subPath });
    } else if (raw.kind === "place_army") {
      const name = typeof raw.name === "string" ? raw.name.trim() : "";
      if (!UUID.test(String(raw.tempId)) || typeof raw.owner !== "string" || !raw.owner.trim() || raw.owner.length > 80 || !name || name.length > 60
        || !int(raw.gridX) || !int(raw.gridY) || !parcelIndexOk(raw.parcelIndex) || !Array.isArray(raw.units) || !raw.units.length || raw.units.length > ARMY_UNIT_TYPES.length) return { error: "Neplatná armáda" };
      const units: ArmyUnit[] = []; const seen = new Set<string>();
      for (const u of raw.units) {
        const type = String(u?.type);
        if (!(ARMY_UNIT_TYPES as readonly string[]).includes(type) || seen.has(type) || !int(u?.men) || u.men < 1 || u.men > EDITOR_TILE_MAX_MEN) return { error: "Neplatné složení armády" };
        seen.add(type); units.push({ type, men: u.men });
      }
      operations.push({ kind: "place_army", tempId: String(raw.tempId), owner: raw.owner, name, gridX: raw.gridX, gridY: raw.gridY, parcelIndex: raw.parcelIndex, units });
    } else return { error: `Nepodporovaná změna: ${String(raw.kind)}` };
  }
  const paints = new Set<string>();
  for (const op of operations) {
    if (op.kind !== "paint_micro") continue;
    const key = `${op.gridX},${op.gridY},${op.parcelIndex}`;
    if (paints.has(key)) return { error: "Jedno políčko smí být v návrhu přemalováno jen jednou" };
    paints.add(key);
  }
  return { sessionId: b.sessionId, expectedTurn: b.expectedTurn as number, requestId: b.requestId, mode: b.mode, operations, stateToken: b.stateToken as string | undefined };
}

export type ParcelTerrain = { sub_biome: string; elevation: number };
export type PaintedTerrain = { sub_biome: string; elevation: number; buildable: boolean; build_cost_multiplier: number; capacity_slots: number };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Why a micro square cannot be repainted with the terrain brush; null when it can. */
export function paintReason(current: string, target: string): string | null {
  const from = subBiomeDefinition(current), to = subBiomeDefinition(target);
  if (!to) return `Neznámý mikroterén: ${target}`;
  if (to.water) return "Vodu maluje nástroj Voda (další etapa), ne štětec terénu";
  if (from?.water) return "Vodní políčko mění nástroj Voda (další etapa), ne štětec terénu";
  return null;
}

/** Terrain fields of a repainted parcel: same relief/steepness formula as world generation. */
export function paintedTerrain(current: ParcelTerrain, target: string): PaintedTerrain {
  const to = subBiomeDefinition(target)!; const from = subBiomeDefinition(current.sub_biome);
  const elevation = clamp(Math.round(Number(current.elevation) - (from?.relief ?? 0) + to.relief), 0, 100);
  const steepPenalty = elevation > 72 ? 1 + (elevation - 72) / 90 : 1;
  return {
    sub_biome: target, elevation, buildable: to.buildable,
    build_cost_multiplier: Math.round(to.cost * steepPenalty * 100) / 100,
    capacity_slots: to.buildable ? clamp(elevation > 78 ? to.slots - 1 : to.slots, 1, 3) : 0,
  };
}

/** Global micro square under a point in unpanned isometric map space (inverse of projectCell "square4"). */
export function microFromIso(x: number, y: number, tileSize: number): Micro {
  const u = x / tileSize, v = (2 * y) / tileSize;
  const a = (u + v) / 2, b = (v - u) / 2;
  return { x: Math.floor((a + 0.5) * MICRO_PER_TILE), y: Math.floor((b + 0.5) * MICRO_PER_TILE) };
}

/** Square brush footprint (size 1–3) centred on a micro square. */
export function brushMicros(center: Micro, size: number): Micro[] {
  const n = clamp(Math.round(size), 1, 3); const lo = -Math.floor((n - 1) / 2);
  const out: Micro[] = [];
  for (let dy = 0; dy < n; dy += 1) for (let dx = 0; dx < n; dx += 1) out.push({ x: center.x + lo + dx, y: center.y + lo + dy });
  return out;
}

export const microOfOp = (op: { gridX: number; gridY: number; parcelIndex: number }) => microOf(op.gridX, op.gridY, op.parcelIndex);
export { MICRO_PER_TILE, microOf, tileOfMicro, type Micro };
