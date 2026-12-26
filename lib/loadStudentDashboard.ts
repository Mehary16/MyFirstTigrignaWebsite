import { redirect } from 'next/navigation';
import type { ClassGrade } from './classGrades';
import { CLASS_GRADE_LABELS, normalizeClassGrade } from './classGrades';
import { isStudentSuspended } from './auth';
import { getUserRole } from './roleAuth';
import { dashboardPathForRole } from './routes';
import {
  fetchAnnouncements,
  fetchAssignments,
  fetchDocumentsForDisplay,
  fetchLessonViews,
  fetchLiveClasses,
  fetchStudentGrades,
  fetchStudentSubmissions,
  firstQueryError
} from './safeQueries';
import { loadLessonsForStudent } from './loadLessonsForStudent';
import { countUnreadNotifications, fetchNotificationsForUser } from './inAppNotifications';
import { splitStudentMaterials } from './teacherMaterials';
import { createServerSupabaseClient } from './supabaseServer';
import {
  buildStudentTodaySummary,
  countHomeworkDueThisWeek,
  countLessonsNotViewed,
  findContinueLesson
} from './dashboardToday';
import { countRelevantLiveClasses } from './liveClassWindow';
import { studentDashboardShowsFullView } from './studentDashboardMode';
import type { User } from '@supabase/supabase-js';

export type StudentDashboardData = {
  user: User;
  userEmail: string;
  displayName: string;
  gradeLabel: string | null;
  classGrade: ClassGrade | null;
  setupMessage: string | null;
  lessons: Awaited<ReturnType<typeof loadLessonsForStudent>>;
  documentMaterials: ReturnType<typeof splitStudentMaterials>['documents'];
  mediaMaterials: ReturnType<typeof splitStudentMaterials>['media'];
  submissions: Awaited<ReturnType<typeof fetchStudentSubmissions>>['data'];
  grades: Awaited<ReturnType<typeof fetchStudentGrades>>['data'];
  assignments: Awaited<ReturnType<typeof fetchAssignments>>['data'];
  announcements: Awaited<ReturnType<typeof fetchAnnouncements>>['data'];
  liveClasses: Awaited<ReturnType<typeof fetchLiveClasses>>['data'];
  viewedLessonIds: string[];
  notifications: Awaited<ReturnType<typeof fetchNotificationsForUser>>['data'];
  unreadNotificationCount: number;
  submittedAssignmentIds: string[];
  upcomingClasses: number;
  homeworkDueThisWeek: number;
  lessonsNotViewed: number;
  todaySummary: string;
  continueLesson: ReturnType<typeof findContinueLesson>;
  profileRole: string | null;
};

export async function loadStudentDashboardData(view?: string): Promise<StudentDashboardData> {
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

  const userEmail = user.email ?? '';

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('full_name, role, is_active, class_grade')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  const role = await getUserRole(supabase, user);

  if (role !== 'Student') {
    redirect(dashboardPathForRole(role));
  }

  if (isStudentSuspended(profile)) {
    redirect('/suspended');
  }

  const classGrade = normalizeClassGrade(profile?.class_grade);
  const nowMs = Date.now();
  const showFull = studentDashboardShowsFullView(classGrade, view);

  const [lessons, lessonViewsResult, notificationsResult, unreadNotificationsResult] = await Promise.all([
    loadLessonsForStudent(supabase, classGrade),
    fetchLessonViews(supabase, user.id),
    fetchNotificationsForUser(supabase, user.id),
    countUnreadNotifications(supabase, user.id)
  ]);

  const [
    documentsResult,
    submissionsResult,
    gradesResult,
    assignmentsResult,
    announcementsResult,
    liveClassesResult
  ] = showFull
    ? await Promise.all([
        fetchDocumentsForDisplay(supabase, classGrade),
        fetchStudentSubmissions(supabase, user.id),
        fetchStudentGrades(supabase, user.id),
        fetchAssignments(supabase, classGrade),
        fetchAnnouncements(supabase, classGrade),
        fetchLiveClasses(supabase, classGrade)
      ])
    : await Promise.all([
        Promise.resolve({ data: [], error: null }),
        Promise.resolve({ data: [], error: null }),
        Promise.resolve({ data: [], error: null }),
        fetchAssignments(supabase, classGrade),
        Promise.resolve({ data: [], error: null }),
        Promise.resolve({ data: [], error: null })
      ]);

  const setupMessage = firstQueryError([
    profileError,
    ...(showFull
      ? [
          documentsResult.error,
          submissionsResult.error,
          gradesResult.error,
          assignmentsResult.error,
          announcementsResult.error,
          liveClassesResult.error,
          lessonViewsResult.error
        ]
      : [assignmentsResult.error, lessonViewsResult.error])
  ]);

  const displayName = profile?.full_name || user.user_metadata?.full_name || 'Student';
  const gradeLabel = classGrade ? CLASS_GRADE_LABELS[classGrade] : null;
  const { documents: documentMaterials, media: mediaMaterials } = splitStudentMaterials(documentsResult.data ?? []);
  const submittedAssignmentIds = (submissionsResult.data ?? [])
    .map((item) => item.assignment_id)
    .filter((id): id is string => Boolean(id));
  const upcomingClasses = countRelevantLiveClasses(liveClassesResult.data ?? [], nowMs);
  const homeworkDueThisWeek = countHomeworkDueThisWeek(assignmentsResult.data ?? [], submittedAssignmentIds);
  const lessonsNotViewed = countLessonsNotViewed(lessons.length, lessonViewsResult.data);
  const continueLesson = findContinueLesson(lessons, lessonViewsResult.data);
  const todaySummary = buildStudentTodaySummary({
    homeworkDueThisWeek,
    lessonsNotViewed,
    continueLessonTitle: continueLesson?.title ?? null
  });

  return {
    user,
    userEmail,
    displayName,
    gradeLabel,
    classGrade,
    setupMessage,
    lessons,
    documentMaterials,
    mediaMaterials,
    submissions: submissionsResult.data,
    grades: gradesResult.data,
    assignments: assignmentsResult.data,
    announcements: announcementsResult.data,
    liveClasses: liveClassesResult.data,
    viewedLessonIds: lessonViewsResult.data,
    notifications: notificationsResult.data,
    unreadNotificationCount: unreadNotificationsResult.count,
    submittedAssignmentIds,
    upcomingClasses,
    homeworkDueThisWeek,
    lessonsNotViewed,
    todaySummary,
    continueLesson,
    profileRole: profile?.role ?? 'Student'
  };
}