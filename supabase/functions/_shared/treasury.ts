/** Exact treasury reconciliation. Legacy trade delta already includes its tolls. */
export function treasuryBreakdown(i: {
  opening: number; closingBeforeRounding: number; taxRevenue: number; creditedTax: number;
  tradeNet: number; tradeTolls: number; prestigeBonus: number;
  army: number; sport: number; roads: number; insolvencyRelief: number;
}) {
  const closing = Math.round(i.closingBeforeRounding);
  const rounding = closing - i.closingBeforeRounding + i.creditedTax - i.taxRevenue;
  const total = i.taxRevenue + i.tradeNet + i.prestigeBonus
    - i.army - i.sport - i.roads + i.insolvencyRelief + rounding;
  if (Math.abs(total - (closing - i.opening)) > 1e-7) throw new Error('Unreconciled treasury change');
  return {
    treasury_opening: i.opening, treasury_closing: closing,
    fiscal_revenue: i.taxRevenue, total_income: i.taxRevenue + i.tradeNet + i.tradeTolls + i.prestigeBonus,
    legacy_trade_gross: i.tradeNet + i.tradeTolls, legacy_trade_net: i.tradeNet,
    prestige_bonus: i.prestigeBonus, army_upkeep: i.army, sport_funding: i.sport,
    route_upkeep: i.roads, tolls: i.tradeTolls,
    recurring_expenses: i.army + i.sport + i.roads,
    total_expenses: i.army + i.sport + i.roads + i.tradeTolls,
    insolvency_relief: i.insolvencyRelief, rounding_adjustment: rounding,
    turn_fiscal_delta: closing - i.opening,
  };
}

/** Legacy route values are gross until the single route toll is applied. */
export function legacyRouteSettlement(
  route: { gold_per_turn?: number | null; resource_type?: string | null;
    amount_per_turn?: number | null; return_amount?: number | null },
  sender: boolean, efficiency: number, safety: number, toll: number, food: boolean,
) {
  if (food) return { net: 0, toll: 0 };
  const barter = !!route.resource_type && !!route.amount_per_turn;
  if (!route.gold_per_turn && !barter) return { net: 0, toll: 0 };
  let gross = Math.round((route.gold_per_turn || 0) * efficiency);
  if (barter) {
    const amount = route.amount_per_turn || 0;
    const returned = route.return_amount || 0;
    gross += sender
      ? Math.round(Math.round(returned * efficiency * safety) * 0.5) - Math.round(amount * 0.5)
      : Math.round(amount * efficiency * safety * 0.5) - Math.round(returned * 0.5);
  }
  return { net: gross - toll, toll };
}
