import { NextResponse } from 'next/server';
import { formatCombinedNotificationStatus, notifyStudentOfGrade } from '../../../lib/contentNotifications';
import { createStudentGradeNotification } from '../../../lib/inAppNotifications';
import { requireTeacher } from '../../../lib/apiAuth';
import { formatDatabaseError } from '../../../lib/supabaseErrors';

type CreateGradeBody = {
  studentId?: string;
  title?: string;
  grade?: string;
  feedback?: string | null;
};

export async function POST(request: Request) {
  const auth = await requireTeacher();
  if ('error' in auth) {
    return auth.error;
  }

  const { supabase, user } = auth;
  const body = (await request.json()) as CreateGradeBody;
  const studentId = body.studentId?.trim();
  const title = body.title?.trim();
  const grade = body.grade?.trim();

  if (!studentId || !title || !grade) {
    return NextResponse.json({ error: 'Student, assignment title, and grade are required.' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('grades')
    .insert({
      student_id: studentId,
      teacher_id: user.id,
      title,
      grade,
      feedback: body.feedback?.trim() || null
    })
    .select('id, student_id, title, grade, feedback, created_at')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: formatDatabaseError(error?.message) }, { status: 500 });
  }

  const emailNotifications = await notifyStudentOfGrade(supabase, studentId, {
    title,
    grade,
    feedback: data.feedback
  });

  const inAppNotifications = await createStudentGradeNotification({
    studentId,
    gradeId: data.id,
    title,
    grade,
    feedback: data.feedback
  });

  return NextResponse.json({
    success: true,
    grade: data,
    emailNotifications,
    inAppNotifications,
    notificationMessage: formatCombinedNotificationStatus(
      emailNotifications,
      inAppNotifications,
      'Grade saved'
    )
  });
}
