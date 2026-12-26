'use client';

import type { AssignmentRow } from '../../TeacherAssignmentManager';
import type { AnnouncementRow } from '../../TeacherAnnouncementManager';
import type { LiveClassRow } from '../../TeacherLiveClassManager';
import type { LessonRow } from '../../TeacherLessonList';
import TeacherPlatformReadiness from '../../TeacherPlatformReadiness';
import { PLATFORM_READINESS_INTRO } from '../../../lib/helpCopy';
import { EmptyState } from '../../ui';
import TeacherSectionCard from '../TeacherSectionCard';

type TeacherOverviewTabProps = {
  assignments: AssignmentRow[];
  lessons: LessonRow[];
  announcements: AnnouncementRow[];
  liveClasses: LiveClassRow[];
};

export default function TeacherOverviewTab({
  assignments,
  lessons,
  announcements,
  liveClasses
}: TeacherOverviewTabProps) {
  const latestAssignments = assignments.slice(0, 3);
  const latestLessons = lessons.slice(0, 3);
  const latestAnnouncements = announcements.slice(0, 2);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <TeacherSectionCard title="Recent Assignments" description="The latest homework tasks you created for students.">
            {latestAssignments.length ? (
              <div className="space-y-3">
                {latestAssignments.map((assignment) => (
                  <div key={assignment.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="font-semibold text-slate-900">{assignment.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{assignment.description || 'No description added.'}</p>
                    <p className="mt-2 text-xs text-amber-700">
                      {assignment.due_date ? `Due ${new Date(assignment.due_date).toLocaleString()}` : 'No due date'}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No assignments yet." description="Create your first homework task from the Homework tab." />
            )}
          </TeacherSectionCard>

          <TeacherSectionCard title="Latest Lessons" description="A quick view of the most recent lesson library entries.">
            {latestLessons.length ? (
              <div className="space-y-3">
                {latestLessons.map((lesson) => (
                  <div key={lesson.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900">{lesson.title}</p>
                      {lesson.level ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">{lesson.level}</span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{lesson.description || 'No description added.'}</p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No lessons added yet." description="Add lessons from the Teaching tab to build your library." />
            )}
          </TeacherSectionCard>
        </div>

        <div className="space-y-6">
          <TeacherSectionCard title="Latest Announcements" description="Recent messages sent to students and parents.">
            {latestAnnouncements.length ? (
              <div className="space-y-3">
                {latestAnnouncements.map((announcement) => (
                  <div key={announcement.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="font-semibold text-slate-900">{announcement.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{new Date(announcement.created_at).toLocaleString()}</p>
                    <p className="mt-2 text-sm text-slate-600">{announcement.body}</p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No announcements posted yet." description="Share updates with students and parents from Communication." />
            )}
          </TeacherSectionCard>

          <TeacherSectionCard title="Upcoming Live Classes" description="Sessions students and parents will see next.">
            {liveClasses.length ? (
              <div className="space-y-3">
                {liveClasses.slice(0, 3).map((liveClass) => (
                  <div key={liveClass.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="font-semibold text-slate-900">{liveClass.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{new Date(liveClass.scheduled_at).toLocaleString()}</p>
                    <p className="mt-1 text-xs text-slate-500">{liveClass.duration_minutes} minutes</p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No live classes scheduled yet." description="Schedule a session so students and parents can see it on their dashboards." />
            )}
          </TeacherSectionCard>
        </div>
      </div>

      <TeacherSectionCard
        title={PLATFORM_READINESS_INTRO.title}
        description="How the portal is built today — visible to teachers only on this Overview tab."
      >
        <TeacherPlatformReadiness />
      </TeacherSectionCard>
    </div>
  );
}