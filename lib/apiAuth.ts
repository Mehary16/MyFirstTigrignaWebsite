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

export type StudentRequest =
  | { error: NextResponse }
  | { supabase: SupabaseClient; db: SupabaseClient; user: User; profile: { role?: string | null; is_active?: boolean | null } | null };

export async function requireStudent(): Promise<StudentRequest> {
  const auth = await requireAuthenticatedUser();
  if ('error' in auth) {
    return { error: auth.error };
  }

  const { data: profile } = await auth.supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', auth.user.id)
    .maybeSingle();

  if (profile?.is_active === false) {
    return { error: NextResponse.json({ error: 'Your account is suspended.' }, { status: 403 }) };
  }

  if (profile?.role !== 'Student') {
    return { error: NextResponse.json({ error: 'Only students can manage homework.' }, { status: 403 }) };
  }

  const { createAdminSupabaseClient } = await import('./supabaseAdmin');
  const db = createAdminSupabaseClient() ?? auth.supabase;

  return { supabase: auth.supabase, db, user: auth.user, profile };
}

export type TeacherAdminRequest =
  | { error: NextResponse }
  | { supabase: SupabaseClient; user: User; role: UserRole; db: SupabaseClient };

export async function requireTeacherAdminDb(): Promise<TeacherAdminRequest> {
  const auth = await requireTeacher();
  if ('error' in auth) {
    return auth;
  }

  const { createAdminSupabaseClient } = await import('./supabaseAdmin');
  return { ...auth, db: createAdminSupabaseClient() ?? auth.supabase };
}