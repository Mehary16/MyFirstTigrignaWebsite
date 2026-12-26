'use client';

import TeacherAssignmentManager, { type AssignmentRow } from '../../TeacherAssignmentManager';
import TeacherSubmissionGrid from '../../TeacherSubmissionGrid';
import TeacherSectionCard from '../TeacherSectionCard';

type TeacherHomeworkTabProps = {
  assignments: AssignmentRow[];
  highlightSubmissionId?: string | null;
};

export default function TeacherHomeworkTab({ assignments, highlightSubmissionId }: TeacherHomeworkTabProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
      <TeacherSectionCard title="Assignments" description="Create structured homework with due dates and update existing tasks.">
        <TeacherAssignmentManager initialAssignments={assignments} />
      </TeacherSectionCard>
      <TeacherSectionCard title="Submission Review" description="Open student work and leave helpful feedback quickly.">
        <TeacherSubmissionGrid highlightSubmissionId={highlightSubmissionId} />
      </TeacherSectionCard>
    </div>
  );
}