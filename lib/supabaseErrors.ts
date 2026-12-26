const PLATFORM_SETUP_HINT =
  'Follow the ordered checklist in supabase/PLATFORM_SETUP.md (Supabase SQL Editor). Teachers can open /api/health/platform while logged in to see which step failed.';

export function formatDatabaseError(message: string | null | undefined) {
  if (!message) {
    return 'An unexpected database error occurred. Check your Supabase connection and try again.';
  }

  if (message.includes('alphabet_vocabulary')) {
    return `Alphabet vocabulary is not set up. Run the "Alphabet vocabulary" step in supabase/PLATFORM_SETUP.md (FIX_ALPHABET_VOCABULARY.sql). ${PLATFORM_SETUP_HINT}`;
  }

  if (message.includes('alphabet_progress') || message.includes('alphabet_activity')) {
    return `Alphabet progress tables are not set up. Run the "Alphabet studio" steps in supabase/PLATFORM_SETUP.md. ${PLATFORM_SETUP_HINT}`;
  }

  if (
    message.includes('Could not find the table') ||
    (message.includes('relation') && message.includes('does not exist')) ||
    message.includes('material_category') ||
    message.includes("'file_name' column") ||
    (message.includes('Could not find the') && message.includes('documents'))
  ) {
    return `Database needs an update (materials/documents). See "FIX_MATERIAL_TYPES" in supabase/PLATFORM_SETUP.md. ${PLATFORM_SETUP_HINT}`;
  }

  if (message.includes('infinite recursion') || (message.includes('profiles') && message.includes('policy'))) {
    return 'Database security policies need a fix. Run supabase/historical/FIX_RLS_RECURSION.sql in the Supabase SQL Editor, then refresh this page.';
  }

  if (message.includes('Bucket not found')) {
    return 'Storage bucket is missing. Run supabase/RUN_THIS_FIRST.sql in the Supabase SQL Editor, then try again.';
  }

  if (message.includes('infinite recursion detected')) {
    return 'Database security policies need a fix. Run supabase/historical/FIX_RLS_RECURSION.sql in the Supabase SQL Editor, then refresh this page.';
  }

  if (
    message.includes('row-level security') ||
    message.includes('violates row-level security') ||
    message.toLowerCase().includes('permission denied')
  ) {
    return 'Permission denied. Your account needs the Teacher role in Supabase. Run: update public.profiles set role = \'Teacher\' where email = your login email; then log out and back in.';
  }

  if (message.includes('The resource was not found') || message.includes('Object not found')) {
    return 'Storage bucket is missing. Run supabase/RUN_THIS_FIRST.sql in the Supabase SQL Editor.';
  }

  if (
    message.includes('schema cache') ||
    message.includes('Could not find the table') ||
    (message.includes('relation') && message.includes('does not exist'))
  ) {
    return `Database object missing or not visible to the API. ${PLATFORM_SETUP_HINT}`;
  }

  return message;
}
