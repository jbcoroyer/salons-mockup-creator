-- RLS restrictive : pas d’accès anon ouvert.
-- Le sync cloud de l’app nécessite auth.users (owner_id = auth.uid()).
-- Sans auth : IndexedDB local uniquement (retirer VITE_SUPABASE_*).

alter table public.projects enable row level security;
alter table public.assets enable row level security;

-- Retire d’éventuelles policies permissives (anon open)
drop policy if exists "anon all projects" on public.projects;
drop policy if exists "anon all assets" on public.assets;
drop policy if exists "Allow anon read projects" on public.projects;
drop policy if exists "Allow anon write projects" on public.projects;
drop policy if exists "Allow anon read assets" on public.assets;
drop policy if exists "Allow anon write assets" on public.assets;

-- projects : propriétaire authentifié uniquement
create policy "projects_select_own"
  on public.projects for select
  to authenticated
  using (owner_id = auth.uid());

create policy "projects_insert_own"
  on public.projects for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "projects_update_own"
  on public.projects for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "projects_delete_own"
  on public.projects for delete
  to authenticated
  using (owner_id = auth.uid());

-- assets
create policy "assets_select_own"
  on public.assets for select
  to authenticated
  using (owner_id = auth.uid());

create policy "assets_insert_own"
  on public.assets for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "assets_update_own"
  on public.assets for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "assets_delete_own"
  on public.assets for delete
  to authenticated
  using (owner_id = auth.uid());

-- Storage stand-assets : chemins {user_id}/… ou lecture via owner
drop policy if exists "anon stand-assets" on storage.objects;
drop policy if exists "Allow anon stand-assets" on storage.objects;

create policy "stand_assets_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'stand-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "stand_assets_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'stand-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "stand_assets_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'stand-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "stand_assets_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'stand-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
