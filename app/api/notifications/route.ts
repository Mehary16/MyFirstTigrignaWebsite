import { NextResponse } from 'next/server';
import { countUnreadNotifications, fetchNotificationsForUser } from '../../../lib/inAppNotifications';
import { requireAuthenticatedUser } from '../../../lib/apiAuth';

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if ('error' in auth) {
    return auth.error;
  }

  const { supabase, user } = auth;
  const [{ data: notifications }, { count: unreadCount }] = await Promise.all([
    fetchNotificationsForUser(supabase, user.id),
    countUnreadNotifications(supabase, user.id)
  ]);

  return NextResponse.json({
    notifications,
    unreadCount
  });
}
