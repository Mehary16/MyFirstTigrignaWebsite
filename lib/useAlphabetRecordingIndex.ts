'use client';

import { useEffect, useMemo, useState } from 'react';

export function useAlphabetRecordingIndex() {
  const [files, setFiles] = useState<string[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch('/api/alphabet/audio', { cache: 'no-store' });
        const payload = (await response.json()) as { files?: string[] };
        if (!cancelled) {
          setFiles((payload.files ?? []).map((filename) => filename.toLowerCase()));
        }
      } catch {
        if (!cancelled) {
          setFiles([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fileSet = useMemo(() => new Set(files ?? []), [files]);
  const ready = files !== null;

  const refresh = async () => {
    try {
      const response = await fetch('/api/alphabet/audio', { cache: 'no-store' });
      const payload = (await response.json()) as { files?: string[] };
      setFiles((payload.files ?? []).map((filename) => filename.toLowerCase()));
    } catch {
      setFiles([]);
    }
  };

  return { files: files ?? [], fileSet, ready, refresh };
}