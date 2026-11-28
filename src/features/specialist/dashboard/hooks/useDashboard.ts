/**
 * useDashboard.ts — features/specialist/dashboard/hooks
 *
 * All logic for SpecialistDashboard:
 *  - Date range state (from / to) with "this week" shortcut
 *  - Schedule fetch: GET /specialistSchedules/schedule?from=&to=
 *  - Active day selection + derived active sessions
 *  - Booking status update: PATCH /bookings/:id/status (creates calendar event + email on confirm)
 *  - Reports drawer: lazy-load patient reports, save new report
 *  - Report detail modal: fetch single report, edit, save patch
 *
 * Returns everything the component needs — the page is pure composition.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { useSession } from '../../../../hooks/useSession';
import { apiFetch } from '../../../../lib/api';
import { getErrorMessage } from '../../../../lib/error';
import { toYmd, addDays } from '../../shared/dateUtils';
import type { BookingStatus } from '../../shared/constants';

// ─────────────────────────────────────────
// Types
// ─────────────────────────────────────────

export type ScheduleSession = {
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

export type ReportRow = {
  id: string;
  booking_id: string | null;
  report_date: string;
  summary: string;
  recommendations: string | null;
};

type ReportDetails = ReportRow & {
  patient_id?: string;
  specialist_id?: string;
  patient_name?: string;
  specialist_name?: string;
};

// ─────────────────────────────────────────
// Hook
// ─────────────────────────────────────────

export function useDashboard() {
  const { getToken } = useAuth();
  const { appUser }  = useSession();

  // ── Date range ──
  const [from, setFrom] = useState(() => toYmd(new Date()));
  const [to,   setTo]   = useState(() => toYmd(addDays(new Date(), 7)));

  const resetToThisWeek = () => {
    setFrom(toYmd(new Date()));
    setTo(toYmd(addDays(new Date(), 7)));
  };

  // ── Schedule ──
  const [loading,   setLoading]   = useState(true);
  const [err,       setErr]       = useState<string | null>(null);
  const [days,      setDays]      = useState<ScheduleDay[]>([]);
  const [activeDay, setActiveDay] = useState<string | null>(null);
  const [updating,  setUpdating]  = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    const token = await getToken();
    if (!token) throw new Error('Missing auth token');
    const data = await apiFetch<ScheduleResp>(
      `/specialistSchedules/schedule?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    setDays(data.days ?? []);
    setActiveDay(prev => prev ?? (data.days?.[0]?.date ?? null));
  }, [getToken, from, to]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try   { setLoading(true); setErr(null); await loadSchedule(); }
      catch (e: unknown) { if (!mounted) return; setErr(getErrorMessage(e, 'Failed to load schedule')); }
      finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, [loadSchedule]);

  const activeSessions = useMemo(() =>
    activeDay ? (days.find(d => d.date === activeDay)?.sessions ?? []) : [],
    [days, activeDay],
  );

  const totalSessions = days.reduce((sum, d) => sum + d.sessions.length, 0);

  // ── Status update ──
  const updateStatus = async (bookingId: string, status: BookingStatus) => {
    try {
      setUpdating(bookingId); setErr(null);
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      await apiFetch<{ ok: boolean; booking: ScheduleSession }>(
        `/bookings/${bookingId}/status`,
        { headers: { Authorization: `Bearer ${token}` }, method: 'PATCH', body: JSON.stringify({ status }) },
      );
      setDays(prev =>
        prev.map(day => ({
          ...day,
          sessions: day.sessions.map(s => s.id === bookingId ? { ...s, status } : s),
        })),
      );
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Update failed')); }
    finally { setUpdating(null); }
  };

  // ── Reports drawer ──
  const [selectedSession,  setSelectedSession]  = useState<ScheduleSession | null>(null);
  const [reportsOpen,      setReportsOpen]      = useState(false);
  const [reportsLoading,   setReportsLoading]   = useState(false);
  const [reports,          setReports]          = useState<ReportRow[]>([]);
  const [summary,          setSummary]          = useState('');
  const [recs,             setRecs]             = useState('');
  const [savingReport,     setSavingReport]     = useState(false);

  const openReports = async (session: ScheduleSession) => {
    try {
      setSelectedSession(session); setReportsOpen(true);
      setReportsLoading(true); setErr(null);
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      const data = await apiFetch<{ ok: boolean; items: ReportRow[] }>(
        `/specialist/patients/${session.patient_id}/reports`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setReports(data.items ?? []);
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Failed to load reports')); }
    finally { setReportsLoading(false); }
  };

  const saveReport = async () => {
    if (!selectedSession || !summary.trim()) return;
    try {
      setSavingReport(true); setErr(null);
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      await apiFetch<{ ok: boolean; item: ReportRow }>(
        `/specialist/patients/${selectedSession.patient_id}/reports`,
        {
          headers: { Authorization: `Bearer ${token}` },
          method: 'POST',
          body: JSON.stringify({
            booking_id:      selectedSession.id,
            summary:         summary.trim(),
            recommendations: recs.trim() || null,
          }),
        },
      );
      setSummary(''); setRecs('');
      // Optimistically increment report count in the sessions list
      setDays(prev =>
        prev.map(day => ({
          ...day,
          sessions: day.sessions.map(s =>
            s.patient_id === selectedSession.patient_id
              ? { ...s, reports_count: s.reports_count + 1 }
              : s,
          ),
        })),
      );
      await openReports(selectedSession);
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Failed to save report')); }
    finally { setSavingReport(false); }
  };

  // ── Report detail modal ──
  const [reportModalOpen,    setReportModalOpen]    = useState(false);
  const [reportDetails,      setReportDetails]      = useState<ReportDetails | null>(null);
  const [reportDetailLoading, setReportDetailLoading] = useState(false);
  const [editingReport,      setEditingReport]      = useState(false);
  const [editSummary,        setEditSummary]        = useState('');
  const [editRecs,           setEditRecs]           = useState('');
  const [savingEdit,         setSavingEdit]         = useState(false);

  const openReportDetail = async (reportId: string) => {
    try {
      setReportModalOpen(true); setReportDetailLoading(true); setReportDetails(null);
      const token = await getToken();
      if (!token) throw new Error('Missing token');
      const data = await apiFetch<{ ok: boolean; item: ReportDetails }>(
        `/specialist/reports/${reportId}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setReportDetails(data.item);
      setEditingReport(false);
      setEditSummary(data.item.summary ?? '');
      setEditRecs(data.item.recommendations ?? '');
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Failed to load report details')); }
    finally { setReportDetailLoading(false); }
  };

  const updateReport = async () => {
    if (!reportDetails?.id) return;
    try {
      setSavingEdit(true); setErr(null);
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      const data = await apiFetch<{ ok: boolean; item: ReportDetails }>(
        `/specialist/reports/${reportDetails.id}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ summary: editSummary.trim(), recommendations: editRecs.trim() || null }),
        },
      );
      setReportDetails(prev => prev ? { ...prev, summary: data.item.summary, recommendations: data.item.recommendations } : prev);
      setReports(prev => prev.map(r => r.id === reportDetails.id ? { ...r, summary: data.item.summary, recommendations: data.item.recommendations } : r));
      setEditingReport(false);
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Update failed')); }
    finally { setSavingEdit(false); }
  };

  return {
    // User
    appUser,
    // Date range
    from, setFrom, to, setTo, resetToThisWeek,
    // Schedule
    loading, err, days, activeDay, setActiveDay,
    activeSessions, totalSessions, updating,
    updateStatus,
    // Reports drawer
    selectedSession, reportsOpen, setReportsOpen,
    reportsLoading, reports,
    summary, setSummary, recs, setRecs,
    savingReport, openReports, saveReport,
    // Report detail modal
    reportModalOpen, setReportModalOpen,
    reportDetails, reportDetailLoading,
    editingReport, setEditingReport,
    editSummary, setEditSummary,
    editRecs, setEditRecs,
    savingEdit, openReportDetail, updateReport,
  };
}