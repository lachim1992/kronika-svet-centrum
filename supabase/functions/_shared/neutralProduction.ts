import type { Producer, Snapshot } from "./goodsEconomy.ts";
import { isFactor, isStaged } from "./inputKinds.ts";
import { ECONOMY as C } from "./economyConfig.ts";

// Shift a fraction of idle recipe shares within ONE neutral workshop producing
// ONE good. Only a physical opening stock can qualify. The solver still checks
// quality, competing uses, staffing and delivery before anything is produced.
export function specializeNeutralProduction(s: Snapshot): Producer[] {
  const base = s.producers.map((p) =>
    p.baseAllocation == null ? p : { ...p, allocation: p.baseAllocation }
  );
  if (!s.merchants?.length) return base;
  const neutral = new Set(
    s.cities.filter((c) => c.owner.startsWith("Neutral:")).map((c) => c.id),
  );
  const stock = new Map<string, number>();
  for (const b of s.opening) {
    const k = b.city + "|" + b.good;
    stock.set(k, (stock.get(k) ?? 0) + Math.max(0, b.qty));
  }
  const groups = new Map<string, Producer[]>();
  for (const p of base) {
    if (
      !neutral.has(p.city) || p.source || p.channel !== "facility" ||
      p.order !== "prefer" ||
      p.allocation <= 0 || p.capacity <= 0 || !p.id.endsWith(":" + p.recipe.key)
    ) continue;
    const k = [
      p.city,
      p.id.slice(0, -p.recipe.key.length - 1),
      p.recipe.good,
      p.capacity,
      p.jobs,
      p.staffing,
      p.logistics,
    ].join("|");
    const group = groups.get(k) ?? [];
    group.push(p);
    groups.set(k, group);
  }
  const changes = new Map<Producer, number>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    group.sort((a, b) => a.id.localeCompare(b.id));
    const supported = group.filter((p) => {
      const hard = p.recipe.inputs.filter((i) =>
        i.qty > 0 && !isFactor(i) && !isStaged(i)
      );
      return hard.length > 0 &&
        hard.every((i) => (stock.get(p.city + "|" + i.good) ?? 0) >= i.qty);
    });
    if (!supported.length || supported.length === group.length) continue;
    const sum = (rows: Producer[]) =>
      rows.reduce((v, p) => v + p.allocation, 0);
    const total = sum(group), active = sum(supported);
    if (total > 1 + C.epsilon || active < C.epsilon) continue;
    for (const p of group) {
      const target = supported.includes(p) ? total * p.allocation / active : 0;
      changes.set(
        p,
        p.allocation + (target - p.allocation) * C.neutralSpecializationShare,
      );
    }
  }
  return base.map((p) =>
    changes.has(p)
      ? { ...p, baseAllocation: p.allocation, allocation: changes.get(p)! }
      : p
  );
}
