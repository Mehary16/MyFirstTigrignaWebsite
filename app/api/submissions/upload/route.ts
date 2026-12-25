import { NextResponse } from 'next/server';
import { ensureStudentSubmissionsBucket, BUCKET_SETUP_MESSAGE } from '../../../../lib/ensureStorageBucket';
import { STORAGE_BUCKETS } from '../../../../lib/storageBuckets';
import {
  SUBMISSION_MAX_BYTES,
  inferSubmissionTypeFromFile,
  type SubmissionType
} from '../../../../lib/submissionMedia';
import { requireStudent } from '../../../../lib/apiAuth';

export async function POST(request: Request) {
  const auth = await requireStudent();
  if ('error' in auth) {
    return auth.error;
  }

  const { supabase, user } = auth;
  const formData = await request.formData();
  const file = formData.get('file');
  const submissionType = formData.get('submissionType') as SubmissionType | null;

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file was provided.' }, { status: 400 });
  }

  if (!submissionType || submissionType === 'link') {
    return NextResponse.json({ error: 'Invalid submission type for file upload.' }, { status: 400 });
  }

  const detectedType = inferSubmissionTypeFromFile(file);
  if (detectedType !== submissionType) {
    return NextResponse.json({ error: 'File type does not match the selected submission type.' }, { status: 400 });
  }

  if (file.size > SUBMISSION_MAX_BYTES[submissionType]) {
    return NextResponse.json({ error: 'File is too large for this submission type.' }, { status: 400 });
  }

  await ensureStudentSubmissionsBucket();

  const safeName = file.name.replace(/[^\w.\-]+/g, '_');
  const filePath = `${user.id}/${Date.now()}-${safeName}`;

  const { data: uploadData, error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKETS.studentSubmissions)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'application/octet-stream'
    });

  if (uploadError) {
    const message = uploadError.message.includes('Bucket not found') ? BUCKET_SETUP_MESSAGE : uploadError.message;

    return NextResponse.json({ error: message }, { status: 500 });
  }

  const { data: publicData } = supabase.storage.from(STORAGE_BUCKETS.studentSubmissions).getPublicUrl(uploadData.path);

  return NextResponse.json({
    mediaUrl: publicData.publicUrl,
    fileName: file.name
  });
}
