// Run with deno run --allow-read=/path/to/input.json scripts/economyReplay.ts /path/to/input.json 5
import { specializeNeutralProduction } from "../supabase/functions/_shared/neutralProduction.ts";
// Offline economics only. Does not advance the game calendar or persist any world data.
import {
  merchantNetwork,
  merchantReceipts,
} from "../supabase/functions/_shared/merchants.ts";
import {
  resolveGoodsEconomy,
  type Snapshot,
} from "../supabase/functions/_shared/goodsEconomy.ts";

type Ledger = ReturnType<typeof resolveGoodsEconomy>;
type Scenario =
  | "legacy"
  | "merchants"
  | "baseline"
  | "no_roads"
  | "no_rivers"
  | "isolated";

function prepare(input: Snapshot, scenario: Scenario) {
  const snapshot = structuredClone(input);
  if (scenario === "legacy") delete snapshot.merchants;
  if (scenario === "merchants") {
    const network = merchantNetwork(
      snapshot.cities,
      snapshot.edges,
      snapshot.blockedTrade,
    );
    snapshot.merchants = snapshot.cities.filter((c) =>
      !c.owner.startsWith("Neutral:")
    )
      .flatMap((c) =>
        network(c).filter((m) => !m.reason).map((m) => ({
          city: c.id,
          owner: c.owner,
          partner: m.id,
          domestic: 70,
        }))
      );
    if (!snapshot.merchants.length) delete snapshot.merchants;
  }
  if (scenario === "isolated") snapshot.edges = [];
  if (scenario === "no_roads") {
    snapshot.edges = snapshot.edges.filter((e) => e.mode !== "road");
  }
  if (scenario === "no_rivers") {
    snapshot.edges = snapshot.edges.filter((e) => e.mode !== "river");
  }
  return snapshot;
}

// Only advance market history. City size, producers, infrastructure, settlement
// and fiscal inputs stay frozen, so this is not a forecast of the whole world.
function carry(s: Snapshot, r: Ledger) {
  const baskets = new Map(s.goods.map((g) => [g.key, g.basket]));
  const totals = new Map<string, number>();
  const group = (b: Ledger["balances"][number]) =>
    b.city + "::" + baskets.get(b.good);
  for (const b of r.balances) {
    const k = group(b);
    totals.set(
      k,
      (totals.get(k) ?? 0) + b.consumed_household + b.consumed_state,
    );
  }
  const familiarity: NonNullable<Snapshot["familiarity"]> = {};
  for (const b of r.balances) {
    const total = totals.get(group(b)) ?? 0;
    if (total > 0) {
      (familiarity[b.city] ??= {})[b.good] =
        (b.consumed_household + b.consumed_state) / total;
    }
  }
  s.familiarity = familiarity;
  s.turn++;
  s.opening = r.balances.map((b) => ({
    city: b.city,
    good: b.good,
    qty: b.stored,
    quality: b.quality,
    lots: b.stored_lots,
  }));
  s.priorPrices = Object.fromEntries(
    r.prices.map((p) => [p.city + "::" + p.good, Math.max(0, p.local_price)]),
  );
  s.fame = r.famous;
  s.budget = Object.fromEntries(r.cityAccounts.map((a) => [a.city, {
    discretionary_ratio: a.discretionary_ratio,
    affordability: a.affordability,
    discretionary_budget: a.discretionary_budget,
    rural_discretionary_budget: a.rural_discretionary_budget,
    urban_discretionary_budget: a.urban_discretionary_budget,
    rural_affordability: a.rural_affordability,
  }]));
}

export function* replay(
  input: Snapshot,
  steps: number,
  scenario: Scenario = "baseline",
) {
  if (!Number.isSafeInteger(steps) || steps < 1) {
    throw Error("Expected a positive integer number of steps");
  }
  const s = prepare(input, scenario);
  const baskets = new Map(s.goods.map((g) => [g.key, g.basket]));
  for (let i = 0; i < steps; i++) {
    const start = performance.now();
    const ledger = resolveGoodsEconomy({
      ...s,
      producers: specializeNeutralProduction(s),
    });
    const elapsedMs = performance.now() - start;
    const coverage = ledger.cityAccounts.map((a) => a.physical_need_coverage);
    if (coverage.some((v) => !Number.isFinite(v))) {
      throw Error("Invalid coverage at turn " + s.turn);
    }
    const blocks = new Map<string, number>();
    for (const d of ledger.diagnostics) {
      if (d.blocked) blocks.set(d.blocked, (blocks.get(d.blocked) ?? 0) + 1);
    }
    const needs = ["staple_food", "drinking_water"].map((basket) => {
      const byCity = new Map<string, { demand: number; unmet: number }>();
      for (const row of ledger.balances) {
        if (baskets.get(row.good) !== basket) continue;
        const x = byCity.get(row.city) ?? { demand: 0, unmet: 0 };
        x.demand += row.demand;
        x.unmet += row.unmet_demand;
        byCity.set(row.city, x);
      }
      const active = [...byCity.values()].filter((x) => x.demand > 0);
      return {
        basket,
        active: active.length,
        unmet: active.reduce((sum, row) => sum + row.unmet, 0),
        below85: active.filter((x) => x.unmet > 0.15 * x.demand).length,
      };
    });
    const receipts = [...merchantReceipts(ledger.flows, new Map()).values()]
      .flat();
    const resales = receipts.filter((row) => row.partner !== null);
    const summary = {
      merchantTrade: {
        assignments: s.merchants?.length ?? 0,
        domesticPurchases: receipts.length - resales.length,
        resales: resales.length,
        margin: resales.reduce((sum, row) => sum + (row.margin ?? 0), 0),
        expected: resales.reduce((sum, row) => sum + (row.expected ?? 0), 0),
      },
      scenario,
      turn: s.turn,
      elapsedMs: Math.round(elapsedMs),
      cities: s.cities.length,
      edges: s.edges.length,
      flows: ledger.flows.length,
      blocked: ledger.diagnostics.filter((d) => d.blocked).length,
      minCoverage: coverage.length ? Math.min(...coverage) : null,
      below85: coverage.filter((v) => v < 0.85).length,
      balances: ledger.balances.length,
      needs,
      blockers: Object.fromEntries(blocks),
    };
    if (i + 1 < steps) carry(s, ledger);
    yield summary;
  }
}

if (import.meta.main) {
  const [file, count = "1", scenario = "baseline"] = Deno.args;
  if (
    !file ||
    !["legacy", "merchants", "baseline", "no_roads", "no_rivers", "isolated"]
      .includes(scenario)
  ) {
    throw Error(
      "Expected snapshot.json [steps] [baseline|legacy|merchants|no_roads|no_rivers|isolated]",
    );
  }
  const data = JSON.parse(await Deno.readTextFile(file));
  for (
    const summary of replay(
      data.snapshot ?? data,
      Number(count),
      scenario as Scenario,
    )
  ) console.log(JSON.stringify(summary));
}
