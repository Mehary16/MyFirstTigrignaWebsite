'use client';

import TeacherGradeManager, { type GradeRow, type StudentOption } from '../../TeacherGradeManager';
import TeacherSectionCard from '../TeacherSectionCard';

type TeacherGradesTabProps = {
  studentOptions: StudentOption[];
  grades: GradeRow[];
};

export default function TeacherGradesTab({ studentOptions, grades }: TeacherGradesTabProps) {
  return (
    <TeacherSectionCard title="Grades" description="Add scores, leave feedback, and import or export Excel grade sheets.">
      <TeacherGradeManager students={studentOptions} initialGrades={grades} />
    </TeacherSectionCard>
  );
}