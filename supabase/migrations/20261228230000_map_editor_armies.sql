-- Map editor: add objects for ANY owner of the session (human seat, AI faction, neutral city owner)
-- and place armies on an exact micro square, inside the same atomic, idempotent, audited batch.
CREATE OR REPLACE FUNCTION public.editor_owner_exists(p_session uuid, p_owner text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.game_players WHERE session_id = p_session AND player_name = p_owner)
      OR EXISTS (SELECT 1 FROM public.ai_factions WHERE session_id = p_session AND faction_name = p_owner)
      OR EXISTS (SELECT 1 FROM public.cities WHERE session_id = p_session AND owner_player = p_owner)
$$;
REVOKE ALL ON FUNCTION public.editor_owner_exists(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.editor_owner_exists(uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.apply_editor_batch(p_session uuid, p_user uuid, p_request uuid, p_expected_turn integer, p_plan jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s record; prev jsonb; r jsonb; seg jsonb; b jsonb; p public.tile_parcels;
  v_now jsonb; v_count integer;
  v_id uuid; v_proj uuid; v_used integer; v_existing integer; v_parcels integer := 0;
  v_buildings jsonb := '[]'::jsonb; v_roads jsonb := '[]'::jsonb; v_armies jsonb := '[]'::jsonb; v_men integer; v_result jsonb;
BEGIN
  IF NOT public.has_role(p_user, 'admin') THEN RAISE EXCEPTION 'EDITOR_ERROR: Editor je jen pro administrátory.'; END IF;
  -- Same row the turn resolver updates: an editor save and a turn can never interleave.
  SELECT id, current_turn, resolving_turn INTO s FROM public.game_sessions WHERE id = p_session FOR UPDATE;
  IF s.id IS NULL THEN RAISE EXCEPTION 'EDITOR_ERROR: Hra neexistuje.'; END IF;
  SELECT result INTO prev FROM public.editor_batches WHERE session_id = p_session AND request_id = p_request;
  IF prev IS NOT NULL THEN RETURN prev || jsonb_build_object('idempotent', true); END IF;
  IF s.resolving_turn IS NOT NULL THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Právě se zpracovává tah.'; END IF;
  IF s.current_turn IS DISTINCT FROM p_expected_turn THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Hra mezitím postoupila do tahu %.', s.current_turn; END IF;

  -- Rare authoring saves take short table locks: even inserts on a previously empty slot cannot
  -- slip between our revalidation and write. No table privileges are granted to the caller.
  LOCK TABLE public.tile_parcels, public.tile_parcel_contents, public.city_buildings, public.cities,
    public.building_templates, public.province_hexes, public.road_segments, public.game_players, public.ai_factions, public.military_stacks IN SHARE ROW EXCLUSIVE MODE;
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'guards'->'parcels', '[]'::jsonb)) LOOP
    SELECT to_jsonb(tp) INTO v_now FROM public.tile_parcels tp WHERE id = (r->>'id')::uuid AND session_id = p_session;
    IF v_now IS NULL OR NOT (v_now @> r) THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Parcela se od ověření změnila.'; END IF;
  END LOOP;
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'guards'->'cities', '[]'::jsonb)) LOOP
    SELECT to_jsonb(c) INTO v_now FROM public.cities c WHERE id = (r->>'id')::uuid AND session_id = p_session;
    IF v_now IS NULL OR NOT (v_now @> r) THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Město se od ověření změnilo.'; END IF;
    SELECT count(*) INTO v_count FROM public.city_buildings WHERE city_id = (r->>'id')::uuid;
    IF v_count <> (SELECT count(*) FROM jsonb_array_elements(COALESCE(p_plan->'guards'->'buildings', '[]'::jsonb)) x WHERE x->>'city_id' = r->>'id') THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Ve městě od ověření přibyla nebo ubyla stavba.'; END IF;
  END LOOP;
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'guards'->'templates', '[]'::jsonb)) LOOP
    SELECT to_jsonb(t) INTO v_now FROM public.building_templates t WHERE id = (r->>'id')::uuid;
    IF v_now IS NULL OR NOT (v_now @> r) THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Šablona se od ověření změnila.'; END IF;
  END LOOP;
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'guards'->'buildings', '[]'::jsonb)) LOOP
    SELECT to_jsonb(cb) INTO v_now FROM public.city_buildings cb WHERE id = (r->>'id')::uuid AND session_id = p_session;
    IF v_now IS NULL OR NOT (v_now @> r) THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Stavba se od ověření změnila.'; END IF;
  END LOOP;
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'guards'->'tiles', '[]'::jsonb)) LOOP
    SELECT to_jsonb(h) INTO v_now FROM public.province_hexes h WHERE session_id = p_session AND grid_x = (r->>'grid_x')::int AND grid_y = (r->>'grid_y')::int;
    IF v_now IS NULL OR NOT (v_now @> r) THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Pole se od ověření změnilo.'; END IF;
  END LOOP;
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'guards'->'roads', '[]'::jsonb)) LOOP
    SELECT to_jsonb(rs) INTO v_now FROM public.road_segments rs WHERE id = (r->>'id')::uuid AND session_id = p_session;
    IF v_now IS NULL OR NOT (v_now @> r) THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Cesta se od ověření změnila.'; END IF;
  END LOOP;
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'guards'->'slots', '[]'::jsonb)) LOOP
    SELECT COALESCE(sum(slots_used), 0) INTO v_used FROM public.tile_parcel_contents WHERE parcel_id = (r->>0)::uuid;
    IF v_used IS DISTINCT FROM (r->>1)::integer THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Obsazení parcely se od ověření změnilo.'; END IF;
  END LOOP;
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'roads', '[]'::jsonb)) LOOP
    IF NOT public.editor_owner_exists(p_session, r->>'owner_player') THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Vlastník cesty už není členem hry.'; END IF;
  END LOOP;
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'guards'->'armies', '[]'::jsonb)) LOOP
    SELECT jsonb_build_object('id', ms.id, 'player_name', ms.player_name, 'soldiers', COALESCE(ms.soldiers, 0),
        'grid_x', COALESCE(ms.grid_x, ms.hex_q), 'grid_y', COALESCE(ms.grid_y, ms.hex_r), 'parcel_index', ms.parcel_index) INTO v_now
      FROM public.military_stacks ms WHERE ms.id = (r->>'id')::uuid AND ms.session_id = p_session AND ms.is_active AND ms.is_deployed;
    IF v_now IS NULL OR NOT (v_now @> (r - 'name')) THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Armáda na poli se od ověření změnila.'; END IF;
  END LOOP;
  -- No side effects of materialization survive a refused batch.
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'seeds', '[]'::jsonb)) LOOP
    IF EXISTS (SELECT 1 FROM public.tile_parcels WHERE session_id = p_session AND grid_x = (r->>'grid_x')::int
      AND grid_y = (r->>'grid_y')::int AND parcel_index = (r->>'parcel_index')::int) THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Políčko bylo od ověření vyměřeno.'; END IF;
    INSERT INTO public.tile_parcels(session_id, grid_x, grid_y, parcel_index, parcel_x, parcel_y, sub_biome, elevation, buildable, build_cost_multiplier, capacity_slots, status)
      VALUES(p_session, (r->>'grid_x')::int, (r->>'grid_y')::int, (r->>'parcel_index')::int, (r->>'parcel_x')::int, (r->>'parcel_y')::int,
        r->>'sub_biome', (r->>'elevation')::int, (r->>'buildable')::boolean, COALESCE((r->>'build_cost_multiplier')::numeric, 1), (r->>'capacity_slots')::int, r->>'status');
  END LOOP;

  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'parcels', '[]'::jsonb)) LOOP
    SELECT * INTO p FROM public.tile_parcels WHERE session_id = p_session AND grid_x = (r->>'grid_x')::int
      AND grid_y = (r->>'grid_y')::int AND parcel_index = (r->>'parcel_index')::int FOR UPDATE;
    IF p.id IS NULL THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Políčko %,%/% není vyměřené.', r->>'grid_x', r->>'grid_y', r->>'parcel_index'; END IF;
    IF p.sub_biome IS DISTINCT FROM (r->>'expected_sub_biome') THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Terén políčka %,%/% se mezitím změnil.', r->>'grid_x', r->>'grid_y', r->>'parcel_index'; END IF;
    SELECT COALESCE(sum(slots_used), 0) INTO v_used FROM public.tile_parcel_contents WHERE parcel_id = p.id;
    IF NOT (r->>'buildable')::boolean AND (p.city_id IS NOT NULL OR v_used > 0 OR p.status IN ('claimed', 'occupied')) THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Políčko %,%/% bylo mezitím zabráno nebo zastavěno.', r->>'grid_x', r->>'grid_y', r->>'parcel_index'; END IF;
    IF v_used > (r->>'capacity_slots')::int THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Na políčku %,%/% stojí víc objektů, než nový terén unese.', r->>'grid_x', r->>'grid_y', r->>'parcel_index'; END IF;
    UPDATE public.tile_parcels SET sub_biome = r->>'sub_biome', elevation = (r->>'elevation')::int,
      buildable = (r->>'buildable')::boolean, build_cost_multiplier = (r->>'build_cost_multiplier')::numeric,
      capacity_slots = (r->>'capacity_slots')::int,
      status = CASE WHEN status IN ('wild', 'blocked') THEN CASE WHEN (r->>'buildable')::boolean THEN 'wild' ELSE 'blocked' END ELSE status END
      WHERE id = p.id;
    v_parcels := v_parcels + 1;
  END LOOP;

  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'buildings', '[]'::jsonb)) LOOP
    b := r->'row';
    SELECT * INTO p FROM public.tile_parcels WHERE session_id = p_session AND grid_x = (r->>'grid_x')::int
      AND grid_y = (r->>'grid_y')::int AND parcel_index = (r->>'parcel_index')::int FOR UPDATE;
    IF p.id IS NULL THEN RAISE EXCEPTION 'EDITOR_CONFLICT: Parcela pro stavbu % neexistuje.', b->>'name'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.cities WHERE id = (r->>'city_id')::uuid AND session_id = p_session) THEN
      RAISE EXCEPTION 'EDITOR_ERROR: Město stavby % v této hře neexistuje.', b->>'name'; END IF;
    IF p.city_id IS DISTINCT FROM (r->>'city_id')::uuid OR p.claim_kind IS NOT DISTINCT FROM 'worked'
       OR p.status NOT IN ('claimed', 'occupied') OR NOT p.buildable THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Parcela pro stavbu % už není volná městská parcela.', b->>'name'; END IF;
    INSERT INTO public.city_buildings (session_id, city_id, template_id, name, description, category,
        cost_wealth, cost_wood, cost_stone, cost_iron, build_duration, build_started_turn, effects, flavor_text,
        image_prompt, is_ai_generated, is_arena, building_tags, status, completed_turn, current_level, max_level, level_data, parcel_id)
      VALUES (p_session, (r->>'city_id')::uuid, (b->>'template_id')::uuid, b->>'name', COALESCE(b->>'description', ''),
        COALESCE(b->>'category', 'economic'), 0, 0, 0, 0, 1, s.current_turn, COALESCE(b->'effects', '{}'::jsonb), b->>'flavor_text',
        b->>'image_prompt', false, COALESCE((b->>'is_arena')::boolean, false),
        CASE WHEN jsonb_typeof(b->'building_tags') = 'array' THEN ARRAY(SELECT jsonb_array_elements_text(b->'building_tags')) ELSE '{}'::text[] END,
        'completed', s.current_turn, 1, COALESCE((b->>'max_level')::int, 3), COALESCE(b->'level_data', '[]'::jsonb), p.id)
      RETURNING id INTO v_id;
    UPDATE public.tile_parcels SET status = 'occupied', land_use = r->>'land_use', building_id = v_id WHERE id = p.id;
    -- The capacity trigger on tile_parcel_contents refuses a slot that is already taken.
    INSERT INTO public.tile_parcel_contents (session_id, parcel_id, entity_type, entity_id, slots_used)
      VALUES (p_session, p.id, 'building', v_id, 1);
    v_buildings := v_buildings || jsonb_build_object('tempId', r->>'temp_id', 'id', v_id);
  END LOOP;

  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'roads', '[]'::jsonb)) LOOP
    INSERT INTO public.road_projects (session_id, owner_player, level, path_cells, sub_path_cells, status, progress,
        total_work, work_done, cost_gold, cost_production, bridge_count, started_turn, completed_turn, last_progress_turn)
      VALUES (p_session, r->>'owner_player', (r->>'level')::int, r->'path_cells', r->'sub_path_cells', 'completed', 100,
        1, 1, 0, 0, COALESCE((r->>'bridge_count')::int, 0), s.current_turn, s.current_turn, s.current_turn)
      RETURNING id INTO v_proj;
    FOR seg IN SELECT * FROM jsonb_array_elements(COALESCE(r->'segments', '[]'::jsonb)) LOOP
      SELECT level INTO v_existing FROM public.road_segments WHERE session_id = p_session
        AND from_x = (seg->>'from_x')::int AND from_y = (seg->>'from_y')::int
        AND to_x = (seg->>'to_x')::int AND to_y = (seg->>'to_y')::int FOR UPDATE;
      IF FOUND AND v_existing >= (seg->>'level')::int THEN
        RAISE EXCEPTION 'EDITOR_CONFLICT: Mezi poli %,% a %,% mezitím vznikla cesta.', seg->>'from_x', seg->>'from_y', seg->>'to_x', seg->>'to_y'; END IF;
      INSERT INTO public.road_segments (session_id, project_id, owner_player, from_x, from_y, to_x, to_y, level, status, progress,
          capacity, speed, friction, maintenance, bridge_count, path_cells, sub_path_cells, utilization)
        VALUES (p_session, v_proj, r->>'owner_player', (seg->>'from_x')::int, (seg->>'from_y')::int, (seg->>'to_x')::int, (seg->>'to_y')::int,
          (seg->>'level')::int, 'completed', 100, (seg->>'capacity')::numeric, (seg->>'speed')::numeric, (seg->>'friction')::numeric,
          (seg->>'maintenance')::numeric, COALESCE((seg->>'bridge_count')::int, 0), seg->'path_cells', seg->'sub_path_cells', 0)
        ON CONFLICT (session_id, from_x, from_y, to_x, to_y) DO UPDATE SET project_id = EXCLUDED.project_id,
          owner_player = EXCLUDED.owner_player, level = EXCLUDED.level, status = EXCLUDED.status, progress = EXCLUDED.progress,
          capacity = EXCLUDED.capacity, speed = EXCLUDED.speed, friction = EXCLUDED.friction, maintenance = EXCLUDED.maintenance,
          bridge_count = EXCLUDED.bridge_count, path_cells = EXCLUDED.path_cells, sub_path_cells = EXCLUDED.sub_path_cells;
    END LOOP;
    v_roads := v_roads || jsonb_build_object('tempId', r->>'temp_id', 'id', v_proj);
  END LOOP;

  -- Armies: every rule the preview applied is repeated here under the lock, including men already
  -- on the large square (36 micro squares x 200 men) and armies placed earlier in this same batch.
  FOR r IN SELECT * FROM jsonb_array_elements(COALESCE(p_plan->'armies', '[]'::jsonb)) LOOP
    IF NOT public.editor_owner_exists(p_session, r->>'owner_player') THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Vlastník armády % už ve hře není.', r->>'name'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.province_hexes WHERE session_id = p_session AND grid_x = (r->>'grid_x')::int AND grid_y = (r->>'grid_y')::int
        AND is_passable IS DISTINCT FROM false AND biome_family IS DISTINCT FROM 'sea') THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Pole pro armádu % není průchodná pevnina.', r->>'name'; END IF;
    IF (r->>'soldiers')::int <= 0 OR (r->>'soldiers')::int IS DISTINCT FROM
        (SELECT COALESCE(sum((c->>'manpower')::int), 0)::int FROM jsonb_array_elements(COALESCE(r->'composition', '[]'::jsonb)) c)
        OR EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(r->'composition', '[]'::jsonb)) c WHERE (c->>'manpower')::int <= 0) THEN
      RAISE EXCEPTION 'EDITOR_ERROR: Součet složení armády % neodpovídá počtu mužů.', r->>'name'; END IF;
    IF EXISTS (SELECT 1 FROM public.military_stacks ms WHERE ms.session_id = p_session AND ms.is_active AND ms.is_deployed
        AND COALESCE(ms.grid_x, ms.hex_q) = (r->>'grid_x')::int AND COALESCE(ms.grid_y, ms.hex_r) = (r->>'grid_y')::int
        AND (ms.player_name <> r->>'owner_player' OR ms.parcel_index = (r->>'parcel_index')::int)) THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Na poli %,% už stojí jiná armáda.', r->>'grid_x', r->>'grid_y'; END IF;
    SELECT COALESCE(sum(ms.soldiers), 0) INTO v_men FROM public.military_stacks ms WHERE ms.session_id = p_session AND ms.is_active AND ms.is_deployed
      AND COALESCE(ms.grid_x, ms.hex_q) = (r->>'grid_x')::int AND COALESCE(ms.grid_y, ms.hex_r) = (r->>'grid_y')::int;
    IF v_men + (r->>'soldiers')::int > 7200 THEN
      RAISE EXCEPTION 'EDITOR_CONFLICT: Pole %,% unese nejvýš 7200 mužů; už jich tam je %.', r->>'grid_x', r->>'grid_y', v_men; END IF;
    INSERT INTO public.military_stacks (session_id, player_name, owner_player, name, formation_type, morale, soldiers, unit_count, power,
        assignment, is_active, is_deployed, grid_x, grid_y, hex_q, hex_r, parcel_index)
      VALUES (p_session, r->>'owner_player', r->>'owner_player', r->>'name', r->>'formation_type', (r->>'morale')::int, (r->>'soldiers')::int,
        (r->>'soldiers')::int, (r->>'power')::int, 'idle', true, true, (r->>'grid_x')::int, (r->>'grid_y')::int,
        (r->>'grid_x')::int, (r->>'grid_y')::int, (r->>'parcel_index')::int)
      RETURNING id INTO v_id;
    INSERT INTO public.military_stack_composition (stack_id, unit_type, manpower)
      SELECT v_id, c->>'unit_type', (c->>'manpower')::int FROM jsonb_array_elements(r->'composition') c;
    INSERT INTO public.military_capacity (session_id, player_name, army_name, army_type, iron_cost, migrated)
      VALUES (p_session, r->>'owner_player', r->>'name', r->>'army_type', ceil((r->>'soldiers')::numeric / 200)::int, true);
    v_armies := v_armies || jsonb_build_object('tempId', r->>'temp_id', 'id', v_id);
  END LOOP;

  v_result := jsonb_build_object('ok', true, 'turn', s.current_turn, 'parcels', v_parcels, 'buildings', v_buildings, 'roads', v_roads, 'armies', v_armies);
  INSERT INTO public.editor_batches (session_id, request_id, user_id, turn_number, plan, result)
    VALUES (p_session, p_request, p_user, s.current_turn, p_plan, v_result);
  INSERT INTO public.admin_audit_log (session_id, user_id, table_name, action, payload, ok, rows_affected)
    VALUES (p_session, p_user, 'editor_batch', 'apply', jsonb_build_object('requestId', p_request, 'plan', p_plan, 'result', v_result), true,
      v_parcels + jsonb_array_length(v_buildings) + jsonb_array_length(v_roads) + jsonb_array_length(v_armies));
  RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.apply_editor_batch(uuid, uuid, uuid, integer, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_editor_batch(uuid, uuid, uuid, integer, jsonb) TO service_role;
