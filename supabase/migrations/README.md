# Supabase migrations

Numbered, idempotent SQL for this project. **Do not** run scripts at random.

## How to use

1. Follow the ordered checklist in **[PLATFORM_SETUP.md](../PLATFORM_SETUP.md)**.  
2. Prefer **`migrations/00N_*.sql`** for steps that have a matching file below.  
3. Legacy one-off scripts live in **[historical/](../historical/)** (archive only).

## Numbered migrations

| File | Purpose | PLATFORM_SETUP phase |
|------|---------|----------------------|
| `001_student_controls.sql` | Student suspend / profile controls | Phase 2 |
| `002_homework_submissions.sql` | Submissions schema + homework bucket | Phase 1–3 |
| `003_parents_grades_storage.sql` | Parent links, grades, storage | Phase 2 |
| `004_student_submissions_storage_private.sql` | **Private** homework bucket + storage RLS | Phase 3 |

Also run **`RUN_THIS_FIRST.sql`** once on an empty project (bootstrap), then **`FIX_RLS_RECURSION.sql`** from `historical/` if profiles policies recurse.

## Adding migration `005+`

New database changes: add `005_short_name.sql` here and one bullet in **PLATFORM_SETUP.md**. Do not add new `FIX_*.sql` files in `supabase/` root.