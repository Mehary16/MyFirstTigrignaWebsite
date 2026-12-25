import { NextResponse } from 'next/server';
import { deleteAlphabetActivities } from '../../../../../lib/alphabetActivityManage';
import { requireTeacherAdminDb } from '../../../../../lib/apiAuth';

export async function POST(request: Request) {
  const access = await requireTeacherAdminDb();
  if ('error' in access) {
    return access.error;
  }

  const body = (await request.json()) as { ids?: string[] };
  const result = await deleteAlphabetActivities(access.db, body.ids ?? []);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    success: true,
    deletedCount: result.deletedCount,
    deletedIds: result.deletedIds
  });
}