// Pure planner for the admin map editor: turns typed operations plus loaded world rows into the
// exact rows the atomic `apply_editor_batch` RPC writes. No I/O here, so every rule is unit-tested.
import { type EditorIssue, type EditorOp, microOfOp, paintReason, paintedTerrain } from "../_shared/mapEditorOps.ts";
import { canonicalBuilding, categoryToLandUse, validateBuild } from "../_shared/buildValidation.ts";
import { templateSiteRole } from "../_shared/ruralSites.ts";
import { terrainReason } from "../_shared/terrainSuitability.ts";
import { parseRoadPath, planRoadSegments, type RoadSubCell } from "../_shared/roadPlan.ts";
import { microOf } from "../_shared/microMovement.ts";
import { EDITOR_TILE_MAX_MEN } from "../_shared/mapEditorOps.ts";
import { subBiomeDefinition } from "../_shared/tileParcels.ts";
import { computeStackPower, UNIT_RECRUIT_MORALE, UNIT_TYPE_LABELS } from "../_shared/unitTypes.ts";

export type ParcelRow = {
  id?: string | null; grid_x: number; grid_y: number; parcel_index: number; sub_biome: string; elevation: number;
  buildable: boolean; build_cost_multiplier?: number; capacity_slots: number; status: string; city_id?: string | null; owner_player?: string | null; claim_kind?: string | null;
};
export type EditorWorld = {
  /** Stored or deterministically generated parcels of every cell an operation touches, keyed "x,y,index". */
  parcels: Map<string, ParcelRow>;
  /** Slots already used per stored parcel id. */
  usedSlots: Map<string, number>;
  cities: Map<string, { id: string; name: string; owner_player: string | null; settlement_level?: string | null; grid_x: number | null; grid_y: number | null; province_q?: number | null; province_r?: number | null }>;
  templates: Map<string, any>;
  cityBuildings: Map<string, Array<{ name: string; template_id: string | null; status: string }>>;
  tiles: any[];
  roadSegments: any[];
  /** Every owner an object may be added for: human seats, AI factions and neutral city owners. */
  players: Set<string>;
  /** Active deployed armies on the large squares an army operation touches. */
  armies?: Array<{ id: string; name?: string; player_name: string; soldiers: number; grid_x: number; grid_y: number; parcel_index: number | null }>;
};
export type PlannedChange = { opIndex: number; kind: EditorOp["kind"]; label: string; before: string; after: string; note?: string };
export type EditorPlan = {
  parcels: Array<{ grid_x: number; grid_y: number; parcel_index: number; expected_sub_biome: string } & ReturnType<typeof paintedTerrain>>;
  buildings: Array<{ temp_id: string; city_id: string; grid_x: number; grid_y: number; parcel_index: number; land_use: string; row: Record<string, unknown> }>;
  roads: Array<{ temp_id: string; owner_player: string; level: number; path_cells: unknown[]; sub_path_cells: RoadSubCell[]; bridge_count: number; segments: unknown[] }>;
  armies: Array<{ temp_id: string; owner_player: string; name: string; grid_x: number; grid_y: number; parcel_index: number; formation_type: string;
    morale: number; soldiers: number; power: number; army_type: string; composition: Array<{ unit_type: string; manpower: number }> }>;
};

export const parcelKey = (x: number, y: number, index: number) => `${x},${y},${index}`;
export const ADMIN_NOTE = "Zásah správce: bez nákladů, hotovo ihned.";

export function planEditorBatch(sessionId: string, operations: EditorOp[], world: EditorWorld): { plan: EditorPlan; changes: PlannedChange[]; issues: EditorIssue[] } {
  const plan: EditorPlan = { parcels: [], buildings: [], roads: [], armies: [] };
  const changes: PlannedChange[] = []; const issues: EditorIssue[] = [];
  const fail = (opIndex: number, message: string, micro?: { x: number; y: number }, conflict = false) => { issues.push({ opIndex, message, micro, conflict }); };

  // 1) Terrain first: buildings in the same batch are judged against the repainted ground.
  const painted = new Map<string, ReturnType<typeof paintedTerrain>>();
  operations.forEach((op, opIndex) => {
    if (op.kind !== "paint_micro") return;
    const micro = microOfOp(op); const key = parcelKey(op.gridX, op.gridY, op.parcelIndex);
    const parcel = world.parcels.get(key);
    if (!parcel) return fail(opIndex, "Políčko leží mimo mapu", micro);
    if (parcel.sub_biome !== op.expected) return fail(opIndex, `Terén se mezitím změnil (${parcel.sub_biome}) — načti mapu znovu`, micro, true);
    const reason = paintReason(parcel.sub_biome, op.subBiome);
    if (reason) return fail(opIndex, reason, micro);
    const next = paintedTerrain(parcel, op.subBiome);
    const used = parcel.id ? world.usedSlots.get(parcel.id) || 0 : 0;
    if (!next.buildable && (parcel.city_id || used > 0 || ["claimed", "occupied"].includes(parcel.status))) return fail(opIndex, "Zabranou nebo zastavěnou parcelu nelze změnit na nezastavitelný terén", micro);
    if (used > next.capacity_slots) return fail(opIndex, `Na parcele stojí ${used} objekty, nový terén unese jen ${next.capacity_slots}`, micro);
    painted.set(key, next);
    plan.parcels.push({ grid_x: op.gridX, grid_y: op.gridY, parcel_index: op.parcelIndex, expected_sub_biome: op.expected, ...next });
    changes.push({ opIndex, kind: op.kind, label: `Terén ${micro.x},${micro.y}`, before: parcel.sub_biome, after: op.subBiome,
      note: next.buildable !== parcel.buildable ? (next.buildable ? "Políčko bude zastavitelné" : "Políčko přestane být zastavitelné") : undefined });
  });

  // 2) Buildings: template is authoritative, parcel must be a held urban plot with a free slot.
  const batchSlots = new Map<string, number>(); const batchTemplates = new Map<string, Set<string>>();
  operations.forEach((op, opIndex) => {
    if (op.kind !== "place_building") return;
    const micro = microOfOp(op); const key = parcelKey(op.gridX, op.gridY, op.parcelIndex);
    const city = world.cities.get(op.cityId); const template = world.templates.get(op.templateId); const parcel = world.parcels.get(key);
    if (!city) return fail(opIndex, "Město v této hře neexistuje", micro);
    if (!template) return fail(opIndex, "Neznámá šablona stavby", micro);
    if (!parcel?.id) return fail(opIndex, "Parcela není vyměřená — nepatří žádnému městu", micro);
    if (parcel.city_id !== op.cityId) return fail(opIndex, parcel.city_id ? "Parcela patří jinému městu" : "Parcela nepatří žádnému městu — stavět lze jen na parcele existujícího města", micro, !!parcel.city_id);
    const recipeKeys: string[] | undefined = template.effects?.recipe_keys;
    if (templateSiteRole(recipeKeys) === "rural") return fail(opIndex, `${template.name} je venkovský provoz (těžba, pole) — vyžaduje průzkum a ložisko, přijde v další etapě editoru`, micro);
    if (parcel.claim_kind === "worked") return fail(opIndex, "Městská stavba nepatří na využívanou půdu", micro);
    if (!["claimed", "occupied"].includes(parcel.status)) return fail(opIndex, "Parcela není držena městem", micro);
    const terrain = painted.get(key) ?? parcel;
    if (!terrain.buildable) return fail(opIndex, "Parcela je nezastavitelná", micro);
    const existing = world.cityBuildings.get(op.cityId) || [];
    const inBatch = batchTemplates.get(op.cityId) || new Set<string>();
    const tileX = city.grid_x ?? city.province_q, tileY = city.grid_y ?? city.province_r;
    const reason = validateBuild(template, {
      actor: String(city.owner_player ?? ""), city,
      tile: world.tiles.find((t: any) => t.grid_x === tileX && t.grid_y === tileY) ?? null,
      existingBuildingNames: existing.filter(b => b.status === "completed").map(b => b.name),
      existingTemplateIds: [...existing.map(b => b.template_id).filter(Boolean) as string[], ...inBatch],
    }) || terrainReason(recipeKeys, terrain.sub_biome);
    if (reason) return fail(opIndex, reason, micro);
    const used = (world.usedSlots.get(parcel.id) || 0) + (batchSlots.get(key) || 0);
    if (used >= terrain.capacity_slots) return fail(opIndex, "Parcela je plná — všechny stavební sloty jsou obsazené", micro, true);
    batchSlots.set(key, (batchSlots.get(key) || 0) + 1);
    batchTemplates.set(op.cityId, inBatch.add(op.templateId));
    const b = canonicalBuilding(template);
    plan.buildings.push({ temp_id: op.tempId, city_id: op.cityId, grid_x: op.gridX, grid_y: op.gridY, parcel_index: op.parcelIndex,
      land_use: categoryToLandUse(b.category), row: {
        template_id: b.template_id, name: b.name, description: b.description, category: b.category,
        cost_wealth: 0, cost_wood: 0, cost_stone: 0, cost_iron: 0, build_duration: 1, effects: b.effects,
        flavor_text: b.flavor_text, image_prompt: b.image_prompt, is_arena: b.is_arena, building_tags: b.building_tags,
        max_level: b.max_level, level_data: b.level_data,
      } });
    changes.push({ opIndex, kind: op.kind, label: `${template.name} · ${city.name}`, before: `${used}/${terrain.capacity_slots} slotů`, after: `${used + 1}/${terrain.capacity_slots} slotů`, note: ADMIN_NOTE });
  });

  // 3) Roads: same trace rules as BUILD_ROAD_PATH; earlier roads of the batch count as existing.
  const segments = [...world.roadSegments];
  operations.forEach((op, opIndex) => {
    if (op.kind !== "build_road") return;
    const first = op.subPath?.[0]; const micro = first ? microOf(first.gridX, first.gridY, first.parcelY * 6 + first.parcelX) : undefined;
    if (!world.players.has(op.owner)) return fail(opIndex, `Vlastník cesty ${op.owner} v této hře není`, micro);
    const road = parseRoadPath({ subPathCells: op.subPath, level: op.level });
    if ("error" in road) return fail(opIndex, road.error, micro);
    const roadPlan = planRoadSegments({ sessionId, road, tiles: world.tiles, existingSegments: segments });
    if ("error" in roadPlan) return fail(opIndex, roadPlan.error, micro);
    if (!roadPlan.edges.length) return fail(opIndex, "Cesta v editoru musí přejít do sousedního velkého pole, jinak ji doprava nerozpozná.", micro);
    segments.push(...roadPlan.segments);
    plan.roads.push({ temp_id: op.tempId, owner_player: op.owner, level: road.level, path_cells: road.path, sub_path_cells: road.subPath, bridge_count: roadPlan.bridgeCount, segments: roadPlan.segments });
    changes.push({ opIndex, kind: op.kind, label: `${road.tier.label} · ${op.owner}`, before: "bez cesty", after: `${roadPlan.length} úseků${roadPlan.bridgeCount ? `, ${roadPlan.bridgeCount}× most` : ""}`, note: ADMIN_NOTE });
  });

  // 4) Armies: an exact camp square on passable land, never mixed with another owner's army, and the
  //    large square never holds more men than its 36 micro squares can (men already there count).
  const tileMen = new Map<string, number>(); const camps = new Set<string>(); const tileOwners = new Map<string, Set<string>>();
  const occupy = (x: number, y: number, index: number | null, owner: string, men: number) => {
    const t = `${x},${y}`;
    tileMen.set(t, (tileMen.get(t) || 0) + men);
    if (index != null) camps.add(parcelKey(x, y, index));
    tileOwners.set(t, (tileOwners.get(t) || new Set<string>()).add(owner));
  };
  for (const a of world.armies || []) occupy(a.grid_x, a.grid_y, a.parcel_index, a.player_name, Number(a.soldiers) || 0);
  operations.forEach((op, opIndex) => {
    if (op.kind !== "place_army") return;
    const micro = microOfOp(op); const t = `${op.gridX},${op.gridY}`; const key = parcelKey(op.gridX, op.gridY, op.parcelIndex);
    if (!world.players.has(op.owner)) return fail(opIndex, `Vlastník armády ${op.owner} v této hře není`, micro);
    const tile = world.tiles.find((h: any) => h.grid_x === op.gridX && h.grid_y === op.gridY);
    if (!tile) return fail(opIndex, "Políčko leží mimo mapu", micro);
    if (tile.is_passable === false || tile.biome_family === "sea") return fail(opIndex, "Armáda nemůže tábořit na moři ani na neprůchodném poli", micro);
    const parcel = world.parcels.get(key);
    if (parcel && subBiomeDefinition(parcel.sub_biome)?.water) return fail(opIndex, "Armáda nemůže tábořit na vodním políčku", micro);
    const foreign = [...(tileOwners.get(t) || [])].filter(owner => owner !== op.owner);
    if (foreign.length) return fail(opIndex, `Na tomto poli už stojí armáda jiného vlastníka (${foreign.join(", ")}) — postav ji na sousední pole`, micro, true);
    if (camps.has(key)) return fail(opIndex, "Na tomto políčku už táboří jiná armáda", micro, true);
    const composition = op.units.map(u => ({ unit_type: u.type, manpower: u.men }));
    const soldiers = composition.reduce((sum, c) => sum + c.manpower, 0);
    const before = tileMen.get(t) || 0;
    if (before + soldiers > EDITOR_TILE_MAX_MEN) return fail(opIndex, `Pole unese nejvýš ${EDITOR_TILE_MAX_MEN} mužů (200 na políčko); už jich tu je ${before}, armáda má ${soldiers}`, micro);
    // Recruit morale of the catalogue, weighted by men — the same numbers a recruited unit starts with.
    const morale = Math.round(composition.reduce((sum, c) => sum + (UNIT_RECRUIT_MORALE[c.unit_type] ?? 60) * c.manpower, 0) / soldiers);
    const main = [...composition].sort((a, b) => b.manpower - a.manpower)[0];
    const cavalry = composition.every(c => c.unit_type.endsWith("_CAVALRY"));
    occupy(op.gridX, op.gridY, op.parcelIndex, op.owner, soldiers);
    plan.armies.push({ temp_id: op.tempId, owner_player: op.owner, name: op.name, grid_x: op.gridX, grid_y: op.gridY, parcel_index: op.parcelIndex,
      formation_type: composition.length > 1 ? "ARMY" : cavalry ? "CAVALRY" : "UNIT", morale, soldiers, power: computeStackPower(composition, morale),
      army_type: UNIT_TYPE_LABELS[main.unit_type] || main.unit_type, composition });
    changes.push({ opIndex, kind: op.kind, label: `Armáda ${op.name} · ${op.owner}`, before: `${before} mužů na poli`, after: `${before + soldiers} mužů na poli`,
      note: `${composition.map(c => `${UNIT_TYPE_LABELS[c.unit_type] || c.unit_type} ${c.manpower}`).join(", ")}. ${ADMIN_NOTE} Muži se započítají do mobilizace vlastníka a platí se za ně údržba jako u každé armády.` });
  });
  return { plan, changes, issues };
}
