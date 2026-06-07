/**
 * useHome.ts — features/public/home/hooks
 *
 * All logic for HomePage:
 *  - Filter + search state
 *  - Content access check per item (individual purchase)
 *  - Ratings fetch for all content items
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
  const { contentLibrary: sessionLibrary, appUser } = useSession();
  const { getToken } = useAuth();

  const isAdmin = appUser?.role === 'admin';

  const [activeFilter,   setActiveFilter]   = useState<ContentType | 'ALL'>('ALL');
  const [searchQuery,    setSearchQuery]     = useState('');
  const [libraryLoading, setLibraryLoading]  = useState(true);
  const [ratingsLoading, setRatingsLoading]  = useState(true);
  const [contentAccess,  setContentAccess]   = useState<Record<string, boolean>>({});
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

  // ── Stop skeleton once library arrives ───────────────────
  useEffect(() => {
    if (isAdmin) {
      setLibraryLoading(adminLibLoading);
    } else if (sessionLibrary.length > 0) {
      setLibraryLoading(false);
    }
  }, [isAdmin, adminLibLoading, sessionLibrary]);

  // ── Per-item access check ─────────────────────────────────
  useEffect(() => {
    if (!appUser || library.length === 0) return;
    let cancelled = false;

    (async () => {
      const token = await getToken().catch(() => null);
      if (!token) return;

      const entries = await Promise.all(
        library.map(async item => {
          try {
            const res = await apiFetch<{ access?: boolean }>(`/content/${item.id}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            return [item.id, res.access === true] as const;
          } catch {
            return [item.id, false] as const;
          }
        }),
      );
      if (!cancelled) setContentAccess(Object.fromEntries(entries));
    })();

    return () => { cancelled = true; };
  }, [appUser, library, getToken]);

  // ── Ratings for all items ─────────────────────────────────
  useEffect(() => {
    if (library.length === 0) return;
    let cancelled = false;

    (async () => {
      const entries = await Promise.all(
        library.map(async item => {
          try {
            const res = await apiFetch<{ stats: RatingSummary }>(`/content/${item.id}/reviews`);
            return [item.id, res?.stats ?? { avg_rating: null, review_count: 0 }] as const;
          } catch {
            return [item.id, { avg_rating: null, review_count: 0 }] as const;
          }
        }),
      );
      if (!cancelled) {
        setRatingsMap(Object.fromEntries(entries));
        setRatingsLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [library]);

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
    hasGlobalAccess || contentAccess[itemId] === true || isFree;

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