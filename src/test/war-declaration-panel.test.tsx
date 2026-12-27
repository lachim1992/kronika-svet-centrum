import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import WarDeclarationPanel from "../components/WarDeclarationPanel";

const mocks = vi.hoisted(() => ({ dispatch: vi.fn(), success: vi.fn(), error: vi.fn(), info: vi.fn(), from: vi.fn() }));
vi.mock("@/lib/commands", () => ({ dispatchCommand: mocks.dispatch }));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error, info: mocks.info } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
// Keep this test on the command boundary rather than Radix pointer geometry.
vi.mock("@/components/ui/select", () => ({
  Select: ({ children, onValueChange }: any) => <div><button onClick={() => onValueChange("q")}>Vybrat q</button>{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => null,
  SelectItem: ({ children }: any) => <div>{children}</div>,
}));

describe("war declaration panel command boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.from.mockImplementation((table: string) => {
      if (table !== "war_declarations") throw new Error("Client must not change city stability");
      return { select: () => ({ eq: () => ({ order: async () => ({ data: [], error: null }) }) }) };
    });
  });

  async function declare() {
    render(<WarDeclarationPanel sessionId="s" currentPlayerName="p" currentTurn={1}
      players={[{ player_name: "p" }, { player_name: "q" }]} cities={[]} onRefetch={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Vyhlásit válku" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Vybrat q" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Vyhlásit válku" }));
    await waitFor(() => expect(mocks.dispatch).toHaveBeenCalledTimes(1));
  }

  it("uses only the server command and never inserts a client war record", async () => {
    mocks.dispatch.mockResolvedValue({ ok: true, events: [] });
    await declare();
    await waitFor(() => expect(mocks.success).toHaveBeenCalledTimes(1));
    expect(mocks.dispatch).toHaveBeenCalledWith(expect.objectContaining({ commandType: "DECLARE_WAR", commandPayload: expect.objectContaining({ targetPlayer: "q" }) }));
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it("does not report success when the command is refused", async () => {
    mocks.dispatch.mockResolvedValue({ ok: false, error: "Platný pakt brání válce" });
    await declare();
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Chyba: Platný pakt brání válce"));
    expect(mocks.success).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});