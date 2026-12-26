# Tigrigna Learning Portal — architecture

Next.js App Router app on Vercel, Supabase for auth/data/storage, three roles: **Student**, **Teacher**, **Parent**.

## Request flow

```
Browser → middleware.ts (session, role prefixes, suspension, alphabet paths)
       → app/**/page.tsx (Server Components + loaders)
       → components/** (UI; teacher tabs lazy-loaded on client)
       → app/api/**/route.ts (lib/apiAuth guards)
       → Supabase (PostgREST + Storage; RLS on anon/authenticated)
```

- **`/resources/alphabet`** — legacy URL; server redirect to role alphabet route (see `app/resources/alphabet/page.tsx` + middleware).
- **API routes** are not in the middleware matcher; every handler must call **`lib/apiAuth`** (`requireTeacher`, `requireStudent`, `requireAuthenticatedUser`, etc.).

## Roles & routes

| Role | Dashboard | Alphabet |
|------|-----------|----------|
| Student | `/student/dashboard` | `/student/alphabet` |
| Teacher | `/teacher/dashboard?tab=…` | `/teacher/alphabet` |
| Parent | `/parent/dashboard` | — |

Teacher workspace tabs load **only that tab’s data** on the server (`lib/loadTeacherDashboard.ts`); tab switches update the URL (`?tab=`) and trigger a navigation + fresh loader.

## Data loaders (server)

| Loader | When | What |
|--------|------|------|
| `loadStudentDashboard.ts` | Student dashboard | **Today mode** (G1–G2): lessons, assignments, notifications, lesson views only. **Full** (`?view=full` or G3+): adds materials, submissions, grades, announcements, live classes. |
| `loadTeacherDashboard.ts` | Teacher dashboard | **Core** always: students, submission meta, notifications, tab counts. **Tab slice**: overview / homework / teaching / grades / communication each fetch only what that tab needs. |
| `loadParentDashboard.ts` | Parent dashboard | **This week** (default): linked children, notifications, per-child lesson/homework metrics only. **Full** (`?view=full`): announcements, live classes, homework detail, grade tables. |

Compose UI from loaders in thin `app/**/page.tsx` files; avoid fetching in client shells except where already required (e.g. teacher submission grid refresh).

## API auth (`lib/apiAuth.ts`)

- `requireAuthenticatedUser` — any logged-in user  
- `requireStudent` / `requireTeacher` / `requireStudentOrTeacher`  
- `requireTeacherAdminDb` — teacher + service role client for storage/admin writes  

Service role bypasses RLS: use only behind teacher/student guards. Run **`npm run smoke:api-auth`** (CI + production smoke) to verify anonymous requests get 401/403.

## Storage & homework privacy

- Bucket **`student-submissions`** is **private**; DB stores object paths (or legacy public URLs).  
- UI uses **`SubmissionMediaLink`** + `createSignedSubmissionMediaUrl` (short TTL).  
- Apply **`migrations/004_student_submissions_storage_private.sql`** in Supabase (see PLATFORM_SETUP).

Public buckets (lesson materials, alphabet audio) remain appropriate for classroom assets.

## Notifications

- In-app: `lib/inAppNotifications.ts` + `notifications` table.  
- Email (optional): Resend via `lib/contentNotifications.ts` when configured.

## Database setup

- **Index:** `supabase/PLATFORM_SETUP.md`  
- **Migrations:** `supabase/migrations/001` … `004`  
- **Archive:** `supabase/historical/FIX_*.sql` (reference only)  
- **Health:** Teacher `GET /api/health/platform` after deploy.

## Testing & deploy

```bash
npm run lint && npm run typecheck && npm run build && npm run smoke:build
npm run smoke:production   # live URL
npm run smoke:api-auth     # all API routes reject anonymous access
npm run test:e2e           # Playwright (starts prod server on :3098 unless PLAYWRIGHT_BASE_URL is set)
```