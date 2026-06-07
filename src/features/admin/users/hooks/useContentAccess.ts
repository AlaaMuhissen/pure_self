/**
 * useContentAccess.ts — features/users/hooks
 *
 * Manages the expandable per-user content access panel.
 *
 * Content list is loaded lazily on first panel open
 * (not on page load) to avoid unnecessary requests.
 *
 * Access sets are cached per-user in accessByUser so
 * re-opening a panel doesn't refetch.
 *
 * Returns:
 *   contents          — full content library (loaded on first open)
 *   accessByUser      — Map<userId, Set<contentId>> of current access
 *   openUserId        — id of the currently expanded user (or null)
 *   accessUpdating    — "userId-contentId" key while toggle is in flight
 *   openPanel         — opens the panel and loads data if needed
 *   toggleAccess      — grants or revokes access for one content item
 */

import { useCallback, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type { ContentRow } from '../../../../types';
import { fetchAllContent, fetchUserAccess, grantContentAccess, revokeContentAccess } from '../api';
import { useToast } from '../../dashboard/hooks/useToast';

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : 'حدث خطأ';
}

export function useContentAccess() {
  const { getToken } = useAuth();
  const { showToast } = useToast();

  const [contents,       setContents]       = useState<ContentRow[]>([]);
  const [accessByUser,   setAccessByUser]   = useState<Record<string, Set<string>>>({});
  const [openUserId,     setOpenUserId]     = useState<string | null>(null);
  const [accessUpdating, setAccessUpdating] = useState<string | null>(null);

  /**
   * Toggles the access panel for a user.
   * On first open: loads the content library (if not yet loaded)
   * and the user's current access set.
   * On re-open: uses cached data.
   */
  const openPanel = useCallback(async (userId: string) => {
    try {
      // Toggle: close if already open
      const next = openUserId === userId ? null : userId;
      setOpenUserId(next);
      if (!next) return;

      const token = await getToken();
      if (!token) throw new Error('Missing token');

      // Load content library once — reuse on subsequent opens
      if (contents.length === 0) {
        const items = await fetchAllContent(token);
        setContents(items);
      }

      // Load access for this user (skip if already cached)
      if (!accessByUser[userId]) {
        const accessSet = await fetchUserAccess(token, userId);
        setAccessByUser(prev => ({ ...prev, [userId]: accessSet }));
      }
    } catch (e: unknown) {
      showToast(errMsg(e), false);
    }
  }, [openUserId, contents.length, accessByUser, getToken, showToast]);

  /**
   * Grants or revokes access for one content item.
   * Updates local state immediately (optimistic).
   */
  const toggleAccess = async (userId: string, contentId: string) => {
    const key = `${userId}-${contentId}`;
    try {
      setAccessUpdating(key);
      const token = await getToken();
      if (!token) throw new Error('Missing token');

      const hasAccess = accessByUser[userId]?.has(contentId);

      if (hasAccess) {
        await revokeContentAccess(token, userId, contentId);
      } else {
        await grantContentAccess(token, userId, contentId);
      }

      // Update local access set
      setAccessByUser(prev => {
            const current = new Set(prev[userId] ?? []);

            if (hasAccess) {
                current.delete(contentId);
            } else {
                current.add(contentId);
            }

            return { ...prev, [userId]: current };
            });

      showToast(hasAccess ? 'تم إزالة الوصول' : 'تم منح الوصول', true);
    } catch (e: unknown) {
      showToast(errMsg(e), false);
    } finally {
      setAccessUpdating(null);
    }
  };

  return {
    contents, accessByUser, openUserId, accessUpdating,
    openPanel, toggleAccess,
  };
}