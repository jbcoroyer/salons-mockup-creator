-- Schéma initial salons-mockup-creator
-- Appliquer via Dashboard SQL ou : supabase db push / psql

create extension if not exists "pgcrypto";

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Sans titre',
  data jsonb not null default '{}'::jsonb,
  owner_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects (id) on delete cascade,
  owner_id uuid references auth.users (id) on delete set null,
  name text not null default '',
  mime text,
  width_px int,
  height_px int,
  original_width_px int,
  original_height_px int,
  storage_path text,
  created_at timestamptz not null default now()
);

create index if not exists assets_project_id_idx on public.assets (project_id);
create index if not exists projects_owner_id_idx on public.projects (owner_id);

insert into storage.buckets (id, name, public, file_size_limit)
values ('stand-assets', 'stand-assets', false, 52428800)
on conflict (id) do update set public = excluded.public;
