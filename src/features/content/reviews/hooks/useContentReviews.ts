/**
 * useContentReviews.ts — features/content/reviews/hooks
 *
 * Manages page-level state for ContentReviewsPage:
 *  - Content metadata (for the mini card)
 *  - Sort order
 *
 * The reviews themselves come from the shared useReviews hook.
 * Content metadata is fetched here since it's only needed on this page.
 *
 * Returns:
 *   meta, loadingMeta  — content title/type/image for the mini card
 *   sort, setSort      — current sort order + setter
 *   sorted             — reviews sorted by the current order
 */

import { useEffect, useState } from 'react';
import type { ContentMeta, Review } from '../../../../types';
import { apiFetch } from '../../../../lib/api';

type SortKey = 'newest' | 'oldest' | 'highest' | 'lowest';

export function useContentReviews(contentId: string | undefined, reviews: Review[]) {
  const [meta,        setMeta]        = useState<ContentMeta | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [sort,        setSort]        = useState<SortKey>('newest');

  // Fetch lightweight content metadata for the mini card
  useEffect(() => {
    if (!contentId) return;
    setLoadingMeta(true);
    apiFetch<{ item: ContentMeta }>(`/content/${contentId}`)
      .then(r => setMeta(r?.item ?? null))
      .catch(() => setMeta(null))
      .finally(() => setLoadingMeta(false));
  }, [contentId]);

  // Client-side sort — no re-fetch needed
  const sorted = [...reviews].sort((a, b) => {
    if (sort === 'newest')  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (sort === 'oldest')  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    if (sort === 'highest') return b.rating - a.rating;
    if (sort === 'lowest')  return a.rating - b.rating;
    return 0;
  });

  return { meta, loadingMeta, sort, setSort, sorted };
}