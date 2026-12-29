// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  type City,
  type Good,
  type Producer,
  resolveGoodsEconomy,
  type Snapshot,
} from "../../supabase/functions/_shared/goodsEconomy";
import { specializeNeutralProduction } from "../../supabase/functions/_shared/neutralProduction";
const good = (key: string, basket = "staple_food"): Good => ({
  key,
  basket,
  price: 1,
  stage: "final",
  storable: true,
  bulk: 1,
  density: 30,
  perishability: 0,
  storageLoss: 0,
  storageCost: 0,
  substitutability: 1,
  strategic: 0,
  prestige: 0,
  transshipment: 0,
  finalUse: true,
});
const city = (id: string, x = 0): City => ({
  id,
  owner: "p",
  name: id,
  cell: `${x},0`,
  population: 800,
  classes: { peasants: 800 },
  soldiers: 500,
  stability: 1,
  irrigation: 0,
  labor: {},
  market: 2,
  storage: 10,
  admin: 0,
  security: 1,
  guild: 0,
  ideology: "open_merchant",
  coastal: false,
});

function line(
  id: string,
  output: string,
  input: string,
  capacity = 4,
): Producer {
  return {
    id: "mill:" + id,
    city: "a",
    channel: "facility",
    jobs: 100,
    capacity,
    allocation: .5,
    staffing: 1,
    mastery: 1,
    logistics: 1,
    distinctive: false,
    source: false,
    order: "prefer",
    recipe: {
      key: id,
      good: output,
      qty: 2,
      labor: 1,
      quality: 1,
      minQuality: 0,
      inputs: [{ good: input, qty: 2 }],
    },
  };
}
function fixture(): Snapshot {
  const c = {
    ...city("a"),
    owner: "Neutral:wheat",
    population: 200,
    classes: { peasants: 200 },
    soldiers: 0,
  };
  return {
    cities: [c, city("b", 1)],
    turn: 6,
    goods: ["wheat", "rye", "flour", "baked_staples"].map((k) => ({
      ...good(k),
      finalUse: k === "baked_staples",
    })),
    producers: [
      line("mill_wheat", "flour", "wheat"),
      line("mill_rye", "flour", "rye"),
    ],
    merchants: [{ city: "b", partner: "a", owner: "p", domestic: 50 }],
    edges: [],
    fame: [],
    opening: [{ city: "a", good: "wheat", qty: 6, quality: 1 }],
  };
}
describe("neutral production in merchant worlds", () => {
  it("uses the available recipe without adding jobs or capacity, and replay cannot compound it", () => {
    const s = fixture(), before = JSON.stringify(s);
    const next = specializeNeutralProduction(s);
    expect(next.map((p) => p.allocation)).toEqual([.875, .125]);
    expect(next.reduce((v, p) => v + p.capacity * p.allocation, 0)).toBe(4);
    expect(next.reduce((v, p) => v + p.jobs! * p.allocation, 0)).toBe(100);
    expect(JSON.stringify(s)).toBe(before);
    expect(specializeNeutralProduction({ ...s, producers: next })).toEqual(
      next,
    );
    expect(
      specializeNeutralProduction({ ...s, producers: next, opening: [] }).map(
        (p) => p.allocation,
      ),
    ).toEqual([.5, .5]);
  });
  it.each(["owner", "lock", "auto", "building", "product", "empty", "legacy"])(
    "preserves %s boundary",
    (mode) => {
      const s = fixture();
      if (mode === "owner") s.cities[0].owner = "p";
      if (mode === "lock" || mode === "auto") s.producers[0].order = mode;
      if (mode === "building") s.producers[0].id = "other:mill_wheat";
      if (mode === "product") s.producers[0].recipe.good = "baked_staples";
      if (mode === "empty") s.opening[0].qty = .01;
      if (mode === "legacy") delete s.merchants;
      expect(specializeNeutralProduction(s)).toEqual(s.producers);
    },
  );
  it("crews the stocked upstream line before a faster kitchen lacking its input", () => {
    const s = fixture();
    s.producers.push(line("bake", "baked_staples", "flour", 50));
    const r = resolveGoodsEconomy(s);
    const flour = r.diagnostics.find((d) => d.producer === "mill:mill_wheat")!;
    expect(flour.employed).toBeGreaterThan(0);
    expect(flour.realized).toBeGreaterThan(0);
    expect(
      r.balances.find((b) => b.city === "a" && b.good === "wheat")!
        .consumed_as_input,
    ).toBeCloseTo(flour.realized);
    expect(
      resolveGoodsEconomy({ ...s, producers: [...s.producers].reverse() })
        .diagnostics,
    ).toEqual(r.diagnostics);
  });
});
