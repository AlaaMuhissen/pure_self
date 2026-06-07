/**
 * useCanReview.ts — features/content/shared/hooks
 *
 * Determines whether the current user is allowed to write a review
 * for a specific piece of content.
 *
 * Access rules (in priority order):
 *   1. Admin or subscriber → always allowed
 *   2. Not logged in → not allowed
 *   3. Otherwise → check the individual content access endpoint
 *      (covers one-off purchases)
 *
 * Previously this logic was duplicated in both ContentDetailPage
 * and ContentReviewsPage. It now lives here.
 *
 * Returns:
 *   canReview — true | false | null (null = still checking)
 */

import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { apiFetch } from '../../../../lib/api';

interface Params {
  contentId: string | undefined;
  userId:    string | undefined;
  isAdmin:   boolean;
  isSubscribed: boolean;
}

export function useCanReview({ contentId, userId, isAdmin, isSubscribed }: Params) {
  const { getToken } = useAuth();

  // null = check in progress, true/false = resolved
  const [canReview, setCanReview] = useState<boolean | null>(null);

  useEffect(() => {
    // Not logged in or no content id → can't review
    if (!userId || !contentId) {
      setCanReview(false);
      return;
    }

    // Admins and subscribers always can review
    if (isAdmin || isSubscribed) {
      setCanReview(true);
      return;
    }

    // Otherwise check individual purchase access
    getToken()
      .then(token =>
        apiFetch<{ access: boolean }>(`/content/${contentId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }),
      )
      .then(r => setCanReview(r?.access === true))
      .catch(() => setCanReview(false));
  }, [userId, contentId, isAdmin, isSubscribed, getToken]);

  return { canReview };
}