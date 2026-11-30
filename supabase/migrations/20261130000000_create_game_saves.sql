create table public.game_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  game_state jsonb not null,
  schema_version smallint not null default 1 check (schema_version >= 1),
  updated_at timestamptz not null default now()
);

alter table public.game_saves enable row level security;

create policy "players can read their own save"
  on public.game_saves for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "players can create their own save"
  on public.game_saves for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "players can update their own save"
  on public.game_saves for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.set_game_saves_updated_at()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger game_saves_updated_at
before update on public.game_saves
for each row execute function public.set_game_saves_updated_at();
