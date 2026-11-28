/**
 * useMyJourney.ts — features/user/my-journey/hooks
 *
 * Fetches the user's content progress and derives all display
 * values from it so the component stays pure composition.
 *
 * Fetches:
 *   GET /progress/continue?limit=20   content progress (videos, books, articles)
 *   GET /bookings/my                  to count completed one-on-one sessions
 *
 * Derives:
 *   stats       — level label/progress %, completed sessions, completed books
 *   myProgress  — top 4 items mapped to ProgressCardItem shape
 *
 * Returns:
 *   continueItems, loading, err
 *   stats, myProgress
 *   onSelect  — navigate to content detail
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import type { ContinueItem, ProgressCardItem } from '../../../../types';
import { apiFetch } from '../../shared/api';


// Fallback image for items that have no image_url
function safeImage(url?: string | null, seed?: string): string {
  return url && url.trim().length > 0
    ? url
    : `https://picsum.photos/seed/${seed ?? 'journey'}/800/450`;
}

export function useMyJourney() {
  const navigate = useNavigate();
  const { getToken } = useAuth();

  const [continueItems, setContinueItems] = useState<ContinueItem[]>([]);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err,     setErr]     = useState<string | null>(null);

  // ── Fetch ──────────────────────────────────────────────

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true); setErr(null);
        const token = await getToken();
        if (!token) throw new Error('Missing auth token');
        const [res, bookings] = await Promise.all([
          apiFetch<{ ok: boolean; items: ContinueItem[] }>('/progress/continue?limit=20', token),
          apiFetch<{ ok: boolean; items: { status: string }[] }>('/bookings/my', token),
        ]);
        if (!mounted) return;
        setContinueItems(res.items ?? []);
        setCompletedSessions((bookings.items ?? []).filter(b => b.status === 'completed').length);
      } catch (e: unknown) {
        if (!mounted) return;
        setErr((e as Error)?.message ?? 'Something went wrong');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [getToken]);

  // ── Derived stats ───────────────────────────────────────

  const stats = useMemo(() => {
    const completedBooks    = continueItems.filter(x => x.type === 'book'    && x.status === 'completed').length;
    const completedTotal    = continueItems.filter(x => x.status === 'completed').length + completedSessions;

    // Level thresholds: 1 → 2 at 4 completions, 2 → 3 at 10
    const level      = completedTotal >= 10 ? 3 : completedTotal >= 4 ? 2 : 1;
    const levelLabel = level === 3 ? 'المستوى الثالث' : level === 2 ? 'المستوى الثاني' : 'المستوى الأول';
    // Progress bar fill within the current level band (level 1: 0-3, level 2: 4-9)
    const levelProgress = level === 3
      ? 100
      : level === 2
        ? Math.round(((completedTotal - 4) / 6) * 100)
        : Math.round((completedTotal / 4) * 100);
    const toNextLevel = level === 3 ? 0 : level === 2 ? 10 - completedTotal : 4 - completedTotal;

    return { completedSessions, completedBooks, levelLabel, levelProgress, toNextLevel };
  }, [continueItems, completedSessions]);

  // ── Top-4 progress cards ────────────────────────────────

  const myProgress: ProgressCardItem[] = continueItems.slice(0, 4).map((x, i) => ({
    id:        x.content_id,
    title:     x.title,
    type:      x.type,
    image_url: safeImage(x.image_url, `continue-${i}`),
  }));

  // ── Navigation ──────────────────────────────────────────

  const onSelect = (contentId: string) => navigate(`/content/${contentId}`);

  return { continueItems, loading, err, stats, myProgress, onSelect };
}