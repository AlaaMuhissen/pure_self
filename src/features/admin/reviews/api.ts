/**
 * api.ts — features/reviews
 *
 * All HTTP calls for the admin reviews page.
 * Covers: content list, per-content review stats, and delete.
 */

import { apiFetch } from '../../../lib/api';
import type { ContentStat, ReviewItem, ReviewsResponse } from '../../../types';

// ─────────────────────────────────────────
// Content list
// ─────────────────────────────────────────

/** Fetches all content items (id + title + type only — lightweight). */
export async function fetchContentList(
  token: string | null,
): Promise<{ id: string; title: string; type: string }[]> {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
  const res = await apiFetch<{ data: { id: string; title: string; type: string }[] }>(
    '/content?limit=100',
    { headers },
  );
  return res?.data ?? [];
}

// ─────────────────────────────────────────
// Reviews
// ─────────────────────────────────────────

/**
 * Fetches reviews and stats for one content item.
 * Returns null if the content has no reviews yet.
 *
 * Used in two places:
 *  1. Initial load — called in parallel for all content
 *  2. Lazy load   — called when user clicks a content card
 */
export async function fetchReviewsForContent(
  token: string | null,
  content: { id: string; title: string; type: string },
): Promise<{ stat: ContentStat; reviews: ReviewItem[] } | null> {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

  try {
    const res = await apiFetch<ReviewsResponse>(
      `/content/${content.id}/reviews?limit=200`,
      { headers },
    );

    // Skip content with no reviews
    if (!res?.stats?.review_count) return null;

    // Attach content metadata to each review for display purposes
    const reviews: ReviewItem[] = (res?.reviews ?? []).map(rv => ({
      ...rv,
      content_id:    content.id,
      content_title: content.title,
      content_type:  content.type,
    }));

    // Build star breakdown from individual reviews
    const breakdown = { five: 0, four: 0, three: 0, two: 0, one: 0 };
    reviews.forEach(rv => {
      if      (rv.rating === 5) breakdown.five++;
      else if (rv.rating === 4) breakdown.four++;
      else if (rv.rating === 3) breakdown.three++;
      else if (rv.rating === 2) breakdown.two++;
      else                      breakdown.one++;
    });

    return {
      stat: {
        content_id:    content.id,
        content_title: content.title,
        content_type:  content.type,
        avg_rating:    res.stats.avg_rating ?? 0,
        review_count:  res.stats.review_count,
        ...breakdown,
      },
      reviews,
    };
  } catch {
    return null; // Silently skip failed individual content fetches
  }
}

/** Deletes a review by id. */
export async function deleteReview(
  token: string | null,
  contentId: string,
  reviewId: string,
): Promise<void> {
  await apiFetch(`/content/${contentId}/reviews/${reviewId}`, {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}