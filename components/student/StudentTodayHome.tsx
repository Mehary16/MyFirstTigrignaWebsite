import type { ReactNode } from 'react';
import Link from 'next/link';
import { BookOpen, ClipboardList, Sparkles } from 'lucide-react';
import DashboardAlphabetCard from '../DashboardAlphabetCard';
import DatabaseSetupAlert from '../DatabaseSetupAlert';
import DashboardAccountLinks from '../DashboardAccountLinks';
import DashboardHeaderActions from '../DashboardHeaderActions';
import LogoutButton from '../LogoutButton';
import NotificationBell from '../NotificationBell';
import { Badge, PageHeader } from '../ui';
import type { StudentDashboardData } from '../../lib/loadStudentDashboard';
import { cn } from '../../lib/cn';

function countOutstandingHomework(
  assignments: StudentDashboardData['assignments'],
  submittedAssignmentIds: string[]
) {
  const submitted = new Set(submittedAssignmentIds);
  return (assignments ?? []).filter((item) => !submitted.has(item.id)).length;
}

type TodayActionCardProps = {
  href: string;
  title: string;
  description: string;
  cta: string;
  icon: ReactNode;
  accentClass: string;
};

function TodayActionCard({ href, title, description, cta, icon, accentClass }: TodayActionCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        'group flex flex-col gap-4 rounded-[2rem] border p-6 shadow-[0_24px_80px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900/30',
        accentClass
      )}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 text-slate-900 shadow-sm">
        {icon}
      </span>
      <div>
        <h2 className="text-2xl font-semibold text-slate-950">{title}</h2>
        <p className="mt-2 text-base leading-relaxed text-slate-700">{description}</p>
      </div>
      <span className="link-button-primary mt-auto w-full text-center text-base group-hover:bg-brand-800">{cta}</span>
    </Link>
  );
}

export default function StudentTodayHome(props: StudentDashboardData) {
  const {
    displayName,
    gradeLabel,
    setupMessage,
    assignments,
    submittedAssignmentIds,
    homeworkDueThisWeek,
    continueLesson,
    lessonsNotViewed,
    lessons,
    notifications,
    unreadNotificationCount,
    profileRole
  } = props;

  const outstanding = countOutstandingHomework(assignments, submittedAssignmentIds);
  const homeworkHref = '/student/dashboard?view=full#student-assignments';

  const lessonTitle = continueLesson?.title ?? null;
  const lessonHref = continueLesson
    ? `/student/lessons/${continueLesson.id}`
    : '/student/dashboard?view=full#student-lessons';

  const lessonCardTitle = continueLesson ? 'Continue your lesson' : 'Watch a lesson';
  const lessonDescription = continueLesson
    ? `Keep going: “${lessonTitle}”.`
    : lessonsNotViewed > 0
      ? `You have ${lessonsNotViewed} lesson${lessonsNotViewed === 1 ? '' : 's'} to try.`
      : lessons.length > 0
        ? 'Your teacher posted lessons for your class.'
        : 'Your teacher will add lessons soon.';
  const lessonCta = continueLesson ? 'Continue lesson' : 'Open lessons';

  let homeworkDescription = 'You’re all caught up on homework. Great job!';
  if (homeworkDueThisWeek > 0) {
    homeworkDescription =
      homeworkDueThisWeek === 1
        ? 'You have 1 homework due this week.'
        : `You have ${homeworkDueThisWeek} homework due this week.`;
  } else if (outstanding > 0) {
    homeworkDescription =
      outstanding === 1 ? 'You have 1 homework to finish.' : `You have ${outstanding} homework to finish.`;
  }

  const homeworkCta =
    outstanding > 0 || homeworkDueThisWeek > 0 ? 'Go to homework' : 'See homework';

  return (
    <section className="space-y-8">
      <DatabaseSetupAlert message={setupMessage} />

      <PageHeader
        eyebrow="Today / እዚ ሎሚ"
        title={`Hi, ${displayName}!`}
        description="Pick one thing to do. Same lessons and homework as always — just easier to start."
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

      <div className="grid gap-5 md:grid-cols-2">
        <TodayActionCard
          href={lessonHref}
          title={lessonCardTitle}
          description={lessonDescription}
          cta={lessonCta}
          icon={<BookOpen className="h-7 w-7 text-[#4189DD]" aria-hidden />}
          accentClass="border-[#4189DD]/30 bg-gradient-to-br from-[#4189DD]/10 to-white"
        />
        <TodayActionCard
          href={homeworkHref}
          title="Homework"
          description={homeworkDescription}
          cta={homeworkCta}
          icon={<ClipboardList className="h-7 w-7 text-amber-800" aria-hidden />}
          accentClass="border-amber-200 bg-gradient-to-br from-amber-50 to-white"
        />
      </div>

      <div className="flex flex-col items-center gap-3 rounded-[2rem] border border-slate-200 bg-slate-50/80 px-6 py-5 text-center sm:flex-row sm:justify-between sm:text-left">
        <p className="inline-flex items-center gap-2 text-sm text-slate-600">
          <Sparkles className="h-4 w-4 text-[#078930]" aria-hidden />
          Grown-ups: announcements, grades, and upload forms are on the full dashboard.
        </p>
        <Link
          href="/student/dashboard?view=full"
          className="link-button-secondary shrink-0 px-5 py-2.5 text-sm font-semibold"
        >
          See everything
        </Link>
      </div>
    </section>
  );
}