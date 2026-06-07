/**
 * useReviews.ts — features/reviews/hooks
 *
 * Manages all server state for the reviews page:
 * loading, per-content stats, the flat reviews list, and delete.
 *
 * Loading strategy (two-phase):
 *   Phase 1 (mount): fetch all content + reviews in parallel.
 *                    Populates both contentStats and allReviews immediately.
 *   Phase 2 (on-demand): if a content card is clicked and its reviews
 *                    weren't loaded in phase 1, fetch them lazily.
 *                    loadedContentIds tracks what's already fetched.
 *
 * Returns:
 *   contentStats    — one stat entry per content with reviews
 *   allReviews      — flat list of every review (from all content)
 *   loading         — true during phase 1
 *   loadingReviews  — true during phase 2 lazy load
 *   totalCount      — total content items (including those with no reviews)
 *   deleting        — reviewId currently being deleted
 *   confirmId       — reviewId waiting for delete confirmation
 *   setConfirmId
 *   loadForContent  — triggers phase 2 for a specific content id
 *   remove          — deletes a review and updates local state
 */

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type { ContentStat, ReviewItem } from '../../../../types';
import { fetchContentList, fetchReviewsForContent, deleteReview } from '../api';
import { useToast } from '../../dashboard/hooks/useToast';

export function useReviews() {
  const { getToken } = useAuth();
  const { showToast } = useToast();

  const [contentStats,    setContentStats]    = useState<ContentStat[]>([]);
  const [allReviews,      setAllReviews]      = useState<ReviewItem[]>([]);
  const [loading,         setLoading]         = useState(true);
  const [loadingReviews,  setLoadingReviews]  = useState(false);
  const [totalCount,      setTotalCount]      = useState(0);
  const [loadedIds,       setLoadedIds]       = useState<Set<string>>(new Set());
  const [deleting,        setDeleting]        = useState<string | null>(null);
  const [confirmId,       setConfirmId]       = useState<string | null>(null);

  // ── Phase 1: load everything on mount ──────────────────────

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken().catch(() => null);

      // Get the full content list first (lightweight request)
      const items = await fetchContentList(token);
      setTotalCount(items.length);

      // Fetch reviews for all content in parallel
      const results = await Promise.all(
        items.map(c => fetchReviewsForContent(token, c)),
      );

      const valid = results.filter(Boolean) as { stat: ContentStat; reviews: ReviewItem[] }[];

      // Sort stats by review count descending (most-reviewed first)
      const stats = valid
        .map(r => r.stat)
        .sort((a, b) => b.review_count - a.review_count);

      // Merge all reviews into one flat list, newest first
      const reviews = valid
        .flatMap(r => r.reviews)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      setContentStats(stats);
      setAllReviews(reviews);
      // Mark all as already loaded so clicking their cards won't re-fetch
      setLoadedIds(new Set(stats.map(s => s.content_id)));
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ── Phase 2: lazy load for a specific content ──────────────

  /**
   * Loads reviews for one content item on demand.
   * Skipped if reviews were already loaded in phase 1.
   */
  const loadForContent = useCallback(async (
    contentId: string,
    contentTitle: string,
    contentType: string,
  ) => {
    if (loadedIds.has(contentId)) return; // already loaded — skip

    setLoadingReviews(true);
    try {
      const token = await getToken().catch(() => null);
      const result = await fetchReviewsForContent(token, { id: contentId, title: contentTitle, type: contentType });
      if (!result) return;

      // Update the stat card breakdown
      setContentStats(prev =>
        prev.map(s => s.content_id === contentId ? { ...s, ...result.stat } : s),
      );

      // Replace any existing reviews for this content with the fresh set
      setAllReviews(prev => {
        const others = prev.filter(r => r.content_id !== contentId);
        return [...others, ...result.reviews]
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      });

      setLoadedIds(prev => new Set([...prev, contentId]));
    } catch {
      showToast('فشل تحميل التقييمات', false);
    } finally {
      setLoadingReviews(false);
    }
  }, [getToken, loadedIds, showToast]);

  // ── Delete ─────────────────────────────────────────────────

  const remove = async (reviewId: string, contentId: string) => {
    setDeleting(reviewId);
    try {
      const token = await getToken().catch(() => null);
      await deleteReview(token, contentId, reviewId);

      // Remove from flat list
      setAllReviews(prev => prev.filter(r => r.id !== reviewId));

      // Update the stat card: decrement count and recalculate average
      setContentStats(prev =>
        prev.map(s => {
          if (s.content_id !== contentId) return s;
          const deleted  = allReviews.find(r => r.id === reviewId);
          if (!deleted) return s;
          const newCount = s.review_count - 1;
          const newAvg   = newCount === 0
            ? 0
            : (s.avg_rating * s.review_count - deleted.rating) / newCount;
          return { ...s, review_count: newCount, avg_rating: Math.round(newAvg * 10) / 10 };
        }).filter(s => s.review_count > 0), // Remove stat cards with no reviews left
      );

      showToast('تم حذف التقييم بنجاح ✓', true);
    } catch {
      showToast('فشل الحذف، حاول مجدداً', false);
    } finally {
      setDeleting(null);
      setConfirmId(null);
    }
  };

  return {
    contentStats, allReviews, loading, loadingReviews, totalCount,
    deleting, confirmId, setConfirmId,
    loadForContent, remove,
  };
}