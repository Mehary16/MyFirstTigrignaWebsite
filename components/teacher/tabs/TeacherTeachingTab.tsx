'use client';

import TeacherLessonForm from '../../TeacherLessonForm';
import TeacherLessonList, { type LessonRow } from '../../TeacherLessonList';
import TeacherMaterialForm from '../../TeacherMaterialForm';
import TeacherMaterialList from '../../TeacherMaterialList';
import type { MaterialRow } from '../../../lib/teacherMaterials';
import TeacherSectionCard from '../TeacherSectionCard';

type TeacherTeachingTabProps = {
  lessons: LessonRow[];
  documents: MaterialRow[];
};

export default function TeacherTeachingTab({ lessons, documents }: TeacherTeachingTabProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <TeacherSectionCard title="Add New Lesson" description="Create lesson entries with title, level, links, and video URLs.">
          <TeacherLessonForm />
        </TeacherSectionCard>
        <TeacherSectionCard title="Manage Lessons">
          <TeacherLessonList initialLessons={lessons} />
        </TeacherSectionCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <TeacherSectionCard title="Documents" description="Share PDFs, Word files, slide decks, and worksheets with students.">
          <TeacherMaterialForm category="document" />
          <TeacherMaterialList category="document" initialMaterials={documents} />
        </TeacherSectionCard>
        <TeacherSectionCard title="Video & Audio" description="Upload recordings or add media links for pronunciation and listening practice.">
          <TeacherMaterialForm category="media" />
          <TeacherMaterialList category="media" initialMaterials={documents} />
        </TeacherSectionCard>
      </div>
    </div>
  );
}