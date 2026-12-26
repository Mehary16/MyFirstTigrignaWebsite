# Platform database setup (ordered checklist)

Run scripts in the **Supabase SQL Editor** in this order. Each step is idempotent unless noted.

**Paths:** one-off scripts live in **`historical/`** (e.g. `historical/FIX_RLS_RECURSION.sql`). Numbered **`migrations/001`–`004`** are listed in [migrations/README.md](./migrations/README.md). New changes add `005_…` under `migrations/`, not new root `FIX_*.sql`.

After deploying the app, a **Teacher** can verify the project at **`GET /api/health/platform`** (browser or API client while logged in as Teacher). Failed checks point to the step below.

---

## Phase 1 — Core bootstrap

- [ ] **`RUN_THIS_FIRST.sql`** — Profiles, lessons, documents, submissions, core storage buckets, baseline RLS.
- [ ] **`historical/FIX_RLS_RECURSION.sql`** — Fixes infinite recursion on `profiles` policies (run if dashboards error on profile load).
- [ ] **`SETUP_storage.sql`** — Extra storage policies (only if uploads fail after step 1).

---

## Phase 2 — Classroom features

- [ ] **`TIER_1_AND_2_FEATURES.sql`** — Lesson views, parent links, and related Tier 1/2 tables.
- [ ] **`historical/FIX_STUDENT_PROFILES.sql`** or **`migrations/001_student_controls.sql`** — Profile columns / student controls (if sign-up or suspend fails).
- [ ] **`historical/FIX_CLASS_GRADES.sql`** — Class grade column and constraints.
- [ ] **`historical/FIX_DOCUMENTS_MANAGE.sql`** — Teacher document management policies.
- [ ] **`historical/FIX_MATERIAL_TYPES.sql`** — `material_category`, file metadata columns, materials bucket tweaks.
- [ ] **`historical/FIX_UPLOAD_LIMITS.sql`** — Storage size limits (large homework uploads).

---

## Phase 3 — Homework & assignments

- [ ] **`historical/FIX_SUBMISSIONS_ASSIGNMENTS.sql`** — Assignments table and submission links.
- [ ] **`historical/FIX_SUBMISSIONS_MANAGE.sql`** or **`migrations/002_homework_submissions.sql`** — Teacher review / feedback columns.
- [ ] **`migrations/004_student_submissions_storage_private.sql`** — **Required for child privacy:** private homework bucket + RLS (replaces public read). Run after Phase 1 bootstrap.
- [ ] **`historical/FIX_STUDENT_DELETE.sql`** — Safe student deletion helpers (admin flows).
- [ ] **`historical/FIX_ASSIGNMENT_ANNOUNCEMENT_ATTACHMENTS.sql`** — Attachment metadata on assignments/announcements.

---

## Phase 4 — Announcements & notifications

- [ ] **`historical/FIX_ANNOUNCEMENTS.sql`** — Announcements table and policies.
- [ ] **`historical/FIX_NOTIFICATIONS.sql`** — In-app notifications base.
- [ ] **`historical/FIX_NOTIFICATIONS_GRADES.sql`** — Grade-related notification triggers.
- [ ] **`historical/FIX_NOTIFICATIONS_LIVE_CLASS_MATERIALS.sql`** — Live class + material notification coverage.
- [ ] **`historical/FIX_AUDIT_LOGS.sql`** — Audit log table (teacher admin actions).

---

## Phase 5 — Alphabet studio

- [ ] **`historical/FIX_ALPHABET_PROGRESS.sql`** — `alphabet_progress` + `alphabet_activity` tables.
- [ ] **`historical/FIX_ALPHABET_VOCABULARY.sql`** — Per-family practice words (`alphabet_vocabulary`).
- [ ] **`historical/FIX_ALPHABET_AUDIO_STORAGE.sql`** — `alphabet-audio` bucket + policies.
- [ ] **`historical/FIX_ALPHABET_ACTIVITY_MANAGE.sql`** — Teacher delete/manage on activity rows.

---

## Optional / cleanup

- [ ] **Legacy in-app Kahoot tables** (optional, backup first) — only if you previously ran old Kahoot SQL. The app uses [kahoot.com](https://kahoot.com) for live games now; run once in the SQL Editor if those tables still exist:

  ```sql
  drop table if exists public.kahoot_live_answers cascade;
  drop table if exists public.kahoot_live_players cascade;
  drop table if exists public.kahoot_session_questions cascade;
  drop table if exists public.kahoot_live_sessions cascade;
  notify pgrst, 'reload schema';
  ```
- [ ] **`schema.sql`** — Reference full schema snapshot; **do not** run on top of production unless you know you need a greenfield reset.

## Numbered migrations folder

See **`migrations/README.md`**. Files **`001`–`004`** track the main incremental migrations; **`historical/`** holds archived `FIX_*.sql` referenced in this checklist.

---

## When something breaks

1. Note the **table or bucket** name from the error (or open **`/api/health/platform`** as Teacher).
2. Find the matching step above and run that SQL file once.
3. In Supabase: **Settings → API → Reload schema** if PostgREST reports a missing table that you just created.
4. Refresh the app. Generic errors in the UI still link here via `formatDatabaseError`.

**Env (server):** `SUPABASE_SERVICE_ROLE_KEY` is required for alphabet admin APIs, health checks, and some teacher tools.

---

## Deploy gate (production)

After each Vercel deploy to **main**:

1. **Automatic (GitHub):** `Production smoke` workflow checks `/`, `/login`, and that `/api/health/platform` returns **401** when logged out.
2. **Teacher check:** Log in as Teacher → open **`/api/health/platform`** → `{ "ok": true }` before telling students to use new features.
3. **Optional CI gate:** In GitHub → Settings → Secrets, add **`PLATFORM_HEALTH_COOKIE`** (copy Cookie header from a Teacher session). The workflow will fail the deploy smoke job if any platform check fails.

Local commands:

```bash
npm run smoke:production
PLATFORM_HEALTH_COOKIE="..." npm run smoke:platform
```

**Student smoke (Grade 1):** Sign in as a G1 student → `/student/dashboard` should show **Today** (Alphabet + lesson + homework). **See everything** opens the full dashboard.

Long term: add Supabase CLI migrations (`supabase migration up`) and stop adding new `FIX_*.sql` files.