import { useCallback, useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import FieldBattlePanel from "@/components/map/FieldBattlePanel";
import { buildUnits } from "../../supabase/functions/_shared/fieldBattle";

const mocks = vi.hoisted(() => ({ battle: null as any, dispatch: vi.fn() }));
vi.mock("@/lib/commands", () => ({ dispatchCommand: mocks.dispatch }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => {
  const q: any = {};
  for (const method of ["select", "eq", "neq", "or", "limit", "order"]) q[method] = () => q;
  q.then = (resolve: any) => Promise.resolve({ data: mocks.battle ? [mocks.battle] : [], error: null }).then(resolve);
  return q;
} } }));
const army = { id: "own", name: "Vlastní armáda", player_name: "Player", soldiers: 40, grid_x: 0, grid_y: 0, hex_q: 0, hex_r: 0 };
const enemy = { ...army, id: "enemy", player_name: "David", grid_x: 1 };
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("preserves battlefield and selected unit when mobile controls collapse and reopen", async () => {
  const units = buildUnits("attacker", "own", 40, [{ unit_type: "MILITIA", manpower: 40 }], 56).map(u => ({ ...u, x: 1, y: 1 }));
  mocks.battle = { id: "battle", battlefield: [{ x: 0, y: 0 }, { x: 1, y: 0 }], status: "fighting", attacker_stack_id: "own", defender_stack_id: "enemy", attacker_player: "Player", defender_player: "David", units, orders: [], ready: {}, round: 1, last_report: null, started_turn: 23 };
  const view = vi.fn(), picking = vi.fn();
  function MobileControls() {
    const [hidden, setHidden] = useState(false);
    const collapse = useCallback(() => setHidden(true), []);
    return <><button onClick={() => setHidden(false)}>Otevřít ovládání</button><div hidden={hidden}>
      <FieldBattlePanel sessionId="s" currentTurn={23} playerName="Player" army={army} armies={[army, enemy]} picked={[]} picking={false}
        onPicking={picking} onBattlefield={view} onMapInteraction={collapse} />
    </div></>;
  }
  render(<MobileControls />);
  const check = await screen.findByRole("checkbox", { name: /Milice 1/ });
  fireEvent.click(check);
  await waitFor(() => expect(check).not.toBeVisible());
  expect(view.mock.calls.at(-1)?.[0]).toMatchObject({ id: "battle", selectedKeys: ["own:0"] });
  fireEvent.click(screen.getByRole("button", { name: "Otevřít ovládání" }));
  await waitFor(() => expect(check).toBeVisible());
  expect(check).toBeChecked();
  expect(mocks.dispatch).not.toHaveBeenCalled();
});
