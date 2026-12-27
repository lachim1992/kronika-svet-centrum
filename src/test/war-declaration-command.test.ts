// @vitest-environment node
import { describe, expect, it } from "vitest";
import { fixture } from "./engine/command-authority-security.test";

describe("server-owned war declaration", () => {
  it("creates one war, one event and one penalty per side, then accepts a retry without mutations", async () => {
    const f = fixture();
    const first = await f.run("DECLARE_WAR", { targetPlayer: "q" });
    expect(first.status).toBe(200);
    expect(first.body.ok).toBe(true);
    expect(f.tables.war_declarations).toHaveLength(1);
    expect(f.tables.game_events).toHaveLength(1);
    expect(f.tables.cities[0].city_stability).toBe(75);
    expect(f.tables.cities[1].city_stability).toBe(92);
    const before = JSON.stringify([f.tables.war_declarations, f.tables.cities, f.tables.game_events]);
    const retry = await f.run("DECLARE_WAR", { targetPlayer: "q" });
    expect(retry.status).toBe(200);
    expect(retry.body).toMatchObject({ ok: true, idempotent: true, sideEffects: { alreadyActive: true } });
    expect(JSON.stringify([f.tables.war_declarations, f.tables.cities, f.tables.game_events])).toBe(before);
  });

  it.each(["active", "peace_offered"])("recognizes reverse-direction %s wars without another penalty", async status => {
    const f = fixture();
    f.tables.war_declarations = [{ id: "war", session_id: "s", declaring_player: "q", target_player: "p", status }];
    const result = await f.run("DECLARE_WAR", { targetPlayer: "q" });
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ ok: true, idempotent: true, sideEffects: { warId: "war", alreadyActive: true } });
    expect(f.tables.war_declarations).toHaveLength(1);
    expect(f.tables.game_events).toHaveLength(0);
    expect(f.tables.cities[0].city_stability).toBe(80);
    expect(f.tables.cities[1].city_stability).toBe(100);
  });

  it("does not confuse an ended or another session's conflict with the requested war", async () => {
    const f = fixture();
    f.tables.war_declarations = [
      { id: "old", session_id: "s", declaring_player: "p", target_player: "q", status: "ended" },
      { id: "other", session_id: "other", declaring_player: "p", target_player: "q", status: "active" },
    ];
    const result = await f.run("DECLARE_WAR", { targetPlayer: "q" });
    expect(result.body.ok).toBe(true);
    expect(result.body.idempotent).toBe(false);
    expect(f.tables.war_declarations).toHaveLength(3);
  });

  it("refuses a war against oneself without any effects", async () => {
    const f = fixture();
    const result = await f.run("DECLARE_WAR", { targetPlayer: "p" });
    expect(result.body.ok).toBe(false);
    expect(f.tables.war_declarations ?? []).toHaveLength(0);
    expect(f.tables.game_events).toHaveLength(0);
  });
});