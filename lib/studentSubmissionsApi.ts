import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { requireStudent } from './apiAuth';
import { formatDatabaseError } from './supabaseErrors';

export async function getAuthenticatedStudentContext() {
  return requireStudent();
}

export async function getOwnedSubmission(db: SupabaseClient, submissionId: string, user: User) {
  const { data: existing, error } = await db
    .from('submissions')
    .select('id, student_id, video_url, submission_type, file_name')
    .eq('id', submissionId)
    .maybeSingle();

  if (error) {
    return { error: NextResponse.json({ error: formatDatabaseError(error.message) }, { status: 500 }) };
  }

  if (!existing || existing.student_id !== user.id) {
    return { error: NextResponse.json({ error: 'Submission not found.' }, { status: 404 }) };
  }

  return { existing };
}
