import { describe, it, expect } from "vitest";
import { brushMicros, microFromIso, paintReason, paintedTerrain, parseEditorRequest, type EditorOp, type PaintMicroOp } from "../../supabase/functions/_shared/mapEditorOps";
import { planEditorBatch, parcelKey, type EditorWorld, type ParcelRow } from "../../supabase/functions/editor-apply/plan";
import { parseRoadPath, planRoadSegments } from "../../supabase/functions/_shared/roadPlan";
import { EMPTY_DRAFT, flattenDraft, pushStep, redoStep, undoStep } from "@/lib/mapEditorDraft";
import { projectCell } from "@/lib/mapTopology";

const S = "28712ebe-18cd-45a6-89c3-10e25b7da2f0";
const R = "b6bbf6d8-b597-476d-8ed8-c8ccf1fb3186";
const CITY = "11111111-1111-4111-8111-111111111111";
const GRANARY = "22222222-2222-4222-8222-222222222222";
const MINE = "33333333-3333-4333-8333-333333333333";
const T = (n: number) => `0000000${n}-0000-4000-8000-000000000000`;

const tile = (x: number, y: number, biome = "plains", extra: Record<string, unknown> = {}) =>
  ({ grid_x: x, grid_y: y, biome_family: biome, mean_height: 30, has_river: false, river_direction: null, coastal: false, is_passable: biome !== "sea", ...extra });
const parcel = (x: number, y: number, index: number, extra: Partial<ParcelRow> = {}): ParcelRow =>
  ({ id: `p-${x}-${y}-${index}`, grid_x: x, grid_y: y, parcel_index: index, sub_biome: "grassland", elevation: 30, buildable: true, capacity_slots: 2, status: "wild", ...extra });
function world(parcels: ParcelRow[], extra: Partial<EditorWorld> = {}): EditorWorld {
  return {
    parcels: new Map(parcels.map(p => [parcelKey(p.grid_x, p.grid_y, p.parcel_index), p])), usedSlots: new Map(),
    cities: new Map([[CITY, { id: CITY, name: "Lachimovo", owner_player: "Player", settlement_level: "CITY", grid_x: 0, grid_y: 0 }]]),
    templates: new Map<string, any>([
      [GRANARY, { id: GRANARY, name: "Sýpka", category: "economic", required_settlement_level: "HAMLET", effects: { recipe_keys: ["build_granary"] }, max_level: 3 }],
      [MINE, { id: MINE, name: "Důl", category: "economic", required_settlement_level: "HAMLET", effects: { recipe_keys: ["mine_iron"] } }],
    ]),
    cityBuildings: new Map(), tiles: [tile(0, 0), tile(1, 0), tile(2, 0, "sea"), tile(-1, 0), tile(0, 1), tile(0, -1)], roadSegments: [],
    players: new Set(["Player"]), ...extra,
  };
}
const urban = (index: number, extra: Partial<ParcelRow> = {}) => parcel(0, 0, index, { status: "claimed", city_id: CITY, claim_kind: "urban", ...extra });
const build = (n: number, index: number, templateId = GRANARY): EditorOp => ({ kind: "place_building", tempId: T(n), cityId: CITY, gridX: 0, gridY: 0, parcelIndex: index, templateId });
const road = (cells: Array<[number, number, number, number]>, owner = "Player"): EditorOp =>
  ({ kind: "build_road", tempId: T(9), owner, level: 1, subPath: cells.map(([gridX, gridY, parcelX, parcelY]) => ({ gridX, gridY, parcelX, parcelY })) });

describe("editor request shape", () => {
  const base = { sessionId: S, requestId: R, expectedTurn: 3, mode: "preview" };
  it("accepts typed operations", () => {
    const r = parseEditorRequest({ ...base, operations: [{ kind: "paint_micro", gridX: -2, gridY: 4, parcelIndex: 35, subBiome: "hillock", expected: "grassland" }] });
    expect("error" in r).toBe(false);
  });
  it.each([
    [{ kind: "sql", query: "drop table cities" }],
    [{ kind: "paint_micro", gridX: 0, gridY: 0, parcelIndex: 36, subBiome: "hillock", expected: "grassland" }],
    [{ kind: "paint_micro", gridX: 0, gridY: 0, parcelIndex: 1, subBiome: "tile_parcels; --", expected: "grassland" }],
    [{ kind: "place_building", tempId: T(1), cityId: "x", gridX: 0, gridY: 0, parcelIndex: 1, templateId: GRANARY }],
  ])("rejects %j", (op) => { expect("error" in parseEditorRequest({ ...base, operations: [op] })).toBe(true); });
  it("rejects two paints of one micro square and an empty draft", () => {
    const p = { kind: "paint_micro", gridX: 0, gridY: 0, parcelIndex: 1, subBiome: "hillock", expected: "grassland" };
    expect("error" in parseEditorRequest({ ...base, operations: [p, p] })).toBe(true);
    expect("error" in parseEditorRequest({ ...base, operations: [] })).toBe(true);
  });
});

describe("A — click to micro square", () => {
  const SIZE = 42;
  const center = (mx: number, my: number) => projectCell("square4", { a: (mx + .5) / 6 - .5, b: (my + .5) / 6 - .5 }, SIZE);
  it.each([[0, 0], [5, 0], [0, 5], [5, 5], [-1, -1], [-6, 11], [17, -13]])("finds micro %i,%i from its centre, also on negative coordinates", (mx, my) => {
    const p = center(mx, my);
    expect(microFromIso(p.x, p.y, SIZE)).toEqual({ x: mx, y: my });
  });
  it("hits all four corner micro squares of a 6×6 tile just inside its tips", () => {
    const c = projectCell("square4", { a: 3, b: -2 }, SIZE); const e = .4;
    expect(microFromIso(c.x, c.y - SIZE / 2 + e, SIZE)).toEqual({ x: 18, y: -12 });
    expect(microFromIso(c.x + SIZE - e, c.y, SIZE)).toEqual({ x: 23, y: -12 });
    expect(microFromIso(c.x, c.y + SIZE / 2 - e, SIZE)).toEqual({ x: 23, y: -7 });
    expect(microFromIso(c.x - SIZE + e, c.y, SIZE)).toEqual({ x: 18, y: -7 });
  });
  it("brush footprint is 1, 4 or 9 squares", () => {
    expect([1, 2, 3].map(n => brushMicros({ x: 0, y: 0 }, n).length)).toEqual([1, 4, 9]);
  });
});

describe("B — brush draft", () => {
  const paint = (index: number, subBiome: string): PaintMicroOp => ({ kind: "paint_micro", gridX: 0, gridY: 0, parcelIndex: index, subBiome, expected: "grassland" });
  it("one stroke over several parcels is one undo step, and redo restores it", () => {
    const d = pushStep(EMPTY_DRAFT, "tah", [paint(0, "hillock"), paint(1, "hillock"), paint(2, "hillock")]);
    expect(flattenDraft(d)).toHaveLength(3);
    expect(flattenDraft(undoStep(d))).toHaveLength(0);
    expect(flattenDraft(redoStep(undoStep(d)))).toHaveLength(3);
  });
  it("sends one paint per square with the stored terrain as expectation, and drops a repaint back", () => {
    let d = pushStep(EMPTY_DRAFT, "a", [paint(0, "hillock"), paint(1, "hillock")]);
    d = pushStep(d, "b", [{ ...paint(0, "clearing"), expected: "grassland" }, paint(1, "grassland")]);
    expect(flattenDraft(d)).toEqual([paint(0, "clearing")]);
  });
  it("terrain fields follow the generator's relief and capacity rules", () => {
    expect(paintedTerrain({ sub_biome: "grassland", elevation: 30 }, "hillock")).toMatchObject({ elevation: 39, buildable: true, capacity_slots: 2, build_cost_multiplier: 1.2 });
    expect(paintedTerrain({ sub_biome: "grassland", elevation: 30 }, "crag")).toMatchObject({ buildable: false, capacity_slots: 0 });
    expect(paintReason("grassland", "open_water")).toMatch(/Voda/);
    expect(paintReason("river_channel", "grassland")).toMatch(/Voda/);
  });
  it("plans a paint, refuses a stale expectation and an unbuildable repaint of a held parcel", () => {
    const w = world([parcel(0, 0, 0), parcel(0, 0, 1, { sub_biome: "clearing" }), urban(2)]);
    const r = planEditorBatch(S, [paint(0, "hillock"), paint(1, "hillock"), paint(2, "crag")], w);
    expect(r.plan.parcels).toHaveLength(1);
    expect(r.plan.parcels[0]).toMatchObject({ parcel_index: 0, sub_biome: "hillock", expected_sub_biome: "grassland" });
    expect(r.issues.map(i => i.opIndex)).toEqual([1, 2]);
    expect(r.issues[0].conflict).toBe(true);
  });
});

describe("C — building", () => {
  it("places a template building on a held urban parcel at no cost", () => {
    const r = planEditorBatch(S, [build(1, 7)], world([urban(7)]));
    expect(r.issues).toEqual([]);
    expect(r.plan.buildings[0]).toMatchObject({ city_id: CITY, parcel_index: 7, land_use: "commercial", row: { name: "Sýpka", cost_wealth: 0, build_duration: 1 } });
  });
  it("never puts two buildings into one free slot", () => {
    const r = planEditorBatch(S, [build(1, 7), build(2, 7)], world([urban(7, { capacity_slots: 1 })]));
    expect(r.plan.buildings).toHaveLength(1);
    expect(r.issues).toHaveLength(1);
    expect(r.issues[0]).toMatchObject({ opIndex: 1, conflict: true });
    const full = world([urban(7, { capacity_slots: 1 })]); full.usedSlots.set("p-0-0-7", 1);
    expect(planEditorBatch(S, [build(1, 7)], full).issues[0].message).toMatch(/plná/);
  });
  it("blocks unowned land, worked land and rural extraction with a concrete reason", () => {
    const w = world([parcel(0, 0, 1), urban(2, { claim_kind: "worked" }), urban(3)]);
    const r = planEditorBatch(S, [build(1, 1), build(2, 2), build(3, 3, MINE)], w);
    expect(r.plan.buildings).toHaveLength(0);
    expect(r.issues.map(i => i.message)).toEqual([expect.stringMatching(/nepatří žádnému městu/), expect.stringMatching(/využívanou půdu/), expect.stringMatching(/venkovský provoz/)]);
  });
  it("judges the parcel against terrain painted in the same batch", () => {
    const r = planEditorBatch(S, [{ kind: "paint_micro", gridX: 0, gridY: 0, parcelIndex: 7, subBiome: "fertile_flat", expected: "grassland" }, build(1, 7), build(2, 7), build(3, 7)], world([urban(7)]));
    expect(r.issues).toEqual([]); // fertile_flat holds three slots
    expect(r.plan.buildings).toHaveLength(3);
  });
});

describe("D — road", () => {
  const across: Array<[number, number, number, number]> = [[0, 0, 4, 2], [0, 0, 5, 2], [1, 0, 0, 2], [1, 0, 1, 2]];
  it("crosses a macro border and stores both the macro edge and the micro trace", () => {
    const r = planEditorBatch(S, [road(across)], world([]));
    expect(r.issues).toEqual([]);
    const planned = r.plan.roads[0];
    expect(planned.path_cells).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }]);
    expect(planned.segments).toHaveLength(1);
    expect(planned.segments[0]).toMatchObject({ from_x: 0, from_y: 0, to_x: 1, to_y: 0, level: 1 });
    expect((planned.segments[0] as any).sub_path_cells).toHaveLength(4);
    expect((planned.segments[0] as any).capacity).toBeGreaterThan(0);
  });
  it("names the problem when the trace enters the sea, jumps or repeats an existing road", () => {
    expect(planEditorBatch(S, [road([[1, 0, 5, 2], [2, 0, 0, 2]])], world([])).issues[0].message).toMatch(/neprůchodné nebo mořské/);
    expect(planEditorBatch(S, [road([[0, 0, 0, 0], [0, 0, 3, 3]])], world([])).issues[0].message).toMatch(/sousední podčtverce/);
    const existing = world([], { roadSegments: [{ from_x: 0, from_y: 0, to_x: 1, to_y: 0, level: 1 }] });
    expect(planEditorBatch(S, [road(across)], existing).issues[0].message).toMatch(/už cesta/);
    expect(planEditorBatch(S, [road(across, "Cizinec")], world([])).issues[0].message).toMatch(/v této hře není/);
  });
  it("blocks a road confined to one macro cell, which transport cannot recognize", () => {
    expect(planEditorBatch(S, [road([[0, 0, 0, 0], [0, 0, 1, 0]])], world([])).issues[0].message).toMatch(/sousedního velkého pole/);
  });
  it("keeps the player command rule: a sent macro path must match the trace", () => {
    const sub = across.map(([gridX, gridY, parcelX, parcelY]) => ({ gridX, gridY, parcelX, parcelY }));
    expect(parseRoadPath({ pathCells: [{ x: 0, y: 0 }, { x: 0, y: 1 }], subPathCells: sub, level: 1 })).toEqual({ error: "Trasa polí neodpovídá trase podčtverců" });
    const parsed = parseRoadPath({ pathCells: [{ x: 0, y: 0 }, { x: 1, y: 0 }], subPathCells: sub, level: 1 });
    expect("error" in parsed).toBe(false);
    const plan = planRoadSegments({ sessionId: S, road: parsed as any, tiles: world([]).tiles, existingSegments: [] });
    expect("error" in plan ? plan.error : plan.cost.gold).toBeGreaterThan(0);
  });
});

describe("H — armies and owners", () => {
  const army = (n: number, index: number, units: Array<[string, number]>, owner = "Player", x = 0): EditorOp =>
    ({ kind: "place_army", tempId: T(n), owner, name: `Armáda ${n}`, gridX: x, gridY: 0, parcelIndex: index, units: units.map(([type, men]) => ({ type, men })) });
  const base = { sessionId: S, requestId: R, expectedTurn: 3, mode: "preview" };
  it("accepts a typed army and rejects unknown, repeated or empty unit rows", () => {
    expect("error" in parseEditorRequest({ ...base, operations: [army(1, 3, [["MILITIA", 200], ["ARCHERS", 40]])] })).toBe(false);
    for (const units of [[["DRAGONS", 10]], [["MILITIA", 10], ["MILITIA", 10]], [["MILITIA", 0]], []] as Array<Array<[string, number]>>)
      expect("error" in parseEditorRequest({ ...base, operations: [army(1, 3, units)] })).toBe(true);
    expect("error" in parseEditorRequest({ ...base, operations: [{ ...army(1, 3, [["MILITIA", 10]]), name: "  " }] })).toBe(true);
  });
  it("men and strength follow the composition, with the catalogue's recruit morale", () => {
    const r = planEditorBatch(S, [army(1, 3, [["MILITIA", 400], ["HEAVY_CAVALRY", 100]])], world([]));
    expect(r.issues).toEqual([]);
    const a = r.plan.armies[0];
    expect(a.soldiers).toBe(500);
    expect(a.composition.reduce((n, c) => n + c.manpower, 0)).toBe(a.soldiers);
    expect(a.morale).toBe(58); // (400×55 + 100×70) / 500
    expect(a.power).toBe(Math.round((400 * 1.0 + 100 * 3.0) * (0.5 + 0.58 * 0.7)));
    expect(a).toMatchObject({ formation_type: "ARMY", grid_x: 0, grid_y: 0, parcel_index: 3, owner_player: "Player" });
    expect(planEditorBatch(S, [army(1, 3, [["LIGHT_CAVALRY", 80]])], world([])).plan.armies[0].formation_type).toBe("CAVALRY");
  });
  it("respects the 7200-men square including men already there and earlier armies of the batch", () => {
    const there = world([], { armies: [{ id: "a", player_name: "Player", soldiers: 7000, grid_x: 0, grid_y: 0, parcel_index: 9 }] });
    expect(planEditorBatch(S, [army(1, 3, [["MILITIA", 200]])], there).issues).toEqual([]);
    expect(planEditorBatch(S, [army(1, 3, [["MILITIA", 201]])], there).issues[0].message).toMatch(/nejvýš 7200 mužů.*už jich tu je 7000/);
    const two = planEditorBatch(S, [army(1, 3, [["MILITIA", 150]]), army(2, 4, [["MILITIA", 100]])], there);
    expect(two.plan.armies).toHaveLength(1); expect(two.issues[0]).toMatchObject({ opIndex: 1 });
    expect(planEditorBatch(S, [army(1, 9, [["MILITIA", 10]])], there).issues[0].message).toMatch(/už táboří jiná armáda/);
  });
  it("blocks the sea, the map edge, another owner's square and an unknown owner", () => {
    expect(planEditorBatch(S, [army(1, 3, [["MILITIA", 10]], "Player", 2)], world([])).issues[0].message).toMatch(/na moři/);
    expect(planEditorBatch(S, [army(1, 3, [["MILITIA", 10]], "Player", 9)], world([])).issues[0].message).toMatch(/mimo mapu/);
    expect(planEditorBatch(S, [army(1, 3, [["MILITIA", 10]], "Cizinec")], world([])).issues[0].message).toMatch(/v této hře není/);
    const foe = world([], { armies: [{ id: "a", player_name: "Soupeř", soldiers: 200, grid_x: 0, grid_y: 0, parcel_index: 9 }] });
    expect(planEditorBatch(S, [army(1, 3, [["MILITIA", 10]])], foe).issues[0].message).toMatch(/jiného vlastníka \(Soupeř\)/);
    const wet = world([parcel(0, 0, 3, { sub_biome: "river_channel" })]);
    expect(planEditorBatch(S, [army(1, 3, [["MILITIA", 10]])], wet).issues[0].message).toMatch(/vodním políčku/);
  });
  it("a neutral city owner may own a road and an army", () => {
    const w = world([], { players: new Set(["Player", "Neutral:wheat"]) });
    const r = planEditorBatch(S, [road([[0, 0, 4, 2], [0, 0, 5, 2], [1, 0, 0, 2], [1, 0, 1, 2]], "Neutral:wheat"), army(1, 3, [["SPEARMEN", 120]], "Neutral:wheat")], w);
    expect(r.issues).toEqual([]);
    expect(r.plan.roads[0].owner_player).toBe("Neutral:wheat"); expect(r.plan.armies[0].owner_player).toBe("Neutral:wheat");
  });
});
