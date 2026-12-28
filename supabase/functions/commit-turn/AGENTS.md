# commit-turn

- A turn resolves in STAGES, each in a fresh worker: after a worker journals its own `physical` or `goods` phase it hands the same execution token to an internal service-key invocation (`stageToken`) and only relays the answer — one worker's CPU/memory budget cannot hold a whole turn. A stage boundary is exactly the resume path; never rerun a journaled phase, and never let the handing-off worker touch the guard afterwards.
- `stageToken` is accepted only from the service key and only when it equals the running guard's token for the current turn.
- A worker killed by the platform leaves the guard `running`; `begin_turn_resolution` lets a new call take it over only for the same resumable turn, after the `physical` checkpoint, with no journal activity for 8 minutes (longer than a worker can live). Before `physical` the turn stays fail-closed.
- Callers are authorized with `_shared/sessionAuth.ts` (member/creator/admin JWT or service key); the body's `playerName` is never identity.
