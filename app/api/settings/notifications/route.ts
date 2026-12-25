import { NextResponse } from 'next/server';
import {
  parseNotificationPreferences,
  readPreferencesFromUserMetadata,
  type NotificationPreferences
} from '../../../../lib/notificationPreferences';
import { requireAuthenticatedUser } from '../../../../lib/apiAuth';

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if ('error' in auth) {
    return auth.error;
  }

  const { user, role } = auth;
  const preferences = readPreferencesFromUserMetadata(user.user_metadata ?? {});

  return NextResponse.json({ preferences, role });
}

export async function PATCH(request: Request) {
  const auth = await requireAuthenticatedUser();
  if ('error' in auth) {
    return auth.error;
  }

  const { supabase, user } = auth;
  const body = (await request.json()) as { preferences?: Partial<NotificationPreferences> };
  const incoming = body.preferences;

  if (!incoming || typeof incoming !== 'object') {
    return NextResponse.json({ error: 'Preferences are required.' }, { status: 400 });
  }

  const current = readPreferencesFromUserMetadata(user.user_metadata ?? {});
  const next = parseNotificationPreferences({ ...current, ...incoming });

  const { error } = await supabase.auth.updateUser({
    data: { notification_preferences: next }
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, preferences: next });
}
