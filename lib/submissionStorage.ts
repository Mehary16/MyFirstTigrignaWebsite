import type { SupabaseClient } from '@supabase/supabase-js';
import { STORAGE_BUCKETS } from './storageBuckets';
import type { SubmissionType } from './submissionMedia';

const PUBLIC_OBJECT_MARKER = `/storage/v1/object/public/${STORAGE_BUCKETS.studentSubmissions}/`;
const SIGNED_OBJECT_MARKER = `/storage/v1/object/sign/${STORAGE_BUCKETS.studentSubmissions}/`;

/** Default signed URL lifetime (1 hour). */
export const SUBMISSION_SIGNED_URL_TTL_SECONDS = 60 * 60;

export function isExternalSubmissionMediaUrl(stored: string | null | undefined) {
  if (!stored) return false;
  if (!/^https?:\/\//i.test(stored)) return false;
  return !stored.includes(PUBLIC_OBJECT_MARKER) && !stored.includes(SIGNED_OBJECT_MARKER);
}

/** Resolve DB `video_url` to a storage object path (supports legacy public URLs and raw paths). */
export function getSubmissionStoragePath(stored: string | null | undefined): string | null {
  if (!stored?.trim()) return null;
  const value = stored.trim();

  if (isExternalSubmissionMediaUrl(value)) {
    return null;
  }

  if (value.includes(PUBLIC_OBJECT_MARKER)) {
    return decodeURIComponent(value.slice(value.indexOf(PUBLIC_OBJECT_MARKER) + PUBLIC_OBJECT_MARKER.length));
  }

  if (value.includes(SIGNED_OBJECT_MARKER)) {
    const after = value.slice(value.indexOf(SIGNED_OBJECT_MARKER) + SIGNED_OBJECT_MARKER.length);
    const path = after.split('?')[0] ?? '';
    return path ? decodeURIComponent(path) : null;
  }

  if (value.startsWith(`${STORAGE_BUCKETS.studentSubmissions}/`)) {
    return value.slice(STORAGE_BUCKETS.studentSubmissions.length + 1);
  }

  return value;
}

export function normalizeStoredSubmissionMediaPath(uploadPath: string) {
  return uploadPath.replace(/^\/+/, '');
}

export async function createSignedSubmissionMediaUrl(
  supabase: SupabaseClient,
  storedUrl: string | null | undefined,
  submissionType: SubmissionType | string,
  expiresIn = SUBMISSION_SIGNED_URL_TTL_SECONDS
): Promise<string | null> {
  if (!storedUrl) return null;

  if (submissionType === 'link' || isExternalSubmissionMediaUrl(storedUrl)) {
    return storedUrl;
  }

  const path = getSubmissionStoragePath(storedUrl);
  if (!path) return null;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.studentSubmissions)
    .createSignedUrl(path, expiresIn);

  if (error || !data?.signedUrl) {
    return null;
  }

  return data.signedUrl;
}