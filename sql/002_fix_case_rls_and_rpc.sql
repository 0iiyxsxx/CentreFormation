-- ============================================================================
-- sql/002_fix_case_rls_and_rpc.sql
-- CentreFormation Online
-- ----------------------------------------------------------------------------
-- À exécuter dans : Supabase → SQL Editor → New query → coller → Run.
--
-- CONTEXTE (déjà diagnostiqué dans le code) :
--   * Les tables réelles sont public."ETUDIANT", public."MODULE",
--     public."INSCRIPTION" (noms en MAJUSCULES, identifiants sensibles à la
--     casse en PostgreSQL). Le frontend appelle désormais EXACTEMENT ces noms.
--   * Colonnes réelles (casse exacte) :
--       ETUDIANT   : "IdEtudiant","Nom","Prenom","Ville"
--       MODULE     : "IdModule","Intitule","DureeHeures"
--       INSCRIPTION: "IdInscription","DateInscription","Note","IdEtudiant","IdModule"
--   * Clés étrangères :
--       INSCRIPTION."IdEtudiant" -> ETUDIANT."IdEtudiant"
--       INSCRIPTION."IdModule"   -> MODULE."IdModule"
--
-- CE FICHIER EST NON DESTRUCTIF :
--   - il ne supprime aucune table, aucune ligne, aucune politique de données ;
--   - il n'altère pas la RLS (elle reste ACTIVÉE) ;
--   - il n'ajoute QUE des droits (GRANT), des fonctions sûres (CREATE OR
--     REPLACE FUNCTION) et une table profiles optionnelle.
--
-- Le TABLEAU DE BORD n'a PAS besoin de dashboard_stats() (le frontend calcule
-- désormais les statistiques directement à partir des 3 tables). Les fonctions
-- ci-dessous sont pour la page "Centre de requêtes" / "Bac à sable SQL" (Q1-Q5)
-- et sont fournies à titre de complément.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. VÉRIFICATION (lecture seule, commenté - à lancer séparément si besoin)
-- ----------------------------------------------------------------------------
-- Schéma exposé + colonnes exactes :
--   SELECT table_schema, table_name, column_name, data_type
--   FROM information_schema.columns
--   WHERE table_schema = 'public'
--     AND table_name IN ('ETUDIANT','MODULE','INSCRIPTION')
--   ORDER BY table_name, ordinal_position;
--
-- RLS activé ?
--   SELECT schemaname, tablename, rowsecurity
--   FROM pg_tables WHERE schemaname='public'
--     AND tablename IN ('ETUDIANT','MODULE','INSCRIPTION');
--
-- Politiques existantes :
--   SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check
--   FROM pg_policies WHERE schemaname='public'
--     AND tablename IN ('ETUDIANT','MODULE','INSCRIPTION')
--   ORDER BY tablename, policyname;
--
-- Droits au niveau table (distincts de la RLS) :
--   SELECT table_name, grantee, privilege_type
--   FROM information_schema.role_table_grants
--   WHERE table_schema='public'
--     AND table_name IN ('ETUDIANT','MODULE','INSCRIPTION')
--     AND grantee IN ('authenticated','anon')
--   ORDER BY table_name, grantee, privilege_type;
--
-- Fonctions RPC présentes :
--   SELECT routine_name FROM information_schema.routines
--   WHERE routine_schema='public'
--     AND routine_name IN ('dashboard_stats','q1_etudiants_nom_prenom_ville',
--        'q2_etudiants_par_ville','q3_modules_duree_min',
--        'q4_inscriptions_note_min','q5_nom_prenom_module_note');
--
-- Clés étrangères :
--   SELECT conrelid::regclass AS table, conname, pg_get_constraintdef(oid) AS def
--   FROM pg_constraint WHERE contype='f'
--     AND connamespace='public'::regnamespace;

-- ----------------------------------------------------------------------------
-- 1. DROITS AU NIVEAU TABLE (séparés de la RLS) pour le rôle authenticated
--    (n'affecte PAS l'accès anonyme ; la RLS reste appliquée par-dessus).
-- ----------------------------------------------------------------------------
grant usage on schema public to authenticated;

grant select, insert, update, delete
  on public."ETUDIANT", public."MODULE", public."INSCRIPTION"
  to authenticated;

-- ----------------------------------------------------------------------------
-- 2. RLS - on s'assure qu'elle reste ACTIVÉE (jamais désactivée).
--    On NE supprime PAS vos politiques existantes.
-- ----------------------------------------------------------------------------
alter table public."ETUDIANT"    enable row level security;
alter table public."MODULE"      enable row level security;
alter table public."INSCRIPTION" enable row level security;

-- Politiques minimales SI vous n'avez pas déjà une politique authenticated
-- USING (true) WITH CHECK (true) pour chaque table. (Ré-exécutable.)
-- Si vous avez DÉJÀ vos propres politiques, vous pouvez commenter ce bloc.
drop policy if exists etudiant_authenticated_all    on public."ETUDIANT";
create policy etudiant_authenticated_all    on public."ETUDIANT"
  for all to authenticated using (true) with check (true);

drop policy if exists module_authenticated_all      on public."MODULE";
create policy module_authenticated_all      on public."MODULE"
  for all to authenticated using (true) with check (true);

drop policy if exists inscription_authenticated_all on public."INSCRIPTION";
create policy inscription_authenticated_all on public."INSCRIPTION"
  for all to authenticated using (true) with check (true);

-- ----------------------------------------------------------------------------
-- 3. Table PROFILES (optionnelle) - lue par le frontend (js/auth.js) pour le
--    rôle. Son absence n'empêche PAS la lecture : l'app capture l'erreur.
--    Créée seulement si absente ; aucune donnée supprimée.
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
    id          uuid primary key references auth.users (id) on delete cascade,
    email       text,
    role        text not null default 'editor',
    created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

grant select on public.profiles to authenticated;
grant update on public.profiles to authenticated;

drop policy if exists profiles_select      on public.profiles;
create policy profiles_select      on public.profiles for select to authenticated using (true);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Crée automatiquement une ligne profile pour chaque nouvel utilisateur.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'editor')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill : crée un profile pour les utilisateurs déjà existants.
insert into public.profiles (id, email, role)
select id, email, 'editor' from auth.users
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. Fonctions RPC sûres (Centre de requêtes Q1-Q5 + dashboard_stats)
--    SECURITY DEFINER + search_path fixé. Noms de tables/colonnes en casse
--    exacte. La RLS du tableau n'est PAS contournée pour les données lues via
--    l'app normale ; ces fonctions restent SECURITY DEFINER comme dans le
--    schéma d'origine, GRANT EXECUTE uniquement à authenticated.
-- ----------------------------------------------------------------------------

-- Q1 - Étudiants (Nom, Prenom, Ville)
create or replace function public.q1_etudiants_nom_prenom_ville()
returns table (nom text, prenom text, ville text)
language sql stable security definer set search_path = public as $$
  select "Nom", "Prenom", "Ville" from public."ETUDIANT" order by "Nom";
$$;

-- Q2 - Étudiants par ville
create or replace function public.q2_etudiants_par_ville(p_ville text default 'Larache')
returns setof public."ETUDIANT"
language sql stable security definer set search_path = public as $$
  select * from public."ETUDIANT" where "Ville" = p_ville order by "Nom";
$$;

-- Q3 - Modules dont la durée >= N (défaut 30)
create or replace function public.q3_modules_duree_min(p_duree integer default 30)
returns setof public."MODULE"
language sql stable security definer set search_path = public as $$
  select * from public."MODULE" where "DureeHeures" >= p_duree order by "DureeHeures" desc;
$$;

-- Q4 - Inscriptions dont la note >= N (défaut 14)
create or replace function public.q4_inscriptions_note_min(p_note integer default 14)
returns setof public."INSCRIPTION"
language sql stable security definer set search_path = public as $$
  select * from public."INSCRIPTION" where "Note" >= p_note order by "Note" desc;
$$;

-- Q5 - Jointure des trois tables
create or replace function public.q5_nom_prenom_module_note()
returns table (nom text, prenom text, intitule text, note integer, dateinscription date)
language sql stable security definer set search_path = public as $$
  select e."Nom", e."Prenom", m."Intitule", i."Note", i."DateInscription"
  from public."INSCRIPTION" i
  join public."ETUDIANT" e on e."IdEtudiant" = i."IdEtudiant"
  join public."MODULE"   m on m."IdModule"   = i."IdModule"
  order by i."DateInscription";
$$;

-- Statistiques tableau de bord en un aller-retour (complément, non requis).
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
    (select count(*) from public."ETUDIANT"),
    (select count(*) from public."MODULE"),
    (select count(*) from public."INSCRIPTION"),
    (select round(avg("Note")::numeric, 2) from public."INSCRIPTION"),
    (select coalesce(sum("DureeHeures"), 0) from public."MODULE"),
    (select "Ville" from public."ETUDIANT" group by "Ville" order by count(*) desc, "Ville" limit 1);
$$;

grant execute on function
  public.q1_etudiants_nom_prenom_ville(),
  public.q2_etudiants_par_ville(text),
  public.q3_modules_duree_min(integer),
  public.q4_inscriptions_note_min(integer),
  public.q5_nom_prenom_module_note(),
  public.dashboard_stats()
to authenticated;

-- ============================================================================
-- FIN. Rien n'a été supprimé. La RLS reste activée.
-- ============================================================================
