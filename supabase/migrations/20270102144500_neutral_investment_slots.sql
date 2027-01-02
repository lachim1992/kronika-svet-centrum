-- Reserve at most two attempts per closed turn, even across concurrent workers.
create table if not exists public.neutral_investment_slots (
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  closed_turn integer not null check (closed_turn > 0),
  slot smallint not null check (slot in (1,2)),
  kind text not null check (kind in ('building','expansion','village')),
  action_key text not null,
  primary key (session_id, closed_turn, slot),
  unique (session_id, closed_turn, kind, action_key),
  check (kind <> 'expansion' or slot = 2)
);
alter table public.neutral_investment_slots enable row level security;
revoke all on public.neutral_investment_slots from public, anon, authenticated;
grant select, insert on public.neutral_investment_slots to service_role;
