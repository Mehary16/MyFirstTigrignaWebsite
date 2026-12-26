'use client';

import type { StudentOption } from '../../TeacherGradeManager';
import TeacherParentLinkForm from '../../TeacherParentLinkForm';
import TeacherStudentList from '../../TeacherStudentList';
import type { StudentListItem } from '../../../lib/studentList';
import TeacherSectionCard from '../TeacherSectionCard';

type TeacherStudentsTabProps = {
  studentList: StudentListItem[];
  studentCount: number;
  studentOptions: StudentOption[];
};

export default function TeacherStudentsTab({ studentList, studentCount, studentOptions }: TeacherStudentsTabProps) {
  return (
    <div className="space-y-6">
      <TeacherSectionCard title="Student Management" description="Student List, Student Status, and Parent Linking">
        <TeacherStudentList students={studentList} totalCount={studentCount} />
      </TeacherSectionCard>
      <TeacherSectionCard title="">
        <TeacherParentLinkForm students={studentOptions} />
      </TeacherSectionCard>
    </div>
  );
}