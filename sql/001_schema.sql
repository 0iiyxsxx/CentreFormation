-- ============================================================================
-- CentreFormation Online — PostgreSQL / Supabase migration
-- ============================================================================
-- Run this entire file once in the Supabase SQL Editor (Project → SQL Editor
-- → New query → paste → Run). It is idempotent: safe to re-run.
--
-- What this does:
--   1. Creates ETUDIANT / MODULE / INSCRIPTION (original assignment schema,
--      field names preserved) with PK/FK constraints, checks and indexes.
--   2. Creates a lightweight PROFILES table linked to auth.users for
--      role-based access (admin / editor / viewer).
--   3. Enables Row Level Security everywhere and adds policies so that:
--        - anonymous (not logged in) users can do nothing
--        - any authenticated user can read all data
--        - 'admin' and 'editor' roles can write; 'viewer' is read-only
--   4. Adds SECURITY DEFINER RPC functions for the 5 assignment queries and
--      for the Query Center / SQL Playground, so the browser never sends
--      raw SQL — only named, parameter-checked function calls.
--   5. Seeds the 12 original records from the CentreFormation assignment.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Extensions
-- ----------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Core tables (original assignment structure, names preserved)
-- ----------------------------------------------------------------------------

create table if not exists public.etudiant (
    idetudiant   text primary key,
    nom          text not null check (char_length(trim(nom)) > 0),
    prenom       text not null check (char_length(trim(prenom)) > 0),
    ville        text not null check (char_length(trim(ville)) > 0),
    created_at   timestamptz not null default now(),
    updated_at   timestamptz not null default now()
);
comment on table public.etudiant is 'Students (original Access table: ETUDIANT).';

create table if not exists public.module (
    idmodule     text primary key,
    intitule     text not null check (char_length(trim(intitule)) > 0),
    dureeheures  integer not null check (dureeheures > 0 and dureeheures <= 1000),
    created_at   timestamptz not null default now(),
    updated_at   timestamptz not null default now()
);
comment on table public.module is 'Training modules (original Access table: MODULE).';

create table if not exists public.inscription (
    idinscription    text primary key,
    dateinscription  date not null,
    note             integer not null check (note >= 0 and note <= 20),
    idetudiant       text not null references public.etudiant (idetudiant) on update cascade on delete restrict,
    idmodule         text not null references public.module (idmodule) on update cascade on delete restrict,
    created_at       timestamptz not null default now(),
    updated_at       timestamptz not null default now(),
    unique (idetudiant, idmodule)
);
comment on table public.inscription is 'Registrations linking a student to a module (original Access table: INSCRIPTION).';

-- Indexes on the FK columns (mirrors the indexes mdbtools reported on the
-- original Access file), used by every join in the app.
create index if not exists idx_inscription_idetudiant on public.inscription (idetudiant);
create index if not exists idx_inscription_idmodule    on public.inscription (idmodule);
create index if not exists idx_inscription_date        on public.inscription (dateinscription);
create index if not exists idx_etudiant_ville          on public.etudiant (ville);
create index if not exists idx_module_duree            on public.module (dureeheures);

-- Keep updated_at current on every UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_etudiant_updated_at on public.etudiant;
create trigger trg_etudiant_updated_at before update on public.etudiant
  for each row execute function public.set_updated_at();

drop trigger if exists trg_module_updated_at on public.module;
create trigger trg_module_updated_at before update on public.module
  for each row execute function public.set_updated_at();

drop trigger if exists trg_inscription_updated_at on public.inscription;
create trigger trg_inscription_updated_at before update on public.inscription
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Profiles + roles (for Supabase Auth)
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
    id          uuid primary key references auth.users (id) on delete cascade,
    email       text,
    role        text not null default 'editor' check (role in ('admin', 'editor', 'viewer')),
    created_at  timestamptz not null default now()
);
comment on table public.profiles is 'One row per authenticated user; drives role-based RLS.';

-- Auto-create a profile row whenever a new auth user signs up.
-- The first user to ever sign up becomes 'admin'; everyone after is 'editor'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_first boolean;
begin
  select not exists (select 1 from public.profiles) into is_first;
  insert into public.profiles (id, email, role)
  values (new.id, new.email, case when is_first then 'admin' else 'editor' end)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper used inside RLS policies: current user's role, or null if signed out
-- or no profile row yet.
create or replace function public.current_role_name()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ----------------------------------------------------------------------------
-- 3. Row Level Security
-- ----------------------------------------------------------------------------

alter table public.etudiant    enable row level security;
alter table public.module      enable row level security;
alter table public.inscription enable row level security;
alter table public.profiles    enable row level security;

-- Drop old policies if this script is re-run.
drop policy if exists etudiant_select    on public.etudiant;
drop policy if exists etudiant_write     on public.etudiant;
drop policy if exists module_select      on public.module;
drop policy if exists module_write       on public.module;
drop policy if exists inscription_select on public.inscription;
drop policy if exists inscription_write  on public.inscription;
drop policy if exists profiles_select    on public.profiles;
drop policy if exists profiles_update_self on public.profiles;

-- Any authenticated (logged-in) user can read everything.
create policy etudiant_select on public.etudiant
  for select to authenticated using (true);

-- Only admin/editor roles can insert, update or delete. 'viewer' is read-only.
-- No policy exists for the anon role at all, so anonymous visitors get zero
-- access (not even SELECT) — there is no unrestricted public access.
create policy etudiant_write on public.etudiant
  for all to authenticated
  using (public.current_role_name() in ('admin', 'editor'))
  with check (public.current_role_name() in ('admin', 'editor'));

create policy module_select on public.module
  for select to authenticated using (true);

create policy module_write on public.module
  for all to authenticated
  using (public.current_role_name() in ('admin', 'editor'))
  with check (public.current_role_name() in ('admin', 'editor'));

create policy inscription_select on public.inscription
  for select to authenticated using (true);

create policy inscription_write on public.inscription
  for all to authenticated
  using (public.current_role_name() in ('admin', 'editor'))
  with check (public.current_role_name() in ('admin', 'editor'));

-- Everyone can see the list of profiles (for an "active users" widget) but
-- can only edit/view detail of their own row.
create policy profiles_select on public.profiles
  for select to authenticated using (true);

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. Safe, predefined query functions (Query Center + SQL Playground)
-- ----------------------------------------------------------------------------
-- The browser NEVER executes arbitrary SQL. It only calls these named RPC
-- functions, each of which runs one fixed, reviewed query. This satisfies
-- "never expose unrestricted SQL execution to browser users" while still
-- giving a genuine "run it against Postgres" experience.

-- Q1: All students — Nom, Prenom, Ville only.
create or replace function public.q1_etudiants_nom_prenom_ville()
returns table (nom text, prenom text, ville text)
language sql stable security definer set search_path = public as $$
  select nom, prenom, ville from public.etudiant order by nom;
$$;

-- Q2: Students who live in a given city (defaults to 'Larache', the
-- original assignment query).
create or replace function public.q2_etudiants_par_ville(p_ville text default 'Larache')
returns setof public.etudiant
language sql stable security definer set search_path = public as $$
  select * from public.etudiant where ville = p_ville order by nom;
$$;

-- Q3: Modules whose duration is at least N hours (defaults to 30).
create or replace function public.q3_modules_duree_min(p_duree integer default 30)
returns setof public.module
language sql stable security definer set search_path = public as $$
  select * from public.module where dureeheures >= p_duree order by dureeheures desc;
$$;

-- Q4: Registrations with a grade at least N (defaults to 14, French /20 scale).
create or replace function public.q4_inscriptions_note_min(p_note integer default 14)
returns setof public.inscription
language sql stable security definer set search_path = public as $$
  select * from public.inscription where note >= p_note order by note desc;
$$;

-- Q5: Three-way join — student name, module name, grade.
create or replace function public.q5_nom_prenom_module_note()
returns table (nom text, prenom text, intitule text, note integer, dateinscription date)
language sql stable security definer set search_path = public as $$
  select e.nom, e.prenom, m.intitule, i.note, i.dateinscription
  from public.inscription i
  join public.etudiant e on e.idetudiant = i.idetudiant
  join public.module   m on m.idmodule   = i.idmodule
  order by i.dateinscription;
$$;

-- Dashboard stats in one round trip.
create or replace function public.dashboard_stats()
returns table (
  total_etudiants bigint,
  total_modules bigint,
  total_inscriptions bigint,
  moyenne_generale numeric,
  total_heures numeric,
  ville_plus_representee text
)
language sql stable security definer set search_path = public as $$
  select
    (select count(*) from public.etudiant),
    (select count(*) from public.module),
    (select count(*) from public.inscription),
    (select round(avg(note)::numeric, 2) from public.inscription),
    (select coalesce(sum(dureeheures), 0) from public.module),
    (select ville from public.etudiant group by ville order by count(*) desc, ville limit 1);
$$;

grant execute on function
  public.q1_etudiants_nom_prenom_ville(),
  public.q2_etudiants_par_ville(text),
  public.q3_modules_duree_min(integer),
  public.q4_inscriptions_note_min(integer),
  public.q5_nom_prenom_module_note(),
  public.dashboard_stats()
to authenticated;

-- ----------------------------------------------------------------------------
-- 5. Seed data — the 12 original CentreFormation records
-- ----------------------------------------------------------------------------

insert into public.etudiant (idetudiant, nom, prenom, ville) values
  ('E01', 'Amrani',   'Sara',    'Larache'),
  ('E02', 'Bennani',  'Youssef', 'Tanger'),
  ('E03', 'El Fassi', 'Imane',   'Rabat'),
  ('E04', 'Alaoui',   'Omar',    'Larache')
on conflict (idetudiant) do update set
  nom = excluded.nom, prenom = excluded.prenom, ville = excluded.ville;

insert into public.module (idmodule, intitule, dureeheures) values
  ('M01', 'Bureautique',           30),
  ('M02', 'Bases de données',      24),
  ('M03', 'Réseaux informatiques', 36),
  ('M04', 'Programmation',         40)
on conflict (idmodule) do update set
  intitule = excluded.intitule, dureeheures = excluded.dureeheures;

insert into public.inscription (idinscription, dateinscription, note, idetudiant, idmodule) values
  ('I01', '2026-09-10', 15, 'E01', 'M02'),
  ('I02', '2026-09-12', 12, 'E02', 'M01'),
  ('I03', '2026-09-15', 17, 'E03', 'M02'),
  ('I04', '2026-09-18',  9, 'E04', 'M03')
on conflict (idinscription) do update set
  dateinscription = excluded.dateinscription, note = excluded.note,
  idetudiant = excluded.idetudiant, idmodule = excluded.idmodule;

-- ----------------------------------------------------------------------------
-- Done. Next: Authentication → Providers → make sure Email is enabled, then
-- create at least one user (Authentication → Users → Add user) so you can
-- log into the app — that first user automatically becomes 'admin'.
-- ----------------------------------------------------------------------------
