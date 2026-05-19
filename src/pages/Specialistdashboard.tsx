import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from  "@clerk/clerk-react";
import { useSession } from "../hooks/useSession";
import { apiFetch } from "../lib/api";
import { getErrorMessage } from "../lib/error";


type BookingStatus = "pending" | "confirmed" | "rejected" | "completed";

type ScheduleSession = {
  id: string;
  patient_id: string;
  specialist_id: string;
  starts_at: string;
  ends_at: string;
  status: BookingStatus;
  patient_name: string;
  patient_email: string;
  patient_profile_image: string | null;
  reports_count: number;
  last_report_at: string | null;
};

type ScheduleDay  = { date: string; sessions: ScheduleSession[] };
type ScheduleResp = { ok: boolean; from: string; to: string; days: ScheduleDay[] };
type ReportRow    = { id: string; booking_id: string | null; report_date: string; summary: string; recommendations: string | null };
type ReportDetails = ReportRow & {
  patient_id?: string;
  specialist_id?: string;
  patient_name?: string;
  specialist_name?: string;
};



function toYmd(d: Date)  { return d.toISOString().slice(0, 10); }
function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function fmtTimeRange(s: string, e: string) {
  const sd = new Date(s); const ed = new Date(e);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(sd.getHours())}:${p(sd.getMinutes())} - ${p(ed.getHours())}:${p(ed.getMinutes())}`;
}
function fmtDateAr(dt: string) {
  try { return new Date(dt).toLocaleDateString("ar-SA", { weekday: "short", month: "short", day: "numeric" }); }
  catch { return dt; }
}

const STATUS_META: Record<BookingStatus, { label: string; bg: string; color: string; dot: string }> = {
  pending:   { label: "بانتظار التأكيد", bg: "rgba(245,158,11,0.09)",  color: "#b45309", dot: "#f59e0b" },
  confirmed: { label: "مؤكدة",           bg: "rgba(74,44,26,0.09)",    color: "#4a2c1a", dot: "#7b4a2d" },
  completed: { label: "مكتملة",          bg: "rgba(123,74,45,0.08)",   color: "#5a3520", dot: "#9a6040" },
  rejected:  { label: "ملغاة",           bg: "rgba(156,120,100,0.09)", color: "#7a5540", dot: "#a07060" },
};

const SpecialistDashboard: React.FC = () => {
  const { getToken } = useAuth();
  const { appUser }  = useSession();

  const [from, setFrom] = useState(() => toYmd(new Date()));
  const [to,   setTo]   = useState(() => toYmd(addDays(new Date(), 7)));
  const [loading,  setLoading]  = useState(true);
  const [err,      setErr]      = useState<string | null>(null);
  const [days,     setDays]     = useState<ScheduleDay[]>([]);
  const [activeDay,setActiveDay]= useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<ScheduleSession | null>(null);
  const [reportsOpen,    setReportsOpen]    = useState(false);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reports,        setReports]        = useState<ReportRow[]>([]);
  const [summary,        setSummary]        = useState("");
  const [recs,           setRecs]           = useState("");
  const [savingReport,   setSavingReport]   = useState(false);
  const [reportDetailsOpen,    setReportDetailsOpen]    = useState(false);
  const [,       setActiveReportId]       = useState<string | null>(null);
  const [reportDetails, setReportDetails] = useState<ReportDetails | null>(null);
  const [reportDetailsLoading, setReportDetailsLoading] = useState(false);
  const [editingReport,        setEditingReport]        = useState(false);
  const [editSummary,          setEditSummary]          = useState("");
  const [editRecs,             setEditRecs]             = useState("");
  const [savingEdit,           setSavingEdit]           = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);

const loadSchedule = useCallback(async () => {
  const token = await getToken();
  if (!token) throw new Error("Missing auth token");

    const data = await apiFetch<ScheduleResp>(
    `/specialistSchedules/schedule?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    {
        headers: {
        Authorization: `Bearer ${token}`,
        },
    }
    );

  setDays(data.days ?? []);

  const firstDay = data.days?.[0]?.date ?? null;
  setActiveDay((prev) => prev ?? firstDay);
}, [getToken, from, to]);

useEffect(() => {
  let mounted = true;

  async function run() {
    try {
      setLoading(true);
      setErr(null);
      await loadSchedule();
    } catch (e: unknown) {
      if (!mounted) return;
      setErr(getErrorMessage(e, "Failed to load schedule"));
    } finally {
      setLoading(false);
    }
  }

  run();

  return () => {
    mounted = false;
  };
}, [loadSchedule]);

const openReportDetails = async (reportId: string) => {
  try {
    setActiveReportId(reportId);
    setReportDetailsOpen(true);
    setReportDetailsLoading(true);

    const token = await getToken();

    if (!token) {
      throw new Error("Missing token");
    }

    const data = await apiFetch<{ ok: boolean; report: ReportDetails }>(
      `/specialist/reports/${reportId}`,
       {
        headers: {
        Authorization: `Bearer ${token}`,
        },
      }
    );

    setReportDetails(data.report);
    setEditingReport(false);
    setEditSummary(data.report.summary ?? "");
    setEditRecs(data.report.recommendations ?? "");
  } catch (e: unknown) {
    setErr(getErrorMessage(e, "Failed to load report details"));
  } finally {
    setReportDetailsLoading(false);
  }
};

  useEffect(() => {
    let mounted = true;
    (async () => {
      try { setLoading(true); setErr(null); await loadSchedule(); }
      catch (e: unknown) { if (!mounted) return; setErr(getErrorMessage(e, "Failed to load schedule")); }
      finally {setLoading(false); }
    })();
    return () => { mounted = false; };
  }, [from, to]);

  const activeSessions = useMemo(() => {
    if (!activeDay) return [];
    const d = days.find(d => d.date === activeDay)?.sessions ?? [];
    console.log("Active sessions for day", activeDay, d);
    return d;
  }, [days, activeDay]);

  const openReports = async (session: ScheduleSession) => {
    try {
      setSelectedSession(session); setReportsOpen(true); setReportsLoading(true); setErr(null);
      const token = await getToken(); if (!token) throw new Error("Missing auth token");
      const data = await apiFetch<{ ok: boolean; items: ReportRow[] }>(`/specialist/patients/${session.patient_id}/reports`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setReports(data.items ?? []);
      console.log(`Loaded reports for session ${session.id}:`, data.items.length);
    } catch (e: unknown) { setErr(getErrorMessage(e, "Failed to load reports")); }
    finally { setReportsLoading(false); }
  };

  const saveReport = async () => {
    if (!selectedSession || !summary.trim()) return;
    try {
      setSavingReport(true); setErr(null);
      const token = await getToken(); if (!token) throw new Error("Missing auth token");
      await apiFetch<{ ok: boolean; item: ReportRow }>(`/specialist/patients/${selectedSession.patient_id}/reports`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        method: "POST",
        body: JSON.stringify({ booking_id: selectedSession.id, summary: summary.trim(), recommendations: recs.trim() || null }),
      });
      setSummary(""); setRecs("");
      setDays(prev =>
        prev.map(day => ({
          ...day,
          sessions: day.sessions.map(s =>
            s.patient_id === selectedSession.patient_id
              ? { ...s, reports_count: s.reports_count + 1 }
              : s
          ),
        }))
      );
      await openReports(selectedSession);
    } catch (e: unknown) {
      setErr(getErrorMessage(e, "Failed to save report"));
    }
    finally { setSavingReport(false); }
  };

 const updatePastReport = async () => {
  if (!reportDetails?.id) return;

  try {
    setSavingEdit(true);
    setErr(null);

    const token = await getToken();

    if (!token) {
      throw new Error("Missing auth token");
    }

    const data = await apiFetch<{ ok: boolean; item: ReportDetails }>(
    `/specialist/reports/${reportDetails.id}`,
    {
        method: "PATCH",
        headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        },
        body: JSON.stringify({
        summary: editSummary.trim(),
        recommendations: editRecs.trim() || null,
        }),
    }
    );

    setReportDetails((prev) =>
      prev
        ? {
            ...prev,
            summary: data.item.summary,
            recommendations: data.item.recommendations,
          }
        : prev
    );

    setReports((prev) =>
      prev.map((r) =>
        r.id === reportDetails.id
          ? {
              ...r,
              summary: data.item.summary,
              recommendations: data.item.recommendations,
            }
          : r
      )
    );

    setEditingReport(false);
  } catch (e: unknown) {
    setErr(getErrorMessage(e, "Update report failed"));
  } finally {
    setSavingEdit(false);
  }
};
  const totalSessions = days.reduce((sum, d) => sum + d.sessions.length, 0);

  const updateStatus = async (bookingId: string, status: BookingStatus) => {
    try {
      setUpdating(bookingId); setErr(null);
      console.log(`Updating booking ${bookingId} to status: ${status}`);
      const token = await getToken(); if (!token) throw new Error("Missing auth token");
      await apiFetch<{ ok: boolean; booking: ScheduleSession  }>(`/bookings/${bookingId}/status`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setDays(prev =>
        prev.map(day => ({
          ...day,
          sessions: day.sessions.map(s => s.id === bookingId ? { ...s, status } : s),
        }))
      );
    } catch (e: unknown) {
      setErr(getErrorMessage(e, "Update failed"));
    }
    finally { setUpdating(null); }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');
        :root {
            --rose: #8C6A5D;
            --rose-light: #D9B8AE;
            --rose-pale: #FFF7F2;
          }
        .sd-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          background: var(--rose-pale);
          padding: clamp(18px,4vw,40px) clamp(14px,3vw,24px);
          padding-bottom: max(env(safe-area-inset-bottom,0px), 100px);
          padding-top: 90px;
        }
         @media (max-width: 860px) {
          .sd-root {
           padding-top : 40px
       }
       }

        /* ── Header ── */
        .sd-header {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.11);
          border-radius: 24px; overflow: hidden;
          box-shadow: 0 4px 24px rgba(140,106,93,0.07);
          margin-bottom: 24px;
        }

        .sd-header-cover {
          height: 56px;
           background:
            linear-gradient(
              135deg,
              #8C6A5D 0%,
              #D9B8AE 55%,
              #FFF7F2 100%
            );
          position: relative;
        }
        .sd-header-cover::before {
          content: ''; position: absolute; inset: 0; opacity: 0.08;
          background-image:
              url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E"),
              url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='10' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E");
          background-size: 28px 28px, 44px 44px;
      }

        .sd-header-body {
          padding: clamp(12px,3vw,20px) clamp(18px,4vw,28px) clamp(18px,4vw,24px);
          display: flex; flex-direction: column; gap: 16px;
        }
        @media (min-width: 640px) {
          .sd-header-body { flex-direction: row; align-items: center; justify-content: space-between; }
        }

        .sd-specialist-row { display: flex; align-items: center; gap: 14px; }

        .sd-avatar {
          width: 58px; height: 58px; border-radius: 17px;
           background:
            linear-gradient(
              135deg,
              #8C6A5D,
              #D9B8AE
            );
          color: white; font-family: 'Amiri', serif;
          font-size: 1.5rem; font-weight: 700;
          display: flex; align-items: center; justify-content: center;
          border: 2.5px solid white;
          box-shadow: 0 4px 14px rgba(140,106,93,0.22);
          flex-shrink: 0;
        }

        .sd-spec-title {
          font-family: 'Amiri', serif;
          font-size: clamp(1.2rem, 4vw, 1.7rem);
          font-weight: 700; color: #2d1a0e; line-height: 1.1;
        }

        .sd-spec-greet { font-size: 0.82rem;  color: #8C6A5D; font-weight: 700; margin-top: 3px; }

        /* ── Date filter ── */
        .sd-date-filter {
          display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap;
          background: rgba(255,247,242,0.85);
          border: 1px solid rgba(140,106,93,0.11);
          border-radius: 16px; padding: 12px 14px;
        }

        .sd-date-group { display: flex; flex-direction: column; gap: 4px; }

        .sd-date-label {
          font-size: 9px; font-weight: 700; letter-spacing: 0.2em;
          text-transform: uppercase; color: #D9B8AE;
        }

        .sd-date-input {
          padding: 9px 12px; border-radius: 11px;
          border: 1.5px solid rgba(140,106,93,0.18);
          background: white; font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.82rem; color: #2d1a0e; outline: none;
          transition: border-color 0.2s ease; -webkit-appearance: none; color-scheme: light;
        }
        .sd-date-input:focus { border-color: #8C6A5D; box-shadow: 0 0 0 3px rgba(140,106,93,0.07); }

        .sd-week-btn {
          padding: 10px 18px; border-radius: 11px;
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 100%);
          color: white; border: none; font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.82rem; font-weight: 700; cursor: pointer;
          box-shadow: 0 3px 12px rgba(140,106,93,0.2);
          transition: all 0.2s ease; white-space: nowrap;
        }
        .sd-week-btn:hover { box-shadow: 0 5px 18px rgba(140,106,93,0.3); transform: translateY(-1px); }

        /* ── Error ── */
        .sd-error {
          padding: 11px 15px; border-radius: 13px; margin-bottom: 18px;
          background: rgba(239,68,68,0.06); border: 1px solid rgba(239,68,68,0.15);
          color: #dc2626; font-size: 0.8rem; font-weight: 600;
          display: flex; align-items: center; gap: 7px;
        }

        /* ── Stats ── */
        .sd-stats { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 20px; }

        .sd-stat-pill {
          padding: 7px 14px; border-radius: 100px;
          background: rgba(255,255,255,0.88);
          border: 1px solid rgba(140,106,93,0.11);
          font-size: 0.75rem; font-weight: 700; color: #8C6A5D;
          display: flex; align-items: center; gap: 5px;
        }
        .sd-stat-pill strong { font-family: 'Amiri', serif; font-size: 1rem; color: #2d1a0e; }

        /* ── Grid ── */
        .sd-main-grid { display: grid; grid-template-columns: 1fr; gap: 18px; }
        @media (min-width: 900px) { .sd-main-grid { grid-template-columns: 320px 1fr; } }

        /* ── Days ── */
        .sd-days-panel { display: flex; flex-direction: column; gap: 8px; }
        .sd-panel-title {
          font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700;  color: #3A2A24;
          padding: 0 4px; margin-bottom: 4px;
        }

        @media (max-width: 899px) {
          .sd-days-panel { flex-direction: row; overflow-x: auto; scrollbar-width: none; -ms-overflow-style: none; padding-bottom: 4px; }
          .sd-days-panel::-webkit-scrollbar { display: none; }
          .sd-panel-title { display: none; }
        }

        .sd-day-btn {
          flex-shrink: 0; padding: 12px 16px; border-radius: 16px;
          border: 1.5px solid rgba(140,106,93,0.12);
          background: rgba(255,255,255,0.88);
          cursor: pointer; font-family: 'Noto Naskh Arabic', serif;
          transition: all 0.2s ease; text-align: right; min-width: 140px;
          -webkit-tap-highlight-color: transparent;
        }
        @media (min-width: 900px) { .sd-day-btn { min-width: unset; width: 100%; } }

        .sd-day-btn:hover { border-color: #8C6A5D; background: #FFF7F2; }
        .sd-day-btn.active {
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 100%);
          border-color: transparent; color: white;
          box-shadow: 0 4px 16px rgba(140,106,93,0.25);
        }

        .sd-day-date { font-family: 'Amiri', serif; font-size: 0.95rem; font-weight: 700; }
        .sd-day-count { font-size: 0.7rem; font-weight: 700; opacity: 0.7; margin-top: 2px; display: flex; align-items: center; gap: 5px; }

        .sd-day-count-badge {
          padding: 2px 8px; border-radius: 100px;
          background: rgba(255,255,255,0.22); font-size: 0.65rem; font-weight: 800;
        }
        .sd-day-btn:not(.active) .sd-day-count-badge {
          background: rgba(140,106,93,0.08); color: #8C6A5D;
        }

        /* ── Sessions panel ── */
        .sd-sessions-panel {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.1);
          border-radius: 22px; overflow: hidden;
          box-shadow: 0 2px 16px rgba(140,106,93,0.06);
          min-height: 340px; display: flex; flex-direction: column;
        }

        .sd-sessions-head {
          padding: 16px 20px;
          border-bottom: 1px solid rgba(140,106,93,0.07);
          display: flex; align-items: center; justify-content: space-between;
        }

        .sd-sessions-title {
          font-family: 'Amiri', serif; font-size: 1.05rem; font-weight: 700; color: #2d1a0e;
        }

        .sd-sessions-count {
          font-size: 0.72rem; font-weight: 700;
          padding: 3px 10px; border-radius: 100px;
          background: rgba(140,106,93,0.07); color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.12);
        }

        /* ── Session row ── */
        .sd-session-row {
          padding: 14px 18px;
          border-top: 1px solid rgba(140,106,93,0.05);
          display: flex; align-items: center; gap: 14px; flex-wrap: wrap;
        }
        .sd-session-row:first-child { border-top: none; }

        .sd-patient-avatar {
          width: 52px; height: 52px; border-radius: 15px;
          object-fit: cover; flex-shrink: 0;
          border: 1.5px solid rgba(140,106,93,0.12);
          box-shadow: 0 2px 10px rgba(140,106,93,0.1);
        }

        .sd-patient-info { flex: 1; min-width: 120px; }

        .sd-patient-name {
          font-family: 'Amiri', serif; font-size: 0.95rem; font-weight: 700; color: #2d1a0e; line-height: 1.2;
        }

        .sd-session-time { font-size: 0.75rem; color: #D9B8AE; font-weight: 600; margin-top: 2px; }

        .sd-status-pill-inline {
          display: inline-flex; align-items: center; gap: 4px;
          padding: 3px 10px; border-radius: 100px;
          font-size: 0.65rem; font-weight: 700; margin-top: 4px;
        }

        .sd-report-chip {
          font-size: 0.65rem; font-weight: 700; margin-top: 4px;
          display: inline-flex; align-items: center; gap: 4px;
          padding: 2px 8px; border-radius: 100px;
          background: rgba(140,106,93,0.07); color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.11);
        }

        .sd-session-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }

        .sd-reports-btn {
          padding: 8px 16px; border-radius: 12px;
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 100%);
          color: white; border: none; font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.78rem; font-weight: 700; cursor: pointer;
          box-shadow: 0 3px 10px rgba(140,106,93,0.18);
          transition: all 0.2s ease; white-space: nowrap;
        }
        .sd-reports-btn:hover { box-shadow: 0 5px 16px rgba(140,106,93,0.28); transform: translateY(-1px); }

        .sd-status-select {
          padding: 8px 10px; border-radius: 12px;
          border: 1.5px solid rgba(140,106,93,0.18);
           background: #FFF7F2;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.75rem; font-weight: 700; color: #8C6A5D;
          outline: none; cursor: pointer; transition: border-color 0.2s ease;
        }
        .sd-status-select:focus { border-color: #8C6A5D; }

        /* ── Empty ── */
        .sd-empty {
          flex: 1; display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          gap: 10px; padding: clamp(40px,8vw,60px) 24px; text-align: center;
        }
        .sd-empty-icon  { font-size: 2.8rem; opacity: 0.22; }
        .sd-empty-title { font-family: 'Amiri', serif; font-size: 1.05rem; font-weight: 700; color: #3A2A24; opacity: 0.38; }

        /* ── Skeleton ── */
        .sd-skel {
          border-radius: 10px;
          background: linear-gradient(90deg,rgba(140,106,93,0.05) 25%,rgba(140,106,93,0.09) 50%,rgba(140,106,93,0.05) 75%);
          background-size: 200% 100%;
          animation: sd-shimmer 1.4s infinite;
        }
        @keyframes sd-shimmer { to { background-position: -200% 0; } }

        /* ── Drawer ── */
        .sd-backdrop {
          position: fixed; inset: 0;
          background: rgba(20,8,4,0.5); z-index: 50; backdrop-filter: blur(4px);
        }

        .sd-drawer {
          position: fixed; top: 0; left: 0; bottom: 0;
          width: min(520px, 100vw);
          background: #FFF7F2; z-index: 51;
          overflow-y: auto; display: flex; flex-direction: column;
          box-shadow: 4px 0 32px rgba(140,106,93,0.12); direction: rtl;
        }
        @media (max-width: 600px) {
          .sd-drawer { top: auto; left: 0; right: 0; bottom: 0; width: 100%; height: 88dvh; border-radius: 22px 22px 0 0; }
        }

        .sd-drag-handle {
          width: 40px; height: 4px; border-radius: 100px;
          background: rgba(140,106,93,0.18); margin: 10px auto 0; display: none;
        }
        @media (max-width: 600px) { .sd-drag-handle { display: block; } }

        .sd-drawer-header {
          padding: 18px 22px 14px; position: sticky; top: 0;
          background: #FFF7F2; z-index: 1;
          border-bottom: 1px solid rgba(140,106,93,0.08);
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
        }

        .sd-drawer-patient { display: flex; align-items: center; gap: 12px; }

        .sd-drawer-patient-avatar {
          width: 44px; height: 44px; border-radius: 13px;
          object-fit: cover; flex-shrink: 0;
          border: 1.5px solid rgba(140,106,93,0.18);
          box-shadow: 0 2px 10px rgba(140,106,93,0.1);
        }

        .sd-drawer-patient-name { font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700; color: #3A2A24; }
        .sd-drawer-patient-label { font-size: 0.68rem; font-weight: 700; color: #8C6A5D; letter-spacing: 0.08em; margin-top: 2px; }

        .sd-drawer-close {
          width: 34px; height: 34px; border-radius: 10px;
          background: rgba(140,106,93,0.07); border: 1px solid rgba(140,106,93,0.12);
          display: flex; align-items: center; justify-content: center;
          font-size: 0.85rem; color: #8C6A5D; cursor: pointer; transition: all 0.18s ease; flex-shrink: 0;
        }
        .sd-drawer-close:hover { background: rgba(140,106,93,0.12); }

        .sd-drawer-body { padding: 18px 22px; display: flex; flex-direction: column; gap: 16px; }

        .sd-report-form {
          background: rgba(255,255,255,0.88);
          border: 1px solid rgba(140,106,93,0.1);
          border-radius: 18px; padding: 16px; display: flex; flex-direction: column; gap: 10px;
        }

        .sd-form-label {
          font-size: 9px; font-weight: 700; letter-spacing: 0.2em;
          text-transform: uppercase; color: #D9B8AE; margin-bottom: 2px;
        }

        .sd-textarea {
          width: 100%; padding: 12px 14px; border-radius: 13px;
          border: 1.5px solid rgba(140,106,93,0.12);
          background: rgba(255,247,242,0.6);
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem; color: #3A2A24; resize: vertical;
          outline: none; direction: rtl; -webkit-appearance: none; transition: all 0.2s ease;
        }
        .sd-textarea:focus { border-color: #8C6A5D; background: white; box-shadow: 0 0 0 3px rgba(140,106,93,0.07); }
        .sd-textarea::placeholder { color: #D9B8AE; }

        .sd-save-btn {
          width: 100%; padding: 13px; border-radius: 13px;
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 100%);
          color: white; border: none; font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.9rem; font-weight: 700; cursor: pointer;
          box-shadow: 0 4px 14px rgba(140,106,93,0.2);
          transition: all 0.22s ease; display: flex; align-items: center;
          justify-content: center; gap: 7px; position: relative; overflow: hidden;
        }
        .sd-save-btn::after { content: ''; position: absolute; inset: 0;  background:linear-gradient(135deg, rgba(255,255,255,0.1) 0%,transparent 60%); pointer-events: none; }
        .sd-save-btn:hover:not(:disabled) { box-shadow: 0 6px 20px rgba(140,106,93,0.3); transform: translateY(-1px); }
        .sd-save-btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }

        .sd-spinner {
          width: 16px; height: 16px;
          border: 2px solid rgba(255,255,255,0.3); border-top-color: white;
          border-radius: 50%; animation: sd-spin 0.7s linear infinite; flex-shrink: 0;
        }
        @keyframes sd-spin { to { transform: rotate(360deg); } }

        .sd-reports-section-title {
          font-family: 'Amiri', serif; font-size: 0.9rem; font-weight: 700; color: #3A2A24;
          display: flex; align-items: center; gap: 7px;
        }

        .sd-report-row {
          width: 100%; text-align: right; padding: 13px 15px;
          border-radius: 14px; border: 1.5px solid rgba(140,106,93,0.1);
          background: rgba(255,255,255,0.85);
          cursor: pointer; font-family: 'Noto Naskh Arabic', serif;
          transition: all 0.18s ease; -webkit-tap-highlight-color: transparent;
        }
        .sd-report-row:hover { border-color: #8C6A5D;  box-shadow: 0 3px 12px rgba(140,106,93,0.08); }

        .sd-report-date { font-size: 0.68rem; font-weight: 700; color:  #D9B8AE; margin-bottom: 5px; }
        .sd-report-summary {
          font-size: 0.82rem; color: #3A2A24; line-height: 1.5;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
        }

        /* ── Modal ── */
        .sd-modal-backdrop {
          position: fixed; inset: 0;
          background: rgba(20,8,4,0.55); z-index: 60;
          display: flex; align-items: center; justify-content: center;
          padding: 16px; backdrop-filter: blur(5px);
        }

        .sd-modal {
          width: 100%; max-width: 600px;
          background: #FFF7F2;
          border: 1px solid rgba(140,106,93,0.12);
          border-radius: 24px; overflow: hidden;
          box-shadow: 0 20px 60px rgba(140,106,93,0.16);
          max-height: 90dvh; overflow-y: auto; direction: rtl;
        }

        .sd-modal-header {
          padding: 18px 22px; position: sticky; top: 0;
          background: #FFF7F2; z-index: 1;
          border-bottom: 1px solid rgba(140,106,93,0.08);
          display: flex; align-items: center; justify-content: space-between;
        }

        .sd-modal-title { font-family: 'Amiri', serif; font-size: 1.1rem; font-weight: 700; color: #3A2A24;}
        .sd-modal-date { font-size: 0.72rem; font-weight: 600; color: #D9B8AE; margin-top: 2px; }
        .sd-modal-body { padding: 18px 22px; display: flex; flex-direction: column; gap: 14px; }

        .sd-detail-block {
          background: rgba(255,255,255,0.88);
          border: 1px solid rgba(140,106,93,0.1);
          border-radius: 16px; padding: 15px;
        }

        .sd-detail-block-head {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 10px; flex-wrap: wrap; gap: 8px;
        }

        .sd-detail-block-title {
          font-family: 'Amiri', serif; font-size: 0.92rem; font-weight: 700; color: #3A2A24;
          display: flex; align-items: center; gap: 6px;
        }

        .sd-detail-text { font-size: 0.88rem; color: #8C6A5D; line-height: 1.75; white-space: pre-wrap; }

        .sd-edit-btn {
          padding: 6px 14px; border-radius: 10px;
          background: rgba(140,106,93,0.07); border: 1px solid rgba(140,106,93,0.14);
          color: #8C6A5D; font-size: 0.75rem; font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif; cursor: pointer; transition: all 0.18s ease;
        }
        .sd-edit-btn:hover { background: rgba(140,106,93,0.12); }

        .sd-edit-actions { display: flex; gap: 8px; }

        .sd-cancel-edit-btn {
          padding: 7px 14px; border-radius: 10px;
          background: rgba(140,106,93,0.06);  border: 1px solid rgba(140,106,93,0.11);
          color: #D9B8AE; font-size: 0.75rem; font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif; cursor: pointer; transition: all 0.18s ease;
        }

        .sd-confirm-edit-btn {
          padding: 7px 14px; border-radius: 10px;
          background: linear-gradient(135deg, #8C6A5D, #D9B8AE);
          color: white; border: none; font-size: 0.75rem; font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif; cursor: pointer;
          box-shadow: 0 2px 8px rgba(140,106,93,0.2);
          transition: all 0.18s ease; display: flex; align-items: center; gap: 5px;
        }
        .sd-confirm-edit-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      `}</style>

      <div className="sd-root">

        {/* Header */}
        <div className="sd-header">
          <div className="sd-header-cover" />
          <div className="sd-header-body">
            <div className="sd-specialist-row">
              <div className="sd-avatar">{appUser?.name?.charAt(0) ?? "S"}</div>
              <div>
                <div className="sd-spec-title">لوحة المختصة</div>
                <div className="sd-spec-greet">أهلاً بكِ {appUser?.name ? `د. ${appUser.name}` : ""}</div>
              </div>
            </div>
            <div className="sd-date-filter">
              <div style={{ fontSize: 0.75, fontWeight: 700, color: "#7b4a2d" , display: "flex", gap: 12, alignItems: "center" , justifyContent: "center"}}>
              <div className="sd-date-group">
                <div className="sd-date-label">من</div>
                <input className="sd-date-input" type="date" value={from} onChange={e => setFrom(e.target.value)} />
              </div>
              <div className="sd-date-group">
                <div className="sd-date-label">إلى</div>
                <input className="sd-date-input" type="date" value={to} onChange={e => setTo(e.target.value)} />
              </div>
              </div>
              <button className="sd-week-btn" onClick={() => { setFrom(toYmd(new Date())); setTo(toYmd(addDays(new Date(), 7))); }}>
                هذا الأسبوع
              </button>
            </div>
          </div>
        </div>

        {/* Error */}
        <AnimatePresence>
          {err && (
            <motion.div className="sd-error" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span>⚠️</span> {err}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats */}
        {!loading && (
          <div className="sd-stats">
            <div className="sd-stat-pill"><strong>{totalSessions}</strong> جلسة إجمالاً</div>
            <div className="sd-stat-pill"><strong>{days.length}</strong> أيام</div>
          </div>
        )}

        {/* Main grid */}
        <div className="sd-main-grid">

          <div className="sd-days-panel">
            <div className="sd-panel-title">برنامج الأيام</div>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="sd-skel" style={{ height: 62, borderRadius: 16, animationDelay: `${i * 0.08}s` }} />
              ))
            ) : days.map(d => (
              <motion.button
                key={d.date}
                className={`sd-day-btn${activeDay === d.date ? " active" : ""}`}
                onClick={() => setActiveDay(d.date)}
                whileTap={{ scale: 0.96 }}
              >
                <div className="sd-day-date">{fmtDateAr(d.date)}</div>
                <div className="sd-day-count">
                  <span>{d.sessions.length} جلسة</span>
                  <span className="sd-day-count-badge">{d.sessions.length}</span>
                </div>
              </motion.button>
            ))}
          </div>

          <div className="sd-sessions-panel">
            <div className="sd-sessions-head">
              <span className="sd-sessions-title">جلسات {activeDay ? fmtDateAr(activeDay) : ""}</span>
              {activeSessions.length > 0 && <span className="sd-sessions-count">{activeSessions.length}</span>}
            </div>

            {loading ? (
              <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} style={{ display: "flex", gap: 14, alignItems: "center" }}>
                    <div className="sd-skel" style={{ width: 52, height: 52, borderRadius: 15, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7 }}>
                      <div className="sd-skel" style={{ width: "50%", height: 15 }} />
                      <div className="sd-skel" style={{ width: "35%", height: 11 }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : activeSessions.length === 0 ? (
              <div className="sd-empty">
                <div className="sd-empty-icon">☕</div>
                <div className="sd-empty-title">لا توجد جلسات لهذا اليوم</div>
              </div>
            ) : (
              activeSessions.map((s, idx) => {
                const meta = STATUS_META[s.status];
                return (
                  <motion.div
                    key={s.id}
                    className="sd-session-row"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05, duration: 0.35 }}
                  >
                    <img
                      src={s.patient_profile_image ?? `https://picsum.photos/seed/${s.patient_id}/120`}
                      className="sd-patient-avatar" alt=""
                    />
                    <div className="sd-patient-info">
                      <div className="sd-patient-name">{s.patient_name}</div>
                      <div className="sd-session-time">{fmtTimeRange(s.starts_at, s.ends_at)}</div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                        <span className="sd-status-pill-inline" style={{ background: meta.bg, color: meta.color }}>
                          <span style={{ width: 5, height: 5, borderRadius: "50%", background: meta.dot, flexShrink: 0 }} />
                          {meta.label}
                        </span>
                        <span className="sd-report-chip">📝 {s.reports_count ?? "—"} تقرير</span>
                      </div>
                    </div>
                    <div className="sd-session-actions">
                      <button className="sd-reports-btn" onClick={() => openReports(s)}>التقارير</button>
                      <select
                        className="sd-status-select"
                        value={s.status}
                        onChange={e => updateStatus(s.id, e.target.value as BookingStatus)}
                        disabled={updating === s.id}
                        style={{ opacity: updating === s.id ? 0.5 : 1, cursor: updating === s.id ? "not-allowed" : "pointer", transition: "opacity 0.2s ease" }}
                      >
                        <option value="pending">بانتظار التأكيد</option>
                        <option value="confirmed">مؤكدة</option>
                        <option value="completed">مكتملة</option>
                        <option value="rejected">ملغاة</option>
                      </select>
                      {updating === s.id && (
                        <span className="sd-spinner" style={{ borderTopColor: "#7b4a2d", borderColor: "rgba(74,44,26,0.2)" }} />
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* Reports Drawer */}
        <AnimatePresence>
          {reportsOpen && selectedSession && (
            <>
              <motion.div className="sd-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setReportsOpen(false)} />
              <motion.div
                className="sd-drawer"
                initial={{ x: -540 }} animate={{ x: 0 }} exit={{ x: -540 }}
                transition={{ type: "spring", stiffness: 280, damping: 30 }}
                onClick={e => e.stopPropagation()}
              >
                <div className="sd-drag-handle" />
                <div className="sd-drawer-header">
                  <div className="sd-drawer-patient">
                    <img src={selectedSession.patient_profile_image ?? `https://picsum.photos/seed/${selectedSession.patient_id}/120`} className="sd-drawer-patient-avatar" alt="" />
                    <div>
                      <div className="sd-drawer-patient-name">{selectedSession.patient_name}</div>
                      <div className="sd-drawer-patient-label">تقارير الجلسات</div>
                    </div>
                  </div>
                  <button className="sd-drawer-close" onClick={() => setReportsOpen(false)}>✕</button>
                </div>

                <div className="sd-drawer-body">
                  <div className="sd-report-form">
                    <div className="sd-form-label">تقرير جلسة جديدة</div>
                    <textarea className="sd-textarea" style={{ minHeight: 100 }} value={summary} onChange={e => setSummary(e.target.value)} placeholder="ملخص الجلسة..." />
                    <textarea className="sd-textarea" style={{ minHeight: 76 }} value={recs} onChange={e => setRecs(e.target.value)} placeholder="التوصيات (اختياري)..." />
                    <button className="sd-save-btn" onClick={saveReport} disabled={!summary.trim() || savingReport}>
                      {savingReport ? <><span className="sd-spinner" /><span>جاري الحفظ...</span></> : <><span>💾</span><span>حفظ التقرير</span></>}
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div className="sd-reports-section-title">
                      <span>📋</span> التقارير السابقة
                      {reports.length > 0 && <span className="sd-sessions-count">{reports.length}</span>}
                    </div>
                    {reportsLoading ? (
                      Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="sd-skel" style={{ height: 64, borderRadius: 14, animationDelay: `${i * 0.08}s` }} />
                      ))
                    ) : reports.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "24px 0", fontSize: "0.82rem", color: "#a07060" }}>لا يوجد تقارير سابقة.</div>
                    ) : (
                      reports.map(r => (
                        <motion.button key={r.id} className="sd-report-row" onClick={() => openReportDetails(r.id)} whileTap={{ scale: 0.98 }}>
                          <div className="sd-report-date">{new Date(r.report_date).toLocaleString("ar-SA")}</div>
                          <div className="sd-report-summary">{r.summary}</div>
                        </motion.button>
                      ))
                    )}
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Report Details Modal */}
        <AnimatePresence>
          {reportDetailsOpen && (
            <motion.div className="sd-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setReportDetailsOpen(false)}>
              <motion.div
                className="sd-modal"
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                onClick={e => e.stopPropagation()}
              >
                <div className="sd-modal-header">
                  <div>
                    <div className="sd-modal-title">تفاصيل التقرير</div>
                    {reportDetails && <div className="sd-modal-date">{new Date(reportDetails.report_date).toLocaleString("ar-SA")}</div>}
                  </div>
                  <button className="sd-drawer-close" onClick={() => setReportDetailsOpen(false)}>✕</button>
                </div>

                {reportDetailsLoading ? (
                  <div style={{ padding: 22, display: "flex", flexDirection: "column", gap: 12 }}>
                    {[100, 80, 140].map((h, i) => <div key={i} className="sd-skel" style={{ height: h, borderRadius: 16, animationDelay: `${i * 0.1}s` }} />)}
                  </div>
                ) : reportDetails ? (
                  <div className="sd-modal-body">
                    <div className="sd-detail-block">
                      <div className="sd-detail-block-head">
                        <div className="sd-detail-block-title"><span>📝</span> الملخص</div>
                        {!editingReport ? (
                          <button className="sd-edit-btn" onClick={() => { setEditingReport(true); setEditSummary(reportDetails.summary ?? ""); setEditRecs(reportDetails.recommendations ?? ""); }}>تعديل</button>
                        ) : (
                          <div className="sd-edit-actions">
                            <button className="sd-cancel-edit-btn" onClick={() => setEditingReport(false)}>إلغاء</button>
                            <button className="sd-confirm-edit-btn" onClick={updatePastReport} disabled={savingEdit || !editSummary.trim()}>
                              {savingEdit ? <><span className="sd-spinner" /><span>حفظ</span></> : "حفظ"}
                            </button>
                          </div>
                        )}
                      </div>
                      {!editingReport
                        ? <div className="sd-detail-text">{reportDetails.summary}</div>
                        : <textarea className="sd-textarea" style={{ minHeight: 110 }} value={editSummary} onChange={e => setEditSummary(e.target.value)} placeholder="ملخص التقرير..." />}
                    </div>
                    <div className="sd-detail-block">
                      <div className="sd-detail-block-head">
                        <div className="sd-detail-block-title"><span>💡</span> التوصيات</div>
                      </div>
                      {!editingReport
                        ? <div className="sd-detail-text">{reportDetails.recommendations ?? "—"}</div>
                        : <textarea className="sd-textarea" style={{ minHeight: 80 }} value={editRecs} onChange={e => setEditRecs(e.target.value)} placeholder="توصيات (اختياري)..." />}
                    </div>
                  </div>
                ) : null}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </>
  );
};

export default SpecialistDashboard;