/** Atomic editor integration in an in-memory PostgreSQL (PGlite), NEVER the hosted game database.
 * Loads the exact migration and a minimal copy of the tables it writes (including the real slot
 * capacity trigger). Covers persistence, full rollback, turn/stale guards, role grant and retry.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const S = "11111111-1111-4111-8111-111111111111", U = "22222222-2222-4222-8222-222222222222", C = "33333333-3333-4333-8333-333333333333";
const P = "44444444-4444-4444-8444-444444444444", T = "55555555-5555-4555-8555-555555555555", R = "66666666-6666-4666-8666-666666666666";
const fixture = `
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE TABLE game_sessions(id uuid primary key, current_turn int, resolving_turn int);
CREATE TABLE cities(id uuid primary key, session_id uuid references game_sessions, owner_player text, name text);
CREATE TABLE building_templates(id uuid primary key, name text, is_unique boolean);
CREATE TABLE province_hexes(session_id uuid references game_sessions, grid_x int, grid_y int, biome_family text, is_passable boolean default true);
CREATE TABLE ai_factions(session_id uuid references game_sessions, faction_name text);
CREATE TABLE military_stacks(id uuid primary key default gen_random_uuid(), session_id uuid references game_sessions, player_name text not null, owner_player text,
 name text not null, formation_type text, morale int, soldiers int, unit_count int, power int, assignment text, is_active boolean default true, is_deployed boolean default false,
 grid_x int, grid_y int, hex_q int, hex_r int, parcel_index int check(parcel_index is null or (parcel_index>=0 and parcel_index<36)));
CREATE TABLE military_stack_composition(id uuid primary key default gen_random_uuid(), stack_id uuid not null references military_stacks, unit_type text, manpower int);
CREATE TABLE military_capacity(id uuid primary key default gen_random_uuid(), session_id uuid, player_name text not null, army_name text not null, army_type text, iron_cost int, migrated boolean);
CREATE TABLE game_players(session_id uuid references game_sessions, player_name text);
CREATE TABLE tile_parcels(id uuid primary key default gen_random_uuid(), session_id uuid references game_sessions, grid_x int, grid_y int, parcel_index int,
 parcel_x int, parcel_y int, sub_biome text, elevation int, buildable boolean, build_cost_multiplier numeric, capacity_slots int, status text,
 city_id uuid references cities, owner_player text, claim_kind text, land_use text, building_id uuid, updated_at timestamptz default now(),
 unique(session_id,grid_x,grid_y,parcel_index));
CREATE TABLE city_buildings(id uuid primary key default gen_random_uuid(), session_id uuid references game_sessions, city_id uuid references cities,
 template_id uuid references building_templates, name text, description text, category text, cost_wealth int, cost_wood int, cost_stone int, cost_iron int,
 build_duration int, build_started_turn int, effects jsonb, flavor_text text, image_prompt text, is_ai_generated boolean, is_arena boolean, building_tags text[],
 status text, completed_turn int, current_level int, max_level int, level_data jsonb, parcel_id uuid references tile_parcels);
CREATE TABLE tile_parcel_contents(id uuid primary key default gen_random_uuid(), session_id uuid references game_sessions, parcel_id uuid references tile_parcels,
 entity_type text, entity_id uuid, slots_used int);
CREATE TABLE road_projects(id uuid primary key default gen_random_uuid(), session_id uuid references game_sessions, owner_player text, level int,
 path_cells jsonb, sub_path_cells jsonb, status text, progress int, total_work int, work_done int, cost_gold numeric, cost_production numeric,
 bridge_count int, started_turn int, completed_turn int, last_progress_turn int);
CREATE TABLE road_segments(id uuid primary key default gen_random_uuid(), session_id uuid references game_sessions, project_id uuid references road_projects,
 owner_player text, from_x int, from_y int, to_x int, to_y int, level int, status text, progress int, capacity numeric check(capacity>=0), speed numeric,
 friction numeric, maintenance numeric, bridge_count int, path_cells jsonb, sub_path_cells jsonb, utilization numeric,
 check(abs(from_x-to_x)+abs(from_y-to_y)=1), unique(session_id,from_x,from_y,to_x,to_y));
CREATE TABLE admin_audit_log(id uuid default gen_random_uuid(), session_id uuid, user_id uuid, table_name text, action text, payload jsonb, ok boolean, rows_affected int);
CREATE FUNCTION has_role(u uuid,r text) RETURNS boolean LANGUAGE sql AS $$ SELECT u='${U}'::uuid AND r='admin' $$;
-- Same capacity trigger as the hosted schema (locks the parcel before summing its physical slots).
CREATE FUNCTION validate_tile_parcel_content_capacity() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE v_capacity int; v_session uuid; v_used int;
BEGIN
 SELECT capacity_slots,session_id INTO v_capacity,v_session FROM tile_parcels WHERE id=NEW.parcel_id FOR UPDATE;
 IF v_capacity IS NULL THEN RAISE EXCEPTION 'Parcel not found'; END IF;
 IF v_session<>NEW.session_id THEN RAISE EXCEPTION 'Parcel belongs to another session'; END IF;
 SELECT coalesce(sum(slots_used),0) INTO v_used FROM tile_parcel_contents WHERE parcel_id=NEW.parcel_id AND id IS DISTINCT FROM NEW.id;
 IF v_used+NEW.slots_used>v_capacity THEN RAISE EXCEPTION 'Parcel capacity exceeded'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_tile_parcel_content_capacity BEFORE INSERT OR UPDATE ON tile_parcel_contents FOR EACH ROW EXECUTE FUNCTION validate_tile_parcel_content_capacity();
`;
const building = () => ({ temp_id: T, city_id: C, grid_x: 0, grid_y: 0, parcel_index: 7, land_use: "commercial", row: { template_id: T, name: "Sýpka", category: "economic", effects: { recipe_keys: ["build_granary"] } } });
const paint = () => ({ grid_x: 0, grid_y: 0, parcel_index: 7, expected_sub_biome: "grassland", sub_biome: "clearing", elevation: 30, buildable: true, build_cost_multiplier: 1, capacity_slots: 1 });
const road = () => ({ temp_id: R, owner_player: "Player", level: 1, path_cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
 sub_path_cells: [{ gridX: 0, gridY: 0, parcelX: 5, parcelY: 0 }, { gridX: 1, gridY: 0, parcelX: 0, parcelY: 0 }], bridge_count: 0,
 segments: [{ from_x: 0, from_y: 0, to_x: 1, to_y: 0, level: 1, capacity: 20, speed: 1, friction: .8, maintenance: 0, bridge_count: 0,
 path_cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }], sub_path_cells: [{ gridX: 0, gridY: 0, parcelX: 5, parcelY: 0 }, { gridX: 1, gridY: 0, parcelX: 0, parcelY: 0 }] }] });

let db: PGlite;
const apply = (plan: unknown, turn = 3, user = U) => db.query<{ result: any }>("select apply_editor_batch($1,$2,$3,$4,$5::jsonb) result", [S, user, R, turn, JSON.stringify(plan)]);
const value = async (sql: string) => (await db.query<any>(sql)).rows[0];

describe("editor atomic batch (isolated PostgreSQL)", () => {
  beforeAll(async () => {
    db = new PGlite(); await db.exec(fixture);
    await db.exec(readFileSync("supabase/migrations/20261228190000_map_editor_batches.sql", "utf8"));
    await db.exec(readFileSync("supabase/migrations/20261228210000_map_editor_slot_guard.sql", "utf8"));
    await db.exec(readFileSync("supabase/migrations/20261228230000_map_editor_armies.sql", "utf8"));
  }, 30000);
  beforeEach(async () => {
    await db.exec(`TRUNCATE editor_batches,admin_audit_log,military_capacity,military_stack_composition,military_stacks,ai_factions,tile_parcel_contents,city_buildings,road_segments,road_projects,tile_parcels,game_players,province_hexes,cities,building_templates,game_sessions CASCADE;
      INSERT INTO game_sessions VALUES('${S}',3,NULL); INSERT INTO cities VALUES('${C}','${S}','Player','Lachimovo');
      INSERT INTO building_templates VALUES('${T}','Sýpka',false); INSERT INTO game_players VALUES('${S}','Player');
      INSERT INTO province_hexes VALUES('${S}',0,0,'plains'),('${S}',1,0,'plains'),('${S}',2,0,'sea');
      INSERT INTO tile_parcels(id,session_id,grid_x,grid_y,parcel_index,parcel_x,parcel_y,sub_biome,elevation,buildable,build_cost_multiplier,capacity_slots,status,city_id,owner_player,claim_kind)
       VALUES('${P}','${S}',0,0,7,1,1,'grassland',30,true,1,1,'claimed','${C}','Player','urban');`);
  });
  afterAll(async () => { await db?.close(); });

  it("saves terrain, building, physical road, slot link and audit; a second read sees the same ids", async () => {
    const a = (await apply({ parcels: [paint()], buildings: [building()], roads: [road()] })).rows[0].result;
    expect(a.ok).toBe(true); expect(a.parcels).toBe(1); expect(a.buildings).toHaveLength(1); expect(a.roads).toHaveLength(1);
    const p = await value("select * from tile_parcels"); expect(p.sub_biome).toBe("clearing"); expect(p.building_id).toBe(a.buildings[0].id);
    const b = await value("select * from city_buildings"); expect(b.parcel_id).toBe(P); expect(b.status).toBe("completed");
    expect((await value("select * from tile_parcel_contents")).entity_id).toBe(b.id);
    const rs = await value("select * from road_segments"); expect(rs.status).toBe("completed"); expect(Number(rs.capacity)).toBe(20);
    expect(rs.path_cells).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }]); expect(rs.sub_path_cells).toHaveLength(2);
    expect((await value("select * from admin_audit_log")).rows_affected).toBe(3);
    expect((await value("select current_turn,resolving_turn from game_sessions"))).toEqual({ current_turn: 3, resolving_turn: null });
  });
  it("retrying the same request id creates no second building, road or audit", async () => {
    const plan = { buildings: [building()], roads: [road()] };
    const a = (await apply(plan)).rows[0].result, b = (await apply(plan)).rows[0].result;
    expect(b.idempotent).toBe(true); expect(b.buildings[0].id).toBe(a.buildings[0].id);
    for (const table of ["city_buildings", "road_segments", "admin_audit_log", "editor_batches"]) expect((await value(`select count(*)::int n from ${table}`)).n).toBe(1);
  });
  it("refuses a second building in the same slot and rolls back the first one as well", async () => {
    await expect(apply({ buildings: [building(), { ...building(), temp_id: R }] })).rejects.toThrow(/Parcel capacity exceeded/);
    expect((await value("select count(*)::int n from city_buildings")).n).toBe(0);
    expect((await value("select status,building_id from tile_parcels"))).toEqual({ status: "claimed", building_id: null });
  });
  it("a forced error in the final road write rolls back prior terrain and building changes", async () => {
    const bad = road(); bad.segments[0].capacity = -1;
    await expect(apply({ parcels: [paint()], buildings: [building()], roads: [bad] })).rejects.toThrow(/check constraint/);
    expect((await value("select sub_biome,status,building_id from tile_parcels"))).toEqual({ sub_biome: "grassland", status: "claimed", building_id: null });
    for (const table of ["city_buildings", "tile_parcel_contents", "road_projects", "editor_batches", "admin_audit_log"]) expect((await value(`select count(*)::int n from ${table}`)).n).toBe(0);
  });
  it("refuses an ongoing turn and a changed calendar without writing anything", async () => {
    await db.exec("update game_sessions set resolving_turn=4");
    await expect(apply({ parcels: [paint()] })).rejects.toThrow(/Právě se zpracovává tah/);
    await db.exec("update game_sessions set resolving_turn=NULL,current_turn=4");
    await expect(apply({ parcels: [paint()] })).rejects.toThrow(/mezitím postoupila/);
    expect((await value("select sub_biome from tile_parcels")).sub_biome).toBe("grassland");
  });
  it("refuses a parcel claimed or changed between preview and save under the lock", async () => {
    const guard = await value("select id,sub_biome,status,city_id from tile_parcels");
    await db.exec("update tile_parcels set status='occupied'");
    await expect(apply({ guards: { parcels: [guard] }, parcels: [paint()] })).rejects.toThrow(/Parcela se od ověření změnila/);
    expect((await value("select sub_biome from tile_parcels")).sub_biome).toBe("grassland");
  });
  it("refuses a row of another session and a non-admin identity", async () => {
    await expect(apply({ buildings: [{ ...building(), city_id: R }] })).rejects.toThrow(/Město stavby/);
    await expect(apply({ parcels: [paint()] }, 3, R)).rejects.toThrow(/jen pro administrátory/);
    const grants = await value("select has_function_privilege('authenticated','apply_editor_batch(uuid,uuid,uuid,integer,jsonb)','EXECUTE') client,has_function_privilege('service_role','apply_editor_batch(uuid,uuid,uuid,integer,jsonb)','EXECUTE') server");
    expect(grants).toEqual({ client: false, server: true });
  });
  it("refuses changed slot occupancy even when the parcel has space for another building", async () => {
    await db.exec(`update tile_parcels set capacity_slots=3; insert into tile_parcel_contents(session_id,parcel_id,entity_type,entity_id,slots_used) values('${S}','${P}','node','${T}',1);`);
    await expect(apply({ guards: { slots: [[P, 0]] }, buildings: [building()] })).rejects.toThrow(/Obsazení parcely se od ověření změnilo/);
    expect((await value("select count(*)::int n from city_buildings")).n).toBe(0);
  });
  it("new deterministic parcels are materialized inside the batch and vanish on a later failure", async () => {
    const seed = { grid_x: 1, grid_y: 0, parcel_index: 0, parcel_x: 0, parcel_y: 0, sub_biome: "grassland", elevation: 30, buildable: true, build_cost_multiplier: 1, capacity_slots: 2, status: "wild" };
    const bad = road(); bad.segments[0].capacity = -1;
    await expect(apply({ seeds: [seed], roads: [bad] })).rejects.toThrow(/check constraint/);
    expect((await value("select count(*)::int n from tile_parcels where grid_x=1")).n).toBe(0);
    const a = (await apply({ seeds: [seed], parcels: [{ ...paint(), grid_x: 1, parcel_index: 0 }] })).rows[0].result;
    expect(a.parcels).toBe(1); expect((await value("select sub_biome from tile_parcels where grid_x=1")).sub_biome).toBe("clearing");
  });

  // H — armies and owners other than a human seat
  const army = (extra: Record<string, unknown> = {}) => ({ temp_id: T, owner_player: "Player", name: "Stráž", grid_x: 1, grid_y: 0, parcel_index: 4, formation_type: "ARMY",
    morale: 60, soldiers: 440, power: 500, army_type: "Milice", composition: [{ unit_type: "MILITIA", manpower: 400 }, { unit_type: "ARCHERS", manpower: 40 }], ...extra });
  it("H: saves an army on its exact micro square with a composition that sums to its men", async () => {
    const a = (await apply({ armies: [army()] })).rows[0].result;
    expect(a.armies).toHaveLength(1);
    const st = await value("select * from military_stacks");
    expect(st).toMatchObject({ id: a.armies[0].id, player_name: "Player", owner_player: "Player", soldiers: 440, unit_count: 440, grid_x: 1, grid_y: 0, hex_q: 1, hex_r: 0, parcel_index: 4, is_active: true, is_deployed: true });
    expect((await value("select sum(manpower)::int n, count(*)::int kinds from military_stack_composition"))).toEqual({ n: 440, kinds: 2 });
    expect((await value("select iron_cost from military_capacity")).iron_cost).toBe(3);
    const again = (await apply({ armies: [army()] })).rows[0].result;
    expect(again.idempotent).toBe(true); expect((await value("select count(*)::int n from military_stacks")).n).toBe(1);
  });
  it("H: counts men already on the large square and refuses the camp square of another army", async () => {
    await db.exec(`insert into military_stacks(session_id,player_name,name,soldiers,is_active,is_deployed,grid_x,grid_y,parcel_index) values('${S}','Player','Stará',7000,true,true,1,0,9)`);
    await expect(apply({ armies: [army()] })).rejects.toThrow(/nejvýš 7200 mužů; už jich tam je 7000/);
    await expect(apply({ armies: [army({ soldiers: 100, composition: [{ unit_type: "MILITIA", manpower: 100 }], parcel_index: 9 })] })).rejects.toThrow(/už stojí jiná armáda/);
    // Two armies of one batch share the limit too: 100 + 150 fits beside 7000, 100 + 150 + 100 does not... the third is refused and nothing stays.
    const small = (n: number, index: number) => army({ temp_id: undefined, soldiers: n, composition: [{ unit_type: "MILITIA", manpower: n }], parcel_index: index });
    await expect(apply({ armies: [small(100, 1), small(101, 2)] })).rejects.toThrow(/nejvýš 7200/);
    expect((await value("select count(*)::int n from military_stacks")).n).toBe(1);
  });
  it("H: refuses a foreign army's square, the sea, a wrong sum and an unknown owner — and rolls back the whole batch", async () => {
    await db.exec(`insert into military_stacks(session_id,player_name,name,soldiers,is_active,is_deployed,hex_q,hex_r,parcel_index) values('${S}','Cizinec','Nepřítel',200,true,true,1,0,20)`);
    await expect(apply({ parcels: [paint()], armies: [army()] })).rejects.toThrow(/už stojí jiná armáda/);
    expect((await value("select sub_biome from tile_parcels")).sub_biome).toBe("grassland");
    await expect(apply({ armies: [army({ grid_x: 2 })] })).rejects.toThrow(/není průchodná pevnina/);
    await expect(apply({ armies: [army({ grid_x: 0, soldiers: 500 })] })).rejects.toThrow(/neodpovídá počtu mužů/);
    await expect(apply({ armies: [army({ grid_x: 0, owner_player: "Nikdo" })] })).rejects.toThrow(/už ve hře není/);
    expect((await value("select count(*)::int n from military_stacks")).n).toBe(1);
  });
  it("accepts a neutral city owner and an AI faction for roads and armies, never a stranger", async () => {
    await db.exec(`insert into cities values('${R}','${S}','Neutral:wheat','Zlaté Lány'); insert into ai_factions values('${S}','AI Frakce 1');`);
    const a = (await apply({ roads: [{ ...road(), owner_player: "Neutral:wheat" }], armies: [army({ grid_x: 0, owner_player: "AI Frakce 1" })] })).rows[0].result;
    expect(a.roads).toHaveLength(1); expect(a.armies).toHaveLength(1);
    expect((await value("select owner_player from road_segments")).owner_player).toBe("Neutral:wheat");
    await db.exec("truncate editor_batches");
    await expect(apply({ roads: [{ ...road(), owner_player: "Cizinec" }] })).rejects.toThrow(/Vlastník cesty/);
    const grants = await value("select has_function_privilege('authenticated','editor_owner_exists(uuid,text)','EXECUTE') client");
    expect(grants.client).toBe(false);
  });
  it("refuses an army that moved or changed strength between preview and save", async () => {
    await db.exec(`insert into military_stacks(id,session_id,player_name,name,soldiers,is_active,is_deployed,grid_x,grid_y,parcel_index) values('${P}','${S}','Player','Stará',300,true,true,1,0,9)`);
    const guard = { id: P, name: "Stará", player_name: "Player", soldiers: 300, grid_x: 1, grid_y: 0, parcel_index: 9 };
    await db.exec("update military_stacks set soldiers=900");
    await expect(apply({ guards: { armies: [guard] }, armies: [army()] })).rejects.toThrow(/Armáda na poli se od ověření změnila/);
    expect((await value("select count(*)::int n from military_stacks")).n).toBe(1);
  });
});
