-- A commit-turn worker that the platform kills (memory, CPU or wall-clock limit)
-- cannot run its own failure handler, so its guard stayed 'running' forever and
-- the turn could only be unlocked by hand. Completed phases are durable in
-- turn_phase_journal and every later phase is atomic and idempotent, so a NEW
-- worker may take over once the old one is provably dead.
--
-- Takeover is allowed only when ALL hold:
--   * same turn, guard is resumable,
--   * the 'physical' checkpoint is journaled (combat/AI interrupted before it
--     stays fail-closed, exactly as before),
--   * no sign of life (guard start or any journaled phase) for 8 minutes, which
--     exceeds the 400 s hard wall-clock limit of an edge worker.
-- The new execution token invalidates the dead worker: its complete_turn_phase /
-- finish_turn_resolution calls would raise 'Lost turn ownership'.
CREATE OR REPLACE FUNCTION public.begin_turn_resolution(p_session uuid, p_turn integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE g public.game_sessions; guard public.turn_execution_guards; token uuid:=gen_random_uuid();
  last_sign timestamptz;
BEGIN
 SELECT * INTO g FROM game_sessions WHERE id=p_session FOR UPDATE;
 IF g.id IS NULL OR g.current_turn<>p_turn THEN RETURN NULL; END IF;
 IF EXISTS(SELECT 1 FROM economy_recompute_locks WHERE session_id=p_session AND locked_at>now()-interval '5 minutes') THEN RETURN NULL; END IF;
 SELECT * INTO guard FROM turn_execution_guards WHERE session_id=p_session FOR UPDATE;
 IF FOUND THEN
  IF guard.status='running' THEN
   IF guard.turn_number<>p_turn OR NOT guard.resumable THEN RETURN NULL; END IF;
   IF NOT EXISTS(SELECT 1 FROM turn_phase_journal WHERE session_id=p_session AND turn_number=p_turn AND phase='physical') THEN RETURN NULL; END IF;
   SELECT greatest(guard.started_at, max(completed_at)) INTO last_sign
     FROM turn_phase_journal WHERE session_id=p_session AND turn_number=p_turn;
   IF coalesce(last_sign, guard.started_at) > now()-interval '8 minutes' THEN RETURN NULL; END IF;
  ELSIF guard.status='failed' THEN
   IF guard.turn_number<>p_turn OR NOT guard.resumable THEN RETURN NULL; END IF;
  ELSIF guard.turn_number>=p_turn THEN RETURN NULL;
  END IF;
 END IF;
 UPDATE game_sessions SET resolving_turn=p_turn+1 WHERE id=p_session;
 INSERT INTO turn_execution_guards(session_id,turn_number,status,execution_token,report,resumable)
 VALUES(p_session,p_turn,'running',token,'{}',true)
 ON CONFLICT(session_id) DO UPDATE SET turn_number=p_turn,status='running',execution_token=token,
 started_at=now(),finished_at=NULL,error=NULL,resumable=true;
 RETURN token;
END $function$;
