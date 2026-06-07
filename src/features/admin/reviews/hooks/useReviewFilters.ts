/**
 * useReviewFilters.ts — features/reviews/hooks
 *
 * Manages all client-side filter, sort, and pagination state
 * for the reviews list. Pure derived state — no API calls.
 *
 * Separated from useReviews so the filter logic doesn't clutter
 * the server state hook, and so it can be reset independently.
 *
 * Returns:
 *   selectedContent  — content id filter or "ALL"
 *   filterStar       — star rating filter or "ALL"
 *   filterType       — content type filter or "ALL"
 *   sortBy           — sort order key
 *   search           — text search query
 *   reviewsPage      — current pagination page
 *   filtered         — the filtered + sorted + sliced reviews
 *   contentTypes     — unique content types (for the type filter dropdown)
 *   setters for all filter values (also reset page to 1)
 *   loadMore         — increments reviewsPage
 */

import { useState, useMemo } from 'react';
import type { ReviewItem } from '../../../../types';

export const REVIEWS_PAGE_SIZE = 20;

type SortKey = 'newest' | 'oldest' | 'lowest' | 'highest';

export function useReviewFilters(allReviews: ReviewItem[]) {
  const [selectedContent, setSelectedContentRaw] = useState<string | 'ALL'>('ALL');
  const [filterStar,      setFilterStarRaw]      = useState<number | 'ALL'>('ALL');
  const [filterType,      setFilterTypeRaw]      = useState<string>('ALL');
  const [sortBy,          setSortByRaw]          = useState<SortKey>('newest');
  const [search,          setSearchRaw]          = useState('');
  const [reviewsPage,     setReviewsPage]        = useState(1);

  // Wrap setters to reset pagination when a filter changes
  const setSelectedContent = (v: string | 'ALL') => { setSelectedContentRaw(v); setReviewsPage(1); };
  const setFilterStar      = (v: number | 'ALL') => { setFilterStarRaw(v);      setReviewsPage(1); };
  const setFilterType      = (v: string)          => { setFilterTypeRaw(v);      setReviewsPage(1); };
  const setSortBy          = (v: SortKey)          => { setSortByRaw(v);          setReviewsPage(1); };
  const setSearch          = (v: string)           => { setSearchRaw(v);          setReviewsPage(1); };

  const loadMore = () => setReviewsPage(p => p + 1);

  // Unique content types from the loaded reviews — for the filter dropdown
  const contentTypes = useMemo(
    () => Array.from(new Set(allReviews.map(r => r.content_type))),
    [allReviews],
  );

  // Apply all filters + sort. Memoized so it only recalculates when inputs change.
  const filtered = useMemo(() => {
    return allReviews
      .filter(r => selectedContent === 'ALL' || r.content_id    === selectedContent)
      .filter(r => filterType      === 'ALL' || r.content_type  === filterType)
      .filter(r => filterStar      === 'ALL' || r.rating        === filterStar)
      .filter(r => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (r.display_name   ?? '').toLowerCase().includes(q)
            || (r.comment        ?? '').toLowerCase().includes(q)
            || r.content_title.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (sortBy === 'newest')  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        if (sortBy === 'oldest')  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        if (sortBy === 'highest') return b.rating - a.rating;
        if (sortBy === 'lowest')  return a.rating - b.rating;
        return 0;
      });
  }, [allReviews, selectedContent, filterType, filterStar, search, sortBy]);

  return {
    selectedContent, filterStar, filterType, sortBy, search, reviewsPage,
    filtered, contentTypes,
    setSelectedContent, setFilterStar, setFilterType, setSortBy, setSearch,
    loadMore,
  };
}