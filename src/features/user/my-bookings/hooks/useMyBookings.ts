/**
 * useMyBookings.ts — features/user/my-bookings/hooks
 *
 * All logic for MyBookingsPage:
 *  - Fetch the current user's bookings (GET /bookings/my)
 *  - Filter by status / upcoming
 *  - Cancel a booking (PATCH /bookings/:id)
 *
 * Returns everything the component needs — the page stays
 * pure composition.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { API_BASE } from '../../../../constants';

// ─── Types ────────────────────────────────────────────────────────────────────

export type BookingStatus = 'upcoming' | 'pending' | 'confirmed' | 'cancelled' | 'completed';

export type MyBookingRow = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  created_at: string;
  specialist_id: string;
  specialist_name?: string | null;
  specialist_image?: string | null;
  payment_id?: string | null;
};

// ─── Constants ────────────────────────────────────────────────────────────────

export const STATUS_META: Record<BookingStatus, {
  label: string; bg: string; color: string; dot: string;
}> = {
  upcoming:  { label: 'قادمة',            bg: 'rgba(139,92,246,0.08)',  color: '#7c3aed', dot: '#7c3aed' },
  confirmed: { label: 'مؤكدة',            bg: 'rgba(16,185,129,0.08)', color: '#059669', dot: '#10b981' },
  pending:   { label: 'بانتظار التأكيد',  bg: 'rgba(245,158,11,0.08)', color: '#d97706', dot: '#f59e0b' },
  cancelled: { label: 'ملغاة',            bg: 'rgba(156,163,175,0.1)', color: '#6b7280', dot: '#9ca3af' },
  completed: { label: 'مكتملة',           bg: 'rgba(59,130,246,0.08)', color: '#2563eb', dot: '#3b82f6' },
};

export const FILTERS: { label: string; value: BookingStatus; icon: string }[] = [
  { label: 'القادمة',         value: 'upcoming',  icon: '🗓' },
  { label: 'بانتظار التأكيد', value: 'pending',   icon: '⏳' },
  { label: 'مؤكدة',           value: 'confirmed', icon: '✅' },
  { label: 'مكتملة',          value: 'completed', icon: '🎉' },
  { label: 'ملغاة',           value: 'cancelled', icon: '✕'  },
];

// ─── Date helpers ─────────────────────────────────────────────────────────────

export function fmtTimeOnly(iso: string): string {
  return new Date(iso).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
}

export function fmtDateOnly(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-SA', {
    weekday: 'long', month: 'long', day: 'numeric',
  });
}

// ─── Local apiFetch ───────────────────────────────────────────────────────────

async function apiFetch<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(msg || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useMyBookings() {
  const { getToken } = useAuth();

  const [items,   setItems]   = useState<MyBookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err,     setErr]     = useState<string | null>(null);
  const [filter,  setFilter]  = useState<BookingStatus>('upcoming');

  // ── Fetch ──
  const load = useCallback(async () => {
    const token = await getToken();
    if (!token) throw new Error('Missing auth token');
    const data = await apiFetch<{ ok: boolean; items: MyBookingRow[] }>('/bookings/my', token);
    setItems(data.items ?? []);
  }, [getToken]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try   { setLoading(true); setErr(null); await load(); }
      catch (e: unknown) { if (!mounted) return; setErr((e as Error)?.message ?? 'Failed to load bookings'); }
      finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, [load]);

  // ── Client-side filter ──
  const filtered = useMemo(() => {
    const now = new Date();
    return items.filter(b => {
      const sessionDate = new Date(b.starts_at);
      if (filter === 'upcoming')  return sessionDate >= now;
      if (filter === 'completed') return b.status === 'completed';
      if (filter === 'cancelled') return b.status === 'cancelled';
      if (filter === 'pending')   return b.status === 'pending'   && sessionDate >= now;
      if (filter === 'confirmed') return b.status === 'confirmed' && sessionDate >= now;
      return true;
    });
  }, [items, filter]);

  // ── Derived counts ──
  const upcomingCount = useMemo(
    () => items.filter(b => new Date(b.starts_at) >= new Date()).length,
    [items],
  );

  // ── Cancel ──
  const cancelBooking = async (bookingId: string) => {
    try {
      setErr(null);
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      await apiFetch<{ ok: boolean }>(`/bookings/${bookingId}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      // Optimistic update — no need to re-fetch the whole list
      setItems(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'cancelled' } : b));
    } catch (e: unknown) {
      setErr((e as Error)?.message ?? 'Cancel failed');
    }
  };

  return {
    items, filtered, loading, err,
    filter, setFilter,
    upcomingCount,
    cancelBooking,
  };
}