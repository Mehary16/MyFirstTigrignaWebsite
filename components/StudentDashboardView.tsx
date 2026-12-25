import type { StudentDashboardData } from '../lib/loadStudentDashboard';
import { studentDashboardShowBackToToday, studentDashboardShowsFullView } from '../lib/studentDashboardMode';
import StudentDashboardFull from './student/StudentDashboardFull';
import StudentTodayHome from './student/StudentTodayHome';

type StudentDashboardViewProps = StudentDashboardData & {
  view?: string;
};

export default function StudentDashboardView({ view, ...data }: StudentDashboardViewProps) {
  const showFull = studentDashboardShowsFullView(data.classGrade, view);

  if (showFull) {
    return (
      <StudentDashboardFull {...data} showBackToToday={studentDashboardShowBackToToday(data.classGrade, view)} />
    );
  }

  return <StudentTodayHome {...data} />;
}