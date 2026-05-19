import React, { useEffect, useMemo, useState } from "react";
import { UI_STRINGS } from "../constants";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@clerk/clerk-react";
import { useNavigate, useParams } from "react-router-dom";

type BookingSlot = {
  id: string;
  time: string;
  startHour: number;
  startMin: number;
  isAvailable: boolean;
};

type Therapist = {
  id: string;
  name: string;
  specialty?: string;
  image_url?: string;
};

type ExistingBooking = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  source: "booking" | "block";
};

type BookingResponse = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  specialist_id: string;
};
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";

async function apiFetch<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

function toISOFromDateAndSlot(date: Date, slot: BookingSlot, durationMinutes: number) {
  const starts = new Date(date);
  starts.setHours(slot.startHour, slot.startMin, 0, 0);
  const ends = new Date(starts.getTime() + durationMinutes * 60 * 1000);
  return { starts_at: starts.toISOString(), ends_at: ends.toISOString() };
}

function toYmd(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function overlaps(slotStart: Date, slotEnd: Date, bookingStart: Date, bookingEnd: Date) {
  return slotStart < bookingEnd && bookingStart < slotEnd;
}

const BASE_SLOTS: Omit<BookingSlot, "isAvailable">[] = [
  { id: "1", time: "٠٩:٠٠ صباحاً",  startHour: 9,  startMin: 0  },
  { id: "2", time: "١٠:٣٠ صباحاً",  startHour: 10, startMin: 30 },
  { id: "3", time: "٠١:٠٠ ظهراً",   startHour: 13, startMin: 0  },
  { id: "4", time: "٠٤:٠٠ عصراً",   startHour: 16, startMin: 0  },
  { id: "5", time: "٠٧:٣٠ مساءً",   startHour: 19, startMin: 30 },
  { id: "6", time: "٠٩:٠٠ مساءً",   startHour: 21, startMin: 0  },
];

const SESSION_DURATION_MINUTES = 60;

const BookingPage: React.FC = () => {
  const { therapistId } = useParams<{ therapistId: string }>();
  const navigate = useNavigate();
  const { getToken } = useAuth();

  const therapist: Therapist = useMemo(() => ({
    id: therapistId ?? "",
    name: "الأخصائية",
    specialty: "استشارات",
    image_url: "https://picsum.photos/seed/therapist/200/200",
  }), [therapistId]);

  const [selectedDate, setSelectedDate]   = useState<number>(0);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [bookingStep, setBookingStep]     = useState<1 | 2>(1);
  const [loading, setLoading]             = useState(false);
  const [loadingSlots, setLoadingSlots]   = useState(false);
  const [err, setErr]                     = useState<string | null>(null);
  const [bookedItems, setBookedItems]     = useState<ExistingBooking[]>([]);
  const [bookedItemsByDate, setBookedItemsByDate] = useState<Record<string, ExistingBooking[]>>({});

  const dates = useMemo(() => {
    return [...Array(5)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      return {
        day:     d.toLocaleDateString("ar-SA", { weekday: "short" }),
        num:     d.getDate(),
        month:   d.toLocaleDateString("ar-SA", { month: "short" }),
        id:      i,
        dateObj: d,
      };
    });
  }, []);

  const selectedDateObj = dates[selectedDate]?.dateObj ?? new Date();

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!therapistId) return;
      try {
        setLoadingSlots(true); setErr(null); setSelectedSlotId(null);
        const token = await getToken();
        if (!token) throw new Error("Missing auth token");
        const results = await Promise.all(
          dates.map(async (d) => {
            const date = toYmd(d.dateObj);
            const data = await apiFetch<{ ok: boolean; items: ExistingBooking[] }>(
              `/bookings/specialist/${therapistId}/day?date=${date}`, token
            );
            return { date, items: data.items ?? [] };
          })
        );
        if (!mounted) return;
        const map: Record<string, ExistingBooking[]> = {};
        for (const r of results) map[r.date] = r.items;
        setBookedItemsByDate(map);
        setBookedItems(map[toYmd(selectedDateObj)] ?? []);
      } catch (e: unknown) {
        if (!mounted) return;
        setErr(e instanceof Error ? e.message : "Failed to load booked slots");
        setBookedItems([]); setBookedItemsByDate({});
      } finally {
        setLoadingSlots(false);
      }
    })();
    return () => { mounted = false; };
  }, [therapistId, dates, selectedDateObj, getToken]);

  const slots: BookingSlot[] = useMemo(() => {
    const now = new Date();
    return BASE_SLOTS.map((slot) => {
      const slotStart = new Date(selectedDateObj);
      slotStart.setHours(slot.startHour, slot.startMin, 0, 0);
      const slotEnd = new Date(slotStart.getTime() + SESSION_DURATION_MINUTES * 60 * 1000);
      const isUnavailable = bookedItems.some((item) => {
        const itemStart = new Date(item.starts_at);
        const itemEnd   = new Date(item.ends_at);
        return overlaps(slotStart, slotEnd, itemStart, itemEnd);
      });
      return { ...slot, isAvailable: !isUnavailable && !(slotStart < now) };
    });
  }, [bookedItems, selectedDateObj]);

  const selectedSlot = useMemo(
    () => slots.find((s) => s.id === selectedSlotId) ?? null,
    [selectedSlotId, slots]
  );

  const handleConfirm = async () => {
    console.log("Confirming booking with therapistId:", therapistId, "selectedSlot:", selectedSlot);
    if (!therapistId) { setErr("Missing therapist id in URL"); return; }
    console.log("Selected date object:", selectedDateObj);
    if (!selectedSlot) return;
    try {
      setErr(null); setLoading(true);
      const token = await getToken();
      if (!token) throw new Error("Missing auth token");
      const { starts_at, ends_at } = toISOFromDateAndSlot(selectedDateObj, selectedSlot, SESSION_DURATION_MINUTES);
      console.log("Booking with params:", { therapistId, starts_at, ends_at });
      const response = await apiFetch<{ ok: boolean; booking: BookingResponse }>(`/bookings`, token, {
        method: "POST",
        body: JSON.stringify({ specialist_id: therapistId, starts_at, ends_at }),
      });
      console.log("Booking response:", response);
      setBookingStep(2);
      setTimeout(() => navigate("/my-bookings"), 1200);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Booking failed");
    } finally {
      setLoading(false);
    }
  };

  const isDayFullyUnavailable = (dateObj: Date) => {
    const now = new Date();
    const dateKey = toYmd(dateObj);
    const dayItems = bookedItemsByDate[dateKey] ?? [];
    return BASE_SLOTS.map((slot) => {
      const slotStart = new Date(dateObj);
      slotStart.setHours(slot.startHour, slot.startMin, 0, 0);
      const slotEnd = new Date(slotStart.getTime() + SESSION_DURATION_MINUTES * 60 * 1000);
      const isUnavailable = dayItems.some((item) => overlaps(slotStart, slotEnd, new Date(item.starts_at), new Date(item.ends_at)));
      return !isUnavailable && !(slotStart < now);
    }).every((x) => x === false);
  };

  const availableCount = slots.filter(s => s.isAvailable).length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

        .bp-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          background: #FFF7F2;
          padding: clamp(20px, 5vw, 40px) clamp(16px, 5vw, 24px);
          padding-bottom: max(env(safe-area-inset-bottom, 0px), 100px);
          max-width: 600px;
          margin: 0 auto;
        }

        /* ── Back button ── */
        .bp-back {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 8px 16px; border-radius: 100px;
          border: 1.5px solid rgba(140,106,93,0.2);
          background: rgba(255,247,242,0.8); backdrop-filter: blur(10px);
          color: #8C6A5D; font-size: 0.82rem; font-weight: 700;
          cursor: pointer; margin-bottom: 20px;
          transition: all 0.2s ease;
          font-family: 'Noto Naskh Arabic', serif;
        }
        .bp-back:hover { background: rgba(140,106,93,0.08); border-color: rgba(140,106,93,0.4); transform: translateX(3px); }

        /* ── Error ── */
        .bp-error {
          padding: 12px 16px; border-radius: 14px; margin-bottom: 16px;
          background: rgba(239,68,68,0.06); border: 1px solid rgba(239,68,68,0.15);
          color: #dc2626; font-size: 0.82rem; font-weight: 600;
          display: flex; align-items: center; gap: 8px;
        }

        /* ── Main card ── */
        .bp-card {
          background: rgba(255,255,255,0.9);
          border: 1px solid rgba(140,106,93,0.1);
          border-radius: 28px;
          box-shadow: 0 4px 32px rgba(140,106,93,0.08), 0 1px 4px rgba(0,0,0,0.04);
          backdrop-filter: blur(16px);
          overflow: hidden;
        }

        /* ── Therapist hero strip ── */
        .bp-therapist-strip {
          display: flex; align-items: center; gap: 16px;
          padding: 24px 24px 20px;
          border-bottom: 1px solid rgba(140,106,93,0.07);
          background: linear-gradient(135deg, rgba(255,247,242,0.8) 0%, rgba(255,255,255,0.5) 100%);
        }

        .bp-therapist-avatar {
          width: 64px; height: 64px; border-radius: 18px;
          object-fit: cover; flex-shrink: 0;
          border: 2px solid rgba(140,106,93,0.15);
          box-shadow: 0 4px 16px rgba(140,106,93,0.15);
        }

        .bp-therapist-name {
          font-family: 'Amiri', serif;
          font-size: 1.2rem; font-weight: 700; color: #3D2218; line-height: 1.2;
        }

        .bp-therapist-specialty {
          font-size: 0.8rem; font-weight: 600; color: #8C6A5D; margin-top: 4px;
          display: flex; align-items: center; gap: 5px;
        }

        .bp-session-meta {
          margin-right: auto; text-align: left; flex-shrink: 0;
        }

        .bp-session-duration {
          font-size: 0.72rem; font-weight: 700;
          padding: 5px 12px; border-radius: 100px;
          background: rgba(140,106,93,0.08); color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.15);
          white-space: nowrap;
        }

        /* ── Section ── */
        .bp-section { padding: 24px 24px 0; }
        .bp-section:last-of-type { padding-bottom: 24px; }

        .bp-section-header {
          display: flex; align-items: center; gap: 10px;
          margin-bottom: 16px;
        }

        .bp-step-pill {
          width: 26px; height: 26px; border-radius: 50%;
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 100%);
          color: white; font-size: 0.72rem; font-weight: 700;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; box-shadow: 0 2px 8px rgba(140,106,93,0.3);
        }

        .bp-section-title {
          font-family: 'Amiri', serif;
          font-size: 1rem; font-weight: 700; color: #3D2218;
        }

        .bp-section-sub {
          font-size: 0.72rem; color: #B89088; margin-right: auto;
        }

        /* ── Date row ── */
        .bp-dates-row {
          display: flex; gap: 10px;
          overflow-x: auto; padding-bottom: 4px;
          scrollbar-width: none; -ms-overflow-style: none;
        }
        .bp-dates-row::-webkit-scrollbar { display: none; }

        .bp-date-btn {
          display: flex; flex-direction: column; align-items: center;
          min-width: 64px; padding: 12px 8px;
          border-radius: 18px; border: 1.5px solid transparent;
          cursor: pointer; transition: all 0.22s ease;
          flex-shrink: 0; gap: 3px;
          font-family: 'Noto Naskh Arabic', serif;
        }

        .bp-date-btn.available {
          background: rgba(255,247,242,0.7);
          border-color: rgba(140,106,93,0.12);
          color: #3D2218;
        }
        .bp-date-btn.available:hover {
          border-color: rgba(140,106,93,0.35);
          background: rgba(140,106,93,0.05);
        }
        .bp-date-btn.selected {
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 100%);
          border-color: transparent; color: white;
          box-shadow: 0 4px 16px rgba(140,106,93,0.35);
        }
        .bp-date-btn.unavailable {
          background: rgba(0,0,0,0.03);
          border-color: transparent; color: #E8D0CA;
          cursor: not-allowed; opacity: 0.55;
          text-decoration: line-through;
        }

        .bp-date-day  { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
        .bp-date-num  { font-family: 'Amiri', serif; font-size: 1.4rem; font-weight: 700; line-height: 1; }
        .bp-date-month { font-size: 9px; font-weight: 600; opacity: 0.75; }

        /* ── Divider ── */
        .bp-divider { height: 1px; background: rgba(140,106,93,0.07); margin: 0 24px; }

        /* ── Slots grid ── */
        .bp-slots-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
        }

        @media (min-width: 400px) {
          .bp-slots-grid { grid-template-columns: repeat(3, 1fr); }
        }

        .bp-slot-btn {
          padding: 14px 8px;
          border-radius: 16px;
          border: 1.5px solid transparent;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.82rem; font-weight: 700;
          cursor: pointer; transition: all 0.2s ease;
          display: flex; flex-direction: column;
          align-items: center; gap: 4px;
          -webkit-tap-highlight-color: transparent;
        }

        .bp-slot-btn.available {
          background: rgba(255,247,242,0.7);
          border-color: rgba(140,106,93,0.12);
          color: #3D2218;
        }
        .bp-slot-btn.available:hover {
          border-color: rgba(140,106,93,0.35);
          background: rgba(140,106,93,0.05);
        }
        .bp-slot-btn.selected {
          background: #3D2218; border-color: #3D2218; color: white;
          box-shadow: 0 4px 16px rgba(61,34,24,0.25);
        }
        .bp-slot-btn.unavailable {
          background: rgba(0,0,0,0.03);
          border-color: transparent; color: #E8D0CA;
          cursor: not-allowed; opacity: 0.45;
          text-decoration: line-through;
        }

        .bp-slot-check {
          width: 18px; height: 18px; border-radius: 50%;
          background: rgba(255,255,255,0.2);
          display: flex; align-items: center; justify-content: center;
          font-size: 10px;
        }

        /* ── Loading pulse ── */
        .bp-slots-loading {
          display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;
        }
        @media (min-width: 400px) { .bp-slots-loading { grid-template-columns: repeat(3, 1fr); } }

        .bp-slot-skel {
          height: 58px; border-radius: 16px;
          background: linear-gradient(90deg, rgba(140,106,93,0.06) 25%, rgba(140,106,93,0.1) 50%, rgba(140,106,93,0.06) 75%);
          background-size: 200% 100%;
          animation: bp-shimmer 1.4s infinite;
        }
        @keyframes bp-shimmer { to { background-position: -200% 0; } }

        /* ── Summary bar ── */
        .bp-summary {
          margin: 0 24px; padding: 14px 18px;
          border-radius: 16px;
          background: rgba(140,106,93,0.06);
          border: 1px solid rgba(140,106,93,0.12);
          display: flex; align-items: center; gap: 12px;
          margin-bottom: 16px;
        }

        .bp-summary-icon { font-size: 1.4rem; flex-shrink: 0; }

        .bp-summary-text { flex: 1; }
        .bp-summary-date { font-size: 0.8rem; font-weight: 700; color: #3D2218; }
        .bp-summary-time { font-size: 0.72rem; color: #8C6A5D; font-weight: 600; margin-top: 2px; }

        /* ── Confirm button ── */
        .bp-confirm-wrap { padding: 0 24px 24px; }

        .bp-confirm-btn {
          width: 100%; padding: 17px;
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 100%);
          color: white; border: none; border-radius: 18px;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 1rem; font-weight: 700; cursor: pointer;
          box-shadow: 0 6px 24px rgba(140,106,93,0.32);
          transition: all 0.22s ease;
          display: flex; align-items: center; justify-content: center; gap: 8px;
          position: relative; overflow: hidden;
        }

        .bp-confirm-btn::after {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.12) 0%, transparent 60%);
          pointer-events: none;
        }

        .bp-confirm-btn:hover:not(:disabled) {
          box-shadow: 0 8px 32px rgba(140,106,93,0.42);
          transform: translateY(-1px);
        }

        .bp-confirm-btn:active:not(:disabled) { transform: scale(0.98); }

        .bp-confirm-btn:disabled {
          background: linear-gradient(135deg, #D9B8AE 0%, #c8a89e 100%);
          box-shadow: none; cursor: not-allowed; transform: none;
        }

        .bp-confirm-hint {
          text-align: center; font-size: 9px;
          letter-spacing: 0.1em; color: #D9B8AE; margin-top: 10px;
          text-transform: uppercase; font-weight: 700;
        }

        /* ── Spinner ── */
        .bp-spinner {
          width: 18px; height: 18px;
          border: 2.5px solid rgba(255,255,255,0.3);
          border-top-color: white; border-radius: 50%;
          animation: bp-spin 0.7s linear infinite; flex-shrink: 0;
        }
        @keyframes bp-spin { to { transform: rotate(360deg); } }

        /* ── Success card ── */
        .bp-success-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(16,185,129,0.15);
          border-radius: 28px;
          padding: clamp(40px, 8vw, 64px) 32px;
          text-align: center;
          box-shadow: 0 4px 32px rgba(16,185,129,0.08);
          display: flex; flex-direction: column;
          align-items: center; gap: 20px;
        }

        .bp-success-icon-wrap {
          position: relative; width: 88px; height: 88px;
        }

        .bp-success-ring {
          position: absolute; inset: 0; border-radius: 50%;
          background: rgba(16,185,129,0.1);
        }

        .bp-success-emoji {
          position: absolute; inset: 0;
          display: flex; align-items: center; justify-content: center;
          font-size: 2.8rem; line-height: 1;
        }

        .bp-success-title {
          font-family: 'Amiri', serif;
          font-size: 1.6rem; font-weight: 700; color: #3D2218;
        }

        .bp-success-sub {
          font-size: 0.875rem; color: #B89088; line-height: 1.65;
          max-width: 30ch;
        }

        .bp-dot-row { display: flex; gap: 6px; justify-content: center; }
        .bp-dot {
          width: 8px; height: 8px; border-radius: 50%;
          background: linear-gradient(135deg, #8C6A5D, #D9B8AE);
        }
      `}</style>

      <div className="bp-root">

        {/* Back */}
        <button className="bp-back" onClick={() => navigate(-1)}>
          <span>→</span>
          <span>{UI_STRINGS.back}</span>
        </button>

        {/* Error */}
        <AnimatePresence>
          {err && (
            <motion.div
              className="bp-error"
              initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            >
              <span>⚠️</span> {err}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">

          {/* ════════════════════ STEP 1 ════════════════════ */}
          {bookingStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="bp-card"
            >

              {/* Therapist strip */}
              <div className="bp-therapist-strip">
                <img src={therapist.image_url} className="bp-therapist-avatar" alt="" />
                <div>
                  <div className="bp-therapist-name">حجز جلسة مع {therapist.name}</div>
                  <div className="bp-therapist-specialty">
                    <span>✦</span> {therapist.specialty}
                  </div>
                </div>
                <div className="bp-session-meta">
                  <span className="bp-session-duration">⏱ {SESSION_DURATION_MINUTES} دقيقة</span>
                </div>
              </div>

              {/* ── Step 1: Date ── */}
              <div className="bp-section">
                <div className="bp-section-header">
                  <div className="bp-step-pill">١</div>
                  <span className="bp-section-title">اختاري التاريخ</span>
                </div>
                <div className="bp-dates-row">
                  {dates.map((d) => {
                    const unavailable = isDayFullyUnavailable(d.dateObj);
                    const isSelected  = selectedDate === d.id;
                    return (
                      <motion.button
                        key={d.id}
                        whileTap={{ scale: unavailable ? 1 : 0.92 }}
                        disabled={unavailable}
                        onClick={() => { if (unavailable) return; setSelectedDate(d.id); setSelectedSlotId(null); }}
                        className={`bp-date-btn ${unavailable ? "unavailable" : isSelected ? "selected" : "available"}`}
                      >
                        <span className="bp-date-day">{d.day}</span>
                        <span className="bp-date-num">{d.num}</span>
                        <span className="bp-date-month">{d.month}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div className="bp-divider" style={{ margin: "20px 24px" }} />

              {/* ── Step 2: Time ── */}
              <div className="bp-section">
                <div className="bp-section-header">
                  <div className="bp-step-pill">٢</div>
                  <span className="bp-section-title">اختاري الوقت</span>
                  {!loadingSlots && (
                    <span className="bp-section-sub">
                      {availableCount > 0 ? `${availableCount} مواعيد متاحة` : "لا توجد مواعيد"}
                    </span>
                  )}
                </div>

                {loadingSlots ? (
                  <div className="bp-slots-loading">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="bp-slot-skel" style={{ animationDelay: `${i * 0.08}s` }} />
                    ))}
                  </div>
                ) : (
                  <div className="bp-slots-grid">
                    {slots.map((slot) => {
                      const isSelected = selectedSlotId === slot.id;
                      return (
                        <motion.button
                          key={slot.id}
                          whileTap={{ scale: slot.isAvailable ? 0.94 : 1 }}
                          disabled={!slot.isAvailable || loading}
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={`bp-slot-btn ${!slot.isAvailable ? "unavailable" : isSelected ? "selected" : "available"}`}
                        >
                          <span>{slot.time}</span>
                          {isSelected && <span className="bp-slot-check">✓</span>}
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bp-divider" style={{ margin: "20px 0 16px" }} />

              {/* Summary bar (only when slot selected) */}
              <AnimatePresence>
                {selectedSlot && (
                  <motion.div
                    className="bp-summary"
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.28 }}
                  >
                    <span className="bp-summary-icon">🗓</span>
                    <div className="bp-summary-text">
                      <div className="bp-summary-date">
                        {dates[selectedDate]?.day}، {dates[selectedDate]?.num} {dates[selectedDate]?.month}
                      </div>
                      <div className="bp-summary-time">{selectedSlot.time} — جلسة {SESSION_DURATION_MINUTES} دقيقة</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Confirm */}
              <div className="bp-confirm-wrap">
                <button
                  className="bp-confirm-btn"
                  disabled={!selectedSlotId || loading || loadingSlots}
                  onClick={handleConfirm}
                >
                  {loading
                    ? <><span className="bp-spinner" /><span>جاري الحجز...</span></>
                    : <><span>✦</span><span>{UI_STRINGS.confirmBooking}</span></>
                  }
                </button>
                <p className="bp-confirm-hint">المواعيد المحجوزة مسبقاً تظهر غير متاحة</p>
              </div>

            </motion.div>
          )}

          {/* ════════════════════ STEP 2 ════════════════════ */}
          {bookingStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, scale: 0.93 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="bp-success-card"
            >
              <div className="bp-success-icon-wrap">
                <motion.div
                  className="bp-success-ring"
                  animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0.15, 0.5] }}
                  transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                />
                <div className="bp-success-emoji">✅</div>
              </div>

              <div>
                <div className="bp-success-title">تم إرسال طلب الحجز!</div>
              </div>

              <p className="bp-success-sub">سيتم تحويلكِ إلى صفحة حجوزاتي الآن.</p>

              <div className="bp-dot-row">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="bp-dot"
                    animate={{ y: [0, -6, 0] }}
                    transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.12 }}
                  />
                ))}
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </>
  );
};

export default BookingPage;