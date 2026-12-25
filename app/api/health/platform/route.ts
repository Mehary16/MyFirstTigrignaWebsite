import { NextResponse } from 'next/server';
import { requireTeacher } from '../../../../lib/apiAuth';
import { PLATFORM_SETUP_DOC, runPlatformHealthChecks } from '../../../../lib/platformHealth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireTeacher();
  if ('error' in auth) {
    return auth.error;
  }

  const report = await runPlatformHealthChecks();

  return NextResponse.json({
    ok: report.ok,
    adminConfigured: report.adminConfigured,
    setupDoc: PLATFORM_SETUP_DOC,
    checks: report.checks
  });
}