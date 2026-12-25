# Supabase migrations

This folder holds **numbered migrations** used for early features. Most production fixes live as idempotent **`FIX_*.sql`** scripts in `supabase/` because they were added incrementally.

**Do not pick scripts at random.** Follow the single ordered checklist:

→ **[PLATFORM_SETUP.md](../PLATFORM_SETUP.md)**

## Numbered files here

| File | Purpose |
|------|---------|
| `001_student_controls.sql` | Student suspend / profile controls (overlaps parts of `FIX_STUDENT_PROFILES.sql`) |
| `002_homework_submissions.sql` | Submissions schema + homework bucket |
| `003_parents_grades_storage.sql` | Parent/grades features + storage |

If you already ran **`RUN_THIS_FIRST.sql`** and the relevant **`FIX_*.sql`** steps from **PLATFORM_SETUP.md**, you may **skip** a numbered migration when its objects already exist (scripts use `if not exists` where possible).

## Target state

Long term, new changes should append **`004_*.sql`** (or use Supabase CLI migrations) instead of new `FIX_*.sql` names. Until that migration path is fully adopted, **PLATFORM_SETUP.md** remains the source of truth for teachers and deployers.