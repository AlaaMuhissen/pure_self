/**
 * useLibrary.ts — features/admin/hooks
 *
 * Manages the content library list shown in the admin table.
 * Handles: initial load, loading/error states, delete, and
 * toggling publish status without reopening the edit form.
 *
 * `reload` is exposed so the form hook can refresh the table
 * after a successful create or edit without re-mounting.
 *
 * Returns:
 *   library         — current list of content rows
 *   loading         — true while the first fetch is in flight
 *   error           — error message string or null
 *   setError        — lets the parent clear the error banner
 *   reload          — re-fetches the library manually
 *   remove          — confirms and deletes a content item by id
 *   togglePublish   — flips is_published on a single item inline
 *                     (optimistic update — no full reload needed)
 */

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type { AdminContentRow } from '../../../../types';
import { fetchContentLibrary, deleteContentItem, patchContentItem } from '../api';

export function useLibrary() {
  const { getToken } = useAuth();

  const [library, setLibrary] = useState<AdminContentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  const load = useCallback(async () => {
    const token = await getToken();
    if (!token) throw new Error('Missing auth token');
    const items = await fetchContentLibrary(token);
    setLibrary(items);
  }, [getToken]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        await load();
      } catch (e: unknown) {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [load]);

  /**
   * Asks for confirmation then deletes the item.
   * Removes it from local state immediately (optimistic) instead
   * of re-fetching the whole list.
   */
  const remove = async (id: string) => {
    if (!confirm('هل أنتِ متأكدة من الحذف؟')) return;
    try {
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      await deleteContentItem(token, id);
      setLibrary(prev => prev.filter(x => x.id !== id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  /**
   * Flips is_published for a single item without opening the form.
   *
   * Flow:
   *  1. Optimistically update local state immediately (UI feels instant)
   *  2. Send PATCH { is_published: newValue } to the API
   *  3. On error: roll back the optimistic update + show error
   *
   * This means the row's publish badge updates the moment the user
   * clicks, and only reverts if the server rejects the change.
   */
  const togglePublish = async (id: string, currentValue: boolean) => {
    const newValue = !currentValue;

    // Step 1 — optimistic update
    setLibrary(prev =>
      prev.map(item =>
        item.id === id ? { ...item, is_published: newValue } : item,
      ),
    );

    try {
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      await patchContentItem(token, id, { is_published: newValue });
    } catch (e: unknown) {
      // Step 3 — roll back on failure
      setLibrary(prev =>
        prev.map(item =>
          item.id === id ? { ...item, is_published: currentValue } : item,
        ),
      );
      setError(e instanceof Error ? e.message : 'Failed to update publish status');
    }
  };

  return { library, loading, error, setError, reload: load, remove, togglePublish };
}