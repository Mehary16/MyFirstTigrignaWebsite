import { redirect } from 'next/navigation';
import type { ClassGrade } from './classGrades';
import { filterItemsByClassGrades, normalizeClassGrade } from './classGrades';
import { buildParentTodaySummary, countHomeworkMissing } from './dashboardToday';
import { countRelevantLiveClasses } from './liveClassWindow';
import { countUnreadNotifications, fetchNotificationsForUser } from './inAppNotifications';
import { parentDashboardShowsFullView } from './parentDashboardMode';
import { getUserRole } from './roleAuth';
import { dashboardPathForRole } from './routes';
import {
  fetchAnnouncements,
  fetchAssignments,
  fetchChildSubmissionsForParent,
  fetchLessonViews,
  fetchLessonsForDisplay,
  fetchLiveClasses,
  firstQueryError
} from './safeQueries';
import { createServerSupabaseClient } from './supabaseServer';

export type ParentChildGradeRow = {
  id: string;
  title: string;
  grade: string;
  feedback: string | null;
  created_at: string;
};

export type ParentChildSummary = {
  id: string;
  full_name: string;
  class_grade: ClassGrade | null;
  submission_count: number;
  grades: ParentChildGradeRow[];
  submissions: Awaited<ReturnType<typeof fetchChildSubmissionsForParent>>['data'];
  lessonsViewed: number;
  totalLessons: number;
  homeworkMissing: number;
};

export type ParentDashboardData = {
  displayName: string;
  setupMessage: string | null;
  notifications: Awaited<ReturnType<typeof fetchNotificationsForUser>>['data'];
  unreadNotificationCount: number;
  children: ParentChildSummary[];
  announcements: Awaited<ReturnType<typeof fetchAnnouncements>>['data'];
  liveClasses: Awaited<ReturnType<typeof fetchLiveClasses>>['data'];
  lessons: Awaited<ReturnType<typeof fetchLessonsForDisplay>>['data'];
  totalLessonsCatalog: number;
  upcomingClasses: number;
};

async function requireParentUser() {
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

  const role = await getUserRole(supabase, user);

  if (role !== 'Parent') {
    redirect(dashboardPathForRole(role));
  }

  const displayName = profile?.full_name || user.user_metadata?.full_name || 'Parent';

  return { supabase, user, displayName };
}

async function loadLinkedStudents(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  parentId: string
) {
  const linksResult = await supabase.from('parent_student_links').select('student_id').eq('parent_id', parentId);
  const studentIds = (linksResult.data ?? []).map((link) => link.student_id);

  const { data: studentProfiles } = studentIds.length
    ? await supabase.from('profiles').select('id, full_name, class_grade').in('id', studentIds)
    : { data: [] as { id: string; full_name: string; class_grade: string | null }[] };

  return { studentProfiles: studentProfiles ?? [], linksError: linksResult.error };
}

async function loadChildMetrics(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  student: { id: string; full_name: string; class_grade: string | null },
  showFull: boolean
): Promise<ParentChildSummary> {
  const classGrade = normalizeClassGrade(student.class_grade);

  if (!showFull) {
    const [lessonViewsResult, assignmentsResult, submissionsMeta, childLessonsResult] = await Promise.all([
      fetchLessonViews(supabase, student.id),
      fetchAssignments(supabase, classGrade),
      supabase.from('submissions').select('assignment_id').eq('student_id', student.id),
      fetchLessonsForDisplay(supabase, classGrade)
    ]);

    const submittedAssignmentIds = (submissionsMeta.data ?? [])
      .map((item) => item.assignment_id)
      .filter((id): id is string => Boolean(id));

    return {
      id: student.id,
      full_name: student.full_name,
      class_grade: classGrade,
      submission_count: submissionsMeta.data?.length ?? 0,
      grades: [],
      submissions: [],
      lessonsViewed: lessonViewsResult.data.length,
      totalLessons: childLessonsResult.data?.length ?? 0,
      homeworkMissing: countHomeworkMissing(assignmentsResult.data ?? [], submittedAssignmentIds)
    };
  }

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

  return {
    id: student.id,
    full_name: student.full_name,
    class_grade: classGrade,
    submission_count: submissionCount ?? 0,
    grades: grades ?? [],
    submissions: submissionsResult.data,
    lessonsViewed: lessonViewsResult.data.length,
    totalLessons: childLessonsResult.data?.length ?? 0,
    homeworkMissing: countHomeworkMissing(assignmentsResult.data ?? [], submittedAssignmentIds)
  };
}

export async function loadParentDashboardData(view?: string): Promise<ParentDashboardData> {
  const showFull = parentDashboardShowsFullView(view);
  const { supabase, user, displayName } = await requireParentUser();

  const [linked, notificationsResult, unreadNotificationsResult] = await Promise.all([
    loadLinkedStudents(supabase, user.id),
    fetchNotificationsForUser(supabase, user.id),
    countUnreadNotifications(supabase, user.id)
  ]);

  const childGrades = linked.studentProfiles
    .map((student) => normalizeClassGrade(student.class_grade))
    .filter((grade): grade is ClassGrade => grade !== null);

  const children = await Promise.all(
    linked.studentProfiles.map((student) => loadChildMetrics(supabase, student, showFull))
  );

  let announcements: ParentDashboardData['announcements'] = [];
  let liveClasses: ParentDashboardData['liveClasses'] = [];
  let lessons: ParentDashboardData['lessons'] = [];
  const extraErrors: ({ message: string } | null)[] = [];

  if (showFull) {
    const [announcementsResult, liveClassesResult, lessonsResult] = await Promise.all([
      fetchAnnouncements(supabase),
      fetchLiveClasses(supabase),
      fetchLessonsForDisplay(supabase)
    ]);
    announcements = filterItemsByClassGrades(announcementsResult.data ?? [], childGrades);
    liveClasses = filterItemsByClassGrades(liveClassesResult.data ?? [], childGrades);
    lessons = filterItemsByClassGrades(lessonsResult.data ?? [], childGrades);
    extraErrors.push(announcementsResult.error, liveClassesResult.error, lessonsResult.error);
  }

  const setupMessage = firstQueryError([linked.linksError, ...extraErrors]);

  const upcomingClasses = countRelevantLiveClasses(liveClasses, Date.now());

  return {
    displayName,
    setupMessage,
    notifications: notificationsResult.data,
    unreadNotificationCount: unreadNotificationsResult.count ?? 0,
    children,
    announcements,
    liveClasses,
    lessons,
    totalLessonsCatalog: lessons.length,
    upcomingClasses
  };
}

export function parentTodaySummariesForChildren(children: ParentChildSummary[]) {
  return children.map((child) =>
    buildParentTodaySummary(child.full_name, child.lessonsViewed, child.totalLessons, child.homeworkMissing)
  );
}