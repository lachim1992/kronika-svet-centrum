import { supabase } from "@/integrations/supabase/client";

export const TURN_SIGN_IN_REQUIRED = "Přihlášení vypršelo. Přihlas se znovu a potom dokonči rozpracovaný tah.";

type TurnOptions = {
  body: { sessionId: string; playerName: string; expectedTurn?: number; skipNarrative?: boolean };
  signal?: AbortSignal;
};

/** Only a 401 rejected before turn processing may be retried. Never retry a
 * timeout, network failure, 409 or server failure: effects may already exist. */
export async function invokeCommitTurn(options: TurnOptions) {
  const current = await supabase.auth.getSession();
  if (current.error || !current.data.session?.access_token) {
    throw new Error(TURN_SIGN_IN_REQUIRED);
  }
  const invoke = (token: string) => supabase.functions.invoke("commit-turn", {
    ...options, headers: { Authorization: `Bearer ${token}` },
  });
  const result = await invoke(current.data.session.access_token);
  if ((result.error?.context as Response | undefined)?.status !== 401) return result;
  if (options.signal?.aborted) return result;

  const refreshed = await supabase.auth.refreshSession();
  if (refreshed.error || !refreshed.data.session?.access_token) {
    throw new Error(TURN_SIGN_IN_REQUIRED);
  }
  if (options.signal?.aborted) return result;
  const retry = await invoke(refreshed.data.session.access_token);
  if ((retry.error?.context as Response | undefined)?.status === 401) {
    throw new Error(TURN_SIGN_IN_REQUIRED);
  }
  return retry;
}