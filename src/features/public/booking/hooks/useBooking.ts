/**
 * useBooking.ts — features/public/booking/hooks
 *
 * All logic for BookingPage:
 *  - Generates the next 5 bookable dates
 *  - Fetches existing bookings per day (parallel, cached in a map)
 *  - Computes slot availability (overlap + past-time checks)
 *  - Handles booking confirmation (POST)
 *
 * Pure date/time helpers are extracted at the bottom so they're
 * easy to unit test without mounting the hook.
 *
 * Returns everything the component needs — the page stays
 * pure composition.
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import type { BookingResponse, BookingSlot, ExistingBooking } from '../../../../types';
import { apiFetch } from '../../shared/api';


// ─────────────────────────────────────────
// Constants
// ─────────────────────────────────────────

export const SESSION_DURATION_MINUTES = 60;

export const BASE_SLOTS: Omit<BookingSlot, 'isAvailable'>[] = [
  { id: '1', time: '٠٩:٠٠ صباحاً',  startHour: 9,  startMin: 0  },
  { id: '2', time: '١٠:٣٠ صباحاً',  startHour: 10, startMin: 30 },
  { id: '3', time: '٠١:٠٠ ظهراً',   startHour: 13, startMin: 0  },
  { id: '4', time: '٠٤:٠٠ عصراً',   startHour: 16, startMin: 0  },
  { id: '5', time: '٠٧:٣٠ مساءً',   startHour: 19, startMin: 30 },
  { id: '6', time: '٠٩:٠٠ مساءً',   startHour: 21, startMin: 0  },
];

/** Backend booking errors → Arabic messages */
const BOOKING_ERRORS: Record<string, string> = {
  'This time slot is no longer available': 'هذا الموعد لم يعد متاحاً، اختاري موعداً آخر.',
  'Too many pending bookings': 'لديكِ عدة حجوزات بانتظار التأكيد. انتظري تأكيدها قبل حجز جديد.',
  'Cannot book a time in the past': 'لا يمكن الحجز في وقت مضى.',
  'Specialist is not available': 'المختصة غير متاحة للحجز حالياً.',
  'Cannot book yourself': 'لا يمكنكِ حجز جلسة مع نفسكِ.',
  'Unauthorized': 'يرجى تسجيل الدخول أولاً.',
};

// ─────────────────────────────────────────
// Pure helpers
// ─────────────────────────────────────────

/** Formats a Date as "YYYY-MM-DD" for API queries. */
export function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Returns ISO start/end strings for a slot on a given date. */
export function toISOFromSlot(
  date: Date,
  slot: Omit<BookingSlot, 'isAvailable'>,
  durationMinutes: number,
) {
  const starts = new Date(date);
  starts.setHours(slot.startHour, slot.startMin, 0, 0);
  const ends = new Date(starts.getTime() + durationMinutes * 60 * 1000);
  return { starts_at: starts.toISOString(), ends_at: ends.toISOString() };
}

/** True if [slotStart, slotEnd) overlaps [bookingStart, bookingEnd). */
export function overlaps(
  slotStart: Date, slotEnd: Date,
  bookingStart: Date, bookingEnd: Date,
): boolean {
  return slotStart < bookingEnd && bookingStart < slotEnd;
}

// ─────────────────────────────────────────
// Hook
// ─────────────────────────────────────────

export function useBooking() {
  const { therapistId } = useParams<{ therapistId: string }>();
  const navigate = useNavigate();
  const { getToken } = useAuth();

  // ── Date list (next 5 days) ──
  const dates = useMemo(() =>
    [...Array(5)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      return {
        day:     d.toLocaleDateString('ar-SA', { weekday: 'short' }),
        num:     d.getDate(),
        month:   d.toLocaleDateString('ar-SA', { month: 'short' }),
        id:      i,
        dateObj: d,
      };
    }), [],
  );

  // ── State ──
  const [selectedDate,    setSelectedDate]    = useState<number>(0);
  const [selectedSlotId,  setSelectedSlotId]  = useState<string | null>(null);
  const [bookingStep,     setBookingStep]     = useState<1 | 2>(1);
  const [loading,         setLoading]         = useState(false);
  const [loadingSlots,    setLoadingSlots]    = useState(false);
  const [err,             setErr]             = useState<string | null>(null);
  const [bookedItems,     setBookedItems]     = useState<ExistingBooking[]>([]);
  const [bookedByDate,    setBookedByDate]    = useState<Record<string, ExistingBooking[]>>({});

  const selectedDateObj = dates[selectedDate]?.dateObj ?? new Date();

  // ── Fetch existing bookings for all 5 days in parallel ──
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!therapistId) return;
      try {
        setLoadingSlots(true); setErr(null); setSelectedSlotId(null);
        const token = await getToken();
        if (!token) throw new Error('Missing auth token');

        const results = await Promise.all(
          dates.map(async d => {
            const date = toYmd(d.dateObj);
            const data = await apiFetch<{ ok: boolean; items: ExistingBooking[] }>(
              `/bookings/specialist/${therapistId}/day?date=${date}`, token,
            );
            return { date, items: data.items ?? [] };
          }),
        );

        if (!mounted) return;
        const map: Record<string, ExistingBooking[]> = {};
        for (const r of results) map[r.date] = r.items;
        setBookedByDate(map);
        setBookedItems(map[toYmd(selectedDateObj)] ?? []);
      } catch (e: unknown) {
        if (!mounted) return;
        setErr(e instanceof Error ? e.message : 'Failed to load booked slots');
        setBookedItems([]); setBookedByDate({});
      } finally {
        if (mounted) setLoadingSlots(false);
      }
    })();
    return () => { mounted = false; };
  }, [therapistId, dates, selectedDateObj, getToken]);

  // ── Compute slot availability ──
  const slots: BookingSlot[] = useMemo(() => {
    const now = new Date();
    return BASE_SLOTS.map(slot => {
      const start = new Date(selectedDateObj);
      start.setHours(slot.startHour, slot.startMin, 0, 0);
      const end = new Date(start.getTime() + SESSION_DURATION_MINUTES * 60 * 1000);
      const taken = bookedItems.some(b =>
        overlaps(start, end, new Date(b.starts_at), new Date(b.ends_at)),
      );
      return { ...slot, isAvailable: !taken && !(start < now) };
    });
  }, [bookedItems, selectedDateObj]);

  const selectedSlot = useMemo(
    () => slots.find(s => s.id === selectedSlotId) ?? null,
    [selectedSlotId, slots],
  );

  const availableCount = slots.filter(s => s.isAvailable).length;

  // ── Check if a day is fully booked ──
  const isDayFullyUnavailable = (dateObj: Date): boolean => {
    const now = new Date();
    const key = toYmd(dateObj);
    const dayItems = bookedByDate[key] ?? [];
    return BASE_SLOTS.map(slot => {
      const start = new Date(dateObj);
      start.setHours(slot.startHour, slot.startMin, 0, 0);
      const end = new Date(start.getTime() + SESSION_DURATION_MINUTES * 60 * 1000);
      const taken = dayItems.some(b =>
        overlaps(start, end, new Date(b.starts_at), new Date(b.ends_at)),
      );
      return !taken && !(start < now);
    }).every(x => x === false);
  };

  // ── Confirm booking ──
  const handleConfirm = async () => {
    if (!therapistId) { setErr('Missing therapist id in URL'); return; }
    if (!selectedSlot) return;
    try {
      setErr(null); setLoading(true);
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');

      const { starts_at, ends_at } = toISOFromSlot(selectedDateObj, selectedSlot, SESSION_DURATION_MINUTES);
      await apiFetch<{ ok: boolean; booking: BookingResponse }>('/bookings', token, {
        method: 'POST',
        body: JSON.stringify({ specialist_id: therapistId, starts_at, ends_at }),
      });

      setBookingStep(2);
      setTimeout(() => navigate('/my-bookings'), 1200);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '';
      setErr(BOOKING_ERRORS[msg] ?? 'تعذر إتمام الحجز، حاولي مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  return {
    dates, selectedDate, selectedDateObj,
    slots, selectedSlot, selectedSlotId, availableCount,
    bookingStep, loading, loadingSlots, err,
    setSelectedDate, setSelectedSlotId,
    isDayFullyUnavailable, handleConfirm,
  };
}