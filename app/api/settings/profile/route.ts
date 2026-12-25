import { NextResponse } from 'next/server';
import { enforceRateLimit, rateLimitResponse } from '../../../../lib/apiRateLimit';
import { writeAuditLog } from '../../../../lib/auditLog';
import { createAdminSupabaseClient } from '../../../../lib/supabaseAdmin';
import { requireAuthenticatedUser } from '../../../../lib/apiAuth';

export async function PATCH(request: Request) {
  const auth = await requireAuthenticatedUser();
  if ('error' in auth) {
    return auth.error;
  }

  const { supabase, user } = auth;
  const rateLimit = enforceRateLimit({
    request,
    scope: 'settings-profile',
    userId: user.id,
    limit: 30,
    windowMs: 60_000
  });

  if (!rateLimit.ok) {
    return rateLimitResponse(rateLimit);
  }

  const body = (await request.json()) as { fullName?: string };
  const fullName = body.fullName?.trim();

  if (!fullName || fullName.length < 2) {
    return NextResponse.json({ error: 'Name must be at least 2 characters.' }, { status: 400 });
  }

  if (fullName.length > 120) {
    return NextResponse.json({ error: 'Name is too long.' }, { status: 400 });
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ full_name: fullName })
    .eq('id', user.id);

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  const { error: metadataError } = await supabase.auth.updateUser({
    data: { full_name: fullName }
  });

  if (metadataError) {
    return NextResponse.json({ error: metadataError.message }, { status: 500 });
  }

  const admin = createAdminSupabaseClient();
  if (admin) {
    await admin.auth.admin.updateUserById(user.id, {
      user_metadata: { ...user.user_metadata, full_name: fullName }
    });
  }

  await writeAuditLog({
    action: 'profile.updated',
    actorId: user.id,
    metadata: { fullName }
  });

  return NextResponse.json({ success: true, fullName });
}
