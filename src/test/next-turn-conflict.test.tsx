import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  functions: { invoke },
  auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: "test-session" } }, error: null })) },
} }));
vi.mock("sonner", () => ({ toast: { warning: vi.fn(), info: vi.fn(), error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/realm/TurnExecutionReport", () => ({ saveCommitTurnReport: vi.fn() }));
import { useNextTurn } from "@/hooks/useNextTurn";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TURN_SIGN_IN_REQUIRED } from "@/lib/invokeCommitTurn";

describe("blocked turn handling", () => {
  it("shows the sign-in instruction and releases controls without sending a turn", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    invoke.mockClear();
    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({ data: { session: null }, error: null });
    let hook: ReturnType<typeof useNextTurn> | undefined;
    const onComplete = vi.fn();
    function Probe() {
      hook = useNextTurn({ sessionId: "s", currentTurn: 5, playerName: "p", resolvingTurn: 6, onComplete });
      return null;
    }
    const root = createRoot(document.createElement("div"));
    try {
      await act(async () => root.render(<Probe />));
      await act(async () => { await hook?.resumeTurn(); });
      expect(toast.error).toHaveBeenCalledWith(TURN_SIGN_IN_REQUIRED);
      expect(invoke).not.toHaveBeenCalled();
      expect(hook?.processing).toBe(false);
      expect(hook?.canResume).toBe(true);
      expect(onComplete).toHaveBeenCalledTimes(1);
    } finally {
      await act(async () => root.unmount());
      vi.unstubAllGlobals();
    }
  });
  it("does not call commit-turn for an already resolving session", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    invoke.mockClear();
    let hook: ReturnType<typeof useNextTurn> | undefined;
    function Probe() {
      hook = useNextTurn({ sessionId: "s", currentTurn: 1, playerName: "p", resolvingTurn: 2, onComplete: vi.fn() });
      return null;
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    try {
      await act(async () => root.render(<Probe />));
      await act(async () => { await hook?.processNextTurn(); });
      expect(hook?.turnProblem).not.toBeNull();
      expect(invoke).not.toHaveBeenCalled();
    } finally {
      await act(async () => root.unmount());
      vi.unstubAllGlobals();
    }
  });
  it("keeps an old-server 409 as displayable state and blocks repeated requests", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    invoke.mockReset();
    invoke.mockResolvedValue({ data: null, error: { context: new Response(JSON.stringify({ ok: false, error: "Blocked" }), { status: 409 }) } });
    let hook: ReturnType<typeof useNextTurn> | undefined;
    function Probe() {
      hook = useNextTurn({ sessionId: "s", currentTurn: 1, playerName: "p", onComplete: vi.fn() });
      return null;
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    try {
      await act(async () => root.render(<Probe />));
      await act(async () => { await hook?.processNextTurn(); });
      expect(hook?.turnProblem).toBe("Blocked");
      await act(async () => { await hook?.processNextTurn(); });
      expect(invoke).toHaveBeenCalledTimes(1);
    } finally {
      await act(async () => root.unmount());
      vi.unstubAllGlobals();
    }
  });
  it("resumes an interrupted turn only through the explicit action, once", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    invoke.mockReset();
    invoke.mockResolvedValue({ data: { ok: true, newTurn: 2, results: {} }, error: null });
    let hook: ReturnType<typeof useNextTurn> | undefined;
    let resolving: number | null = 2;
    function Probe() {
      hook = useNextTurn({ sessionId: "s", currentTurn: 1, playerName: "p", resolvingTurn: resolving, onComplete: vi.fn() });
      return null;
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    try {
      await act(async () => root.render(<Probe />));
      expect(hook?.canResume).toBe(true);
      await act(async () => { await hook?.resumeTurn(); });
      expect(invoke).toHaveBeenCalledTimes(1);
      expect(invoke.mock.calls[0][1].body).toEqual({ sessionId: "s", playerName: "p", expectedTurn: 1 });
      resolving = null;
      await act(async () => root.render(<Probe />));
      expect(hook?.canResume).toBe(false);
      await act(async () => { await hook?.resumeTurn(); });
      expect(invoke).toHaveBeenCalledTimes(1);
    } finally {
      await act(async () => root.unmount());
      vi.unstubAllGlobals();
    }
  });
});
