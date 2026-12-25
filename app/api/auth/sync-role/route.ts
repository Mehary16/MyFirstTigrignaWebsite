import { NextResponse } from 'next/server';
import { dashboardPathForRole } from '../../../../lib/routes';
import { syncUserRole } from '../../../../lib/roleAuth';
import { requireAuthenticatedUser } from '../../../../lib/apiAuth';
import { normalizeClassGrade, type ClassGrade } from '../../../../lib/classGrades';

type SyncRoleBody = {
  accountType?: 'Student' | 'Parent';
  fullName?: string;
  classGrade?: ClassGrade | string | null;
};

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if ('error' in auth) {
    return auth.error;
  }

  const { user } = auth;
  const body = (await request.json().catch(() => ({}))) as SyncRoleBody;
  const accountType = body.accountType === 'Parent' ? 'Parent' : body.accountType === 'Student' ? 'Student' : undefined;
  const classGrade = body.classGrade ? normalizeClassGrade(body.classGrade as string | undefined) : null;

  const { role, error } = await syncUserRole(user.id, {
    accountType,
    fullName: body.fullName?.trim(),
    classGrade
  });

  if (!role) {
    return NextResponse.json(
      { error: error ?? 'Could not sync account role.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    role,
    dashboardPath: dashboardPathForRole(role)
  });
}
