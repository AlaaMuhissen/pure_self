/**
 * useHome.ts — features/public/home/hooks
 *
 * All logic for HomePage:
 *  - Filter + search state
 *  - Individually granted content (GET /me/content-access, one request)
 *  - Ratings for all content items (GET /content/ratings, one request)
 *  - Loading states
 *
 * Admin behaviour:
 *  When the logged-in user is an admin, the hook fetches from
 *  GET /admin/content instead of the session library so that
 *  drafts (is_published = false) are also visible.
 *  A "DRAFT" badge is shown on unpublished cards via the
 *  isDraft(id) helper returned from the hook.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { useSession } from '../../../../hooks/useSession';
import { apiFetch } from '../../../../lib/api';
import type { ContentItem, ContentType, RatingSummary } from '../../../../types';

export const FILTERS = [
  { label: 'الكل',      value: 'ALL'     as const, icon: '✦'  },
  { label: 'جلسات',    value: 'session' as const, icon: '🧘‍♀️' },
  { label: 'فيديوهات', value: 'video'   as const, icon: '🎬'  },
  { label: 'كتب',      value: 'book'    as const, icon: '📖'  },
  { label: 'مقالات',   value: 'article' as const, icon: '📝'  },
] satisfies { label: string; value: ContentType | 'ALL'; icon: string }[];

export function useHome() {
  const { contentLibrary: sessionLibrary, appUser, isLoadingContent } = useSession();
  const { getToken } = useAuth();

  const isAdmin = appUser?.role === 'admin';

  const [activeFilter,   setActiveFilter]   = useState<ContentType | 'ALL'>('ALL');
  const [searchQuery,    setSearchQuery]     = useState('');
  const [ratingsLoading, setRatingsLoading]  = useState(true);
  const [grantedIds,     setGrantedIds]      = useState<Set<string>>(new Set());
  const [ratingsMap,     setRatingsMap]      = useState<Record<string, RatingSummary>>({});

  // Admin-only: full library including drafts fetched from /admin/content
  const [adminLibrary,      setAdminLibrary]      = useState<ContentItem[]>([]);
  const [adminLibLoading,   setAdminLibLoading]   = useState(false);

  // The library this hook exposes to the UI:
  //   admin → adminLibrary (all items incl. drafts)
  //   others → sessionLibrary (published only, from global session)
  const library = isAdmin ? adminLibrary : sessionLibrary;

  // Whether this user has blanket access to all paid content
  const hasGlobalAccess = !!appUser && (
    appUser.subscription_active ||
    appUser.role === 'admin'     ||
    appUser.role === 'specialist'
  );

  // ── Admin: fetch full library including drafts ────────────
  const fetchAdminLibrary = useCallback(async () => {
    if (!isAdmin) return;
    try {
      setAdminLibLoading(true);
      const token = await getToken();
      if (!token) return;
      const data = await apiFetch<{ ok: boolean; items: ContentItem[] }>(
        '/admin/content',
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setAdminLibrary(data.items ?? []);
    } catch {
      // Silently fall back to session library on error
    } finally {
      setAdminLibLoading(false);
    }
  }, [isAdmin, getToken]);

  useEffect(() => {
    if (isAdmin) {
      fetchAdminLibrary();
    }
  }, [isAdmin, fetchAdminLibrary]);

  // ── Loading state ─────────────────────────────────────────
  // Non-admins: the session library's own loading flag (so an empty library
  // or a failed fetch doesn't leave the skeleton up forever).
  const libraryLoading = isAdmin ? adminLibLoading : isLoadingContent;

  // ── Individually granted content (one request) ────────────
  useEffect(() => {
    if (!appUser) { setGrantedIds(new Set()); return; }
    let cancelled = false;

    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await apiFetch<{ items: string[] }>('/me/content-access', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cancelled) setGrantedIds(new Set(res.items ?? []));
      } catch {
        if (!cancelled) setGrantedIds(new Set());
      }
    })();

    return () => { cancelled = true; };
  }, [appUser, getToken]);

  // ── Ratings for every item (one request) ──────────────────
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await apiFetch<{ items: (RatingSummary & { content_id: string })[] }>('/content/ratings');
        if (cancelled) return;
        setRatingsMap(Object.fromEntries(
          (res.items ?? []).map(r => [r.content_id, { avg_rating: r.avg_rating, review_count: r.review_count }]),
        ));
      } catch { /* ratings are decorative */ }
      finally {
        if (!cancelled) setRatingsLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  // ── Filtered + searched library ───────────────────────────
  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return library.filter(item => {
      const matchesFilter = activeFilter === 'ALL' || item.type === activeFilter;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [library, activeFilter, searchQuery]);

  // ── Helpers ───────────────────────────────────────────────

  const hasItemAccess = (itemId: string, isFree: boolean) =>
    hasGlobalAccess || grantedIds.has(itemId) || isFree;

  /** Returns true when this item is a draft — admin-only UI can show a badge */
  const isDraft = (itemId: string) => {
    if (!isAdmin) return false;
    const item = adminLibrary.find(x => x.id === itemId);
    return item ? item.is_published === false : false;
  };

  return {
    filteredLibrary, activeFilter, searchQuery,
    libraryLoading, ratingsLoading,
    ratingsMap, hasGlobalAccess,
    isAdmin, isDraft,
    setActiveFilter, setSearchQuery, hasItemAccess,
  };
}