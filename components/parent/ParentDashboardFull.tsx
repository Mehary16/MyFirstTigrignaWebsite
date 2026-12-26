import Link from 'next/link';
import { Suspense } from 'react';
import AnnouncementsFeed from '../AnnouncementsFeed';
import DashboardScrollTarget from '../DashboardScrollTarget';
import DashboardSectionNav from '../DashboardSectionNav';
import DashboardTodayStrip from '../DashboardTodayStrip';
import LiveClassSchedule from '../LiveClassSchedule';
import ParentHomeworkView from '../ParentHomeworkView';
import ProgressSummary from '../ProgressSummary';
import DatabaseSetupAlert from '../DatabaseSetupAlert';
import DashboardAccountLinks from '../DashboardAccountLinks';
import DashboardHeaderActions from '../DashboardHeaderActions';
import LogoutButton from '../LogoutButton';
import NotificationBell from '../NotificationBell';
import { Badge, Card, EmptyState, PageHeader } from '../ui';
import type { ParentDashboardData } from '../../lib/loadParentDashboard';
import { parentTodaySummariesForChildren } from '../../lib/loadParentDashboard';

export default function ParentDashboardFull({
  displayName,
  setupMessage,
  notifications,
  unreadNotificationCount,
  children,
  announcements,
  liveClasses,
  totalLessonsCatalog,
  upcomingClasses
}: ParentDashboardData) {
  const summaries = parentTodaySummariesForChildren(children);
  const totalSubmissions = children.reduce((sum, child) => sum + child.submission_count, 0);
  const totalGrades = children.reduce((sum, child) => sum + child.grades.length, 0);
  const totalLessonsViewed = children.reduce((sum, child) => sum + child.lessonsViewed, 0);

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
                <Link href="/parent/dashboard" className="link-button-secondary text-sm">
                  Back to this week
                </Link>
                <DashboardAccountLinks />
                <LogoutButton />
              </>
            }
          />
        }
      />

      {setupMessage ? <DatabaseSetupAlert message={setupMessage} /> : null}

      <DashboardSectionNav
        links={[
          { id: 'student-announcements', label: 'Announcements' },
          { id: 'student-live-classes', label: 'Live classes' }
        ]}
      />

      {children.length > 0 ? (
        <DashboardTodayStrip summary={summaries[0] ?? ''} summaries={summaries.length > 1 ? summaries : undefined} />
      ) : null}

      {children.length > 0 && (
        <ProgressSummary
          label="Family Progress Summary"
          lessonsViewed={totalLessonsViewed}
          totalLessons={totalLessonsCatalog * children.length}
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
          <Card key={child.id} variant="elevated" id={`child-${child.id}`}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-slate-950">{child.full_name}</h2>
                <p className="text-sm text-slate-600">
                  {child.lessonsViewed}/{child.totalLessons} lessons viewed · {child.submission_count} homework
                  submission(s)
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