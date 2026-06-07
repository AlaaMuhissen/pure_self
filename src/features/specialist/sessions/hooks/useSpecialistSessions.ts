/**
 * useSpecialistSessions.ts — features/specialist/sessions/hooks
 *
 * Fetches all bookings for the specialist, supports filter by status,
 * and handles status updates (confirm / cancel / complete).
 */

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { getErrorMessage } from '../../../../lib/error';
import type { BookingStatus, SpecialistBookingRow } from '../../../../types';
import { API_BASE } from '../../../../constants';

// Local apiFetch — sessions page uses its own auth-required fetcher
async function apiFetch<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(msg || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const SESSION_FILTERS = [
  { label: 'الكل',          value: 'ALL'       as const, icon: '✦'  },
  { label: 'بانتظار الرد',  value: 'pending'   as const, icon: '⏳' },
  { label: 'مؤكدة',         value: 'confirmed' as const, icon: '✅' },
  { label: 'مكتملة',        value: 'completed' as const, icon: '🎉' },
  { label: 'ملغاة',         value: 'cancelled' as const, icon: '✕'  },
] as const;

export function useSpecialistSessions() {
  const { getToken } = useAuth();

  const [items,    setItems]    = useState<SpecialistBookingRow[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [err,      setErr]      = useState<string | null>(null);
  const [filter,   setFilter]   = useState<BookingStatus | 'ALL'>('ALL');
  const [updating, setUpdating] = useState<string | null>(null);

  const load = async () => {
    const token = await getToken();
    if (!token) throw new Error('Missing auth token');
    const data = await apiFetch<{ ok: boolean; items: SpecialistBookingRow[] }>(
      '/sessions/bookings', token,
    );
    setItems(data.items ?? []);
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try   { setLoading(true); setErr(null); await load(); }
      catch (e: unknown) { if (!mounted) return; setErr(getErrorMessage(e, 'Failed to load')); }
      finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, []);

  const filtered = useMemo(() =>
    filter === 'ALL' ? items : items.filter(x => x.status === filter),
    [items, filter],
  );

  const pendingCount   = items.filter(b => b.status === 'pending').length;
  const confirmedCount = items.filter(b => b.status === 'confirmed').length;

  const updateStatus = async (bookingId: string, status: BookingStatus) => {
    try {
      setUpdating(bookingId); setErr(null);
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      await apiFetch<{ ok: boolean }>(
        `/sessions/bookings/${bookingId}`, token,
        { method: 'PATCH', body: JSON.stringify({ status }) },
      );
      setItems(prev => prev.map(b => b.id === bookingId ? { ...b, status } : b));
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Update failed')); }
    finally { setUpdating(null); }
  };

  return {
    items, filtered, loading, err,
    filter, setFilter,
    pendingCount, confirmedCount,
    updating, updateStatus,
  };
}