/**
 * useReviews.ts — features/admin/reviews/hooks
 *
 * Server state for the admin reviews page: every review (one request),
 * per-content stats derived from them, and delete.
 *
 * Returns:
 *   contentStats    — one stat entry per content item with reviews
 *   allReviews      — flat list of every review, newest first
 *   loading         — true while loading
 *   totalCount      — total content items (including those with no reviews)
 *   deleting, confirmId, setConfirmId
 *   remove          — deletes a review and updates local state
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type { ContentStat, ReviewItem } from '../../../../types';
import { fetchAllReviews, deleteReview } from '../api';
import { useToast } from '../../dashboard/hooks/useToast';

/** Builds one stat card per content item from the flat review list. */
function buildStats(reviews: ReviewItem[]): ContentStat[] {
  const map = new Map<string, ContentStat>();
  for (const r of reviews) {
    const s = map.get(r.content_id) ?? {
      content_id: r.content_id, content_title: r.content_title, content_type: r.content_type,
      avg_rating: 0, review_count: 0, five: 0, four: 0, three: 0, two: 0, one: 0,
    };
    s.avg_rating += r.rating;
    s.review_count += 1;
    const key = (['one', 'two', 'three', 'four', 'five'] as const)[Math.min(Math.max(r.rating, 1), 5) - 1];
    s[key] += 1;
    map.set(r.content_id, s);
  }
  return [...map.values()]
    .map(s => ({ ...s, avg_rating: Math.round((s.avg_rating / s.review_count) * 10) / 10 }))
    .sort((a, b) => b.review_count - a.review_count);
}

export function useReviews() {
  const { getToken } = useAuth();
  const { showToast } = useToast();

  const [allReviews, setAllReviews] = useState<ReviewItem[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [deleting,   setDeleting]   = useState<string | null>(null);
  const [confirmId,  setConfirmId]  = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken();
      if (!token) throw new Error('Missing token');
      const { reviews, totalContent } = await fetchAllReviews(token);
      setAllReviews(reviews);
      setTotalCount(totalContent);
    } catch {
      showToast('فشل تحميل التقييمات', false);
    } finally {
      setLoading(false);
    }
  }, [getToken, showToast]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const contentStats = useMemo(() => buildStats(allReviews), [allReviews]);

  const remove = async (reviewId: string, contentId: string) => {
    setDeleting(reviewId);
    try {
      const token = await getToken();
      if (!token) throw new Error('Missing token');
      await deleteReview(token, contentId, reviewId);
      setAllReviews(prev => prev.filter(r => r.id !== reviewId));
      showToast('تم حذف التقييم بنجاح ✓', true);
    } catch {
      showToast('فشل الحذف، حاولي مجدداً', false);
    } finally {
      setDeleting(null);
      setConfirmId(null);
    }
  };

  return {
    contentStats, allReviews, loading, totalCount,
    deleting, confirmId, setConfirmId,
    remove,
  };
}
