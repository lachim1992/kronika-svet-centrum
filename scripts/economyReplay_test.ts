import { replay } from "./economyReplay.ts";
import type { Snapshot } from "../supabase/functions/_shared/goodsEconomy.ts";

function fixture(): Snapshot {
  return {
    turn: 5,
    cities: [{
      id: "a",
      owner: "p",
      name: "A",
      cell: "0,0",
      population: 800,
      classes: { peasants: 800 },
      soldiers: 0,
      stability: 1,
      irrigation: 0,
      labor: {},
      market: 1,
      storage: 10,
      admin: 0,
      security: 1,
      guild: 0,
      ideology: "open_merchant",
      coastal: false,
    }],
    goods: [{
      key: "raw_grain",
      basket: "staple_food",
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
    }],
    opening: [{ city: "a", good: "raw_grain", qty: 8, quality: 1 }],
    edges: [{
      id: "r",
      from: "0,0",
      to: "1,0",
      mode: "road",
      risk: 0,
      toll: 0,
      border: 0,
      cost: 1,
      capacity: 1,
    }],
    producers: [],
    fame: [],
  };
}
Deno.test("replay carries closing stock, isolates input and resets between scenarios", () => {
  const s = fixture(), before = JSON.stringify(s);
  const [first, second] = [...replay(s, 2)];
  if (
    first.turn !== 5 || second.turn !== 6 || first.needs[0].below85 !== 0 ||
    second.needs[0].below85 !== 1
  ) throw Error("stock not carried");
  const [alt] = [...replay(s, 1, "no_roads")];
  if (
    first.edges !== 1 || alt.edges !== 0 || alt.needs[0].below85 !== 0 ||
    JSON.stringify(s) !== before
  ) throw Error("scenario leaked");
});
Deno.test("replay rejects invalid run length", () => {
  for (const n of [0, -1, 1.5, NaN]) {
    try {
      replay(fixture(), n).next();
    } catch (e) {
      if (e instanceof Error && e.message.includes("positive integer")) {
        continue;
      }
    }
    throw Error("accepted " + n);
  }
});
Deno.test("merchant benchmark never overwrites saved assignments", () => {
  const s = fixture();
  s.merchants = [{
    city: "a",
    partner: "unreachable",
    owner: "p",
    domestic: 25,
  }];
  const before = JSON.stringify(s);
  const [base] = [...replay(s, 1)];
  const [legacy] = [...replay(s, 1, "legacy")];
  const [pilot] = [...replay(s, 1, "merchants")];
  if (
    base.merchantTrade.assignments !== 1 || legacy.merchantTrade.assignments ||
    pilot.merchantTrade.assignments || pilot.merchantTrade.resales ||
    pilot.merchantTrade.margin || JSON.stringify(s) !== before
  ) throw Error("merchant scenario leaked");
});
