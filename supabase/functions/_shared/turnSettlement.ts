import { isGoodsCity } from './manpower.ts';

export const isPolisTier = (tier: unknown) => ['polis', 'metropolis'].includes(String(tier ?? '').toLowerCase());
const numeric = (x: unknown) => x != null && Number.isFinite(Number(x));
/** Validate reads BEFORE buffering any fiscal effects. Empty prior history is legitimate. */
export function requireTurnAccounts(current: any, previous: any, cities: any[]) {
  if (current.error) throw current.error;
  if (previous.error) throw previous.error;
  const eligible = cities.filter(isGoodsCity);
  const cur = current.data?.cityAccounts ?? current.data?.result?.cityAccounts;
  const prev = previous.data?.cityAccounts ?? previous.data?.committed_result?.cityAccounts;
  if (eligible.length && !Array.isArray(cur)) throw new Error('Missing or malformed current city accounts');
  if (current.data && cur != null && !Array.isArray(cur)) throw new Error('Malformed current city accounts');
  if (previous.data && !Array.isArray(prev)) throw new Error('Malformed prior city accounts');
  const accounts = new Map<string, any>();
  for (const account of cur ?? []) {
    if (!account || typeof account.city !== 'string' || accounts.has(account.city)) throw new Error('Malformed/duplicate city account');
    accounts.set(account.city, account);
  }
  for (const city of eligible) {
    const account = accounts.get(city.id);
    if (!account || !numeric(account.producer_payroll) || !numeric(account.goods_value_added)) {
      throw new Error(`Missing or malformed payroll account for city ${city.id}`);
    }
  }
  return { accounts, previous: new Map<string, any>((prev ?? []).map((a: any) => [a.city, a])), eligible };
}

/** One coherent, eligible committed settlement per city. Never splice older rural/ownership fields. */
export function priorCitySettlements(realms: any[], cities: { id: string; owner: string }[], turn: number) {
  const owners = new Map(cities.map(c => [c.id, c.owner]));
  const candidates = new Map<string, { turn: number; owner: string; key: string; account: any }[]>();
  for (const realm of realms) {
    const settlement = realm?.computed_modifiers?.wage_settlement;
    if (!settlement || !Array.isArray(settlement.cities)) continue;
    // Old settlements without a turn use their canonical fiscal marker; future/in-progress never qualify.
    const committedTurn = Number(settlement.turn ?? realm.last_processed_turn);
    if (!Number.isFinite(committedTurn) || committedTurn >= turn || committedTurn < 0) continue;
    if (realm.last_processed_turn != null && Number(realm.last_processed_turn) < committedTurn) continue;
    for (const account of settlement.cities) {
      if (!owners.has(account?.city)) continue;
      const key = `${realm.id ?? ''}:${realm.player_name ?? ''}:${JSON.stringify(Object.keys(account).sort().map(k => [k, account[k]]))}`;
      const list = candidates.get(account.city) ?? [];
      list.push({ turn: committedTurn, owner: realm.player_name, key, account });
      candidates.set(account.city, list);
    }
  }
  const selected = new Map<string, any>();
  for (const [city, list] of candidates) {
    list.sort((a, b) => b.turn - a.turn || Number(b.owner === owners.get(city)) - Number(a.owner === owners.get(city)) || a.key.localeCompare(b.key));
    selected.set(city, list[0].account);
  }
  return selected;
}