import type { ClassGrade } from './classGrades';

/** Class levels that default to the simplified “Today” home (ages ~6–8). */
export const STUDENT_TODAY_MODE_GRADES: ClassGrade[] = ['Grade 1', 'Grade 2'];

export function usesStudentTodayMode(classGrade: ClassGrade | null | undefined) {
  return classGrade != null && STUDENT_TODAY_MODE_GRADES.includes(classGrade);
}

export function studentDashboardShowsFullView(
  classGrade: ClassGrade | null | undefined,
  viewParam: string | undefined
) {
  if (!usesStudentTodayMode(classGrade)) {
    return true;
  }
  return viewParam === 'full';
}

export function studentDashboardShowBackToToday(
  classGrade: ClassGrade | null | undefined,
  viewParam: string | undefined
) {
  return usesStudentTodayMode(classGrade) && viewParam === 'full';
}