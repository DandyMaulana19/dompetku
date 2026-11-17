-- Lets a category be turned off (hidden from pickers) without deleting it.
-- Run once in Supabase Dashboard → SQL Editor, after 0001_init.sql.
alter table public.categories add column if not exists hidden boolean not null default false;
