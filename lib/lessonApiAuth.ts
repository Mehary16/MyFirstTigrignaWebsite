import { requireTeacher } from './apiAuth';

/** @deprecated Use `requireTeacher` from `lib/apiAuth` directly. */
export async function requireTeacherApi() {
  const auth = await requireTeacher();
  if ('error' in auth) {
    return { error: auth.error };
  }

  return { supabase: auth.supabase, user: auth.user };
}