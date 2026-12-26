import { createAdminSupabaseClient } from './supabaseAdmin';
import type { SupabaseClient } from '@supabase/supabase-js';

export type PlatformCheck = {
  id: string;
  label: string;
  ok: boolean;
  detail?: string;
  setupStep?: string;
};

export const PLATFORM_SETUP_DOC = 'supabase/PLATFORM_SETUP.md';

/** Tables and storage buckets the app expects. `setupStep` matches PLATFORM_SETUP.md section titles. */
export const PLATFORM_TABLE_CHECKS: { table: string; label: string; setupStep: string }[] = [
  { table: 'profiles', label: 'Profiles & roles', setupStep: 'Core bootstrap (RUN_THIS_FIRST)' },
  { table: 'lessons', label: 'Lessons', setupStep: 'Core bootstrap (RUN_THIS_FIRST)' },
  { table: 'documents', label: 'Materials / documents', setupStep: 'Core bootstrap (RUN_THIS_FIRST)' },
  { table: 'submissions', label: 'Homework submissions', setupStep: 'Core bootstrap (RUN_THIS_FIRST)' },
  { table: 'assignments', label: 'Assignments', setupStep: 'Assignments & announcements' },
  { table: 'announcements', label: 'Announcements', setupStep: 'Assignments & announcements' },
  { table: 'grades', label: 'Grades', setupStep: 'Notifications & grades' },
  { table: 'notifications', label: 'In-app notifications', setupStep: 'Notifications & grades' },
  { table: 'live_classes', label: 'Live classes', setupStep: 'Notifications & live class materials' },
  { table: 'lesson_views', label: 'Lesson view tracking', setupStep: 'Tier 1 & 2 features' },
  { table: 'audit_logs', label: 'Audit logs', setupStep: 'Audit logs' },
  { table: 'alphabet_progress', label: 'Alphabet progress', setupStep: 'Alphabet progress' },
  { table: 'alphabet_vocabulary', label: 'Alphabet vocabulary', setupStep: 'Alphabet vocabulary' },
  { table: 'alphabet_activity', label: 'Alphabet activity', setupStep: 'Alphabet progress' }
];

export const PLATFORM_STORAGE_BUCKETS = [
  { id: 'student-submissions', label: 'Homework uploads', setupStep: 'Core bootstrap + FIX_STUDENT_SUBMISSIONS_STORAGE_PRIVATE' },
  { id: 'lesson-materials', label: 'Teacher materials', setupStep: 'Core bootstrap (RUN_THIS_FIRST)' },
  { id: 'alphabet-audio', label: 'Alphabet audio recordings', setupStep: 'Alphabet audio storage' }
] as const;

async function checkTable(client: SupabaseClient, table: string): Promise<Pick<PlatformCheck, 'ok' | 'detail'>> {
  const { error } = await client.from(table).select('*', { head: true, count: 'exact' });
  if (!error) {
    return { ok: true };
  }

  const message = error.message ?? 'Unknown error';
  const missing =
    message.includes('does not exist') ||
    message.includes('Could not find the table') ||
    message.includes('schema cache');

  return { ok: false, detail: missing ? `Table missing or not in API cache: ${message}` : message };
}

async function checkStorageBucket(
  admin: NonNullable<ReturnType<typeof createAdminSupabaseClient>>,
  bucketId: string
): Promise<Pick<PlatformCheck, 'ok' | 'detail'>> {
  const { data, error } = await admin.storage.getBucket(bucketId);
  if (data && !error) {
    return { ok: true };
  }

  return {
    ok: false,
    detail: error?.message ?? `Bucket "${bucketId}" not found`
  };
}

export async function runPlatformHealthChecks(): Promise<{
  ok: boolean;
  checks: PlatformCheck[];
  adminConfigured: boolean;
}> {
  const admin = createAdminSupabaseClient();
  const client = admin ?? null;
  const checks: PlatformCheck[] = [];

  if (!client) {
    return {
      ok: false,
      adminConfigured: false,
      checks: [
        {
          id: 'service_role',
          label: 'SUPABASE_SERVICE_ROLE_KEY',
          ok: false,
          detail: 'Service role key is not set on the server. Table and bucket checks require it.',
          setupStep: PLATFORM_SETUP_DOC
        }
      ]
    };
  }

  for (const entry of PLATFORM_TABLE_CHECKS) {
    const result = await checkTable(client, entry.table);
    checks.push({
      id: `table:${entry.table}`,
      label: entry.label,
      setupStep: entry.setupStep,
      ...result
    });
  }

  for (const bucket of PLATFORM_STORAGE_BUCKETS) {
    const result = await checkStorageBucket(client, bucket.id);
    checks.push({
      id: `bucket:${bucket.id}`,
      label: bucket.label,
      setupStep: bucket.setupStep,
      ...result
    });
  }

  const ok = checks.every((check) => check.ok);
  return { ok, checks, adminConfigured: true };
}