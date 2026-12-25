import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import type { MaterialRow } from '../../../lib/teacherMaterials';
import DashboardAlphabetCard from '../../../components/DashboardAlphabetCard';
import DashboardScrollTarget from '../../../components/DashboardScrollTarget';
import type { StudentListItem } from '../../../lib/studentList';
import { toStudentListItem } from '../../../lib/studentList';
import { type GradeRow } from '../../../components/TeacherGradeManager';
import TeacherDashboardShell from '../../../components/TeacherDashboardShell';
import NotificationBell from '../../../components/NotificationBell';
import DashboardAccountLinks from '../../../components/DashboardAccountLinks';
import DashboardHeaderActions from '../../../components/DashboardHeaderActions';
import LogoutButton from '../../../components/LogoutButton';
import DatabaseSetupAlert from '../../../components/DatabaseSetupAlert';
import TeacherPlatformHealthLink from '../../../components/TeacherPlatformHealthLink';
import DashboardTodayStrip from '../../../components/DashboardTodayStrip';
import { Badge, PageHeader } from '../../../components/ui';
import { isTeacherUser } from '../../../lib/auth';
import { getUserRole } from '../../../lib/roleAuth';
import { dashboardPathForRole } from '../../../lib/routes';
import { fetchAssignments, fetchAnnouncements, fetchLessonsForDisplay, fetchLiveClasses } from '../../../lib/safeQueries';
import { countUnreadNotifications, fetchNotificationsForUser } from '../../../lib/inAppNotifications';
import { formatDatabaseError } from '../../../lib/supabaseErrors';
import { createServerSupabaseClient } from '../../../lib/supabaseServer';
import { buildTeacherTodaySummary, countInactiveStudentsThisWeek, countSubmissionsToReview } from '../../../lib/dashboardToday';

export default async function TeacherDashboardPage({
  searchParams
}: {
  searchParams: Promise<{ tab?: string; submission?: string }>;
}) {
  const { tab, submission } = await searchParams;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  if (user.user_metadata?.force_password_change) {
    redirect('/change-password');
  }

  const { data: profile } = await supabase.from('profiles').select('full_name, role').eq('id', user.id).maybeSingle();

  if (!isTeacherUser(profile, user)) {
    const role = await getUserRole(supabase, user);
    redirect(dashboardPathForRole(role));
  }

  const [studentsResult, submissionsResult, gradesResult, documentsResult, lessonsResult, assignmentsResult, liveClassesResult, announcementsResult, notificationsResult, unreadNotificationsResult, lessonViewsResult] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, email, class_grade, created_at, is_active, suspended_reason', { count: 'exact' })
        .eq('role', 'Student')
        .order('created_at', { ascending: false }),
      supabase
        .from('submissions')
        .select('id, student_id, teacher_feedback, created_at')
        .order('created_at', { ascending: false }),
      supabase.from('grades').select('id, student_id, title, grade, feedback, created_at').order('created_at', { ascending: false }),
      supabase
        .from('documents')
        .select('id, title, file_url, external_link, material_category, file_name, created_at')
        .order('created_at', { ascending: false }),
      fetchLessonsForDisplay(supabase),
      fetchAssignments(supabase),
      fetchLiveClasses(supabase),
      fetchAnnouncements(supabase),
      fetchNotificationsForUser(supabase, user.id),
      countUnreadNotifications(supabase, user.id),
      supabase.from('lesson_views').select('student_id, viewed_at')
    ]);

  const students = studentsResult.data;
  const studentCount = studentsResult.count;
  const submissionRows = submissionsResult.data;
  const lessonViewRows = lessonViewsResult.error ? [] : lessonViewsResult.data ?? [];
  const gradeRows = gradesResult.data;
  const documents = (documentsResult.data ?? []) as MaterialRow[];
  const lessons = lessonsResult.data ?? [];
  const assignments = assignmentsResult.data ?? [];
  const liveClasses = liveClassesResult.data ?? [];
  const announcements = announcementsResult.data ?? [];
  const notifications = notificationsResult.data;
  const unreadNotificationCount = unreadNotificationsResult.count;

  const setupMessage = [submissionsResult.error, gradesResult.error, documentsResult.error, lessonsResult.error, assignmentsResult.error]
    .filter(Boolean)
    .map((error) => formatDatabaseError(error!.message))[0] ?? null;

  const submissionCountByStudent = (submissionRows ?? []).reduce<Record<string, number>>((acc, row) => {
    acc[row.student_id] = (acc[row.student_id] ?? 0) + 1;
    return acc;
  }, {});

  const studentList: StudentListItem[] = (students ?? []).map((student) =>
    toStudentListItem(student, submissionCountByStudent[student.id] ?? 0)
  );

  const studentOptions = studentList.map(({ id, full_name, class_grade }) => ({ id, full_name, class_grade }));
  const studentNameById = Object.fromEntries(studentOptions.map((student) => [student.id, student.full_name]));

  const grades: GradeRow[] = (gradeRows ?? []).map((grade) => ({
    ...grade,
    profiles: { full_name: studentNameById[grade.student_id] ?? 'Student' }
  }));

  const displayName = profile?.full_name || user.user_metadata?.full_name || 'Teacher';

  const activeStudentIds = (students ?? []).filter((student) => student.is_active !== false).map((student) => student.id);
  const submissionsToReview = countSubmissionsToReview(submissionRows ?? []);
  const inactiveStudents = countInactiveStudentsThisWeek(activeStudentIds, submissionRows ?? [], lessonViewRows);
  const todaySummary = buildTeacherTodaySummary(submissionsToReview, inactiveStudents);

  return (
    <section className="space-y-8">
      <Suspense fallback={null}>
        <DashboardScrollTarget />
      </Suspense>
      <DatabaseSetupAlert message={setupMessage} />
      <TeacherPlatformHealthLink />

      <PageHeader
        eyebrow="Teacher Dashboard / ናይ መምህር ዳሽቦርድ"
        title="ናይ ተማሃሮ ንጥፈታት መከታተሊ"
        description={`Welcome, ${displayName}. Create lessons, assign homework, schedule live classes, post announcements, review submissions, and manage grades.`}
        actions={
          <DashboardHeaderActions
            primary={
              <>
                <NotificationBell
                  initialNotifications={notifications}
                  initialUnreadCount={unreadNotificationCount}
                />
                <Badge variant="role">Teacher</Badge>
                <Badge>{displayName}</Badge>
              </>
            }
            secondary={
              <>
                <DashboardAccountLinks />
                <LogoutButton />
              </>
            }
          />
        }
      />

      <DashboardTodayStrip
        summary={todaySummary}
        action={
          submissionsToReview > 0
            ? { label: 'Review homework', href: '/teacher/dashboard?tab=homework' }
            : inactiveStudents > 0
              ? { label: 'View students', href: '/teacher/dashboard?tab=students' }
              : undefined
        }
      />

      <DashboardAlphabetCard href="/teacher/alphabet" roleLabel="Teacher" />

      <TeacherDashboardShell
        key={tab ?? 'overview'}
        studentList={studentList}
        studentCount={studentCount ?? studentList.length}
        studentOptions={studentOptions}
        grades={grades}
        documents={documents}
        lessons={lessons}
        assignments={assignments}
        liveClasses={liveClasses}
        announcements={announcements}
        initialTab={tab}
        highlightSubmissionId={submission}
      />
    </section>
  );
}
