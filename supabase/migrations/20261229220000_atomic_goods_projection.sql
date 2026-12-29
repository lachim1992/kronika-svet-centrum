-- Persist the projection and its report view in one transaction. The original
-- routine still owns turn validation, advisory lock and ledger publication.
create or replace function public.publish_goods_projection(p_session uuid,p_turn integer,p_payload jsonb)
returns void language plpgsql security invoker set search_path = public, pg_temp as $$
declare reports jsonb := p_payload #> '{result,management}';
begin
  if jsonb_typeof(reports) is distinct from 'object' then
    raise exception 'Missing management projection';
  end if;
  perform public.replace_goods_economy_projection(p_session,p_turn,p_payload);
  delete from public.economy_management_reports where session_id=p_session and turn_number=p_turn;
  insert into public.economy_management_reports(session_id,turn_number,player_name,report)
    select p_session,p_turn,key,value from jsonb_each(reports);
end;
$$;
revoke all on function public.publish_goods_projection(uuid,integer,jsonb) from public, anon, authenticated;
grant execute on function public.publish_goods_projection(uuid,integer,jsonb) to service_role;
