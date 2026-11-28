/**
 * useProgress.ts — features/content/detail/hooks
 *
 * Records the signed-in user's progress for one content item:
 *  - Opening an item she can access marks it "in progress" (once)
 *  - markCompleted() marks it completed (100%)
 *
 * This is what feeds the "continue where you left off" list and the
 * stats on MyJourneyPage. Failures are silent: progress is non-critical.
 */

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { apiFetch } from '../../../../lib/api';

type ProgressStatus = 'not_started' | 'in_progress' | 'completed';

interface Params {
  contentId: string | undefined;
  /** Only track items the user can actually open. */
  enabled:   boolean;
}

export function useProgress({ contentId, enabled }: Params) {
  const { getToken, isSignedIn } = useAuth();
  const [status, setStatus] = useState<ProgressStatus | null>(null);
  const [saving, setSaving] = useState(false);

  const post = useCallback(async (body: Record<string, unknown>) => {
    const token = await getToken();
    if (!token || !contentId) return null;
    const res = await apiFetch<{ progress: { status: ProgressStatus } }>('/progress', {
      method:  'POST',
      headers: { Authorization: `Bearer ${token}` },
      body:    JSON.stringify({ contentId, ...body }),
    });
    return res.progress?.status ?? null;
  }, [contentId, getToken]);

  // On open: load existing progress, or start it
  useEffect(() => {
    if (!enabled || !isSignedIn || !contentId) return;
    let cancelled = false;

    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await apiFetch<{ progress: { status: ProgressStatus } | null }>(
          `/progress/${contentId}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (cancelled) return;
        if (res.progress) {
          setStatus(res.progress.status);
        } else {
          const s = await post({ status: 'in_progress', progressPercent: 0 });
          if (!cancelled) setStatus(s);
        }
      } catch { /* non-critical */ }
    })();

    return () => { cancelled = true; };
  }, [enabled, isSignedIn, contentId, getToken, post]);

  const markCompleted = async () => {
    setSaving(true);
    try {
      const s = await post({ status: 'completed', progressPercent: 100 });
      if (s) setStatus(s);
    } catch { /* non-critical */ }
    finally { setSaving(false); }
  };

  return {
    status,
    saving,
    canTrack: enabled && !!isSignedIn,
    markCompleted,
  };
}
