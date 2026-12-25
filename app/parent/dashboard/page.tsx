import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import LogoutButton from '../../../components/LogoutButton';
import ProgressSummary from '../../../components/ProgressSummary';
import AnnouncementsFeed from '../../../components/AnnouncementsFeed';
import LiveClassSchedule from '../../../components/LiveClassSchedule';
import ParentHomeworkView from '../../../components/ParentHomeworkView';
import DashboardTodayStrip from '../../../components/DashboardTodayStrip';
import DashboardScrollTarget from '../../../components/DashboardScrollTarget';
import DashboardAccountLinks from '../../../components/DashboardAccountLinks';
import DashboardHeaderActions from '../../../components/DashboardHeaderActions';
import DashboardSectionNav from '../../../components/DashboardSectionNav';
import NotificationBell from '../../../components/NotificationBell';
import { Badge, Card, EmptyState, PageHeader } from '../../../components/ui';
import { countUnreadNotifications, fetchNotificationsForUser } from '../../../lib/inAppNotifications';
import {
  fetchAnnouncements,
  fetchAssignments,
  fetchChildSubmissionsForParent,
  fetchLessonViews,
  fetchLessonsForDisplay,
  fetchLiveClasses
} from '../../../lib/safeQueries';
import { filterItemsByClassGrades, normalizeClassGrade, type ClassGrade } from '../../../lib/classGrades';
import { buildParentTodaySummary, countHomeworkMissing } from '../../../lib/dashboardToday';
import { countRelevantLiveClasses } from '../../../lib/liveClassWindow';
import { createServerSupabaseClient } from '../../../lib/supabaseServer';
import { getUserRole } from '../../../lib/roleAuth';
import { dashboardPathForRole } from '../../../lib/routes';

function countParentUpcomingClasses(liveClasses: { scheduled_at: string; duration_minutes: number }[]) {
  return countRelevantLiveClasses(liveClasses, Date.now());
}

type ChildSummary = {
  id: string;
  full_name: string;
  class_grade: ClassGrade | null;
  submission_count: number;
  grades: {
    id: string;
    title: string;
    grade: string;
    feedback: string | null;
    created_at: string;
  }[];
  submissions: Awaited<ReturnType<typeof fetchChildSubmissionsForParent>>['data'];
  lessonsViewed: number;
  totalLessons: number;
  homeworkMissing: number;
};

export default async function ParentDashboardPage() {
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

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .maybeSingle();

  const role = await getUserRole(supabase, user);

  if (role !== 'Parent') {
    redirect(dashboardPathForRole(role));
  }

  const [linksResult, announcementsResult, liveClassesResult, lessonsResult, notificationsResult, unreadNotificationsResult] =
    await Promise.all([
    supabase.from('parent_student_links').select('student_id').eq('parent_id', user.id),
    fetchAnnouncements(supabase),
    fetchLiveClasses(supabase),
    fetchLessonsForDisplay(supabase),
    fetchNotificationsForUser(supabase, user.id),
    countUnreadNotifications(supabase, user.id)
  ]);

  const studentIds = (linksResult.data ?? []).map((link) => link.student_id);
  const { data: studentProfiles } = studentIds.length
    ? await supabase.from('profiles').select('id, full_name, class_grade').in('id', studentIds)
    : { data: [] as { id: string; full_name: string; class_grade: string | null }[] };

  const childGrades = (studentProfiles ?? [])
    .map((student) => normalizeClassGrade(student.class_grade))
    .filter((grade): grade is ClassGrade => grade !== null);

  const announcements = filterItemsByClassGrades(announcementsResult.data ?? [], childGrades);
  const liveClasses = filterItemsByClassGrades(liveClassesResult.data ?? [], childGrades);
  const lessons = filterItemsByClassGrades(lessonsResult.data ?? [], childGrades);
  const notifications = notificationsResult.data ?? [];
  const unreadNotificationCount = unreadNotificationsResult.count ?? 0;

  const children: ChildSummary[] = [];

  for (const student of studentProfiles ?? []) {
    const classGrade = normalizeClassGrade(student.class_grade);
    const [{ count: submissionCount }, { data: grades }, submissionsResult, lessonViewsResult, assignmentsResult, childLessonsResult] =
      await Promise.all([
        supabase.from('submissions').select('*', { count: 'exact', head: true }).eq('student_id', student.id),
        supabase
          .from('grades')
          .select('id, title, grade, feedback, created_at')
          .eq('student_id', student.id)
          .order('created_at', { ascending: false }),
        fetchChildSubmissionsForParent(supabase, student.id),
        fetchLessonViews(supabase, student.id),
        fetchAssignments(supabase, classGrade),
        fetchLessonsForDisplay(supabase, classGrade)
      ]);

    const submittedAssignmentIds = (submissionsResult.data ?? [])
      .map((item) => item.assignment_id)
      .filter((id): id is string => Boolean(id));
    const childTotalLessons = childLessonsResult.data?.length ?? 0;

    children.push({
      id: student.id,
      full_name: student.full_name,
      class_grade: classGrade,
      submission_count: submissionCount ?? 0,
      grades: grades ?? [],
      submissions: submissionsResult.data,
      lessonsViewed: lessonViewsResult.data.length,
      totalLessons: childTotalLessons,
      homeworkMissing: countHomeworkMissing(assignmentsResult.data ?? [], submittedAssignmentIds)
    });
  }

  const displayName = profile?.full_name || user.user_metadata?.full_name || 'Parent';
  const totalLessons = lessons.length;
  const upcomingClasses = countParentUpcomingClasses(liveClasses);

  const totalSubmissions = children.reduce((sum, child) => sum + child.submission_count, 0);
  const totalGrades = children.reduce((sum, child) => sum + child.grades.length, 0);
  const totalLessonsViewed = children.reduce((sum, child) => sum + child.lessonsViewed, 0);
  const parentTodaySummaries = children.map((child) =>
    buildParentTodaySummary(child.full_name, child.lessonsViewed, child.totalLessons, child.homeworkMissing)
  );

  return (
    <section className="space-y-8">
      <Suspense fallback={null}>
        <DashboardScrollTarget />
      </Suspense>
      <PageHeader
        eyebrow="Parent Dashboard / ናይ ወለዲ ዳሽቦርድ"
        title={`Welcome, ${displayName}`}
        description="See how your children are doing in Tigrigna class."
        actions={
          <DashboardHeaderActions
            primary={
              <>
                <NotificationBell
                  initialNotifications={notifications}
                  initialUnreadCount={unreadNotificationCount}
                />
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

      <DashboardSectionNav
        links={[
          { id: 'student-announcements', label: 'Announcements' },
          { id: 'student-live-classes', label: 'Live classes' }
        ]}
      />

      {children.length > 0 ? (
        <DashboardTodayStrip
          summary={parentTodaySummaries[0] ?? ''}
          summaries={parentTodaySummaries.length > 1 ? parentTodaySummaries : undefined}
        />
      ) : null}

      {children.length > 0 && (
        <ProgressSummary
          label="Family Progress Summary"
          lessonsViewed={totalLessonsViewed}
          totalLessons={totalLessons * children.length}
          submissionsCount={totalSubmissions}
          gradesCount={totalGrades}
          upcomingClasses={upcomingClasses}
        />
      )}

      <AnnouncementsFeed announcements={announcements} />

      <LiveClassSchedule classes={liveClasses} />

      {!children.length ? (
        <EmptyState
          title="No children linked yet"
          description="Ask your teacher to link your parent account to your child's student account."
        />
      ) : (
        children.map((child) => (
          <Card key={child.id} variant="elevated">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-slate-950">{child.full_name}</h2>
                <p className="text-sm text-slate-600">
                  {child.lessonsViewed}/{child.totalLessons} lessons viewed · {child.submission_count} homework submission(s)
                </p>
              </div>
              <Badge variant="brand">{child.grades.length} grade record(s)</Badge>
            </div>

            <ParentHomeworkView submissions={child.submissions} childName={child.full_name} />

            <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Assignment</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Grade</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Feedback</th>
                    <th className="px-4 py-3 text-left font-semibold text-slate-700">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {child.grades.length ? (
                    child.grades.map((grade) => (
                      <tr key={grade.id}>
                        <td className="px-4 py-3 text-slate-900">{grade.title}</td>
                        <td className="px-4 py-3 font-semibold text-amber-800">{grade.grade}</td>
                        <td className="px-4 py-3 text-slate-600">{grade.feedback ?? '—'}</td>
                        <td className="px-4 py-3 text-slate-500">{new Date(grade.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                        No grades posted yet for {child.full_name}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        ))
      )}
    </section>
  );
}

