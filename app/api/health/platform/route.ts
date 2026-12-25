import { NextResponse } from 'next/server';
import { isTeacherUser } from '../../../../lib/auth';
import { PLATFORM_SETUP_DOC, runPlatformHealthChecks } from '../../../../lib/platformHealth';
import { createServerSupabaseClient } from '../../../../lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'You must be logged in.' }, { status: 401 });
  }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();

  if (!isTeacherUser(profile, user)) {
    return NextResponse.json({ error: 'Only teachers can run platform health checks.' }, { status: 403 });
  }

  const report = await runPlatformHealthChecks();

  return NextResponse.json({
    ok: report.ok,
    adminConfigured: report.adminConfigured,
    setupDoc: PLATFORM_SETUP_DOC,
    checks: report.checks
  });
}