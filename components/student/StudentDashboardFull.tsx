import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import HomeworkSubmissionForm from '../StudentHomeworkForm';
import DashboardAlphabetCard from '../DashboardAlphabetCard';
import DashboardScrollTarget from '../DashboardScrollTarget';
import StudentSubmissionList from '../StudentSubmissionList';
import LogoutButton from '../LogoutButton';
import StudentMaterialSection from '../StudentMaterialSection';
import StudentLessonSection from '../StudentLessonSection';
import StudentAssignmentsList from '../StudentAssignmentsList';
import ProgressSummary from '../ProgressSummary';
import DashboardTodayStrip from '../DashboardTodayStrip';
import AnnouncementsFeed from '../AnnouncementsFeed';
import LiveClassSchedule from '../LiveClassSchedule';
import DatabaseSetupAlert from '../DatabaseSetupAlert';
import DashboardAccountLinks from '../DashboardAccountLinks';
import DashboardHeaderActions from '../DashboardHeaderActions';
import DashboardSectionNav from '../DashboardSectionNav';
import NotificationBell from '../NotificationBell';
import { Badge, PageHeader, Alert } from '../ui';
import type { StudentDashboardData } from '../../lib/loadStudentDashboard';
import { usesStudentTodayMode } from '../../lib/studentDashboardMode';

type StudentDashboardFullProps = StudentDashboardData & {
  showBackToToday?: boolean;
};

export default function StudentDashboardFull(props: StudentDashboardFullProps) {
  const {
    user,
    displayName,
    gradeLabel,
    classGrade,
    setupMessage,
    lessons,
    documentMaterials,
    mediaMaterials,
    submissions,
    grades,
    assignments,
    announcements,
    liveClasses,
    viewedLessonIds,
    notifications,
    unreadNotificationCount,
    submittedAssignmentIds,
    upcomingClasses,
    lessonsNotViewed,
    todaySummary,
    continueLesson,
    profileRole,
    homeworkDueThisWeek,
    showBackToToday = false
  } = props;

  const useSimpleNavLabels = showBackToToday || usesStudentTodayMode(classGrade);

  return (
    <section className="space-y-8">
      <Suspense fallback={null}>
        <DashboardScrollTarget />
      </Suspense>
      <DatabaseSetupAlert message={setupMessage} />

      {showBackToToday ? (
        <Link
          href="/student/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-brand-900 hover:text-brand-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to Today
        </Link>
      ) : null}

      <PageHeader
        eyebrow="Student Dashboard / ናይ ተማሃሮ ዳሽቦርድ"
        title={`Welcome, ${displayName}`}
        description={
          gradeLabel
            ? `Your ${gradeLabel} classroom — lessons, homework, and announcements for your class only.`
            : 'Watch lessons, download materials, submit homework, and track your progress.'
        }
        actions={
          <DashboardHeaderActions
            primary={
              <>
                <NotificationBell initialNotifications={notifications} initialUnreadCount={unreadNotificationCount} />
                <Badge>{displayName}</Badge>
                {gradeLabel ? <Badge variant="brand">{gradeLabel}</Badge> : null}
                <Badge variant="info">{profileRole}</Badge>
              </>
            }
            secondary={
              <>
                <DashboardAccountLinks />
                <LogoutButton variant="primary" />
              </>
            }
          />
        }
      />

      <DashboardAlphabetCard href="/student/alphabet" roleLabel="Student" />

      <DashboardSectionNav
        links={[
          { id: 'student-announcements', label: 'Announcements' },
          { id: 'student-assignments', label: 'Homework' },
          { id: 'student-lessons', label: 'Lessons' },
          { id: 'student-grades', label: useSimpleNavLabels ? 'My scores' : 'Grades' }
        ]}
      />

      <DashboardTodayStrip
        summary={todaySummary}
        action={
          continueLesson
            ? {
                label: 'Continue lesson',
                href: `/student/lessons/${continueLesson.id}`
              }
            : lessonsNotViewed > 0
              ? { label: 'View lessons', href: '#student-lessons' }
              : homeworkDueThisWeek > 0
                ? { label: 'View homework', href: '#student-assignments' }
                : undefined
        }
      />

      {!classGrade ? (
        <Alert variant="info" title="Class grade not assigned yet">
          Your teacher must assign you to your Grade level. Content is filtered by class grade. Contact your teacher if you are missing anything in your grade.
        </Alert>
      ) : null}

      <ProgressSummary
        lessonsViewed={viewedLessonIds.length}
        totalLessons={lessons.length}
        submissionsCount={submissions?.length ?? 0}
        gradesCount={grades?.length ?? 0}
        upcomingClasses={upcomingClasses}
      />

      <AnnouncementsFeed announcements={announcements ?? []} />

      <LiveClassSchedule classes={liveClasses ?? []} />

      <StudentAssignmentsList assignments={assignments ?? []} submittedAssignmentIds={submittedAssignmentIds} />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <StudentLessonSection lessons={lessons} viewedLessonIds={viewedLessonIds} gradeLabel={gradeLabel} />

          <StudentMaterialSection
            sectionId="student-materials-documents"
            title="Documents & Files"
            description="PDFs, Word, Excel, PowerPoint, images, and other files from your teacher."
            emptyMessage="No documents uploaded yet."
            materials={documentMaterials}
          />

          <StudentMaterialSection
            sectionId="student-materials-media"
            title="Video & Audio"
            description="Lesson recordings, clips, and audio materials from your teacher."
            emptyMessage="No video or audio uploaded yet."
            materials={mediaMaterials}
          />
        </div>

        <div className="space-y-6">
          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.06)]">
            <h2 className="text-2xl font-semibold text-slate-950">Homework Submission</h2>
            <p className="mt-2 text-slate-600">Submit a video link, short clip, image, or document for your teacher to review.</p>
            <div className="mt-6">
              <HomeworkSubmissionForm studentId={user.id} assignments={assignments ?? []} />
            </div>
          </section>

          <StudentSubmissionList studentId={user.id} initialSubmissions={submissions ?? []} />

          <section id="student-grades" className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.06)]">
            <h2 className="text-2xl font-semibold text-slate-950">{useSimpleNavLabels ? 'My scores' : 'Your Grades'}</h2>
            <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200">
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
                  {grades?.length ? (
                    grades.map((grade) => (
                      <tr key={grade.id} id={`grade-${grade.id}`}>
                        <td className="px-4 py-3 text-slate-900">{grade.title}</td>
                        <td className="px-4 py-3 font-semibold text-amber-800">{grade.grade}</td>
                        <td className="px-4 py-3 text-slate-600">{grade.feedback ?? '—'}</td>
                        <td className="px-4 py-3 text-slate-500">{new Date(grade.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                        No grades posted yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}