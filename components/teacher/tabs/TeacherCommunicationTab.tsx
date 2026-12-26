'use client';

import TeacherAnnouncementManager, { type AnnouncementRow } from '../../TeacherAnnouncementManager';
import TeacherLiveClassManager, { type LiveClassRow } from '../../TeacherLiveClassManager';
import TeacherSectionCard from '../TeacherSectionCard';

type TeacherCommunicationTabProps = {
  announcements: AnnouncementRow[];
  liveClasses: LiveClassRow[];
};

export default function TeacherCommunicationTab({ announcements, liveClasses }: TeacherCommunicationTabProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <TeacherSectionCard title="Announcements" description="Share updates with all students and parents.">
        <TeacherAnnouncementManager initialAnnouncements={announcements} />
      </TeacherSectionCard>
      <TeacherSectionCard title="Live Classes" description="Schedule Zoom or Google Meet sessions for students and parents.">
        <TeacherLiveClassManager initialClasses={liveClasses} />
      </TeacherSectionCard>
    </div>
  );
}