import { beforeEach, describe, expect, it, vi } from "vitest";

const { invoke, getSession, refreshSession } = vi.hoisted(() => ({
  invoke: vi.fn(), getSession: vi.fn(), refreshSession: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  functions: { invoke }, auth: { getSession, refreshSession },
} }));
import { invokeCommitTurn, TURN_SIGN_IN_REQUIRED } from "@/lib/invokeCommitTurn";

const options = { body: { sessionId: "s", playerName: "Player", expectedTurn: 5 } };
const session = (token: string) => ({ data: { session: { access_token: token } }, error: null });
const failure = (status: number) => ({ data: null, error: { context: new Response(null, { status }) } });

describe("turn authentication", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getSession.mockResolvedValue(session("current-token"));
    refreshSession.mockResolvedValue(session("renewed-token"));
    invoke.mockResolvedValue({ data: { ok: true }, error: null });
  });
  it("sends the current session explicitly without refreshing a successful call", async () => {
    await invokeCommitTurn(options);
    expect(invoke).toHaveBeenCalledWith("commit-turn", { ...options, headers: { Authorization: "Bearer current-token" } });
    expect(refreshSession).not.toHaveBeenCalled();
  });
  it("renews once after 401 and preserves the exact turn and body", async () => {
    invoke.mockResolvedValueOnce(failure(401));
    await expect(invokeCommitTurn(options)).resolves.toEqual({ data: { ok: true }, error: null });
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledTimes(2);
    expect(invoke).toHaveBeenLastCalledWith("commit-turn", { ...options, headers: { Authorization: "Bearer renewed-token" } });
  });
  it.each([403, 409, 500, 504])("never retries status %s", async status => {
    const result = failure(status);
    invoke.mockResolvedValue(result);
    expect(await invokeCommitTurn(options)).toBe(result);
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(refreshSession).not.toHaveBeenCalled();
  });
  it("never retries a network failure", async () => {
    const result = { data: null, error: new Error("Failed to send") };
    invoke.mockResolvedValue(result);
    expect(await invokeCommitTurn(options)).toBe(result);
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(refreshSession).not.toHaveBeenCalled();
  });
  it("stops after the second 401 with a readable sign-in instruction", async () => {
    invoke.mockResolvedValue(failure(401));
    await expect(invokeCommitTurn(options)).rejects.toThrow(TURN_SIGN_IN_REQUIRED);
    expect(invoke).toHaveBeenCalledTimes(2);
    expect(refreshSession).toHaveBeenCalledTimes(1);
  });
  it("does not call a turn when there is no session", async () => {
    getSession.mockResolvedValue({ data: { session: null }, error: null });
    await expect(invokeCommitTurn(options)).rejects.toThrow(TURN_SIGN_IN_REQUIRED);
    expect(invoke).not.toHaveBeenCalled();
  });
  it("does not retry when refresh fails", async () => {
    invoke.mockResolvedValue(failure(401));
    refreshSession.mockResolvedValue({ data: { session: null }, error: new Error("Expired") });
    await expect(invokeCommitTurn(options)).rejects.toThrow(TURN_SIGN_IN_REQUIRED);
    expect(invoke).toHaveBeenCalledTimes(1);
  });
  it("does not retry an aborted turn request", async () => {
    const controller = new AbortController();
    invoke.mockImplementation(async () => { controller.abort(); return failure(401); });
    await invokeCommitTurn({ ...options, signal: controller.signal });
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(refreshSession).not.toHaveBeenCalled();
  });
});