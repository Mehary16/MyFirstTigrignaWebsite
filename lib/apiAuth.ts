import { NextResponse } from 'next/server';
import type { User } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { UserRole } from './routes';
import { getUserRole, isTeacherUser } from './roleAuth';
import { createServerSupabaseClient } from './supabaseServer';

export type AuthenticatedRequest =
  | { error: NextResponse }
  | { supabase: SupabaseClient; user: User; role: UserRole };

export async function requireAuthenticatedUser(): Promise<AuthenticatedRequest> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: 'You must be logged in.' }, { status: 401 }) };
  }

  const role = await getUserRole(supabase, user);
  return { supabase, user, role };
}

export async function requireStudentOrTeacher(): Promise<AuthenticatedRequest> {
  const auth = await requireAuthenticatedUser();
  if ('error' in auth) {
    return auth;
  }

  if (auth.role !== 'Student' && auth.role !== 'Teacher') {
    return {
      error: NextResponse.json({ error: 'This feature is for students and teachers only.' }, { status: 403 })
    };
  }

  return auth;
}

export async function requireTeacher(): Promise<AuthenticatedRequest> {
  const auth = await requireAuthenticatedUser();
  if ('error' in auth) {
    return auth;
  }

  const { data: profile } = await auth.supabase.from('profiles').select('role').eq('id', auth.user.id).maybeSingle();

  if (!isTeacherUser(profile, auth.user)) {
    return { error: NextResponse.json({ error: 'Only teachers can perform this action.' }, { status: 403 }) };
  }

  return auth;
}