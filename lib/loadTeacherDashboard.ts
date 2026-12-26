import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import type { GradeRow, StudentOption } from '../components/TeacherGradeManager';
import type { LessonRow } from '../components/TeacherLessonList';
import type { AssignmentRow } from '../components/TeacherAssignmentManager';
import type { LiveClassRow } from '../components/TeacherLiveClassManager';
import type { AnnouncementRow } from '../components/TeacherAnnouncementManager';
import { isTeacherUser } from './auth';
import { buildTeacherTodaySummary, countInactiveStudentsThisWeek, countSubmissionsToReview } from './dashboardToday';
import { countUnreadNotifications, fetchNotificationsForUser } from './inAppNotifications';
import { getUserRole } from './roleAuth';
import { dashboardPathForRole } from './routes';
import {
  fetchAnnouncements,
  fetchAssignments,
  fetchLessonsForDisplay,
  fetchLiveClasses
} from './safeQueries';
import { createServerSupabaseClient } from './supabaseServer';
import { formatDatabaseError } from './supabaseErrors';
import type { StudentListItem } from './studentList';
import { toStudentListItem } from './studentList';
import type { MaterialRow } from './teacherMaterials';
import { parseTeacherTab, type TeacherTab } from './teacherDashboardTabs';

export type TeacherDashboardShellData = {
  studentList: StudentListItem[];
  studentCount: number;
  studentOptions: StudentOption[];
  grades: GradeRow[];
  documents: MaterialRow[];
  lessons: LessonRow[];
  assignments: AssignmentRow[];
  liveClasses: LiveClassRow[];
  announcements: AnnouncementRow[];
};

export type TeacherDashboardPageData = {
  displayName: string;
  setupMessage: string | null;
  todaySummary: string;
  submissionsToReview: number;
  inactiveStudents: number;
  notifications: Awaited<ReturnType<typeof fetchNotificationsForUser>>['data'];
  unreadNotificationCount: number;
  shell: TeacherDashboardShellData;
  tabCounts: {
    students: number;
    assignments: number;
    announcements: number;
    upcomingLive: number;
  };
};

async function requireTeacherUser() {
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

  return { supabase, user, profile };
}

function gradesWithStudentNames(
  gradeRows: { id: string; student_id: string; title: string; grade: string; feedback: string | null; created_at: string }[],
  studentNameById: Record<string, string>
): GradeRow[] {
  return gradeRows.map((grade) => ({
    ...grade,
    profiles: { full_name: studentNameById[grade.student_id] ?? 'Student' }
  }));
}

async function loadTeacherCore(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>, user: User) {
  const nowIso = new Date().toISOString();

  const [studentsResult, submissionsResult, lessonViewsResult, notificationsResult, unreadNotificationsResult, assignmentCountResult, announcementCountResult, upcomingLiveCountResult] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, email, class_grade, created_at, is_active, suspended_reason', { count: 'exact' })
        .eq('role', 'Student')
        .order('created_at', { ascending: false }),
      supabase.from('submissions').select('id, student_id, teacher_feedback, created_at').order('created_at', { ascending: false }),
      supabase.from('lesson_views').select('student_id, viewed_at'),
      fetchNotificationsForUser(supabase, user.id),
      countUnreadNotifications(supabase, user.id),
      supabase.from('assignments').select('*', { count: 'exact', head: true }),
      supabase.from('announcements').select('*', { count: 'exact', head: true }),
      supabase
        .from('live_classes')
        .select('*', { count: 'exact', head: true })
        .gte('scheduled_at', nowIso)
    ]);

  const submissionRows = submissionsResult.data ?? [];
  const submissionCountByStudent = submissionRows.reduce<Record<string, number>>((acc, row) => {
    acc[row.student_id] = (acc[row.student_id] ?? 0) + 1;
    return acc;
  }, {});

  const studentList: StudentListItem[] = (studentsResult.data ?? []).map((student) =>
    toStudentListItem(student, submissionCountByStudent[student.id] ?? 0)
  );

  const studentOptions = studentList.map(({ id, full_name, class_grade }) => ({ id, full_name, class_grade }));
  const studentNameById = Object.fromEntries(studentOptions.map((student) => [student.id, student.full_name]));

  const activeStudentIds = (studentsResult.data ?? [])
    .filter((student) => student.is_active !== false)
    .map((student) => student.id);

  const submissionsToReview = countSubmissionsToReview(submissionRows);
  const lessonViewRows = lessonViewsResult.error ? [] : lessonViewsResult.data ?? [];
  const inactiveStudents = countInactiveStudentsThisWeek(activeStudentIds, submissionRows, lessonViewRows);

  return {
    studentList,
    studentCount: studentsResult.count ?? studentList.length,
    studentOptions,
    studentNameById,
    todaySummary: buildTeacherTodaySummary(submissionsToReview, inactiveStudents),
    submissionsToReview,
    inactiveStudents,
    notifications: notificationsResult.data,
    unreadNotificationCount: unreadNotificationsResult.count,
    tabCounts: {
      assignments: assignmentCountResult.count ?? 0,
      announcements: announcementCountResult.count ?? 0,
      upcomingLive: upcomingLiveCountResult.count ?? 0
    },
    coreErrors: [submissionsResult.error, lessonViewsResult.error].filter(Boolean)
  };
}

async function loadTeacherTabSlice(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  tab: TeacherTab,
  studentNameById: Record<string, string>
): Promise<{
  grades: GradeRow[];
  documents: MaterialRow[];
  lessons: LessonRow[];
  assignments: AssignmentRow[];
  liveClasses: LiveClassRow[];
  announcements: AnnouncementRow[];
  tabErrors: ({ message: string } | null)[];
}> {
  const empty = {
    grades: [] as GradeRow[],
    documents: [] as MaterialRow[],
    lessons: [] as LessonRow[],
    assignments: [] as AssignmentRow[],
    liveClasses: [] as LiveClassRow[],
    announcements: [] as AnnouncementRow[],
    tabErrors: [] as ({ message: string } | null)[]
  };

  if (tab === 'students') {
    return empty;
  }

  if (tab === 'homework') {
    const assignmentsResult = await fetchAssignments(supabase);
    return {
      ...empty,
      assignments: assignmentsResult.data ?? [],
      tabErrors: [assignmentsResult.error]
    };
  }

  if (tab === 'teaching') {
    const [lessonsResult, documentsResult] = await Promise.all([
      fetchLessonsForDisplay(supabase),
      supabase
        .from('documents')
        .select('id, title, file_url, external_link, material_category, file_name, created_at')
        .order('created_at', { ascending: false })
    ]);
    return {
      ...empty,
      lessons: lessonsResult.data ?? [],
      documents: (documentsResult.data ?? []) as MaterialRow[],
      tabErrors: [lessonsResult.error, documentsResult.error]
    };
  }

  if (tab === 'grades') {
    const gradesResult = await supabase
      .from('grades')
      .select('id, student_id, title, grade, feedback, created_at')
      .order('created_at', { ascending: false });
    return {
      ...empty,
      grades: gradesWithStudentNames(gradesResult.data ?? [], studentNameById),
      tabErrors: [gradesResult.error]
    };
  }

  if (tab === 'communication') {
    const [announcementsResult, liveClassesResult] = await Promise.all([
      fetchAnnouncements(supabase),
      fetchLiveClasses(supabase)
    ]);
    return {
      ...empty,
      announcements: announcementsResult.data ?? [],
      liveClasses: liveClassesResult.data ?? [],
      tabErrors: [announcementsResult.error, liveClassesResult.error]
    };
  }

  const [assignmentsResult, lessonsResult, announcementsResult, liveClassesResult] = await Promise.all([
    fetchAssignments(supabase),
    fetchLessonsForDisplay(supabase),
    fetchAnnouncements(supabase),
    fetchLiveClasses(supabase)
  ]);

  return {
    grades: [],
    documents: [],
    lessons: lessonsResult.data ?? [],
    assignments: assignmentsResult.data ?? [],
    liveClasses: liveClassesResult.data ?? [],
    announcements: announcementsResult.data ?? [],
    tabErrors: [assignmentsResult.error, lessonsResult.error, announcementsResult.error, liveClassesResult.error]
  };
}

export async function loadTeacherDashboardPage(tabParam?: string | null): Promise<TeacherDashboardPageData> {
  const tab = parseTeacherTab(tabParam);
  const { supabase, user, profile } = await requireTeacherUser();
  const core = await loadTeacherCore(supabase, user);
  const tabSlice = await loadTeacherTabSlice(supabase, tab, core.studentNameById);

  const setupMessage =
    [...core.coreErrors, ...tabSlice.tabErrors]
      .filter(Boolean)
      .map((error) => formatDatabaseError(error!.message))[0] ?? null;

  const displayName = profile?.full_name || user.user_metadata?.full_name || 'Teacher';

  return {
    displayName,
    setupMessage,
    todaySummary: core.todaySummary,
    submissionsToReview: core.submissionsToReview,
    inactiveStudents: core.inactiveStudents,
    notifications: core.notifications,
    unreadNotificationCount: core.unreadNotificationCount,
    tabCounts: {
      students: core.studentCount,
      assignments: core.tabCounts.assignments,
      announcements: core.tabCounts.announcements,
      upcomingLive: core.tabCounts.upcomingLive
    },
    shell: {
      studentList: core.studentList,
      studentCount: core.studentCount,
      studentOptions: core.studentOptions,
      grades: tabSlice.grades,
      documents: tabSlice.documents,
      lessons: tabSlice.lessons,
      assignments: tabSlice.assignments,
      liveClasses: tabSlice.liveClasses,
      announcements: tabSlice.announcements
    }
  };
}