-- PROJECT BETTER by Raian Lee D. Vallejo
-- Optional Supabase Cloud Sync Schema (Postgres + Row-Level Security)
-- Apply this in your Supabase SQL Editor when enabling Web <-> Mobile cloud sync.

create table if not exists public.project_better_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version integer not null default 1,
  payload jsonb not null,
  client_updated_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.project_better_snapshots enable row level security;

create policy "Users can read their own Project Better snapshot"
  on public.project_better_snapshots
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own Project Better snapshot"
  on public.project_better_snapshots
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own Project Better snapshot"
  on public.project_better_snapshots
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own Project Better snapshot"
  on public.project_better_snapshots
  for delete
  using (auth.uid() = user_id);

create or replace function public.set_project_better_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_project_better_snapshots_updated_at on public.project_better_snapshots;
create trigger trg_project_better_snapshots_updated_at
  before update on public.project_better_snapshots
  for each row
  execute function public.set_project_better_updated_at();
