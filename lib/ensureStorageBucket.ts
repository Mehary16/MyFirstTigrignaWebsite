import { LESSON_MATERIALS_BUCKET_BYTES } from './teacherMaterials';
import { MAX_FREE_FILE_BYTES } from './uploadLimits';
import { STORAGE_BUCKETS } from './storageBuckets';
import { createAdminSupabaseClient } from './supabaseAdmin';

type BucketConfig = {
  id: string;
  fileSizeLimit: number;
};

async function ensureBucket({ id, fileSizeLimit }: BucketConfig) {
  const admin = createAdminSupabaseClient();
  if (!admin) return false;

  const { data: buckets, error: listError } = await admin.storage.listBuckets();
  if (listError) {
    console.error(`Failed to list storage buckets: ${listError.message}`);
    return false;
  }

  const exists = buckets?.some((bucket) => bucket.id === id);
  if (exists) return true;

  const isPrivateStudentBucket = id === STORAGE_BUCKETS.studentSubmissions;

  const { error: createError } = await admin.storage.createBucket(id, {
    public: !isPrivateStudentBucket,
    fileSizeLimit
  });

  if (createError) {
    console.error(`Failed to create ${id} bucket: ${createError.message}`);
    return false;
  }

  return true;
}

export async function ensureStudentSubmissionsBucket() {
  return ensureBucket({
    id: STORAGE_BUCKETS.studentSubmissions,
    fileSizeLimit: MAX_FREE_FILE_BYTES
  });
}

export async function ensureLessonMaterialsBucket() {
  return ensureBucket({
    id: STORAGE_BUCKETS.lessonMaterials,
    fileSizeLimit: LESSON_MATERIALS_BUCKET_BYTES
  });
}

export async function ensureAlphabetAudioBucket() {
  return ensureBucket({
    id: STORAGE_BUCKETS.alphabetAudio,
    fileSizeLimit: 2 * 1024 * 1024
  });
}

export async function ensureAllStorageBuckets() {
  const [studentBucket, lessonBucket, alphabetBucket] = await Promise.all([
    ensureStudentSubmissionsBucket(),
    ensureLessonMaterialsBucket(),
    ensureAlphabetAudioBucket()
  ]);

  return studentBucket && lessonBucket && alphabetBucket;
}

export const BUCKET_SETUP_MESSAGE =
  'Storage is not set up yet. Run supabase/migrations/003_parents_grades_storage.sql in the Supabase SQL Editor, or add SUPABASE_SERVICE_ROLE_KEY to .env.local for auto-setup.';
