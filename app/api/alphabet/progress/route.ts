import { NextResponse } from 'next/server';
import type { AlphabetProgress } from '../../../../lib/alphabetProgress';
import { progressFromRow, progressToRow } from '../../../../lib/alphabetProgressDb';
import { requireStudentOrTeacher } from '../../../../lib/apiAuth';
import { formatDatabaseError } from '../../../../lib/supabaseErrors';

export async function GET() {
  const auth = await requireStudentOrTeacher();
  if ('error' in auth) {
    return auth.error;
  }

  const { supabase, user } = auth;
  const { data, error } = await supabase.from('alphabet_progress').select('*').eq('user_id', user.id).maybeSingle();

  if (error) {
    return NextResponse.json({ error: formatDatabaseError(error.message) }, { status: 500 });
  }

  return NextResponse.json({ progress: progressFromRow(data) });
}

export async function PATCH(request: Request) {
  const auth = await requireStudentOrTeacher();
  if ('error' in auth) {
    return auth.error;
  }

  const { supabase, user } = auth;
  const body = (await request.json()) as { progress?: AlphabetProgress };
  if (!body.progress) {
    return NextResponse.json({ error: 'Progress payload is required.' }, { status: 400 });
  }

  const row = progressToRow(user.id, {
    ...body.progress,
    updatedAt: new Date().toISOString()
  });

  const { data, error } = await supabase
    .from('alphabet_progress')
    .upsert(row, { onConflict: 'user_id' })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: formatDatabaseError(error.message) }, { status: 500 });
  }

  return NextResponse.json({ progress: progressFromRow(data) });
}