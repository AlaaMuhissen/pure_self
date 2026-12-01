/**
 * useSpecialistSchedule.ts — features/specialist/schedule/hooks
 *
 * All logic for SpecialistSchedulePage:
 *  - Fetch schedule blocks for the next 2 months
 *  - Create a block (manual time range or full-day holiday)
 *  - Delete a block
 *  - Group blocks by date for display
 *  - Mode toggle (manual / holiday)
 */

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { getErrorMessage } from '../../../../lib/error';
import type { BlockItem } from '../../../../types';
import { apiFetchWithToken as apiFetch } from '../../../../lib/api';
import {
  toLocalInputValue, localInputToIso, toYmd,
} from '../../shared/dateUtils';


export function useSpecialistSchedule() {
  const { getToken } = useAuth();

  const [items,   setItems]   = useState<BlockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err,     setErr]     = useState<string | null>(null);
  const [saving,  setSaving]  = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Form state
  const [mode,     setMode]     = useState<'manual' | 'holiday'>('manual');
  const [startsAt, setStartsAt] = useState(toLocalInputValue(new Date()));
  const [endsAt,   setEndsAt]   = useState(toLocalInputValue(new Date(Date.now() + 60 * 60 * 1000)));
  const [note,     setNote]     = useState('');

  // ── Load blocks ──
  const load = async () => {
    const token = await getToken();
    if (!token) throw new Error('Missing auth token');
    const from = new Date();
    const to   = new Date();
    to.setMonth(to.getMonth() + 2);
    const data = await apiFetch<{ ok: boolean; items: BlockItem[] }>(
      `/specialistSchedules/schedule/blocks?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`,
      token,
    );
    setItems(data.items ?? []);
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try   { setLoading(true); setErr(null); await load(); }
      catch (e: unknown) { if (!mounted) return; setErr(getErrorMessage(e, 'Failed to load schedule')); }
      finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, []);

  // ── Holiday shortcut: fills form fields for a full day ──
  const createHolidayForDay = (dateStr: string) => {
    // "YYYY-MM-DD" parsed as local midnight (new Date(str) would use UTC)
    const [y, m, d] = dateStr.split('-').map(Number);
    const start = new Date(y, m - 1, d, 0, 0, 0, 0);
    const end   = new Date(y, m - 1, d, 23, 59, 59, 999);
    setMode('holiday');
    setStartsAt(toLocalInputValue(start));
    setEndsAt(toLocalInputValue(end));
    setNote('إجازة');
  };

  // ── Save block ──
  const saveBlock = async () => {
    try {
      setSaving(true); setErr(null);
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      const data = await apiFetch<{ ok: boolean; item: BlockItem }>(
        '/specialistSchedules/schedule/blocks',
        token,
        {
          method: 'POST',
          body: JSON.stringify({
            starts_at:  localInputToIso(startsAt),
            ends_at:    localInputToIso(endsAt),
            block_type: mode,
            note:       note || null,
          }),
        },
      );
      setItems(prev =>
        [...prev, data.item].sort((a, b) =>
          new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
        ),
      );
      setNote('');
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Failed to save block')); }
    finally { setSaving(false); }
  };

  // ── Delete block ──
  const deleteBlock = async (id: string) => {
    try {
      setDeleting(id);
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      await apiFetch<{ ok: boolean }>(
        `/specialistSchedules/schedule/blocks/${id}`,
        token,
        { method: 'DELETE' },
      );
      setItems(prev => prev.filter(x => x.id !== id));
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Failed to delete block')); }
    finally { setDeleting(null); }
  };

  // ── Group by date ──
  const grouped = useMemo(() => {
    const map = new Map<string, BlockItem[]>();
    for (const item of items) {
      // Group by the LOCAL date, so a holiday starting at 00:00 shows on its own day
      const key = toYmd(new Date(item.starts_at));
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  const holidayCount = items.filter(b => b.block_type === 'holiday').length;

  return {
    items, loading, err, saving, deleting, grouped, holidayCount,
    mode, setMode, startsAt, setStartsAt, endsAt, setEndsAt, note, setNote,
    createHolidayForDay, saveBlock, deleteBlock,
  };
}