'use client';

import { useEffect, useMemo, useState } from 'react';
import { createBrowserSupabaseClient } from '../lib/supabaseClient';
import { getSubmissionViewLabel, type SubmissionType } from '../lib/submissionMedia';
import { createSignedSubmissionMediaUrl } from '../lib/submissionStorage';

type SubmissionMediaLinkProps = {
  storedUrl: string | null | undefined;
  submissionType: SubmissionType | string;
  className?: string;
  buttonClassName?: string;
};

export default function SubmissionMediaLink({
  storedUrl,
  submissionType,
  className,
  buttonClassName
}: SubmissionMediaLinkProps) {
  const supabase = useMemo(() => createBrowserSupabaseClient(), []);
  const [href, setHref] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(storedUrl));

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (!storedUrl) {
        setHref(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      const signed = await createSignedSubmissionMediaUrl(supabase, storedUrl, submissionType);
      if (!cancelled) {
        setHref(signed);
        setLoading(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [storedUrl, submissionType, supabase]);

  if (!storedUrl) {
    return null;
  }

  if (loading) {
    return <span className={className ?? 'text-sm text-slate-500'}>Loading media…</span>;
  }

  if (!href) {
    return <span className={className ?? 'text-sm text-slate-500'}>Media unavailable</span>;
  }

  const linkClass =
    buttonClassName ??
    className ??
    'text-sm font-semibold text-brand-800 hover:underline';

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {getSubmissionViewLabel(submissionType as SubmissionType)}
    </a>
  );
}