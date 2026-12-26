import { Suspense } from 'react';
import DashboardAlphabetCard from '../../../components/DashboardAlphabetCard';
import DashboardScrollTarget from '../../../components/DashboardScrollTarget';
import TeacherDashboardShell from '../../../components/TeacherDashboardShell';
import NotificationBell from '../../../components/NotificationBell';
import DashboardAccountLinks from '../../../components/DashboardAccountLinks';
import DashboardHeaderActions from '../../../components/DashboardHeaderActions';
import LogoutButton from '../../../components/LogoutButton';
import DatabaseSetupAlert from '../../../components/DatabaseSetupAlert';
import TeacherPlatformHealthLink from '../../../components/TeacherPlatformHealthLink';
import DashboardTodayStrip from '../../../components/DashboardTodayStrip';
import { Badge, PageHeader } from '../../../components/ui';
import { loadTeacherDashboardPage } from '../../../lib/loadTeacherDashboard';
import { teacherDashboardHref } from '../../../lib/teacherDashboardTabs';

export default async function TeacherDashboardPage({
  searchParams
}: {
  searchParams: Promise<{ tab?: string; submission?: string }>;
}) {
  const { tab, submission } = await searchParams;
  const data = await loadTeacherDashboardPage(tab);

  return (
    <section className="space-y-8">
      <Suspense fallback={null}>
        <DashboardScrollTarget />
      </Suspense>
      <DatabaseSetupAlert message={data.setupMessage} />
      <TeacherPlatformHealthLink />

      <PageHeader
        eyebrow="Teacher Dashboard / ናይ መምህር ዳሽቦርድ"
        title="ናይ ተማሃሮ ንጥፈታት መከታተሊ"
        description={`Welcome, ${data.displayName}. Create lessons, assign homework, schedule live classes, post announcements, review submissions, and manage grades.`}
        actions={
          <DashboardHeaderActions
            primary={
              <>
                <NotificationBell
                  initialNotifications={data.notifications}
                  initialUnreadCount={data.unreadNotificationCount}
                />
                <Badge variant="role">Teacher</Badge>
                <Badge>{data.displayName}</Badge>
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
        summary={data.todaySummary}
        action={
          data.submissionsToReview > 0
            ? { label: 'Review homework', href: teacherDashboardHref('homework') }
            : data.inactiveStudents > 0
              ? { label: 'View students', href: teacherDashboardHref('students') }
              : undefined
        }
      />

      <DashboardAlphabetCard href="/teacher/alphabet" roleLabel="Teacher" />

      <TeacherDashboardShell
        key={tab ?? 'overview'}
        {...data.shell}
        tabCounts={data.tabCounts}
        initialTab={tab}
        highlightSubmissionId={submission}
      />
    </section>
  );
}