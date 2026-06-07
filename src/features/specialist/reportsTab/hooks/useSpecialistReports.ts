/**
 * useSpecialistReports.ts — features/specialist/reports-tab/hooks
 *
 * All logic for SpecialistReportsTabPage:
 *  - Fetch all patients linked to the specialist
 *  - Lazy-load reports for the selected patient
 *  - Create, edit (PATCH), delete reports
 *  - Report detail drawer state
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { apiFetch } from '../../../../lib/api';
import { getErrorMessage } from '../../../../lib/error';
import type { PatientRow, ReportRow } from '../../../../types';

export function useSpecialistReports() {
  const { getToken } = useAuth();

  // ── Patients ──
  const [patients,        setPatients]        = useState<PatientRow[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [selectedId,      setSelectedId]      = useState<string | null>(null);
  const [err,             setErr]             = useState<string | null>(null);

  // ── Reports list ──
  const [reports,        setReports]        = useState<ReportRow[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);

  // ── New report form ──
  const [summary, setSummary] = useState('');
  const [recs,    setRecs]    = useState('');
  const [saving,  setSaving]  = useState(false);

  // ── Detail drawer ──
  const [drawerOpen,  setDrawerOpen]  = useState(false);
  const [activeReport, setActiveReport] = useState<ReportRow | null>(null);
  const [editMode,    setEditMode]    = useState(false);
  const [editSummary, setEditSummary] = useState('');
  const [editRecs,    setEditRecs]    = useState('');
  const [savingEdit,  setSavingEdit]  = useState(false);

  // ── Load patients ──
  const loadPatients = useCallback(async () => {
    const token = await getToken();
    if (!token) throw new Error('Missing auth token');
    const data = await apiFetch<{ ok: boolean; items: PatientRow[] }>(
      '/specialist/patients',
      { headers: { Authorization: `Bearer ${token}` } },
    );
    setPatients(data.items ?? []);
  }, [getToken]);

  useEffect(() => {
    (async () => {
      try   { setPatientsLoading(true); setErr(null); await loadPatients(); }
      catch (e: unknown) { setErr(getErrorMessage(e, 'Failed to load patients')); }
      finally { setPatientsLoading(false); }
    })();
  }, [loadPatients]);

  // ── Load reports for selected patient ──
  const loadReports = useCallback(async (patientId: string) => {
    const token = await getToken();
    if (!token) throw new Error('Missing auth token');
    const data = await apiFetch<{ ok: boolean; items: ReportRow[] }>(
      `/specialist/patients/${patientId}/reports`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    setReports(data.items ?? []);
  }, [getToken]);

  useEffect(() => {
    if (!selectedId) return;
    (async () => {
      try   { setReportsLoading(true); setErr(null); await loadReports(selectedId); }
      catch (e: unknown) { setErr(getErrorMessage(e, 'Failed to load reports')); }
      finally { setReportsLoading(false); }
    })();
  }, [selectedId, loadReports]);

  const selectedPatient = useMemo(
    () => patients.find(p => p.patient_id === selectedId) ?? null,
    [patients, selectedId],
  );

  // ── Create ──
  const createReport = async () => {
    if (!selectedId) return;
    try {
      setSaving(true);
      const token = await getToken();
      if (!token) throw new Error('Missing token');
      const res = await apiFetch<{ ok: boolean; item: ReportRow }>(
        `/specialist/patients/${selectedId}/reports`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ summary, recommendations: recs || null, report_date: new Date().toISOString() }),
        },
      );
      setReports(prev => [res.item, ...prev]);
      setSummary(''); setRecs('');
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Create failed')); }
    finally { setSaving(false); }
  };

  // ── Open detail drawer ──
  const openReport = (r: ReportRow) => {
    setActiveReport(r); setEditMode(false);
    setEditSummary(r.summary ?? ''); setEditRecs(r.recommendations ?? '');
    setDrawerOpen(true);
  };

  // ── Edit ──
  const saveEdit = async () => {
    if (!activeReport) return;
    try {
      setSavingEdit(true);
      const token = await getToken();
      if (!token) throw new Error('Missing token');
      const res = await apiFetch<{ ok: boolean; item: ReportRow }>(
        `/specialist/reports/${activeReport.id}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ summary: editSummary, recommendations: editRecs || null }),
        },
      );
      setReports(prev => prev.map(x => x.id === activeReport.id ? res.item : x));
      setActiveReport(res.item); setEditMode(false);
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Edit failed')); }
    finally { setSavingEdit(false); }
  };

  // ── Delete ──
  const deleteReport = async (id: string) => {
    if (!confirm('حذف التقرير؟')) return;
    try {
      const token = await getToken();
      if (!token) throw new Error('Missing token');
      await apiFetch<{ ok: boolean }>(`/specialist/reports/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setReports(prev => prev.filter(x => x.id !== id));
      if (activeReport?.id === id) { setDrawerOpen(false); setActiveReport(null); }
    } catch (e: unknown) { setErr(getErrorMessage(e, 'Delete failed')); }
  };

  return {
    patients, patientsLoading, selectedId, setSelectedId,
    reports, reportsLoading, selectedPatient, err,
    summary, setSummary, recs, setRecs, saving, createReport,
    drawerOpen, setDrawerOpen, activeReport,
    editMode, setEditMode, editSummary, setEditSummary,
    editRecs, setEditRecs, savingEdit, openReport, saveEdit, deleteReport,
  };
}