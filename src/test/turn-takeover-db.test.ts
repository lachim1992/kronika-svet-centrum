/** Stale turn takeover in an in-memory PostgreSQL (PGlite), never the hosted database.
 * Loads the exact migration: a worker killed by the platform must not lock a turn forever,
 * while a live worker and a turn interrupted before its physical checkpoint stay protected. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const S = "11111111-1111-4111-8111-111111111111", OLD = "22222222-2222-4222-8222-222222222222";
let db: PGlite;
const begin = async (turn = 3) => (await db.query<{ t: string | null }>("select begin_turn_resolution($1,$2) t", [S, turn])).rows[0].t;
const guard = async () => (await db.query<any>("select status, execution_token, resumable from turn_execution_guards")).rows[0];
const running = (age: string) => db.exec(`insert into turn_execution_guards(session_id,turn_number,status,execution_token,resumable,started_at) values('${S}',3,'running','${OLD}',true,now()-interval '${age}')`);
const phase = (name: string, age: string) => db.exec(`insert into turn_phase_journal values('${S}',3,'${name}','{}',now()-interval '${age}')`);

describe("stale turn takeover (isolated PostgreSQL)", () => {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE TABLE game_sessions(id uuid primary key, current_turn int, resolving_turn int);
      CREATE TABLE economy_recompute_locks(session_id uuid, locked_at timestamptz);
      CREATE TABLE turn_execution_guards(session_id uuid primary key, turn_number int, status text, started_at timestamptz default now(),
        finished_at timestamptz, error text, report jsonb default '{}', execution_token uuid, resumable boolean default false);
      CREATE TABLE turn_phase_journal(session_id uuid, turn_number int, phase text, result jsonb, completed_at timestamptz default now(), primary key(session_id,turn_number,phase));`);
    await db.exec(readFileSync("supabase/migrations/20261228220000_stale_turn_takeover.sql", "utf8"));
  }, 30000);
  beforeEach(async () => { await db.exec(`TRUNCATE turn_phase_journal,turn_execution_guards,economy_recompute_locks,game_sessions; INSERT INTO game_sessions VALUES('${S}',3,4);`); });
  afterAll(async () => { await db?.close(); });

  it("a worker that may still be alive keeps the turn", async () => {
    await running("3 minutes"); await phase("physical", "3 minutes");
    expect(await begin()).toBeNull();
    expect((await guard()).execution_token).toBe(OLD);
  });
  it("a dead worker past its physical checkpoint is taken over with a NEW token", async () => {
    await running("20 minutes"); await phase("physical", "19 minutes"); await phase("goods", "18 minutes");
    const token = await begin();
    expect(token).toMatch(/^[0-9a-f-]{36}$/); expect(token).not.toBe(OLD);
    expect(await guard()).toMatchObject({ status: "running", execution_token: token, resumable: true });
    // Journaled phases are kept, so the new worker continues instead of replaying them.
    expect((await db.query<any>("select count(*)::int n from turn_phase_journal")).rows[0].n).toBe(2);
    // ...and the new worker is itself protected again.
    expect(await begin()).toBeNull();
  });
  it("a recent journaled phase counts as a sign of life", async () => {
    await running("20 minutes"); await phase("physical", "19 minutes"); await phase("goods", "2 minutes");
    expect(await begin()).toBeNull();
  });
  it("a turn interrupted before the physical checkpoint stays fail-closed", async () => {
    await running("20 minutes"); await phase("world", "19 minutes");
    expect(await begin()).toBeNull();
    expect((await guard()).execution_token).toBe(OLD);
  });
  it("never takes over another turn or a non-resumable guard", async () => {
    await running("20 minutes"); await phase("physical", "19 minutes");
    await db.exec("update turn_execution_guards set resumable=false");
    expect(await begin()).toBeNull();
    await db.exec("update turn_execution_guards set resumable=true, turn_number=2");
    expect(await begin()).toBeNull();
  });
  it("a failed resumable turn and a fresh turn still start as before", async () => {
    expect(await begin()).toMatch(/^[0-9a-f-]{36}$/);
    await db.exec("update turn_execution_guards set status='failed'");
    expect(await begin()).toMatch(/^[0-9a-f-]{36}$/);
    await db.exec("update turn_execution_guards set status='completed'");
    expect(await begin()).toBeNull(); // a completed turn never replays
  });
});
