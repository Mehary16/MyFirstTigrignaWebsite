export type TeacherTab = 'overview' | 'students' | 'homework' | 'teaching' | 'grades' | 'communication';

const TABS: TeacherTab[] = ['overview', 'students', 'homework', 'teaching', 'grades', 'communication'];

export function parseTeacherTab(value?: string | null): TeacherTab {
  return TABS.includes(value as TeacherTab) ? (value as TeacherTab) : 'overview';
}

export function teacherDashboardHref(tab: TeacherTab, submissionId?: string | null) {
  const params = new URLSearchParams();
  params.set('tab', tab);
  if (submissionId?.trim()) {
    params.set('submission', submissionId.trim());
  }
  return `/teacher/dashboard?${params.toString()}`;
}