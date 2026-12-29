import { applyPopulationLoss, normalizePopulationClasses, POPULATION_FLOOR, type PopulationSnapshot } from './demographics.ts';
import { needStabilityDrift } from './demandModel.ts';

export const clampCityValue = (value: number) => Math.max(0, Math.min(100, value));
/** Fiscal order: bonus (existing threshold/rounding), food, then optional needs/water. */
export function stabilityAfterBonus(current: number, delta: number) {
  if (Math.abs(delta) <= 0.05) return current;
  const next = clampCityValue(current + delta);
  return Math.round(next) !== Math.round(current) ? Math.round(next) : current;
}
export const stabilityAfterFood = (current: number, loss: number) => Math.max(0, current - loss);
export function stabilityAfterNeeds(current: number, rows: Parameters<typeof needStabilityDrift>[0], waterLoss: number) {
  const needs = needStabilityDrift(rows, current);
  const drift = needs.drift - waterLoss;
  return { ...needs, drift, stability: clampCityValue(current + drift) };
}

/** Keep the complete post-migration classes, including rural arrivals as peasants. */
export function populationAfterMigration(city: Partial<PopulationSnapshot>, afterGrowth: number,
  emigration: number, immigration: number, localIn: number): PopulationSnapshot {
  const total = Math.max(POPULATION_FLOOR, afterGrowth - emigration + immigration + localIn);
  const layers = normalizePopulationClasses(total - localIn, city);
  return { ...layers, population_total: layers.population_total + localIn, population_peasants: layers.population_peasants + localIn };
}
export function worldCityChanged(city: any, population: PopulationSnapshot, stability: number,
  legitimacy: number, development: number, migrationIn: number, migrationOut: number) {
  return population.population_total !== city.population_total
    || stability !== Number(city.city_stability ?? 70)
    || legitimacy !== Number(city.legitimacy ?? 50)
    || development !== city.development_level
    || migrationIn !== Number(city.last_migration_in ?? 0)
    || migrationOut !== Number(city.last_migration_out ?? 0);
}
/** World-only loss; never includes fiscal famine/water. The same row feeds projection and ledger. */
export function applyWorldRebellion(population: PopulationSnapshot, requested: number, ledger: any) {
  const loss = applyPopulationLoss(population, requested);
  return { loss, ledger: { ...ledger, population_after: loss.population_total, extraordinary_losses: loss.actualLoss } };
}