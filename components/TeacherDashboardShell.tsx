'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  Users
} from 'lucide-react';
import type { TeacherDashboardShellData } from '../lib/loadTeacherDashboard';
import { parseTeacherTab, teacherDashboardHref, type TeacherTab } from '../lib/teacherDashboardTabs';
import TeacherCommandBar from './TeacherCommandBar';
import TeacherTabSkeleton from './teacher/TeacherTabSkeleton';
import Button from './ui/Button';
import { Card } from './ui';
import { cn } from '../lib/cn';

const TeacherOverviewTab = dynamic(() => import('./teacher/tabs/TeacherOverviewTab'), {
  loading: () => <TeacherTabSkeleton />
});
const TeacherStudentsTab = dynamic(() => import('./teacher/tabs/TeacherStudentsTab'), {
  loading: () => <TeacherTabSkeleton />
});
const TeacherHomeworkTab = dynamic(() => import('./teacher/tabs/TeacherHomeworkTab'), {
  loading: () => <TeacherTabSkeleton />
});
const TeacherTeachingTab = dynamic(() => import('./teacher/tabs/TeacherTeachingTab'), {
  loading: () => <TeacherTabSkeleton />
});
const TeacherGradesTab = dynamic(() => import('./teacher/tabs/TeacherGradesTab'), {
  loading: () => <TeacherTabSkeleton />
});
const TeacherCommunicationTab = dynamic(() => import('./teacher/tabs/TeacherCommunicationTab'), {
  loading: () => <TeacherTabSkeleton />
});

type TeacherDashboardShellProps = TeacherDashboardShellData & {
  initialTab?: string | null;
  highlightSubmissionId?: string | null;
  tabCounts: {
    students: number;
    assignments: number;
    announcements: number;
    upcomingLive: number;
  };
};

type TabConfig = {
  id: TeacherTab;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
};

const TABS: TabConfig[] = [
  { id: 'overview', label: 'Overview', subtitle: 'Quick snapshot', icon: LayoutDashboard },
  { id: 'students', label: 'Students', subtitle: 'Classroom management', icon: Users },
  { id: 'homework', label: 'Homework', subtitle: 'Assignments and review', icon: ClipboardList },
  { id: 'teaching', label: 'Teaching', subtitle: 'Lessons and materials', icon: BookOpen },
  { id: 'grades', label: 'Grades', subtitle: 'Score tracking', icon: GraduationCap },
  { id: 'communication', label: 'Communication', subtitle: 'Announcements and live classes', icon: MessageSquare }
];

export default function TeacherDashboardShell({
  studentList,
  studentCount,
  studentOptions,
  grades,
  documents,
  lessons,
  assignments,
  liveClasses,
  announcements,
  initialTab,
  highlightSubmissionId,
  tabCounts
}: TeacherDashboardShellProps) {
  const router = useRouter();
  const activeTab = parseTeacherTab(initialTab);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const quickActionsRef = useRef<HTMLDivElement | null>(null);

  const goTab = (tab: TeacherTab) => {
    router.push(teacherDashboardHref(tab, tab === 'homework' ? highlightSubmissionId : null));
  };

  const tabLabels = useMemo(
    () => ({
      overview: 'Overview',
      students: `Students (${tabCounts.students})`,
      homework: `Homework (${tabCounts.assignments})`,
      teaching: 'Teaching',
      grades: 'Grades',
      communication: `Communication (${tabCounts.upcomingLive} live · ${tabCounts.announcements} ann)`
    }),
    [tabCounts.announcements, tabCounts.assignments, tabCounts.students, tabCounts.upcomingLive]
  );

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (quickActionsRef.current?.contains(target)) return;
      setShowQuickActions(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, []);

  return (
    <div className="space-y-8">
      <Card variant="elevated" padding="sm">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">Teacher Workspace</h2>
          </div>
          <div ref={quickActionsRef} className="relative">
            <Button type="button" variant="secondary" onClick={() => setShowQuickActions((current) => !current)}>
              Quick Actions
            </Button>

            {showQuickActions && (
              <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card-lg">
                {(
                  [
                    ['teaching', 'Add lesson'],
                    ['homework', 'Create assignment'],
                    ['communication', 'Post announcement'],
                    ['grades', 'Add grade']
                  ] as const
                ).map(([tab, label], index) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      goTab(tab);
                      setShowQuickActions(false);
                    }}
                    className={cn(
                      'block w-full px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50',
                      index > 0 && 'border-t border-slate-100'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <TeacherCommandBar
          students={studentList}
          lessons={lessons}
          assignments={assignments}
          grades={grades}
          announcements={announcements}
          onNavigate={goTab}
        />

        <div className="mt-5 flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0 xl:grid-cols-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => goTab(tab.id)}
              className={cn(
                'min-w-[11rem] shrink-0 snap-start rounded-2xl border px-4 py-4 text-left transition lg:min-w-0',
                activeTab === tab.id
                  ? 'border-brand-900 bg-brand-900 text-white shadow-sm'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
              )}
            >
              <div className="flex items-center gap-2">
                <tab.icon className="h-4 w-4 shrink-0" />
                <p className="text-sm font-semibold leading-snug">{tabLabels[tab.id]}</p>
              </div>
              <p className={cn('mt-1 text-xs', activeTab === tab.id ? 'text-slate-200' : 'text-slate-500')}>{tab.subtitle}</p>
            </button>
          ))}
        </div>
      </Card>

      <div key={activeTab} className="animate-fade-in">
        {activeTab === 'overview' && (
          <TeacherOverviewTab
            assignments={assignments}
            lessons={lessons}
            announcements={announcements}
            liveClasses={liveClasses}
          />
        )}
        {activeTab === 'students' && (
          <TeacherStudentsTab studentList={studentList} studentCount={studentCount} studentOptions={studentOptions} />
        )}
        {activeTab === 'homework' && (
          <TeacherHomeworkTab assignments={assignments} highlightSubmissionId={highlightSubmissionId} />
        )}
        {activeTab === 'teaching' && <TeacherTeachingTab lessons={lessons} documents={documents} />}
        {activeTab === 'grades' && <TeacherGradesTab studentOptions={studentOptions} grades={grades} />}
        {activeTab === 'communication' && (
          <TeacherCommunicationTab announcements={announcements} liveClasses={liveClasses} />
        )}
      </div>
    </div>
  );
}