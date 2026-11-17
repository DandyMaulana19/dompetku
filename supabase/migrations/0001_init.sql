-- Dompetku schema. Run once in Supabase Dashboard → SQL Editor.
-- Every table: client-generated uuid, soft delete (deleted_at), LWW by updated_at,
-- server_updated_at set by trigger and used by clients as the pull cursor.

create table if not exists public.wallets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  type text not null check (type in ('cash','bank','ewallet')),
  initial_balance bigint not null default 0,
  color text not null default '#0f766e',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  kind text not null check (kind in ('income','expense')),
  bucket text not null check (bucket in ('needs','wants','savings','income')),
  icon text not null default '📦',
  color text not null default '#94a3b8',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('income','expense','transfer')),
  amount bigint not null check (amount > 0),
  wallet_id uuid not null,
  to_wallet_id uuid,
  category_id uuid,
  date date not null,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now(),
  check (type <> 'transfer' or (to_wallet_id is not null and to_wallet_id <> wallet_id))
);

create table if not exists public.budgets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  amount bigint not null check (amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default now()
);

create index if not exists wallets_sync_idx on public.wallets (user_id, server_updated_at);
create index if not exists categories_sync_idx on public.categories (user_id, server_updated_at);
create index if not exists transactions_sync_idx on public.transactions (user_id, server_updated_at);
create index if not exists budgets_sync_idx on public.budgets (user_id, server_updated_at);

-- Sync trigger: stamp server time, enforce last-write-wins, block user_id changes.
create or replace function public.dompetku_sync_stamp() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if new.user_id <> old.user_id then
      raise exception 'user_id cannot change';
    end if;
    if new.updated_at < old.updated_at then
      return old; -- stale write from an outdated device: keep the newer row
    end if;
  end if;
  -- clock_timestamp() (not now()) so rows written in one long transaction still get increasing cursors
  new.server_updated_at := clock_timestamp();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['wallets','categories','transactions','budgets'] loop
    execute format('drop trigger if exists %1$s_sync_stamp on public.%1$s', t);
    execute format('create trigger %1$s_sync_stamp before insert or update on public.%1$s
                    for each row execute function public.dompetku_sync_stamp()', t);

    -- Row Level Security: each user only ever sees and writes their own rows.
    execute format('alter table public.%s enable row level security', t);
    execute format('drop policy if exists "own rows select" on public.%s', t);
    execute format('drop policy if exists "own rows insert" on public.%s', t);
    execute format('drop policy if exists "own rows update" on public.%s', t);
    execute format('create policy "own rows select" on public.%s for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows insert" on public.%s for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows update" on public.%s for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    -- No delete policy on purpose: deletes are soft (deleted_at) so they sync to other devices.
    -- Explicit grants (works even when "Automatically expose new tables" is disabled).
    -- Signed-in users get table access, but RLS above still limits them to their own rows.
    execute format('revoke all on public.%s from anon', t);
    execute format('grant select, insert, update on public.%s to authenticated', t);
  end loop;
end $$;
