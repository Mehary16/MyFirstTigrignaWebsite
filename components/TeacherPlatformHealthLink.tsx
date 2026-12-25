import Link from 'next/link';
import { Activity } from 'lucide-react';
import { Alert } from './ui';

export default function TeacherPlatformHealthLink() {
  return (
    <Alert variant="info" title="After each deploy">
      <p className="text-sm text-slate-700">
        Open{' '}
        <Link href="/api/health/platform" className="font-semibold text-brand-900 underline">
          /api/health/platform
        </Link>{' '}
        while logged in as Teacher to verify Supabase tables and storage buckets. Failed checks map to{' '}
        <code className="rounded bg-slate-100 px-1 text-xs">supabase/PLATFORM_SETUP.md</code>.
      </p>
      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
        <Activity className="h-3.5 w-3.5" aria-hidden />
        CI can enforce this with the <code className="rounded bg-slate-100 px-1">PLATFORM_HEALTH_COOKIE</code> GitHub secret.
      </p>
    </Alert>
  );
}