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
    const msg = await res.text().catch(() => "");
    throw new Error(msg || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";

type SpecialistBookingRow = {
  id: string;
  user_id: string;
  user_name?: string | null;
  user_image?: string | null;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  created_at: string;
};

function fmtDateOnly(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("ar-SA", { weekday: "long", month: "long", day: "numeric" });
  } catch { return iso; }
}

function fmtTimeOnly(iso: string) {
  try { return new Date(iso).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" }); }
  catch { return ""; }
}

const STATUS_META: Record<BookingStatus, { label: string; bg: string; color: string; dot: string }> = {
  pending:   { label: "بانتظار الرد",  bg: "rgba(245,158,11,0.08)",  color: "#8C6A5D", dot: "#f59e0b" },
  confirmed: { label: "مؤكدة",         bg: "rgba(20,184,166,0.08)",  color: "#8C6A5D", dot: "#8C6A5D" },
  completed: { label: "مكتملة",        bg: "rgba(59,130,246,0.08)",  color: "#8C6A5D", dot: "#D9B8AE" },
  cancelled: { label: "ملغاة",         bg: "rgba(156,163,175,0.1)",  color: "#6b7280", dot: "#9ca3af" },
};

const FILTERS: { label: string; value: BookingStatus | "ALL"; icon: string }[] = [
  { label: "الكل",           value: "ALL",       icon: "✦"  },
  { label: "بانتظار الرد",  value: "pending",   icon: "⏳" },
  { label: "مؤكدة",          value: "confirmed", icon: "✅" },
  { label: "مكتملة",         value: "completed", icon: "🎉" },
  { label: "ملغاة",          value: "cancelled", icon: "✕"  },
];

const SpecialistSessionsPage: React.FC = () => {
  const { getToken } = useAuth();

  const [items,   setItems]   = useState<SpecialistBookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err,     setErr]     = useState<string | null>(null);
  const [filter,  setFilter]  = useState<BookingStatus | "ALL">("ALL");
  const [updating, setUpdating] = useState<string | null>(null);

  const load = async () => {
    const token = await getToken(); if (!token) throw new Error("Missing auth token");
    const data = await apiFetch<{ ok: boolean; items: SpecialistBookingRow[] }>(`/sessions/bookings`, token);
    setItems(data.items ?? []);
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try { setLoading(true); setErr(null); await load(); }
      catch (e: unknown) { if (!mounted) return; setErr(getErrorMessage(e, "Failed to load")); }
      finally { setLoading(false); }
    })();
    return () => { mounted = false; };
  }, []);

  const filtered = useMemo(() => {
    if (filter === "ALL") return items;
    return items.filter(x => x.status === filter);
  }, [items, filter]);

  const updateStatus = async (bookingId: string, status: BookingStatus) => {
    try {
      setUpdating(bookingId); setErr(null);
      const token = await getToken(); if (!token) throw new Error("Missing auth token");
      await apiFetch<{ ok: boolean }>(`/sessions/bookings/${bookingId}`, token, {
        method: "PATCH", body: JSON.stringify({ status }),
      });
      setItems(prev => prev.map(b => b.id === bookingId ? { ...b, status } : b));
    } catch (e: unknown) { setErr(getErrorMessage(e, "Update failed")); }
    finally { setUpdating(null); }
  };

  const pendingCount   = items.filter(b => b.status === "pending").length;
  const confirmedCount = items.filter(b => b.status === "confirmed").length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

        .ssp-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh; background: #FFF7F2;
          padding: clamp(18px,4vw,40px) clamp(14px,3vw,24px);
          padding-bottom: max(env(safe-area-inset-bottom,0px), 100px);
          padding-top: 64px;
        }
       @media (max-width: 860px) {
          .sr-root {
           padding-top : 40px
       }
       }

        /* ── Header ── */
        .ssp-header {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.1);
          border-radius: 22px; overflow: hidden;
          box-shadow: 0 2px 16px rgba(140,106,93,0.07);
          margin-bottom: 20px;
        }

        .ssp-header-cover {
          height: 54px;
          background: linear-gradient(135deg, #8C6A5D 0%, #5eead4 60%, #FFF7F2 100%);
          position: relative;
        }

        .ssp-header-cover::before {
          content: ''; position: absolute; inset: 0; opacity: 0.1;
          background-image:
                      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E"),
                      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='10' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E");
          background-size: 28px 28px, 44px 44px;
        }

        .ssp-header-body { padding: 16px 22px 18px; display: flex; flex-direction: column; gap: 3px; }

        .ssp-eyebrow {
          font-size: 9px; font-weight: 700; letter-spacing: 0.28em;
          text-transform: uppercase; color: #D9B8AE;
        }

        .ssp-title {
          font-family: 'Amiri', serif;
          font-size: clamp(1.4rem,5vw,2rem);
          font-weight: 700; color: #3A2A24; line-height: 1.1;
        }

        .ssp-sub { font-size: 0.82rem; color: #D9B8AE; margin-top: 2px; }

        /* ── Error ── */
        .ssp-error {
          padding: 11px 15px; border-radius: 13px; margin-bottom: 16px;
          background: rgba(239,68,68,0.06); border: 1px solid rgba(239,68,68,0.15);
          color: #dc2626; font-size: 0.8rem; font-weight: 600;
          display: flex; align-items: center; gap: 7px;
        }

        /* ── Stats strip ── */
        .ssp-stats { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 18px; }

        .ssp-stat-pill {
          padding: 7px 14px; border-radius: 100px;
          background: rgba(255,255,255,0.85);
          border: 1px solid rgba(140,106,93,0.12);
          font-size: 0.75rem; font-weight: 700; color: #8C6A5D;
          display: flex; align-items: center; gap: 5px;
        }
        .ssp-stat-pill strong { font-family: 'Amiri', serif; font-size: 1rem; color: #8C6A5D; }
        .ssp-stat-pill.alert { border-color: rgba(245,158,11,0.25); color: #8C6A5D; }
        .ssp-stat-pill.alert strong { color: #8C6A5D; }

        /* ── Filter chips ── */
        .ssp-filters {
          display: flex; gap: 8px; overflow-x: auto;
          padding-bottom: 4px; margin-bottom: 20px;
          scrollbar-width: none; -ms-overflow-style: none;
        }
        .ssp-filters::-webkit-scrollbar { display: none; }

        .ssp-chip {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 8px 16px; border-radius: 100px;
          font-size: 0.78rem; font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif;
          white-space: nowrap; flex-shrink: 0; cursor: pointer;
          border: 1.5px solid transparent; transition: all 0.2s ease;
          -webkit-tap-highlight-color: transparent;
        }
        .ssp-chip.inactive {
          background: rgba(255,255,255,0.7); color: #D9B8AE;
          border-color: rgba(140,106,93,0.12);
        }
        .ssp-chip.inactive:hover { background: rgba(240,253,250,0.9); border-color: rgba(140,106,93,0.3); color: #8C6A5D; }
        .ssp-chip.active {
          background: linear-gradient(135deg, #8C6A5D 0%, #8C6A5D 100%);
          color: white; box-shadow: 0 3px 12px rgba(140,106,93,0.28);
        }

        /* ── Card ── */
        .ssp-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.08);
          border-radius: 20px; overflow: hidden;
          box-shadow: 0 2px 12px rgba(140,106,93,0.05);
          transition: box-shadow 0.3s ease, border-color 0.3s ease;
        }
        .ssp-card:hover { box-shadow: 0 8px 28px rgba(140,106,93,0.1); border-color: rgba(140,106,93,0.15); }

        /* ── Card top ── */
        .ssp-card-top {
          padding: 16px 18px 0;
          display: flex; align-items: flex-start; gap: 14px;
        }

        .ssp-patient-avatar {
          width: 52px; height: 52px; border-radius: 15px;
          object-fit: cover; flex-shrink: 0;
          border: 1.5px solid rgba(140,106,93,0.12);
          box-shadow: 0 2px 10px rgba(140,106,93,0.1);
        }

        .ssp-info { flex: 1; min-width: 0; }

        .ssp-info-top {
          display: flex; align-items: flex-start;
          justify-content: space-between; gap: 8px; flex-wrap: wrap;
          margin-bottom: 5px;
        }

        .ssp-patient-name {
          font-family: 'Amiri', serif;
          font-size: 1rem; font-weight: 700; color: #3A2A24; line-height: 1.2;
        }

        .ssp-status-pill {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 4px 12px; border-radius: 100px;
          font-size: 0.68rem; font-weight: 700;
          white-space: nowrap; flex-shrink: 0;
        }

        .ssp-status-dot {
          width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0;
        }

        .ssp-datetime {
          font-size: 0.78rem; color: #D9B8AE; font-weight: 600;
          display: flex; flex-wrap: wrap; gap: 4px; align-items: center;
        }

        .ssp-datetime-sep { opacity: 0.4; }

        .ssp-booking-id {
          font-size: 0.65rem; color: #D9B8AE; font-weight: 600;
          font-variant-numeric: tabular-nums; margin-top: 3px;
        }

        /* ── Pending hint ── */
        .ssp-pending-hint {
          margin: 10px 18px 0;
          padding: 9px 13px; border-radius: 12px;
          background: rgba(245,158,11,0.07);
          border: 1px solid rgba(245,158,11,0.18);
          font-size: 0.75rem; color: #92400e; font-weight: 600;
          display: flex; align-items: center; gap: 7px; line-height: 1.5;
        }

        /* ── Card divider ── */
        .ssp-card-divider { height: 1px; background: rgba(140,106,93,0.06); margin: 12px 0 0; }

        /* ── Actions row ── */
        .ssp-actions {
          padding: 10px 18px 14px;
          display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
        }

        .ssp-action-btn {
          padding: 8px 16px; border-radius: 11px;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.78rem; font-weight: 700; cursor: pointer;
          transition: all 0.18s ease; border: none;
          display: flex; align-items: center; gap: 5px;
          -webkit-tap-highlight-color: transparent;
        }

        .ssp-action-btn:disabled { opacity: 0.3; cursor: not-allowed; }

        .ssp-btn-confirm {
          background: linear-gradient(135deg, #8C6A5D, #8C6A5D);
          color: white;
          box-shadow: 0 3px 10px rgba(140,106,93,0.22);
        }
        .ssp-btn-confirm:hover:not(:disabled) { box-shadow: 0 5px 16px rgba(140,106,93,0.32); transform: translateY(-1px); }

        .ssp-btn-cancel {
          background: rgba(239,68,68,0.06);
          border: 1.5px solid rgba(239,68,68,0.18) !important;
          color: #ef4444;
        }
        .ssp-btn-cancel:hover:not(:disabled) { background: rgba(239,68,68,0.1); }

        .ssp-btn-complete {
          background: linear-gradient(135deg, #8C6A5D, #1d4ed8);
          color: white;
          box-shadow: 0 3px 10px rgba(140,106,93,0.22);
        }
        .ssp-btn-complete:hover:not(:disabled) { box-shadow: 0 5px 16px rgba(140,106,93,0.32); transform: translateY(-1px); }

        /* ── Spinner ── */
        .ssp-spinner {
          width: 14px; height: 14px;
          border: 2px solid rgba(255,255,255,0.3); border-top-color: white;
          border-radius: 50%; animation: ssp-spin 0.7s linear infinite; flex-shrink: 0;
        }
        @keyframes ssp-spin { to { transform: rotate(360deg); } }

        /* ── Loading skeletons ── */
        .ssp-skel {
          border-radius: 10px;
          background: linear-gradient(90deg,rgba(140,106,93,0.06) 25%,rgba(140,106,93,0.1) 50%,rgba(140,106,93,0.06) 75%);
          background-size: 200% 100%;
          animation: ssp-shimmer 1.4s infinite;
        }
        @keyframes ssp-shimmer { to { background-position: -200% 0; } }

        .ssp-skel-card {
          background: rgba(255,255,255,0.9);
          border: 1px solid rgba(140,106,93,0.07);
          border-radius: 20px; padding: 16px 18px;
          display: flex; gap: 14px; align-items: flex-start;
        }

        /* ── Empty ── */
        .ssp-empty {
          background: rgba(255,255,255,0.9);
          border: 1px solid rgba(140,106,93,0.08);
          border-radius: 20px;
          padding: clamp(48px,8vw,64px) 24px;
          text-align: center; display: flex; flex-direction: column;
          align-items: center; gap: 10px;
        }
        .ssp-empty-icon  { font-size: 2.8rem; opacity: 0.25; }
        .ssp-empty-title { font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700; color: #3A2A24; opacity: 0.4; }
        .ssp-empty-sub   { font-size: 0.8rem; color: #D9B8AE; opacity: 0.6; }

        /* ── List ── */
        .ssp-list { display: flex; flex-direction: column; gap: 12px; }
      `}</style>

      <div className="ssp-root">

        {/* ── Header ── */}
        <div className="ssp-header">
          <div className="ssp-header-cover" />
          <div className="ssp-header-body">
            <div className="ssp-eyebrow">لوحة المختصة</div>
            <h1 className="ssp-title">جلساتي</h1>
            <p className="ssp-sub">إدارة الحجوزات: قبول / إلغاء / إنهاء.</p>
          </div>
        </div>

        {/* Error */}
        <AnimatePresence>
          {err && (
            <motion.div className="ssp-error" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span>⚠️</span> {err}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats strip */}
        {!loading && items.length > 0 && (
          <div className="ssp-stats">
            <div className="ssp-stat-pill"><strong>{items.length}</strong> إجمالي الجلسات</div>
            {pendingCount > 0 && (
              <div className="ssp-stat-pill alert"><strong>{pendingCount}</strong> بانتظار ردّكِ</div>
            )}
            {confirmedCount > 0 && (
              <div className="ssp-stat-pill"><strong>{confirmedCount}</strong> مؤكدة</div>
            )}
          </div>
        )}

        {/* ── Filter chips ── */}
        <div className="ssp-filters">
          {FILTERS.map(f => (
            <motion.button
              key={f.value}
              whileTap={{ scale: 0.93 }}
              onClick={() => setFilter(f.value)}
              className={`ssp-chip ${filter === f.value ? "active" : "inactive"}`}
            >
              <span>{f.icon}</span> {f.label}
            </motion.button>
          ))}
        </div>

        {/* ── Content ── */}
        {loading ? (
          <div className="ssp-list">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="ssp-skel-card">
                <div className="ssp-skel" style={{ width: 52, height: 52, borderRadius: 15, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                  <div className="ssp-skel" style={{ width: "50%", height: 16, animationDelay: `${i * 0.1}s` }} />
                  <div className="ssp-skel" style={{ width: "75%", height: 12, animationDelay: `${i * 0.12}s` }} />
                  <div className="ssp-skel" style={{ width: "40%", height: 10, animationDelay: `${i * 0.14}s` }} />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <motion.div className="ssp-empty" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
            <div className="ssp-empty-icon">🗓</div>
            <div className="ssp-empty-title">لا يوجد جلسات</div>
            <p className="ssp-empty-sub">{filter === "ALL" ? "لا يوجد جلسات حالياً." : "لا يوجد جلسات في هذه الفئة."}</p>
          </motion.div>
        ) : (
          <div className="ssp-list">
            <AnimatePresence mode="popLayout">
              {filtered.map((b, idx) => {
                const meta      = STATUS_META[b.status];
                const isUpdating = updating === b.id;
                return (
                  <motion.div
                    key={b.id}
                    layout
                    className="ssp-card"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ delay: idx * 0.04, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Top */}
                    <div className="ssp-card-top">
                      <img
                        src={b.user_image ?? `https://picsum.photos/seed/${b.user_id}/120/120`}
                        className="ssp-patient-avatar" alt=""
                      />
                      <div className="ssp-info">
                        <div className="ssp-info-top">
                          <div className="ssp-patient-name">جلسة مع {b.user_name ?? "مستخدمة"}</div>
                          <span className="ssp-status-pill" style={{ background: meta.bg, color: meta.color }}>
                            <span className="ssp-status-dot" style={{ background: meta.dot }} />
                            {meta.label}
                          </span>
                        </div>
                        <div className="ssp-datetime">
                          <span>{fmtDateOnly(b.starts_at)}</span>
                          <span className="ssp-datetime-sep">·</span>
                          <span>{fmtTimeOnly(b.starts_at)} — {fmtTimeOnly(b.ends_at)}</span>
                        </div>
                        <div className="ssp-booking-id">#{b.id.slice(0, 8).toUpperCase()}</div>
                      </div>
                    </div>

                    {/* Pending hint */}
                    {b.status === "pending" && (
                      <div className="ssp-pending-hint">
                        <span>⏳</span>
                        هذه الجلسة بانتظار قبولكِ. عند القبول تصبح "مؤكدة".
                      </div>
                    )}

                    <div className="ssp-card-divider" />

                    {/* Actions */}
                    <div className="ssp-actions">
                      <motion.button
                        className="ssp-action-btn ssp-btn-confirm"
                        onClick={() => updateStatus(b.id, "confirmed")}
                        disabled={b.status !== "pending" || isUpdating}
                        whileTap={{ scale: 0.95 }}
                      >
                        {isUpdating
                          ? <span className="ssp-spinner" />
                          : <><span>✓</span><span>قبول</span></>
                        }
                      </motion.button>

                      <motion.button
                        className="ssp-action-btn ssp-btn-cancel"
                        onClick={() => updateStatus(b.id, "cancelled")}
                        disabled={b.status === "cancelled" || b.status === "completed" || isUpdating}
                        whileTap={{ scale: 0.95 }}
                      >
                        {isUpdating
                          ? <span className="ssp-spinner" style={{ borderTopColor: "#ef4444", borderColor: "rgba(239,68,68,0.2)" }} />
                          : <><span>✕</span><span>إلغاء</span></>
                        }
                      </motion.button>

                      <motion.button
                        className="ssp-action-btn ssp-btn-complete"
                        onClick={() => updateStatus(b.id, "completed")}
                        disabled={b.status !== "confirmed" || isUpdating}
                        whileTap={{ scale: 0.95 }}
                      >
                        {isUpdating
                          ? <span className="ssp-spinner" />
                          : <><span>🎉</span><span>إنهاء</span></>
                        }
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

      </div>
    </>
  );
};

export default SpecialistSessionsPage;