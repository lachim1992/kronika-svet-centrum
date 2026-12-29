-- Assignments are player intent only. No writable ledger or client-owned inventory.
create table public.city_merchant_orders(
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  city_id uuid not null references public.cities(id) on delete cascade,
  partner_id uuid not null references public.cities(id) on delete cascade,
  owner_player text not null,
  domestic_pct integer not null check(domestic_pct between 0 and 100),
  primary key(session_id,city_id,partner_id), check(city_id<>partner_id)
);
alter table public.city_merchant_orders enable row level security;
revoke all on public.city_merchant_orders from public,anon,authenticated;
grant select on public.city_merchant_orders to service_role;

create function public.load_city_merchants(p_session uuid) returns jsonb
language sql stable security definer set search_path=public,pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('owner',o.owner_player,'city',o.city_id,'partner',o.partner_id,'domestic',o.domestic_pct)
    order by o.city_id,o.partner_id),'[]'::jsonb)
  from city_merchant_orders o join cities c on c.id=o.city_id and c.session_id=o.session_id and c.owner_player=o.owner_player
  where o.session_id=p_session;
$$;
revoke all on function public.load_city_merchants(uuid) from public,anon,authenticated;
grant execute on function public.load_city_merchants(uuid) to service_role;

create function public.city_merchant_panel(p_session uuid,p_city uuid,p_turn integer)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare who text; listing jsonb; sales jsonb;
begin
  select c.owner_player into who from cities c join game_sessions s on s.id=c.session_id
    where c.id=p_city and c.session_id=p_session and s.current_turn=p_turn and s.resolving_turn is null;
  if who is null or not coalesce(app_private.is_realm_owner(p_session,who),false) then
    raise exception 'City unavailable or turn in progress';
  end if;
  select result->'merchantDirectory'->p_city::text,
    (select jsonb_agg(jsonb_build_object('partner',f->'destination','good',f->'good','qty',f->'delivered','margin',f->'expected_margin'))
       from jsonb_array_elements(committed_result->'flows') f where f->>'reason'='merchant_resale' and f->>'source'=p_city::text
       and committed_result->'merchantDirectory'->p_city::text->>'owner'=who)
    into listing,sales from economy_turn_ledgers where session_id=p_session and turn_number=p_turn;
  if listing->>'owner' is distinct from who then return null; end if;
  return jsonb_build_object('markets',listing->'markets','sales',coalesce(sales,'[]'::jsonb),
    'orders',coalesce((select jsonb_object_agg(partner_id::text,domestic_pct) from city_merchant_orders
    where session_id=p_session and city_id=p_city and owner_player=who),'{}'::jsonb));
end;
$$;
revoke all on function public.city_merchant_panel(uuid,uuid,integer) from public,anon;
grant execute on function public.city_merchant_panel(uuid,uuid,integer) to authenticated;

create function public.set_city_merchant(p_session uuid,p_city uuid,p_turn integer,p_partner uuid,p_domestic integer)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare panel jsonb; who text;
begin
  perform 1 from game_sessions where id=p_session and current_turn=p_turn and resolving_turn is null for update;
  if not found then raise exception 'Stale or resolving turn'; end if;
  select owner_player into who from cities where id=p_city and session_id=p_session and coalesce(status,'ok')='ok' for update;
  if who is null or who like 'Neutral:%' or not coalesce(app_private.is_realm_owner(p_session,who),false) then
    raise exception 'Not your city';
  end if;
  if p_domestic is null then
    delete from city_merchant_orders where session_id=p_session and city_id=p_city and partner_id=p_partner and owner_player=who;
    return;
  end if;
  panel:=public.city_merchant_panel(p_session,p_city,p_turn);
  if not exists(select 1 from cities where id=p_partner and session_id=p_session and coalesce(status,'ok')='ok')
    or not exists(select 1 from jsonb_array_elements(panel->'markets') m where m->>'id'=p_partner::text and m->>'reason' is null)
    then raise exception 'Market is unavailable'; end if;
  insert into city_merchant_orders values(p_session,p_city,p_partner,who,p_domestic)
    on conflict(session_id,city_id,partner_id) do update set domestic_pct=excluded.domestic_pct,owner_player=excluded.owner_player;
end;
$$;
revoke all on function public.set_city_merchant(uuid,uuid,integer,uuid,integer) from public,anon;
grant execute on function public.set_city_merchant(uuid,uuid,integer,uuid,integer) to authenticated;
