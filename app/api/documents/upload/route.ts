import { NextResponse } from 'next/server';
import { BUCKET_SETUP_MESSAGE, ensureLessonMaterialsBucket } from '../../../../lib/ensureStorageBucket';
import { requireTeacher } from '../../../../lib/apiAuth';
import { STORAGE_BUCKETS } from '../../../../lib/storageBuckets';
import { MAX_DOCUMENT_BYTES } from '../../../../lib/teacherMaterials';
import { formatUploadLimit } from '../../../../lib/uploadLimits';

export async function POST(request: Request) {
  const auth = await requireTeacher();
  if ('error' in auth) {
    return auth.error;
  }

  const { supabase, user } = auth;
  const formData = await request.formData();
  const file = formData.get('file');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No PDF file was provided.' }, { status: 400 });
  }

  if (file.size > MAX_DOCUMENT_BYTES) {
    return NextResponse.json(
      { error: `File is too large. Maximum size is ${formatUploadLimit(MAX_DOCUMENT_BYTES)}.` },
      { status: 400 }
    );
  }

  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    return NextResponse.json({ error: 'Please upload a PDF file.' }, { status: 400 });
  }

  await ensureLessonMaterialsBucket();

  const safeName = file.name.replace(/[^\w.\-]+/g, '_');
  const filePath = `${user.id}/${Date.now()}-${safeName}`;

  const { data: uploadData, error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKETS.lessonMaterials)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'application/pdf'
    });

  if (uploadError) {
    const message = uploadError.message.includes('Bucket not found') ? BUCKET_SETUP_MESSAGE : uploadError.message;
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const { data: publicData } = supabase.storage.from(STORAGE_BUCKETS.lessonMaterials).getPublicUrl(uploadData.path);

  return NextResponse.json({
    fileUrl: publicData.publicUrl,
    fileName: file.name
  });
}
