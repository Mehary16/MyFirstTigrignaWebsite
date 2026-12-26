import Link from 'next/link';
import DashboardTodayStrip from '../DashboardTodayStrip';
import DatabaseSetupAlert from '../DatabaseSetupAlert';
import DashboardAccountLinks from '../DashboardAccountLinks';
import DashboardHeaderActions from '../DashboardHeaderActions';
import LogoutButton from '../LogoutButton';
import NotificationBell from '../NotificationBell';
import { Badge, EmptyState, PageHeader } from '../ui';
import type { ParentDashboardData } from '../../lib/loadParentDashboard';
import { parentTodaySummariesForChildren } from '../../lib/loadParentDashboard';
import { parentDashboardHrefFull } from '../../lib/parentDashboardMode';
import { cn } from '../../lib/cn';

export default function ParentTodayHome({
  displayName,
  setupMessage,
  notifications,
  unreadNotificationCount,
  children
}: ParentDashboardData) {
  const summaries = parentTodaySummariesForChildren(children);

  return (
    <section className="space-y-8">
      <PageHeader
        eyebrow="Parent Dashboard / ናይ ወለዲ ዳሽቦርድ"
        title={`Welcome, ${displayName}`}
        description="A quick look at how your children are doing this week."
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

      {setupMessage ? <DatabaseSetupAlert message={setupMessage} /> : null}

      {children.length > 0 ? (
        <DashboardTodayStrip summary={summaries[0] ?? ''} summaries={summaries.length > 1 ? summaries : undefined} />
      ) : (
        <EmptyState
          title="No children linked yet"
          description="Ask your teacher to link your parent account to your child's student account."
        />
      )}

      {children.length > 0 ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-semibold text-slate-950">Your children</h2>
            <Link href={parentDashboardHrefFull()} className="link-button-secondary text-center text-sm">
              Open full family dashboard
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {children.map((child) => (
              <li key={child.id}>
                <Link
                  href={parentDashboardHrefFull(`child-${child.id}`)}
                  className={cn(
                    'flex h-full flex-col gap-3 rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900/30'
                  )}
                >
                  <div>
                    <h3 className="text-lg font-semibold text-slate-950">{child.full_name}</h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {child.lessonsViewed}/{child.totalLessons} lessons viewed
                      {child.homeworkMissing > 0
                        ? ` · ${child.homeworkMissing} homework missing`
                        : ' · homework on track'}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-brand-800">View homework & grades →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}