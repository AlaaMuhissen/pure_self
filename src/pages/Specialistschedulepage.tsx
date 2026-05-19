import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import { motion, AnimatePresence } from "framer-motion";
import { getErrorMessage } from "../lib/error";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";

async function apiFetch<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

type BlockItem = {
  id: string;
  specialist_id: string;
  starts_at: string;
  ends_at: string;
  block_type: "manual" | "holiday";
  note: string | null;
  created_at: string;
};

function toLocalInputValue(date: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`;
}

function localInputToIso(v: string) { return new Date(v).toISOString(); }

// function fmtDateTime(iso: string) {
//   try {
//     return new Date(iso).toLocaleString("ar-SA", {
//       year: "numeric", month: "short", day: "2-digit",
//       hour: "2-digit", minute: "2-digit",
//     });
//   } catch { return iso; }
// }

function fmtTimeOnly(iso: string) {
  try { return new Date(iso).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" }); }
  catch { return ""; }
}

function fmtDayLong(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString("ar-SA", {
      weekday: "long", year: "numeric", month: "long", day: "2-digit",
    });
  } catch { return dateStr; }
}

const SpecialistSchedulePage: React.FC = () => {
  const { getToken } = useAuth();

  const [items,   setItems]   = useState<BlockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err,     setErr]     = useState<string | null>(null);

  const [mode,     setMode]     = useState<"manual" | "holiday">("manual");
  const [startsAt, setStartsAt] = useState(toLocalInputValue(new Date()));
  const [endsAt,   setEndsAt]   = useState(toLocalInputValue(new Date(Date.now() + 60 * 60 * 1000)));
  const [note,     setNote]     = useState("");
  const [saving,   setSaving]   = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  

  const load = async () => {
    const token = await getToken(); if (!token) throw new Error("Missing auth token");
    const from = new Date();
    const to   = new Date(); to.setMonth(to.getMonth() + 2);
    const data = await apiFetch<{ ok: boolean; items: BlockItem[] }>(
      `/specialistSchedules/schedule/blocks?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`,
      token
    );
    setItems(data.items ?? []);
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try { setLoading(true); setErr(null); await load(); }
      catch (e: unknown) { if (!mounted) return; setErr(getErrorMessage(e, "Failed to load schedule")); }
      finally { setLoading(false); }
    })();
    return () => { mounted = false; };
  }, []);

  const createHolidayForDay = (dateStr: string) => {
    const day   = new Date(dateStr);
    const start = new Date(day); start.setHours(0, 0, 0, 0);
    const end   = new Date(day); end.setHours(23, 59, 59, 999);
    setMode("holiday"); setStartsAt(toLocalInputValue(start));
    setEndsAt(toLocalInputValue(end)); setNote("إجازة");
  };

  const saveBlock = async () => {
    try {
      setSaving(true); setErr(null);
      const token = await getToken(); if (!token) throw new Error("Missing auth token");
      const data = await apiFetch<{ ok: boolean; item: BlockItem }>(
        `/specialistSchedules/schedule/blocks`, token,
        { method: "POST", body: JSON.stringify({ starts_at: localInputToIso(startsAt), ends_at: localInputToIso(endsAt), block_type: mode, note: note || null }) }
      );
      setItems(prev => [...prev, data.item].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()));
      setNote("");
    } catch (e: unknown) { setErr(getErrorMessage(e, "Failed to save block")); }
    finally { setSaving(false); }
  };

  const deleteBlock = async (id: string) => {
    try {
      setDeleting(id);
      const token = await getToken(); if (!token) throw new Error("Missing auth token");
      await apiFetch<{ ok: boolean }>(`/specialistSchedules/schedule/blocks/${id}`, token, { method: "DELETE" });
      setItems(prev => prev.filter(x => x.id !== id));
    } catch (e: unknown) { setErr(getErrorMessage(e, "Failed to delete block")); }
    finally { setDeleting(null); }
  };

  const grouped = useMemo(() => {
    const map = new Map<string, BlockItem[]>();
    for (const item of items) {
      const key = new Date(item.starts_at).toISOString().slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  const totalBlocked = items.length;
  const holidayCount = items.filter(b => b.block_type === "holiday").length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

        .ss-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          background: #FFF7F2;
          padding: clamp(18px,4vw,40px) clamp(14px,3vw,24px);
          padding-bottom: max(env(safe-area-inset-bottom,0px), 100px);
          padding-top: 90px;
          margin: 0 auto;
        }
          @media (max-width: 860px) {
          .ss-root {
            padding-top : 40px
          }
          }

        .ss-header {
       background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.1);
          border-radius: 22px;
          overflow: hidden;
          box-shadow: 0 2px 16px rgba(140,106,93,0.07);
          margin-bottom: 22px;
        }

        .ss-header-cover {
          height: 54px;
          background: linear-gradient(
          135deg,
          #8C6A5D 0%,
          #D9B8AE 60%,
          #FFF7F2 100%
        );
          position: relative;
        }

        .ss-header-cover::before {
          content: '';
          position: absolute;
          inset: 0;
          opacity: 0.1;
          background-image:
              url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E"),
              url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='10' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E");
          background-size: 28px 28px, 44px 44px;
        }

        .ss-header-body {
          padding: 16px 22px 18px;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .ss-eyebrow {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: #D9B8AE;
        }

        .ss-page-title {
          font-family: 'Amiri', serif;
          font-size: clamp(1.4rem, 5vw, 2rem);
          font-weight: 700;
          color: #3A2A24;
          line-height: 1.1;
        }

        .ss-page-sub {
          font-size: 0.82rem;
          color: #8C6A5D;
          margin-top: 2px;
        }

        .ss-error {
          padding: 11px 15px;
          border-radius: 13px;
          margin-bottom: 16px;
          background: rgba(239,68,68,0.06);
          border: 1px solid rgba(239,68,68,0.15);
          color: #dc2626;
          font-size: 0.8rem;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .ss-stats {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .ss-stat-pill {
          padding: 7px 14px;
          border-radius: 100px;
          background: rgba(255,255,255,0.85);
          border: 1px solid rgba(140,106,93,0.12);
          font-size: 0.75rem;
          font-weight: 700;
          color: #8C6A5D;
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .ss-stat-pill strong {
          font-family: 'Amiri', serif;
          font-size: 1rem;
          color: #8C6A5D;
        }

        .ss-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 18px;
        }

        @media (min-width: 860px) {
          .ss-grid {
            grid-template-columns: 320px 1fr;
          }
        }

        .ss-form-card,
        .ss-schedule-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.09);
          border-radius: 22px;
          overflow: hidden;
          box-shadow: 0 2px 14px rgba(140,106,93,0.06);
        }

        .ss-form-head,
        .ss-schedule-head {
          padding: 14px 20px;
          border-bottom: 1px solid rgba(140,106,93 ,0.07);
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .ss-schedule-head {
          justify-content: space-between;
        }

        .ss-form-title,
        .ss-schedule-title {
          font-family: 'Amiri', serif;
          font-size: 1rem;
          font-weight: 700;
          color: #3A2A24;
        }

        .ss-schedule-title {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .ss-form-body {
          padding: 16px 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .ss-mode-toggle {
          display: flex;
          background: rgba(255,247,242,0.7);
          border: 1px solid rgba(140,106,93,0.1);
          border-radius: 14px;
          padding: 4px;
          gap: 4px;
        }

        .ss-mode-btn {
          flex: 1;
          padding: 10px 8px;
          border-radius: 11px;
          border: none;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
          color: #8C6A5D;
          background: none;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          -webkit-tap-highlight-color: transparent;
        }

        .ss-mode-btn.active {
            background: linear-gradient(
            135deg,
            #8C6A5D,
            #D9B8AE
          );
          color: white;
          box-shadow: 0 2px 8px rgba(140,106,93,0.2);
        }

        .ss-field {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .ss-label {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: #a07060;
        }

        .ss-input {
          padding: 12px 14px;
          border-radius: 13px;
          border: 1.5px solid rgba(140,106,93,0.12);
           background: rgba(255,247,242,0.5);
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem;
          color: #3A2A24;
          outline: none;
          direction: rtl;
          -webkit-appearance: none;
          transition: all 0.2s ease;
        }

        .ss-input:focus {
          border-color: #8C6A5D;
          background: white;
          box-shadow: 0 0 0 3px rgba(140,106,93,0.07);
        }

        .ss-input::placeholder {
           color: #D9B8AE;
        }

        .ss-input[type="datetime-local"],
        .ss-input[type="date"] {
          color-scheme: light;
        }

        .ss-save-btn {
          width: 100%;
          padding: 13px;
          border-radius: 13px;
          background: linear-gradient(
            135deg,
            #8C6A5D 0%,
            #D9B8AE 100%
          );
          border: none;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.9rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(140,106,93,0.25);
          transition: all 0.22s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          position: relative;
          overflow: hidden;
        }

        .ss-save-btn::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg,rgba(255,255,255,0.1) 0%,transparent 60%);
          pointer-events: none;
        }

        .ss-save-btn:hover:not(:disabled) {
          box-shadow: 0 6px 20px rgba(140,106,93,0.35);
          transform: translateY(-1px);
        }

        .ss-save-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
          transform: none;
        }

        .ss-spinner {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: ss-spin 0.7s linear infinite;
          flex-shrink: 0;
        }

        @keyframes ss-spin {
          to { transform: rotate(360deg); }
        }

        .ss-quick-strip {
          padding: 14px 16px;
          border-radius: 14px;
          background: rgba(217,184,174,0.08);
          border: 1px solid rgba(217,184,174,0.18);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .ss-quick-label {
          font-size: 0.78rem;
          font-weight: 700;
          color: #8C6A5D;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .ss-schedule-count {
          font-size: 0.72rem;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 100px;
          background: rgba(140,106,93,0.08);
          color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.12);
        }

        .ss-day-group {
          border-top: 1px solid rgba(140,106,93,0.06);
        }

        .ss-day-group:first-child {
          border-top: none;
        }

        .ss-day-header {
          padding: 11px 20px;
          background: rgba(253,249,244,0.5);
          border-bottom: 1px solid rgba(140,106,93,0.06);
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .ss-day-label {
          font-family: 'Amiri', serif;
          font-size: 0.9rem;
          font-weight: 700;
          color: #8C6A5D;
        }

        .ss-day-count-badge {
          font-size: 0.65rem;
          font-weight: 800;
          padding: 2px 8px;
          border-radius: 100px;
          background: rgba(140,106,93,0.1);
          color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.15);
        }

        .ss-block-row {
          padding: 13px 20px;
          border-top: 1px solid rgba(140,106,93,0.05);
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .ss-block-row:first-child {
          border-top: none;
        }

        .ss-block-type-icon {
          width: 38px;
          height: 38px;
          border-radius: 11px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.1rem;
          flex-shrink: 0;
        }

        .ss-block-type-icon.holiday {
          background: rgba(217,184,174,0.12);
           border: 1px solid rgba(217,184,174,0.2);
        }

        .ss-block-type-icon.manual {
          background: rgba(140,106,93,0.08);
          border: 1px solid rgba(140,106,93,0.15);
        }

        .ss-block-info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .ss-block-type-badge {
          display: inline-flex;
          align-items: center;
          padding: 2px 10px;
          border-radius: 100px;
          font-size: 0.65rem;
          font-weight: 800;
          width: fit-content;
        }

        .ss-block-type-badge.holiday {
          background: rgba(239,68,68,0.08);
          color: #dc2626;
          border: 1px solid rgba(239,68,68,0.15);
        }

        .ss-block-type-badge.manual {
            background: rgba(140,106,93,0.08);
            color: #8C6A5D;
            border: 1px solid rgba(140,106,93,0.15);
        }

        .ss-block-time {
          font-size: 0.78rem;
          color: #D9B8AE;
          font-weight: 600;
        }

        .ss-block-note {
          font-size: 0.75rem;
          color: #3A2A24;
          font-weight: 600;
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .ss-delete-btn {
          padding: 7px 14px;
          border-radius: 11px;
          background: rgba(239,68,68,0.06);
          border: 1px solid rgba(239,68,68,0.15);
          color: #ef4444;
          font-size: 0.75rem;
          font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif;
          cursor: pointer;
          transition: all 0.18s ease;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .ss-delete-btn:hover {
          background: rgba(239,68,68,0.1);
        }

        .ss-delete-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .ss-skel {
          border-radius: 10px;
           background: linear-gradient(
            90deg,
            rgba(140,106,93,0.06) 25%,
            rgba(140,106,93,0.1) 50%,
            rgba(140,106,93,0.06) 75%
          );
          background-size: 200% 100%;
          animation: ss-shimmer 1.4s infinite;
        }

        @keyframes ss-shimmer {
          to { background-position: -200% 0; }
        }

        .ss-empty {
          padding: clamp(48px,8vw,68px) 24px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }

        .ss-empty-icon {
          font-size: 2.8rem;
          opacity: 0.25;
        }

        .ss-empty-title {
          font-family: 'Amiri', serif;
          font-size: 1rem;
          font-weight: 700;
          color: #3A2A24;
          opacity: 0.4;
        }

        .ss-empty-sub {
          font-size: 0.8rem;
          color: #D9B8AE;
          opacity: 0.6;
          max-width: 28ch;
          line-height: 1.6;
        }
      `}</style>

      <div className="ss-root">

        {/* ── Header ── */}
        <div className="ss-header">
          <div className="ss-header-cover" />
          <div className="ss-header-body">
            <div className="ss-eyebrow">لوحة المختصة</div>
            <h1 className="ss-page-title">إدارة البرنامج والمواعيد</h1>
            <p className="ss-page-sub">احجبي ساعات أو أيام كاملة كإجازة حتى لا تظهر للحجز.</p>
          </div>
        </div>

        {/* Error */}
        <AnimatePresence>
          {err && (
            <motion.div className="ss-error" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span>⚠️</span> {err}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats strip */}
        {!loading && (
          <div className="ss-stats">
            <div className="ss-stat-pill"><strong>{totalBlocked}</strong> فترة محجوبة</div>
            {holidayCount > 0 && <div className="ss-stat-pill"><strong>{holidayCount}</strong> إجازة</div>}
          </div>
        )}

        {/* ── Main grid ── */}
        <div className="ss-grid">

          {/* ── Form card ── */}
          <div className="ss-form-card">
            <div className="ss-form-head">
              <span style={{ fontSize: "1rem" }}>🚫</span>
              <span className="ss-form-title">إضافة حظر جديد</span>
            </div>

            <div className="ss-form-body">
              {/* Mode toggle */}
                  <div className="ss-form-body">
                      {/* Mode toggle */}
                      <div className="ss-mode-toggle">
                        <button
                          type="button"
                          className={`ss-mode-btn${mode === "manual" ? " active" : ""}`}
                          onClick={() => setMode("manual")}
                        >
                          <span>⏰</span> وقت محدد
                        </button>

                        <button
                          type="button"
                          className={`ss-mode-btn${mode === "holiday" ? " active" : ""}`}
                          onClick={() => setMode("holiday")}
                        >
                          <span>🏖️</span> يوم إجازة
                        </button>
                      </div>

                      {mode === "manual" && (
                        <>
                          <div className="ss-field">
                            <div className="ss-label">من</div>
                            <input
                              className="ss-input"
                              type="datetime-local"
                              value={startsAt}
                              onChange={(e) => setStartsAt(e.target.value)}
                            />
                          </div>

                          <div className="ss-field">
                            <div className="ss-label">إلى</div>
                            <input
                              className="ss-input"
                              type="datetime-local"
                              value={endsAt}
                              onChange={(e) => setEndsAt(e.target.value)}
                            />
                          </div>

                          <div className="ss-field">
                            <div className="ss-label">ملاحظة</div>
                            <input
                              className="ss-input"
                              value={note}
                              onChange={(e) => setNote(e.target.value)}
                              placeholder="مثال: مؤتمر / غير متاحة"
                            />
                          </div>

                          <button
                            type="button"
                            className="ss-save-btn"
                            onClick={saveBlock}
                            disabled={saving}
                          >
                            {saving ? (
                              <>
                                <span className="ss-spinner" />
                                <span>جاري الحفظ...</span>
                              </>
                            ) : (
                              <>
                                <span>💾</span>
                                <span style={{ color: 'white' }}>حفظ الحظر</span>
                              </>
                            )}
                          </button>
                        </>
                      )}

                      {mode === "holiday" && (
                        <div className="ss-quick-strip">
                          <div className="ss-quick-label">
                            <span>⚡</span> إجازة سريعة ليوم كامل
                          </div>

                          <input
                            className="ss-input"
                            type="date"
                            style={{ marginTop: 2 }}
                            onChange={(e) => {
                              if (e.target.value) {
                                createHolidayForDay(e.target.value);
                              }
                            }}
                          />

                             {/* Save */}
                          <button className="ss-save-btn" onClick={saveBlock} disabled={saving}>
                            {saving
                              ? <><span className="ss-spinner" /><span>جاري الحفظ...</span></>
                              : <><span>💾</span><span style={{ color: 'white' }}>حفظ الحظر</span></>
                            }
                          </button>
                        </div>
                      )}
                    </div>
              
               

              
                </div>
              </div>

          {/* ── Schedule list card ── */}
          <div className="ss-schedule-card">
            <div className="ss-schedule-head">
              <div className="ss-schedule-title">
                <span>📅</span> البرنامج المحجوب
              </div>
              {!loading && items.length > 0 && (
                <span className="ss-schedule-count">{items.length} فترة</span>
              )}
            </div>

            {loading ? (
              <div style={{ padding: "14px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <div className="ss-skel" style={{ width: 38, height: 38, borderRadius: 11, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7 }}>
                      <div className="ss-skel" style={{ width: "45%", height: 12 }} />
                      <div className="ss-skel" style={{ width: "70%", height: 11 }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : grouped.length === 0 ? (
              <div className="ss-empty">
                <div className="ss-empty-icon">🗓</div>
                <div className="ss-empty-title">لا يوجد أوقات محجوبة</div>
                <p className="ss-empty-sub">أضيفي حظراً أو إجازة من النموذج المجاور</p>
              </div>
            ) : (
              <div>
                {grouped.map(([day, blocks]) => (
                  <div key={day} className="ss-day-group">
                    <div className="ss-day-header">
                      <span className="ss-day-label">{fmtDayLong(day)}</span>
                      <span className="ss-day-count-badge">{blocks.length}</span>
                    </div>

                    {blocks.map((b, idx) => (
                      <motion.div
                        key={b.id}
                        className="ss-block-row"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05, duration: 0.32 }}
                      >
                        {/* Type icon */}
                        <div className={`ss-block-type-icon ${b.block_type}`}>
                          {b.block_type === "holiday" ? "🏖️" : "⏰"}
                        </div>

                        {/* Info */}
                        <div className="ss-block-info">
                          <span className={`ss-block-type-badge ${b.block_type}`}>
                            {b.block_type === "holiday" ? "إجازة" : "حظر يدوي"}
                          </span>
                          <div className="ss-block-time">
                            {fmtTimeOnly(b.starts_at)} ← {fmtTimeOnly(b.ends_at)}
                          </div>
                          {b.note && <div className="ss-block-note">{b.note}</div>}
                        </div>

                        {/* Delete */}
                        <button
                          className="ss-delete-btn"
                          onClick={() => deleteBlock(b.id)}
                          disabled={deleting === b.id}
                        >
                          {deleting === b.id
                            ? <><span className="ss-spinner" style={{ borderTopColor: "#ef4444", borderColor: "rgba(239,68,68,0.2)", width: 13, height: 13 }} /></>
                            : <><span>🗑</span><span>حذف</span></>
                          }
                        </button>
                      </motion.div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </>
  );
};

export default SpecialistSchedulePage;