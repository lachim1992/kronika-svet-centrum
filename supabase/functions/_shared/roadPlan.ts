/**
 * Physical road trace rules — ONE validator for the player command (BUILD_ROAD_PATH) and the
 * admin map editor. Pure: callers load tiles/segments and decide cost, status and ownership.
 */
import { riverChannelCells, TILE_PARCEL_COLS, TILE_PARCEL_ROWS } from "./tileParcels.ts";
import { tileInfrastructureLevel } from "./tileInfrastructure.ts";

export type RoadSubCell = { gridX: number; gridY: number; parcelX: number; parcelY: number };
export type RoadMacroCell = { x: number; y: number };
type Tier = NonNullable<ReturnType<typeof tileInfrastructureLevel>>;
export type ParsedRoad = { path: RoadMacroCell[]; subPath: RoadSubCell[]; level: number; tier: Tier };
export type RoadEdge = { from_x: number; from_y: number; to_x: number; to_y: number };
export type RoadSegmentPlan = RoadEdge & {
  level: number; capacity: number; speed: number; friction: number; maintenance: number; bridge_count: number;
  path_cells: RoadMacroCell[]; sub_path_cells: RoadSubCell[]; utilization: number;
};
export type RoadPlan = {
  edges: RoadEdge[]; bridgeCount: number; terrainFactor: number; length: number;
  cost: { gold: number; production: number }; segments: RoadSegmentPlan[];
};

export const roadGlobalSubKey = (cell: RoadSubCell) =>
  `${cell.gridX * TILE_PARCEL_COLS + cell.parcelX},${cell.gridY * TILE_PARCEL_ROWS + cell.parcelY}`;
const edgeKey = (edge: RoadEdge) => `${edge.from_x},${edge.from_y}>${edge.to_x},${edge.to_y}`;

/** Macro cells in visiting order, derived from the sub-parcel trace. */
export function macroPathOfSubPath(subPath: RoadSubCell[]): RoadMacroCell[] {
  const derived: RoadMacroCell[] = [];
  subPath.forEach((cell) => {
    const previous = derived[derived.length - 1];
    if (!previous || previous.x !== cell.gridX || previous.y !== cell.gridY) derived.push({ x: cell.gridX, y: cell.gridY });
  });
  return derived;
}

/** Shape validation. A client macro path is optional; when sent it must equal the derived one. */
export function parseRoadPath(payload: { pathCells?: unknown; subPathCells?: unknown; level?: unknown }): ParsedRoad | { error: string } {
  const rawSubPath = Array.isArray(payload.subPathCells) ? payload.subPathCells : [];
  const subPath: RoadSubCell[] = rawSubPath.map((cell: any) => ({
    gridX: Number(cell?.gridX), gridY: Number(cell?.gridY),
    parcelX: Number(cell?.parcelX), parcelY: Number(cell?.parcelY),
  }));
  const level = Number(payload.level || 1);
  const tier = tileInfrastructureLevel(level);
  const sent = payload.pathCells !== undefined;
  const rawPath = Array.isArray(payload.pathCells) ? payload.pathCells : [];
  const validSub = subPath.length >= 2 && subPath.length <= 720 && !subPath.some((cell) =>
    !Number.isInteger(cell.gridX) || !Number.isInteger(cell.gridY)
    || !Number.isInteger(cell.parcelX) || !Number.isInteger(cell.parcelY)
    || cell.parcelX < 0 || cell.parcelX >= TILE_PARCEL_COLS || cell.parcelY < 0 || cell.parcelY >= TILE_PARCEL_ROWS);
  const path: RoadMacroCell[] = sent
    ? rawPath.map((cell: any) => ({ x: Number(cell?.x), y: Number(cell?.y) }))
    : validSub ? macroPathOfSubPath(subPath) : [];
  if (sent || validSub) {
    if (!tier || path.length < 1 || path.length > 120) return { error: "Trasa musí mít 1 až 120 polí a úroveň 1–2" };
    if (path.some((cell) => !Number.isInteger(cell.x) || !Number.isInteger(cell.y))) return { error: "Trasa obsahuje neplatné pole" };
    for (let i = 1; i < path.length; i += 1) {
      if (Math.abs(path[i].x - path[i - 1].x) + Math.abs(path[i].y - path[i - 1].y) !== 1) return { error: "Cesta musí vést přes sousední pole" };
    }
  }
  if (!validSub) return { error: "Trasa podčtverců je neplatná" };
  for (let i = 1; i < subPath.length; i += 1) {
    const previous = subPath[i - 1]; const current = subPath[i];
    const dx = Math.abs((current.gridX * TILE_PARCEL_COLS + current.parcelX) - (previous.gridX * TILE_PARCEL_COLS + previous.parcelX));
    const dy = Math.abs((current.gridY * TILE_PARCEL_ROWS + current.parcelY) - (previous.gridY * TILE_PARCEL_ROWS + previous.parcelY));
    if (dx + dy !== 1) return { error: "Cesta musí vést přes sousední podčtverce" };
  }
  const derived = macroPathOfSubPath(subPath);
  if (derived.length !== path.length || derived.some((cell, index) => cell.x !== path[index]?.x || cell.y !== path[index]?.y)) {
    return { error: "Trasa polí neodpovídá trase podčtverců" };
  }
  return { path, subPath, level, tier: tier! };
}

/** Bounding box (plus one cell) of the tiles a road plan needs. */
export function roadTileBounds(path: RoadMacroCell[]) {
  const xs = path.map((cell) => cell.x); const ys = path.map((cell) => cell.y);
  return { minX: Math.min(...xs) - 1, maxX: Math.max(...xs) + 1, minY: Math.min(...ys) - 1, maxY: Math.max(...ys) + 1 };
}

/** Terrain, existing-road and bridge rules; returns segment rows without owner/status. */
export function planRoadSegments(input: {
  sessionId: string; road: ParsedRoad; tiles: any[]; existingSegments: any[];
}): RoadPlan | { error: string } {
  const { sessionId, road } = input; const { path, subPath, level, tier } = road;
  const tileByKey = new Map<string, any>((input.tiles || []).map((tile: any) => [`${tile.grid_x},${tile.grid_y}`, tile]));
  const pathTiles = path.map((cell) => tileByKey.get(`${cell.x},${cell.y}`));
  if (pathTiles.some((tile: any) => !tile || tile.is_passable === false || tile.biome_family === "sea")) return { error: "Trasa vede přes neprůchodné nebo mořské pole" };

  const edges: RoadEdge[] = path.slice(1).map((to, index) => {
    const from = path[index];
    return from.x < to.x || (from.x === to.x && from.y < to.y)
      ? { from_x: from.x, from_y: from.y, to_x: to.x, to_y: to.y }
      : { from_x: to.x, from_y: to.y, to_x: from.x, to_y: from.y };
  });
  const existingByEdge = new Map<string, any>((input.existingSegments || []).map((edge: any) => [edgeKey(edge), edge]));
  for (const edge of edges) {
    const existing = existingByEdge.get(edgeKey(edge));
    const where = `mezi poli ${edge.from_x},${edge.from_y} a ${edge.to_x},${edge.to_y}`;
    if (existing && Number(existing.level) >= level) return { error: `Tady už cesta ${where} je (úroveň ${existing.level}) — existující úsek znovu nestavíš.` };
  }

  const riverSubCells = new Set<string>();
  path.forEach((cell) => {
    const tile = tileByKey.get(`${cell.x},${cell.y}`);
    if (!tile) return;
    const neighbours = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }].flatMap(step => {
      const neighbour = tileByKey.get(`${cell.x + step.dx},${cell.y + step.dy}`);
      return neighbour ? [{ dx: step.dx, dy: step.dy, terrain: { ...neighbour, elevation: neighbour.mean_height } }] : [];
    });
    riverChannelCells(sessionId, cell.x, cell.y, { ...tile, elevation: tile.mean_height }, neighbours)
      .forEach((sub: any) => riverSubCells.add(`${cell.x},${cell.y},${sub.x},${sub.y}`));
  });
  const isRiver = (cell: RoadSubCell) => riverSubCells.has(`${cell.gridX},${cell.gridY},${cell.parcelX},${cell.parcelY}`);
  const bridgeCount = new Set(subPath.filter(isRiver).map(roadGlobalSubKey)).size;
  const uniquePathTiles: any[] = [...new Map<string, any>(path.map((cell, index): [string, any] => [`${cell.x},${cell.y}`, pathTiles[index]])).values()];
  const terrainFactor = uniquePathTiles.reduce((sum: number, tile: any) => sum + (["mountain", "mountains"].includes(tile.biome_family) ? 1.8 : tile.biome_family === "swamp" ? 1.5 : tile.biome_family === "hills" ? 1.25 : 1), 0) / uniquePathTiles.length;
  const length = new Set(edges.map(edgeKey)).size;
  const subLength = Math.max(0, new Set(subPath.map(roadGlobalSubKey)).size - 1);
  const edgeEquivalent = subLength / TILE_PARCEL_COLS;
  const cost = {
    gold: Math.ceil(tier.gold * edgeEquivalent * terrainFactor + bridgeCount * 45),
    production: Math.ceil(tier.production * edgeEquivalent * terrainFactor + bridgeCount * 30),
  };
  const onEdge = (index: number) => (cell: RoadSubCell) =>
    (cell.gridX === path[index].x && cell.gridY === path[index].y) || (cell.gridX === path[index + 1].x && cell.gridY === path[index + 1].y);
  const segments = [...new Map<string, RoadSegmentPlan>(edges.map((edge, index): [string, RoadSegmentPlan] => [edgeKey(edge), {
    ...edge, level, capacity: tier.capacity, speed: tier.speed,
    friction: Number((terrainFactor * tier.friction).toFixed(3)),
    maintenance: tier.maintenance.gold,
    bridge_count: new Set(subPath.filter(onEdge(index)).filter(isRiver).map(roadGlobalSubKey)).size,
    path_cells: [path[index], path[index + 1]],
    sub_path_cells: subPath.filter(onEdge(index)),
    utilization: 0,
  }])).values()];
  return { edges, bridgeCount, terrainFactor, length, cost, segments };
}
