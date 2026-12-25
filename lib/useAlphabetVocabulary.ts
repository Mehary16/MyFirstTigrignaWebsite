'use client';

import { useCallback, useEffect, useState } from 'react';
import type { AlphabetVocabularyWord } from './alphabetVocabulary';

type VocabularySnapshot = {
  familyId: string;
  words: AlphabetVocabularyWord[];
  error: string | null;
};

export function useAlphabetVocabulary(familyId: string) {
  const [snapshot, setSnapshot] = useState<VocabularySnapshot | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/alphabet/vocabulary?familyId=${encodeURIComponent(familyId)}`, {
        cache: 'no-store'
      });
      const payload = (await response.json()) as { words?: AlphabetVocabularyWord[]; error?: string };

      if (!response.ok) {
        setSnapshot({
          familyId,
          words: [],
          error: payload.error ?? 'Could not load practice words.'
        });
        return;
      }

      setSnapshot({
        familyId,
        words: payload.words ?? [],
        error: null
      });
    } catch {
      setSnapshot({
        familyId,
        words: [],
        error: 'Could not load practice words.'
      });
    }
  }, [familyId]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await refresh();
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const ready = snapshot !== null && snapshot.familyId === familyId;
  const words = ready ? snapshot.words : [];
  const error = ready ? snapshot.error : null;

  return { words, ready, error, refresh };
}