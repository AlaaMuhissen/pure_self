/**
 * api.ts — features/admin/reviews
 *
 * HTTP calls for the admin reviews page.
 */

import { apiFetch } from '../../../lib/api';
import type { ReviewItem } from '../../../types';

/** All reviews with their content title/type, plus the total content count (one request). */
export async function fetchAllReviews(
  token: string,
): Promise<{ reviews: ReviewItem[]; totalContent: number }> {
  const res = await apiFetch<{ items: ReviewItem[]; totalContent: number }>('/admin/reviews', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return { reviews: res.items ?? [], totalContent: res.totalContent ?? 0 };
}

/** Deletes a review by id (admin). */
export async function deleteReview(token: string, contentId: string, reviewId: string): Promise<void> {
  await apiFetch(`/content/${contentId}/reviews/${reviewId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}
