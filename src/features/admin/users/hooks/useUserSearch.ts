/**
 * useUserSearch.ts — features/users/hooks
 *
 * Manages the user search input and results list.
 * Uses a 400ms debounce to avoid firing on every keystroke.
 *
 * Returns:
 *   query, setQuery   — controlled search input value
 *   users             — current search results
 *   searching         — true while request is in flight
 *   hasSearched       — true after the first search fires
 *                       (used to show "no results" vs "start searching")
 *   error             — error message or null
 *   updateSubscription — toggles a user's subscription_active
 *   updating          — id of the user currently being updated
 */

import { useCallback, useRef, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type { UserRow } from '../../../../types';
import { searchUsers, setUserSubscription } from '../api';
import { useToast } from '../../dashboard/hooks/useToast';

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : 'حدث خطأ';
}

export function useUserSearch() {
  const { getToken } = useAuth();
  const { showToast } = useToast();

  const [query,       setQueryRaw]   = useState('');
  const [users,       setUsers]      = useState<UserRow[]>([]);
  const [searching,   setSearching]  = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error,       setError]      = useState<string | null>(null);
  const [updating,    setUpdating]   = useState<string | null>(null);

  // Debounce ref — cleared on every keystroke, fires 400ms after last key
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(async (q: string) => {
    try {
      setSearching(true);
      setError(null);
      setHasSearched(true);
      const token = await getToken();
      if (!token) throw new Error('Missing token');
      const results = await searchUsers(token, q);
      setUsers(results);
    } catch (e: unknown) {
      setError(errMsg(e));
      setUsers([]);
    } finally {
      setSearching(false);
    }
  }, [getToken]);

  const setQuery = (val: string) => {
    setQueryRaw(val);
    // Cancel previous debounce timer and start a new one
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 400);
  };

  /**
   * Toggles subscription_active on a user.
   * Updates the user in local state on success (no refetch needed).
   */
  const updateSubscription = async (user: UserRow) => {
    try {
      setUpdating(user.id);
      setError(null);
      const token = await getToken();
      if (!token) throw new Error('Missing token');
      const next    = !user.subscription_active;
      const updated = await setUserSubscription(token, user.id, next);
      setUsers(prev => prev.map(u => u.id === user.id ? updated : u));
      showToast(
        next
          ? `✓ تم تفعيل اشتراك ${updated.name}`
          : `✓ تم إيقاف اشتراك ${updated.name}`,
        true,
      );
    } catch (e: unknown) {
      setError(errMsg(e));
      showToast('فشل تحديث الاشتراك ⚠️', false);
    } finally {
      setUpdating(null);
    }
  };

  return {
    query, setQuery,
    users, searching, hasSearched, error,
    updating, updateSubscription,
  };
}