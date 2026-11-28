# CentreFormation Online

A premium, real-time database management application for the **CentreFormation**
training-center schema — originally a Microsoft Access assignment, rebuilt as a
genuine online app backed by **Supabase / PostgreSQL**, with Supabase Auth and
Row Level Security, deployable for free on **GitHub Pages**.

No localStorage, no mock data, no hardcoded records: every screen reads and
writes real rows in PostgreSQL.

## What's inside

| Area | What it does |
|---|---|
| **Dashboard** | Live counts, average grade, and a module-duration chart — all computed by a single `dashboard_stats()` SQL function. |
| **Database Explorer** | Browse the raw contents of each table. |
| **Students / Modules / Registrations** | Full CRUD, with validation, loading states, optimistic UI updates and toast notifications. |
| **Relationships** | A draggable ER diagram of the real schema and its foreign keys. |
| **Query Center** | The five original assignment queries (Q1–Q5), executed live. |
| **SQL Playground** | A query-editor experience that runs real SQL — through safe, predefined PostgreSQL functions, never raw/arbitrary SQL from the browser. |
| **Learning Center** | Explains PK/FK/indexes/RLS using this project's actual schema. |
| **Practice Mode** | A short interactive quiz with instant corrections. |

## Technology

- **Frontend:** HTML5, CSS3, vanilla JavaScript, Supabase JS SDK (`@supabase/supabase-js@2`, loaded from a CDN — no build step).
- **Database:** PostgreSQL via Supabase, with Row Level Security and SQL functions for safe query execution.
- **Hosting:** GitHub Pages (or any static host).

## Database schema

Three tables, preserving the original Access field names and all 12 original records:

```
ETUDIANT (idetudiant PK, nom, prenom, ville)
MODULE   (idmodule PK, intitule, dureeheures)
INSCRIPTION (idinscription PK, dateinscription, note, idetudiant FK → ETUDIANT, idmodule FK → MODULE)
```

Plus a `profiles` table (linked 1:1 to `auth.users`) that carries a `role`
(`admin` / `editor` / `viewer`) used by the Row Level Security policies.

The full, commented migration is in [`sql/001_schema.sql`](sql/001_schema.sql).

## Setup — step by step

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → **New project**.
2. Pick a name, a database password (save it somewhere safe), and a region.
3. Wait for the project to finish provisioning (a couple of minutes).

### 2. Run the SQL migration

1. In your Supabase project, open **SQL Editor** → **New query**.
2. Open [`sql/001_schema.sql`](sql/001_schema.sql) in this repo, copy its entire contents, and paste it into the editor.
3. Click **Run**. This creates the tables, indexes, foreign keys, triggers, Row Level Security policies, the five query functions, and seeds the 12 original records.

You can re-run this file safely at any time — it's written to be idempotent.

### 3. Configure the Supabase URL and publishable key

1. In Supabase, go to **Project Settings → API**.
2. Copy the **Project URL** and the **anon / publishable key** (not the `service_role` key — never use that one here).
3. Open `js/config.js` in this repo and fill in both values:

   ```js
   window.SUPABASE_CONFIG = {
     url: 'https://your-project-ref.supabase.co',
     publishableKey: 'your-anon-key',
   };
   ```

   (`.env.example` documents the same two values for reference — this is a static site, so there's no server process to read an actual `.env` file at runtime; `js/config.js` is where they actually take effect.)

### 4. Configure authentication & redirect URLs

1. In Supabase, go to **Authentication → Providers** and make sure **Email** is enabled.
2. Go to **Authentication → URL Configuration** and add the URL you'll deploy to (e.g. `https://your-username.github.io/your-repo/`) to **Site URL** and **Redirect URLs**. While developing locally, also add `http://localhost:PORT`.
3. Create your first user: **Authentication → Users → Add user** (or just use the app's own "Create account" tab). **The very first account ever created automatically becomes `admin`**; every account after that becomes `editor`. You can change roles later directly in the `profiles` table.

### 5. Run it locally

This is a static site — any static server works:

```bash
# from the project root
python3 -m http.server 8000
# then open http://localhost:8000
```

### 6. Deploy to GitHub Pages

1. Push this repository to GitHub.
2. In the repo, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick your default branch and the `/ (root)` folder, then **Save**.
4. GitHub will publish the site at `https://your-username.github.io/your-repo/` within a minute or two.
5. Make sure that exact URL is in Supabase's **Redirect URLs** (step 4) or sign-in will fail.

Because this is a 100% static frontend, no server-side secret ever needs to be deployed — `js/config.js` only ever holds the public anon key, and every permission is enforced by PostgreSQL's Row Level Security.

## Security model

- **Row Level Security is enabled on every table.** There is no policy granting the `anon` (signed-out) role any access at all — not even read — so an unauthenticated visitor gets nothing.
- Any **signed-in** user can read all data.
- Only `admin` and `editor` roles can insert, update or delete; `viewer` is read-only. This is enforced inside PostgreSQL itself (via a `current_role_name()` helper reading the `profiles` table), not in the JavaScript — so it holds even against direct API calls.
- The **SQL Playground** and **Query Center** never send raw SQL to Postgres. Every query is a named, reviewed `SECURITY DEFINER` function (see the bottom of `sql/001_schema.sql`), called through `supabase.rpc(...)`. There is no general-purpose SQL execution endpoint exposed to the browser.
- The only key that ever appears in this code is the Supabase **publishable (anon) key**, which is meant to be public. The `service_role` / secret key must never be added to this project.

## Project structure

```
index.html
css/
  tokens.css        design tokens (color, type, spacing, motion)
  base.css          reset + global typography
  layout.css         app shell: sidebar, topbar, auth screen
  components.css     buttons, tables, modals, toasts, forms…
  views.css          per-view layouts (dashboard, ER diagram, playground…)
js/
  config.js           ← put your Supabase URL + key here
  supabaseClient.js    Supabase client bootstrap + connection check
  auth.js              sign in / sign up / sign out / role lookup
  db.js                every CRUD + RPC call to PostgreSQL
  toast.js, modal.js    small UI helpers
  viewsRegistry.js      view registry + shared rendering helpers
  app.js                shell, router, navigation
  views/*.js            one file per screen
sql/
  001_schema.sql       the complete migration (run this in Supabase)
.env.example
```

## Notes

- All 12 original records (4 students, 4 modules, 4 registrations) are preserved exactly, including the original field names (`idetudiant`, `intitule`, `dureeheures`, etc.).
- Deleting a student or module that still has registrations is blocked by the foreign key constraint (`ON DELETE RESTRICT`) — remove the related registrations first. This is demonstrated live in the Learning Center.
- If you see "Supabase is not configured yet" on load, it means `js/config.js` still has its placeholder values.
