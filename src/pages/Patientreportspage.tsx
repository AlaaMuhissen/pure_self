import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import { motion, AnimatePresence } from "framer-motion";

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
    let msg = "";
    try { const body = await res.json(); msg = body?.error ?? JSON.stringify(body); }
    catch { msg = await res.text().catch(() => ""); }
    throw new Error(msg || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

type PatientReportRow = {
  id: string;
  patient_id: string;
  specialist_id: string;
  specialist_name: string;
  specialist_email: string;
  specialist_image: string | null;
  report_date: string;
  recommendations: string | null;
  created_at: string;
};

type PatientProfileRow = {
  user_id: string;
  notes: string | null;
  default_session_link: string | null;
  specialist_id?: string | null;
};

function fmtDate(dt: string) {
  try {
    return new Date(dt).toLocaleString("ar-SA", {
      year: "numeric", month: "short", day: "2-digit",
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return dt; }
}

function fmtDateShort(dt: string) {
  try {
    return new Date(dt).toLocaleDateString("ar-SA", {
      month: "short", day: "2-digit", year: "numeric",
    });
  } catch { return dt; }
}

function fmtTimeOnly(dt: string) {
  try {
    return new Date(dt).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" });
  } catch { return ""; }
}

const PatientReportsPage: React.FC = () => {
  const { getToken } = useAuth();

  const [profile,        setProfile]        = useState<PatientProfileRow | null>(null);
  const [items,          setItems]          = useState<PatientReportRow[]>([]);
  const [loading,        setLoading]        = useState(true);
  const [err,            setErr]            = useState<string | null>(null);
  const [query,          setQuery]          = useState("");
  const [details,        setDetails]        = useState<PatientReportRow | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [drawerOpen,     setDrawerOpen]     = useState(false);
  const [, setSelectedId] = useState<string | null>(null);
    const loadAll = useCallback(async () => {
    const token = await getToken();
    if (!token) throw new Error("Missing auth token");

    const [p, r] = await Promise.all([
        apiFetch<{ ok: boolean; item: PatientProfileRow }>("/patient/profile", token),
        apiFetch<{ ok: boolean; items: PatientReportRow[] }>("/patient/reports", token),
    ]);

    setProfile(p.item ?? null);
    setItems(r.items ?? []);
    }, [getToken]);

    useEffect(() => {
    let mounted = true;

    (async () => {
        try {
        setLoading(true);
        setErr(null);
        await loadAll();
        } catch (e: unknown) {
        if (!mounted) return;
        setErr(e instanceof Error ? e.message : "Failed to load");
        } finally {
        setLoading(false);
        }
    })();

    return () => {
        mounted = false;
    };
    }, [loadAll]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) => {
      const hay = `${r.specialist_name ?? ""} ${r.recommendations ?? ""} ${r.specialist_id ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, query]);

    const openReport = async (id: string) => {
    try {
        setSelectedId(id);
        setDrawerOpen(true);
        setDetails(null);
        setDetailsLoading(true);

        const token = await getToken();
        if (!token) throw new Error("Missing auth token");

        const data = await apiFetch<{ ok: boolean; item: PatientReportRow }>(
        `/patient/reports/${id}`,
        token
        );

        setDetails(data.item ?? null);
    } catch (e: unknown) {
        setErr(e instanceof Error ? e.message : "Failed to load report");
        setDrawerOpen(false);
    } finally {
        setDetailsLoading(false);
    }
    };

  const recsCount = items.filter(r => r.recommendations).length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');
        .pr-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          background: #FFF7F2;
          padding: clamp(20px, 5vw, 44px) clamp(16px, 4vw, 28px);
          padding-bottom: max(env(safe-area-inset-bottom, 0px), 100px);
          margin: 0 auto;
        }

        /* ── Header ── */
        .pr-header {
          margin-bottom: 28px;
        }

        .pr-eyebrow {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: #8C6A5D;
          opacity: 0.7;
          margin-bottom: 6px;
        }

        .pr-title {
          font-family: 'Amiri', serif;
          font-size: clamp(1.7rem, 6vw, 2.6rem);
          font-weight: 700;
          color: #2d1f1a;
          line-height: 1.1;
        }

        .pr-subtitle {
          font-size: 0.875rem;
          color: #D9B8AE;
          margin-top: 6px;
          line-height: 1.6;
        }

        /* ── Stats strip ── */
        .pr-stats {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .pr-stat-pill {
          padding: 8px 16px;
          border-radius: 100px;

          background: rgba(255,255,255,0.8);

          border: 1px solid rgba(140,106,93,0.1);

          font-size: 0.78rem;
          font-weight: 700;

          color: #8C6A5D;

          display: flex;
          align-items: center;
          gap: 6px;
        }

        .pr-stat-pill strong {
          font-family: 'Amiri', serif;
          font-size: 1rem;
          color: #8C6A5D;
        }

        /* ── Error ── */
        .pr-error {
          padding: 12px 16px;
          border-radius: 14px;
          margin-bottom: 20px;

          background: rgba(239,68,68,0.06);

          border: 1px solid rgba(239,68,68,0.15);

          color: #dc2626;

          font-size: 0.82rem;
          font-weight: 600;

          display: flex;
          align-items: center;
          gap: 8px;
        }

        /* ── Session link banner ── */
        .pr-link-banner {
          background: rgba(255,255,255,0.88);

          border: 1px solid rgba(140,106,93,0.1);

          border-radius: 18px;
          padding: 16px 20px;

          margin-bottom: 20px;

          display: flex;
          flex-direction: column;
          gap: 10px;

          box-shadow:
            0 2px 12px rgba(140,106,93,0.05);
        }

        @media (min-width: 520px) {
          .pr-link-banner {
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
          }
        }

        .pr-link-label {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;

          color: #D9B8AE;

          margin-bottom: 4px;
        }

        .pr-link-url {
          font-size: 0.82rem;
          font-weight: 600;
          color: #2d1f1a;
          word-break: break-all;
        }

        .pr-link-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;

          padding: 10px 20px;
          border-radius: 12px;

          background:
            linear-gradient(
              135deg,
              #8C6A5D 0%,
              #D9B8AE 100%
            );

          color: white;

          font-size: 0.82rem;
          font-weight: 700;

          font-family: 'Noto Naskh Arabic', serif;

          text-decoration: none;
          white-space: nowrap;
          flex-shrink: 0;

          box-shadow:
            0 3px 12px rgba(140,106,93,0.25);

          transition: all 0.2s ease;
        }

        .pr-link-btn:hover {
          box-shadow:
            0 5px 18px rgba(140,106,93,0.35);

          transform: translateY(-1px);
        }

        /* ── Search + list card ── */
        .pr-card {
          background: rgba(255,255,255,0.92);

          border: 1px solid rgba(140,106,93,0.08);

          border-radius: 24px;
          overflow: hidden;

          box-shadow:
            0 2px 16px rgba(140,106,93,0.06);
        }

        /* ── Search bar ── */
        .pr-search-row {
          padding: 16px 20px;

          border-bottom: 1px solid rgba(140,106,93,0.07);

          display: flex;
          align-items: center;
          justify-content: space-between;

          gap: 14px;
          flex-wrap: wrap;
        }

        .pr-list-title {
          font-family: 'Amiri', serif;
          font-size: 1.05rem;
          font-weight: 700;
          color: #2d1f1a;
          white-space: nowrap;
        }

        .pr-search-wrap {
          position: relative;
          flex: 1;
          min-width: 180px;
        }

        .pr-search {
          width: 100%;
          padding: 11px 42px 11px 16px;

          border-radius: 14px;

          border: 1.5px solid rgba(140,106,93,0.12);

          background: rgba(255,247,242,0.6);

          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.85rem;
          color: #2d1f1a;

          outline: none;
          direction: rtl;
          -webkit-appearance: none;

          transition: all 0.22s ease;
        }

        .pr-search:focus {
          border-color: rgba(140,106,93,0.4);

          background: white;

          box-shadow:
            0 0 0 3px rgba(140,106,93,0.07);
        }

        .pr-search::placeholder {
          color: #D9B8AE;
        }

        .pr-search-icon {
          position: absolute;
          right: 14px;
          top: 50%;
          transform: translateY(-50%);

          color: #8C6A5D;

          opacity: 0.45;
          pointer-events: none;

          transition: opacity 0.2s ease;
        }

        .pr-search-wrap:focus-within .pr-search-icon {
          opacity: 0.9;
        }

        /* ── Report rows ── */
        .pr-row {
          width: 100%;
          text-align: right;

          padding: 16px 20px;

          border-top: 1px solid rgba(140,106,93,0.06);

          cursor: pointer;

          background: none;
          border-right: none;
          border-left: none;
          border-bottom: none;

          font-family: 'Noto Naskh Arabic', serif;

          display: flex;
          align-items: center;
          gap: 14px;

          transition: background 0.18s ease;

          -webkit-tap-highlight-color: transparent;
        }

        .pr-row:first-child {
          border-top: none;
        }

        .pr-row:hover {
          background: rgba(140,106,93,0.03);
        }

        .pr-row-date {
          flex-shrink: 0;
          width: 76px;
          text-align: center;

          background: rgba(140,106,93,0.07);

          border: 1px solid rgba(140,106,93,0.1);

          border-radius: 14px;
          padding: 8px 6px;

          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .pr-date-day {
          font-family: 'Amiri', serif;
          font-size: 1.3rem;
          font-weight: 700;
          color: #8C6A5D;
          line-height: 1;
        }

        .pr-date-month {
          font-size: 0.68rem;
          font-weight: 700;
          color: #D9B8AE;
        }

        .pr-date-time {
          font-size: 0.62rem;
          font-weight: 600;
          color: #D9B8AE;
          margin-top: 2px;
        }

        .pr-row-info {
          flex: 1;
          min-width: 0;

          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .pr-row-specialist {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .pr-specialist-avatar {
          width: 28px;
          height: 28px;
          border-radius: 8px;

          object-fit: cover;
          flex-shrink: 0;

          border: 1px solid rgba(140,106,93,0.12);
        }

        .pr-specialist-name {
          font-size: 0.88rem;
          font-weight: 700;
          color: #2d1f1a;

          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .pr-row-preview {
          font-size: 0.75rem;
          color: #D9B8AE;
          line-height: 1.4;

          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .pr-row-right {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 8px;
          flex-shrink: 0;
        }

        .pr-rec-badge {
          padding: 3px 10px;
          border-radius: 100px;

          font-size: 0.65rem;
          font-weight: 700;

          white-space: nowrap;
        }

        .pr-rec-badge.has-rec {
          background: rgba(140,106,93,0.1);
          color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.2);
        }

        .pr-rec-badge.no-rec {
          background: rgba(217,184,174,0.08);
          color: #D9B8AE;
          border: 1px solid rgba(217,184,174,0.1);
        }

        .pr-open-arrow {
          width: 28px;
          height: 28px;
          border-radius: 8px;

          background: rgba(140,106,93,0.08);

          border: 1px solid rgba(140,106,93,0.12);

          display: flex;
          align-items: center;
          justify-content: center;

          color: #8C6A5D;
          font-size: 0.9rem;

          transition: background 0.2s ease;
        }

        .pr-row:hover .pr-open-arrow {
          background: rgba(140,106,93,0.14);
        }

        /* ── Skeletons ── */
        .pr-skel {
          border-radius: 10px;

          background:
            linear-gradient(
              90deg,
              rgba(140,106,93,0.06) 25%,
              rgba(140,106,93,0.1) 50%,
              rgba(140,106,93,0.06) 75%
            );

          background-size: 200% 100%;

          animation: pr-shimmer 1.4s infinite;
        }

        @keyframes pr-shimmer {
          to {
            background-position: -200% 0;
          }
        }

        /* ── Empty ── */
        .pr-empty {
          padding: clamp(48px, 8vw, 64px) 24px;

          text-align: center;

          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }

        .pr-empty-icon {
          font-size: 2.8rem;
          opacity: 0.28;
        }

        .pr-empty-title {
          font-family: 'Amiri', serif;
          font-size: 1.1rem;
          font-weight: 700;
          color: #2d1f1a;
          opacity: 0.45;
        }

        .pr-empty-sub {
          font-size: 0.82rem;
          color: #D9B8AE;
          opacity: 0.6;
        }

        /* ══════════════════════════ DRAWER ══════════════════════════ */

        .pr-backdrop {
          position: fixed;
          inset: 0;

          background: rgba(20,8,4,0.5);

          z-index: 50;

          backdrop-filter: blur(3px);
        }

        .pr-drawer {
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;

          width: min(560px, 100vw);

          background: #FFF7F2;

          z-index: 51;

          overflow-y: auto;

          display: flex;
          flex-direction: column;

          box-shadow:
            4px 0 32px rgba(0,0,0,0.15);
        }

        @media (max-width: 600px) {
          .pr-drawer {
            top: auto;
            left: 0;
            right: 0;
            bottom: 0;

            width: 100%;
            height: 85dvh;

            border-radius: 24px 24px 0 0;
          }
        }

        .pr-drawer-header {
          padding: 20px 24px 16px;

          border-bottom: 1px solid rgba(140,106,93,0.08);

          display: flex;
          align-items: center;
          justify-content: space-between;

          gap: 12px;

          position: sticky;
          top: 0;

          background: #FFF7F2;

          z-index: 1;
        }

        .pr-drawer-eyebrow {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: #D9B8AE;
        }

        .pr-drawer-title {
          font-family: 'Amiri', serif;
          font-size: 1.2rem;
          font-weight: 700;
          color: #2d1f1a;
          margin-top: 2px;
        }

        .pr-drawer-close {
          width: 36px;
          height: 36px;
          border-radius: 12px;

          background: rgba(140,106,93,0.07);

          border: 1px solid rgba(140,106,93,0.12);

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 0.9rem;
          color: #8C6A5D;

          cursor: pointer;

          transition: all 0.18s ease;

          flex-shrink: 0;
        }

        .pr-drawer-close:hover {
          background: rgba(140,106,93,0.14);
        }

        .pr-drawer-body {
          padding: 20px 24px;

          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .pr-drag-handle {
          width: 40px;
          height: 4px;
          border-radius: 100px;

          background: rgba(140,106,93,0.2);

          margin: 10px auto 0;

          display: none;
        }

        @media (max-width: 600px) {
          .pr-drag-handle {
            display: block;
          }
        }

        .pr-drawer-specialist {
          display: flex;
          align-items: center;
          gap: 14px;

          padding: 16px 18px;

          border-radius: 18px;

          background: rgba(255,255,255,0.9);

          border: 1px solid rgba(140,106,93,0.1);

          box-shadow:
            0 2px 10px rgba(140,106,93,0.05);
        }

        .pr-drawer-avatar {
          width: 52px;
          height: 52px;
          border-radius: 15px;

          object-fit: cover;
          flex-shrink: 0;

          border: 1.5px solid rgba(140,106,93,0.15);

          box-shadow:
            0 2px 10px rgba(140,106,93,0.12);
        }

        .pr-drawer-spec-name {
          font-family: 'Amiri', serif;
          font-size: 1.05rem;
          font-weight: 700;
          color: #2d1f1a;
        }

        .pr-drawer-spec-label {
          font-size: 0.72rem;
          font-weight: 700;
          color: #8C6A5D;
          letter-spacing: 0.06em;
          margin-top: 2px;
        }

        .pr-drawer-rec {
          background: rgba(255,255,255,0.88);

          border: 1px solid rgba(140,106,93,0.09);

          border-radius: 18px;
          padding: 18px 20px;
        }

        .pr-drawer-rec-head {
          display: flex;
          align-items: center;
          gap: 8px;

          margin-bottom: 12px;
        }

        .pr-drawer-rec-title {
          font-family: 'Amiri', serif;
          font-size: 1rem;
          font-weight: 700;
          color: #2d1f1a;
        }

        .pr-drawer-rec-body {
          font-size: 0.9rem;
          color: #4a2e22;
          line-height: 1.85;
          white-space: pre-wrap;
        }

        .pr-drawer-meta {
          font-size: 0.7rem;
          color: #D9B8AE;
          font-weight: 600;
          letter-spacing: 0.04em;
        }

        .pr-drawer-loading {
          display: flex;
          flex-direction: column;
          gap: 14px;
          padding: 20px 24px;
        }

        @media (max-width: 480px) {
          .pr-root {
            padding: 30px 14px 120px;
          }
        }
      `}</style>

      <div className="pr-root">

        {/* ── Header ── */}
        <motion.div
          className="pr-header"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="pr-eyebrow">سجل الجلسات</div>
          <h1 className="pr-title">التقارير والتوصيات</h1>
          <p className="pr-subtitle">هنا كل الجلسات السابقة + توصيات المختصة بعد كل جلسة.</p>
        </motion.div>

        {/* Error */}
        <AnimatePresence>
          {err && (
            <motion.div className="pr-error" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span>⚠️</span> {err}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats strip */}
        {!loading && items.length > 0 && (
          <div className="pr-stats">
            <div className="pr-stat-pill"><strong>{items.length}</strong> تقرير إجمالاً</div>
            <div className="pr-stat-pill"><strong>{recsCount}</strong> بتوصيات مختصة</div>
          </div>
        )}

        {/* Session link banner */}
        {profile?.default_session_link && (
          <></>
          // <motion.div
          //   className="pr-link-banner"
          //   initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          //   transition={{ delay: 0.1, duration: 0.5 }}
          // >
          //   <div>
          //     <div className="pr-link-label">رابط الجلسة الافتراضي</div>
          //     <div className="pr-link-url">{profile.default_session_link}</div>
          //   </div>
          //   <a href={profile.default_session_link} target="_blank" rel="noreferrer" className="pr-link-btn">
          //     <span>↗</span> فتح الرابط
          //   </a>
          // </motion.div>
        )}

        {/* ── Reports card ── */}
        <motion.div
          className="pr-card"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Search row */}
          <div className="pr-search-row">
            <span className="pr-list-title">التقارير</span>
            <div className="pr-search-wrap">
              <input
                className="pr-search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="بحث في التوصيات..."
              />
              <span className="pr-search-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div style={{ padding: "12px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  <div className="pr-skel" style={{ width: 76, height: 68, borderRadius: 14, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                    <div className="pr-skel" style={{ width: "55%", height: 14, animationDelay: `${i * 0.1}s` }} />
                    <div className="pr-skel" style={{ width: "80%", height: 11, animationDelay: `${i * 0.12}s` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="pr-empty">
              <div className="pr-empty-icon">📋</div>
              <div className="pr-empty-title">لا يوجد تقارير</div>
              <p className="pr-empty-sub">{query ? "لا توجد نتائج لهذا البحث" : "لا يوجد تقارير حتى الآن."}</p>
            </div>
          ) : (
            <div>
              {filtered.map((r, idx) => (
                <motion.button
                  key={r.id}
                  className="pr-row"
                  onClick={() => openReport(r.id)}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04, duration: 0.35 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {/* Date block */}
                  <div className="pr-row-date">
                    <span className="pr-date-day">{new Date(r.report_date).getDate()}</span>
                    <span className="pr-date-month">
                      {new Date(r.report_date).toLocaleDateString("ar-SA", { month: "short" })}
                    </span>
                    <span className="pr-date-time">{fmtTimeOnly(r.report_date)}</span>
                  </div>

                  {/* Info */}
                  <div className="pr-row-info">
                    <div className="pr-row-specialist">
                      <img
                        src={r.specialist_image ?? `https://picsum.photos/seed/${r.specialist_id}/80/80`}
                        className="pr-specialist-avatar"
                        alt=""
                      />
                      <span className="pr-specialist-name">{r.specialist_name}</span>
                    </div>
                    {r.recommendations && (
                      <div className="pr-row-preview">{r.recommendations}</div>
                    )}
                  </div>

                  {/* Right */}
                  <div className="pr-row-right">
                    <span className={`pr-rec-badge ${r.recommendations ? "has-rec" : "no-rec"}`}>
                      {r.recommendations ? "✓ توصيات" : "بدون توصيات"}
                    </span>
                    <div className="pr-open-arrow">←</div>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </motion.div>

        {/* ══════════════ DRAWER ══════════════ */}
        <AnimatePresence>
          {drawerOpen && (
            <>
              {/* Backdrop */}
              <motion.div
                className="pr-backdrop"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setDrawerOpen(false)}
              />

              {/* Drawer panel */}
              <motion.div
                className="pr-drawer"
                initial={{ x: -520 }}
                animate={{ x: 0 }}
                exit={{ x: -520 }}
                transition={{ type: "spring", stiffness: 280, damping: 30 }}
                style={{ direction: "rtl" }}
                onClick={e => e.stopPropagation()}
              >
                {/* Mobile drag handle */}
                <div className="pr-drag-handle" />

                {/* Sticky header */}
                <div className="pr-drawer-header">
                  <div>
                    <div className="pr-drawer-eyebrow">تفاصيل التقرير</div>
                    <div className="pr-drawer-title">
                      {details ? fmtDateShort(details.report_date) : "—"}
                    </div>
                  </div>
                  <button className="pr-drawer-close" onClick={() => setDrawerOpen(false)}>✕</button>
                </div>

                {/* Body */}
                {detailsLoading ? (
                  <div className="pr-drawer-loading">
                    {[80, 120, 200].map((h, i) => (
                      <div key={i} className="pr-skel" style={{ height: h, borderRadius: 18, animationDelay: `${i * 0.1}s` }} />
                    ))}
                  </div>
                ) : !details ? (
                  <div style={{ padding: "48px 24px", textAlign: "center", color: "#a07060", fontSize: "0.875rem" }}>
                    لا يوجد تفاصيل.
                  </div>
                ) : (
                  <div className="pr-drawer-body">

                    {/* Specialist */}
                    <div className="pr-drawer-specialist">
                      <img
                        src={details.specialist_image ?? "https://picsum.photos/seed/sp/120"}
                        className="pr-drawer-avatar"
                        alt=""
                      />
                      <div>
                        <div className="pr-drawer-spec-name">{details.specialist_name}</div>
                        <div className="pr-drawer-spec-label">المختصة</div>
                      </div>
                    </div>

                    {/* Recommendations */}
                    <div className="pr-drawer-rec">
                      <div className="pr-drawer-rec-head">
                        <span style={{ fontSize: "1.1rem" }}>📝</span>
                        <span className="pr-drawer-rec-title">التوصيات</span>
                      </div>
                      <div className="pr-drawer-rec-body">
                        {details.recommendations ?? "—"}
                      </div>
                    </div>

                    {/* Meta */}
                    <div className="pr-drawer-meta">
                      تاريخ الجلسة: {fmtDate(details.report_date)}
                      <br />
                      تم إنشاء التقرير: {fmtDate(details.created_at)}
                    </div>

                  </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>
    </>
  );
};

export default PatientReportsPage;