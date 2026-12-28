// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadEdgeFunction } from "./engine/loadEdgeFunction";
const S = "11111111-1111-4111-8111-111111111111", U = "22222222-2222-4222-8222-222222222222", R = "33333333-3333-4333-8333-333333333333";
const op = { kind: "paint_micro", gridX: 0, gridY: 0, parcelIndex: 0, expected: "grassland", subBiome: "hillock" };
function fixture(admin = true) {
  const tables: Record<string, any[]> = {
    user_roles: admin ? [{ user_id: U, role: "admin" }] : [],
    game_sessions: [{ id: S, current_turn: 3, resolving_turn: null }],
    game_players: [{ session_id: S, player_name: "Player" }],
    province_hexes: [{ session_id: S, grid_x: 0, grid_y: 0, biome_family: "plains", mean_height: 30, has_river: false, coastal: false, is_passable: true }],
    tile_parcels: Array.from({ length: 36 }, (_, i) => ({ id: `p${i}`, session_id: S, grid_x: 0, grid_y: 0, parcel_index: i,
      sub_biome: "grassland", elevation: 30, buildable: true, build_cost_multiplier: 1, capacity_slots: 2, status: "wild", city_id: null })),
    tile_parcel_contents: [], editor_batches: [],
  };
  const writes: string[] = []; const calls: any[] = [];
  const from = (table: string) => {
    const filters: ((r: any) => boolean)[] = []; let single = false; let range: number[] | null = null;
    const q: any = new Proxy({}, { get(_, k) {
      if (k === "then") return (resolve: any, reject: any) => {
        let rows = (tables[table] || []).filter(r => filters.every(f => f(r)));
        if (range) rows = rows.slice(range[0], range[1] + 1);
        return Promise.resolve({ data: single ? rows[0] ?? null : rows, error: null }).then(resolve, reject);
      };
      return (...args: any[]) => {
        if (k === "eq") filters.push(r => r[args[0]] === args[1]);
        if (k === "in") filters.push(r => args[1].includes(r[args[0]]));
        if (k === "gte") filters.push(r => r[args[0]] >= args[1]);
        if (k === "lte") filters.push(r => r[args[0]] <= args[1]);
        if (k === "single" || k === "maybeSingle") single = true;
        if (k === "range") range = args;
        if (["insert", "update", "upsert", "delete"].includes(String(k))) writes.push(table);
        return q;
      };
    } }); return q;
  };
  const db = { from, auth: { getUser: async (token: string) => ({ data: { user: token === "valid" ? { id: U } : null }, error: null }) },
    rpc: async (name: string, args: any) => { calls.push({ name, args }); return { data: { ok: true, parcels: 1 }, error: null }; } };
  const handler = loadEdgeFunction("editor-apply", { createClient: () => db });
  const run = async (body: any = {}, token: string | null = "valid") => {
    const res = await handler(new Request("https://test/editor-apply", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) }));
    return { status: res.status, body: await res.json() };
  };
  const request = { sessionId: S, requestId: R, expectedTurn: 3, mode: "preview", operations: [op] };
  return { tables, writes, calls, run, request };
}
describe("editor-apply real handler", () => {
  it("refuses anonymous, invalid-token and non-admin callers before any write", async () => {
    const f = fixture();
    expect((await f.run({}, null)).status).toBe(401);
    expect((await f.run({}, "invalid")).status).toBe(401);
    expect((await fixture(false).run()).status).toBe(403);
    expect(f.writes).toEqual([]); expect(f.calls).toEqual([]);
  });
  it("refuses unknown session, arbitrary SQL, and a resolving turn", async () => {
    const f = fixture();
    expect((await f.run({ ...f.request, sessionId: R })).status).toBe(404);
    expect((await f.run({ ...f.request, operations: [{ kind: "sql", sql: "drop table cities" }] })).status).toBe(400);
    f.tables.game_sessions[0].resolving_turn = 4;
    expect((await f.run(f.request)).status).toBe(409);
    expect(f.writes).toEqual([]); expect(f.calls).toEqual([]);
  });
  it("preview only reads; apply requires the same fingerprint and uses one atomic RPC", async () => {
    const f = fixture(); const before = JSON.stringify(f.tables);
    const preview = await f.run(f.request);
    expect(preview.status).toBe(200); expect(preview.body.ok).toBe(true); expect(preview.body.stateToken).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(f.tables)).toBe(before); expect(f.writes).toEqual([]); expect(f.calls).toEqual([]);
    const saved = await f.run({ ...f.request, mode: "apply", stateToken: preview.body.stateToken });
    expect(saved.body.ok).toBe(true); expect(f.calls).toHaveLength(1); expect(f.calls[0].name).toBe("apply_editor_batch");
    expect(f.calls[0].args.p_plan.parcels[0]).toMatchObject({ sub_biome: "hillock", elevation: 39 });
    expect(f.writes).toEqual([]); // no independent seed, building, road or audit writes
  });
  it("a changed parcel between preview and apply causes zero writes and preserves the draft", async () => {
    const f = fixture(); const preview = await f.run(f.request);
    f.tables.tile_parcels[0].status = "claimed";
    const result = await f.run({ ...f.request, mode: "apply", stateToken: preview.body.stateToken });
    expect(result.status).toBe(409); expect(result.body.conflict).toBe(true);
    expect(f.calls).toEqual([]); expect(f.writes).toEqual([]);
  });
});
