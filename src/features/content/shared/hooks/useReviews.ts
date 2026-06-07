/**
 * useReviews.ts — features/content/shared/hooks
 *
 * Manages all review state for a single content item:
 *  - Fetching the reviews list + stats
 *  - Writing, editing, and deleting the current user's review
 *  - Form field state (rating, comment, edit mode)
 *
 * Previously this logic was duplicated across ContentDetailPage
 * and ContentReviewsPage. It now lives in one place.
 *
 * Props:
 *   contentId — the content item's UUID from the URL params
 *   userId    — appUser.id, used to identify the current user's review
 *
 * Returns:
 *   reviews, stats, loading  — server state
 *   myExistingReview         — the current user's review (or null)
 *   rating, comment          — controlled form field values
 *   editMode                 — true when editing an existing review
 *   submitting               — true while a write request is in flight
 *   error, successMsg        — form feedback messages
 *   setRating, setComment    — update form fields
 *   submit                   — POST or PUT review
 *   deleteReview             — DELETE current user's review
 *   startEdit                — populate form with existing review values
 *   cancelEdit               — reset form back to blank
 *   refresh                  — manually re-fetch reviews
 */

import  { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type { Review, ReviewsResponse, ReviewStats } from '../../../../types';
import { apiFetch } from '../../../../lib/api';

export function useReviews(contentId: string | undefined, userId: string | undefined) {
  const { getToken } = useAuth();

  // ── Server state ──
  const [reviews,  setReviews]  = useState<Review[]>([]);
  const [stats,    setStats]    = useState<ReviewStats>({ avg_rating: null, review_count: 0 });
  const [loading,  setLoading]  = useState(true);

  // ── Form state ──
  const [rating,     setRating]     = useState(0);
  const [comment,    setComment]    = useState('');
  const [editMode,   setEditMode]   = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Derived — the current user's own review (if any)
  const myExistingReview = reviews.find(r => r.internal_user_id === userId) ?? null;

  // ── Fetch ──────────────────────────────────────────────────

  const refresh = useCallback(async () => {
    if (!contentId) return;
    setLoading(true);
    try {
      const token = await getToken().catch(() => null);
      const res = await apiFetch<ReviewsResponse>(`/content/${contentId}/reviews`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setReviews(res?.reviews ?? []);
      setStats(res?.stats ?? { avg_rating: null, review_count: 0 });
    } finally {
      setLoading(false);
    }
  }, [contentId, getToken]);

  useEffect(() => { refresh(); }, [refresh]);

  // ── Write ──────────────────────────────────────────────────

  /**
   * Submits a new review (POST) or updates the existing one (PUT).
   * Determines which based on editMode + myExistingReview.
   * On success, clears the form and refreshes the list.
   */
  const submit = async (displayName: string | null = null) => {
    if (!contentId || rating === 0) {
      setError('اختاري تقييمًا من 1 إلى 5');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const token   = await getToken().catch(() => null);
      const isEdit  = editMode && !!myExistingReview;
      const method  = isEdit ? 'PUT'  : 'POST';
      const url     = isEdit
        ? `/content/${contentId}/reviews/mine`
        : `/content/${contentId}/reviews`;

      await apiFetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          rating,
          comment:      comment.trim() || null,
          display_name: displayName,
        }),
      });

      // Reset form
      setRating(0);
      setComment('');
      setEditMode(false);
      setSuccessMsg(isEdit ? 'تم تعديل تقييمك ✓' : 'شكرًا! تم إرسال تقييمك ✓');
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'حدث خطأ، حاولي مجددًا');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Delete ─────────────────────────────────────────────────

  /**
   * Deletes the current user's review.
   * No confirmation here — callers handle that if needed.
   */
  const deleteReview = async () => {
    if (!contentId || !myExistingReview) return;
    setSubmitting(true);
    try {
      const token = await getToken().catch(() => null);
      await apiFetch(`/content/${contentId}/reviews/mine`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setSuccessMsg('تم حذف تقييمك');
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'فشل الحذف');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Edit helpers ───────────────────────────────────────────

  /** Populate the form with the existing review values to begin editing. */
  const startEdit = () => {
    if (!myExistingReview) return;
    setRating(myExistingReview.rating);
    setComment(myExistingReview.comment ?? '');
    setEditMode(true);
    setError('');
    setSuccessMsg('');
  };

  /** Reset the form to blank and exit edit mode. */
  const cancelEdit = () => {
    setRating(0);
    setComment('');
    setEditMode(false);
    setError('');
  };

  return {
    // Server state
    reviews, stats, loading,
    // Derived
    myExistingReview,
    // Form state
    rating, comment, editMode, submitting, error, successMsg,
    // Setters
    setRating, setComment,
    // Actions
    submit, deleteReview, startEdit, cancelEdit, refresh,
  };
}