import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import { motion, AnimatePresence } from "framer-motion";
import { getErrorMessage } from "../lib/error";
import { apiFetch } from "../lib/api";


type PatientRow = {
  patient_id: string;
  name: string;
  email: string;
  profile_image: string | null;
  reports_count?: number;
  next_session?: string | null;
};

type ReportRow = {
  id: string;
  patient_id: string;
  specialist_id: string;
  booking_id: string | null;
  report_date: string;
  summary: string | null;
  recommendations: string | null;
  created_at: string;
};

function fmtDateAr(dt: string) {
  try {
    return new Date(dt).toLocaleString("ar-SA", {
      year: "numeric", month: "short", day: "2-digit",
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return dt; }
}

const SpecialistReportsTabPage: React.FC = () => {
  const { getToken } = useAuth();

  const [patients,        setPatients]        = useState<PatientRow[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [reports,         setReports]         = useState<ReportRow[]>([]);
  const [reportsLoading,  setReportsLoading]  = useState(false);
  const [err,             setErr]             = useState<string | null>(null);

  const [summary,  setSummary]  = useState("");
  const [recs,     setRecs]     = useState("");
  const [saving,   setSaving]   = useState(false);

  const [open,        setOpen]        = useState(false);
  const [active,      setActive]      = useState<ReportRow | null>(null);
  const [editMode,    setEditMode]    = useState(false);
  const [editSummary, setEditSummary] = useState("");
  const [editRecs,    setEditRecs]    = useState("");
  const [savingEdit,  setSavingEdit]  = useState(false);

    const loadPatients = useCallback(async () => {
    const token = await getToken();

    if (!token) {
        throw new Error("Missing auth token");
    }

    const data = await apiFetch<{ ok: boolean; items: PatientRow[] }>(
        "/specialist/patients",
        {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        }
    );

    setPatients(data.items ?? []);
    }, [getToken]);
const loadReports = useCallback(async (patientId: string) => {
  const token = await getToken();

  if (!token) {
    throw new Error("Missing auth token");
  }

  const data = await apiFetch<{ ok: boolean; items: ReportRow[] }>(
    `/specialist/patients/${patientId}/reports`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  setReports(data.items ?? []);
}, [getToken]);

    useEffect(() => {
    async function run() {
        try {
        setPatientsLoading(true);
        setErr(null);
        await loadPatients();
        } catch (e: unknown) {
        setErr(getErrorMessage(e, "Failed to load patients"));
        } finally {
        setPatientsLoading(false);
        }
    }

    run();
    }, [loadPatients]);
    useEffect(() => {
    if (!selectedPatientId) return;

    async function run() {
        try {
        setReportsLoading(true);
        setErr(null);
        await loadReports(selectedPatientId? selectedPatientId:"");
        } catch (e: unknown) {
        setErr(getErrorMessage(e, "Failed to load reports"));
        } finally {
        setReportsLoading(false);
        }
    }

    run();
    }, [selectedPatientId, loadReports]);

  const selectedPatient = useMemo(
    () => patients.find(p => p.patient_id === selectedPatientId) ?? null,
    [patients, selectedPatientId]
  );

  const openReport = (r: ReportRow) => {
    setActive(r); setEditMode(false);
    setEditSummary(r.summary ?? ""); setEditRecs(r.recommendations ?? "");
    setOpen(true);
  };

    const createReport = async () => {
    if (!selectedPatientId) return;

    try {
        setSaving(true);

        const token = await getToken();
        if (!token) throw new Error("Missing token");

        const res = await apiFetch<{ ok: boolean; item: ReportRow }>(
        `/specialist/patients/${selectedPatientId}/reports`,
        {
            method: "POST",
            headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            },
            body: JSON.stringify({
            summary,
            recommendations: recs || null,
            report_date: new Date().toISOString(),
            }),
        }
        );

        setReports((prev) => [res.item, ...prev]);
        setSummary("");
        setRecs("");
    } catch (e: unknown) {
        setErr(getErrorMessage(e, "Create failed"));
    } finally {
        setSaving(false);
    }
    };

  const saveEdit = async () => {
    if (!active) return;

    try {
        setSavingEdit(true);

        const token = await getToken();
        if (!token) throw new Error("Missing token");

        const res = await apiFetch<{ ok: boolean; item: ReportRow }>(
        `/specialist/reports/${active.id}`,
        {
            method: "PATCH",
            headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            },
            body: JSON.stringify({
            summary: editSummary,
            recommendations: editRecs || null,
            }),
        }
        );

        setReports((prev) =>
        prev.map((x) => (x.id === active.id ? res.item : x))
        );

        setActive(res.item);
        setEditMode(false);
    } catch (e: unknown) {
        setErr(getErrorMessage(e, "Edit failed"));
    } finally {
        setSavingEdit(false);
    }
    };

  const deleteReport = async (id: string) => {
     if (!confirm("حذف التقرير؟")) return;

    try {
        const token = await getToken();
        if (!token) throw new Error("Missing token");

        await apiFetch<{ ok: boolean }>(`/specialist/reports/${id}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`,
        },
        });

        setReports((prev) => prev.filter((x) => x.id !== id));

        if (active?.id === id) {
        setOpen(false);
        setActive(null);
        }
    } catch (e: unknown) {
        setErr(getErrorMessage(e, "Delete failed"));
    }
};

  return (
    <>
       <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');
 
        /* ── Coffee palette ── */
        .sr-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          background: #FFF7F2;
          padding: clamp(18px,4vw,40px) clamp(14px,3vw,24px);
          padding-bottom: max(env(safe-area-inset-bottom,0px), 100px);
          margin: 0 auto;
          padding-top: 90px;
        }

        @media (max-width: 860px) {
          .sr-root {
           padding-top : 40px
       }
       }
 
        /* ── Header ── */
        .sr-header {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.11);
          border-radius: 22px; overflow: hidden;
          box-shadow: 0 2px 16px rgba(140,106,93,0.07);
          margin-bottom: 22px;
        }
 
        .sr-header-cover {
          height: 56px;
           background: linear-gradient(
            135deg,
            #8C6A5D 0%,
            #D9B8AE 55%,
            #FFF7F2 100%
          );
          position: relative;
        }
        .sr-header-cover::before {
          content: ''; position: absolute; inset: 0; opacity: 0.08;
          background-image:
                      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E"),
                      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='10' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E");
          background-size: 28px 28px, 44px 44px;
        }
 
        .sr-header-body { padding: 16px 22px 18px; display: flex; flex-direction: column; gap: 3px; }
 
        .sr-page-eyebrow {
          font-size: 9px; font-weight: 700; letter-spacing: 0.28em;
          text-transform: uppercase;  color: #D9B8AE;
        }
 
        .sr-page-title {
          font-family: 'Amiri', serif;
          font-size: clamp(1.4rem, 5vw, 2rem);
          font-weight: 700; color: ##3A2A24; line-height: 1.1;
        }
 
        .sr-page-sub { font-size: 0.82rem; color: #8C6A5D; margin-top: 2px; }
 
        /* ── Error ── */
        .sr-error {
          padding: 11px 15px; border-radius: 13px; margin-bottom: 16px;
          background: rgba(239,68,68,0.06); border: 1px solid rgba(239,68,68,0.15);
          color: #dc2626; font-size: 0.8rem; font-weight: 600;
          display: flex; align-items: center; gap: 7px;
        }
 
        /* ── Main grid ── */
        .sr-grid { display: grid; grid-template-columns: 1fr; gap: 18px; }
        @media (min-width: 860px) { .sr-grid { grid-template-columns: 300px 1fr; } }
 
        /* ── Patients panel ── */
        .sr-patients-panel { display: flex; flex-direction: column; gap: 8px; }
 
        .sr-panel-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0 4px; margin-bottom: 4px;
        }
 
        .sr-panel-title {
          font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700; color: ##3A2A24;
        }
 
        .sr-panel-count {
          font-size: 0.72rem; font-weight: 700;
          padding: 3px 10px; border-radius: 100px;
          background: rgba(140,106,93,0.08); color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.12);
        }
 
        .sr-patients-list { display: flex; flex-direction: column; gap: 8px; }
 
        @media (max-width: 859px) {
          .sr-patients-list {
            flex-direction: row; overflow-x: auto;
            scrollbar-width: none; -ms-overflow-style: none; padding-bottom: 4px;
          }
          .sr-patients-list::-webkit-scrollbar { display: none; }
          .sr-panel-header { display: none; }
        }
 
        /* ── Patient card ── */
        .sr-patient-btn {
          flex-shrink: 0; display: flex; align-items: center; gap: 12px;
          padding: 12px 14px; border-radius: 16px;
          border: 1.5px solid rgba(140,106,93,0.12);

          background: rgba(255,255,255,0.9);
          cursor: pointer; font-family: 'Noto Naskh Arabic', serif;
          transition: all 0.2s ease; text-align: right;
          -webkit-tap-highlight-color: transparent;
        }
 
        @media (max-width: 859px) { .sr-patient-btn { min-width: 200px; } }
        @media (min-width: 860px) { .sr-patient-btn { width: 100%; } }
 
        .sr-patient-btn:hover { border-color: #8C6A5D; background: #FFF7F2; }
 
        .sr-patient-btn.active {
          background: linear-gradient(
            135deg,
            #8C6A5D 0%,
            #D9B8AE 100%
          );
          border-color: transparent; color: white;
          box-shadow: 0 4px 16px rgba(140,106,93,0.28);
        }
 
        .sr-patient-avatar {
          width: 44px; height: 44px; border-radius: 13px;
          object-fit: cover; flex-shrink: 0;
          border: 1.5px solid rgba(140,106,93,0.12);
        }
        .sr-patient-btn.active .sr-patient-avatar { border-color: rgba(255,255,255,0.3); }
 
        .sr-patient-info { flex: 1; min-width: 0; }
 
        .sr-patient-name {
          font-family: 'Amiri', serif; font-size: 0.92rem; font-weight: 700;
          color: ##3A2A24; line-height: 1.2;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .sr-patient-btn.active .sr-patient-name { color: white; }
 
        .sr-patient-email {
          font-size: 0.7rem; font-weight: 500; color: #D9B8AE;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px;
        }
        .sr-patient-btn.active .sr-patient-email { color: rgba(255,255,255,0.7); }
 
        .sr-report-count-badge {
          font-size: 0.65rem; font-weight: 800;
          padding: 3px 9px; border-radius: 100px;
          background: rgba(140,106,93,0.08); color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.12);
          flex-shrink: 0; white-space: nowrap;
        }
        .sr-patient-btn.active .sr-report-count-badge {
          background: rgba(255,255,255,0.2); color: white; border-color: transparent;
        }
 
        /* ── Right column ── */
        .sr-right { display: flex; flex-direction: column; gap: 16px; }
 
        /* ── Create form card ── */
        .sr-create-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.1);
          border-radius: 22px; overflow: hidden;
          box-shadow: 0 2px 14px rgba(140,106,93,0.06);
        }
 
        .sr-create-head {
          padding: 14px 20px;
          border-bottom: 1px solid rgba(140,106,93,0.07);
          display: flex; align-items: center; gap: 14px;
        }
 
        .sr-selected-avatar {
          width: 42px; height: 42px; border-radius: 12px;
          object-fit: cover; flex-shrink: 0;
          border: 1.5px solid rgba(140,106,93,0.15);
        }
 
        .sr-selected-label {
          font-size: 9px; font-weight: 700; letter-spacing: 0.18em;
          text-transform: uppercase; color: #D9B8AE; margin-bottom: 2px;
        }
 
        .sr-selected-name {
          font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700; color: #3A2A24;
        }
 
        .sr-create-body { padding: 16px 20px; display: flex; flex-direction: column; gap: 10px; }
 
        .sr-form-label {
          font-size: 12px; font-weight: 700; letter-spacing: 0.2em;
          text-transform: uppercase; color: #D9B8AE;
        }
 
        .sr-textarea {
          padding: 12px 14px; border-radius: 13px;
          border: 1.5px solid rgba(140,106,93,0.12);
          background: rgba(253,249,244,0.6);
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem; color: #3A2A24; resize: vertical;
          outline: none; direction: rtl; -webkit-appearance: none;
          transition: all 0.2s ease;
        }
        .sr-textarea:focus { border-color: rgba(123,74,45,0.45); background: white; box-shadow: 0 0 0 3px rgba(140,106,93,0.07); }
        .sr-textarea::placeholder { color: #D9B8AE; }
 
        .sr-save-btn {
          width: 100%; padding: 13px; border-radius: 13px;
          background: linear-gradient(135deg, #8C6A5D 0%, #3A2A24 100%);
          color: white; border: none; font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.9rem; font-weight: 700; cursor: pointer;
          box-shadow: 0 4px 14px rgba(140,106,93,0.22);
          transition: all 0.22s ease;
          display: flex; align-items: center; justify-content: center; gap: 7px;
          position: relative; overflow: hidden;
        }
        .sr-save-btn::after { content: ''; position: absolute; inset: 0; background: linear-gradient(135deg,rgba(255,255,255,0.1) 0%,transparent 60%); pointer-events: none; }
        .sr-save-btn:hover:not(:disabled) { box-shadow: 0 6px 20px rgba(140,106,93,0.32); transform: translateY(-1px); }
        .sr-save-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
 
        /* ── Spinner ── */
        .sr-spinner {
          width: 16px; height: 16px;
          border: 2px solid rgba(255,255,255,0.3); border-top-color: white;
          border-radius: 50%; animation: sr-spin 0.7s linear infinite; flex-shrink: 0;
        }
        @keyframes sr-spin { to { transform: rotate(360deg); } }
 
        /* ── Reports list card ── */
        .sr-list-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.09);
          border-radius: 22px; overflow: hidden;
          box-shadow: 0 2px 14px rgba(140,106,93,0.05);
        }
 
        .sr-list-head {
          padding: 14px 20px;
          border-bottom: 1px solid rgba(140,106,93,0.07);
          display: flex; align-items: center; justify-content: space-between;
        }
 
        .sr-list-title {
          font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700; color: #3A2A24;
          display: flex; align-items: center; gap: 7px;
        }
 
        .sr-list-count {
          font-size: 0.72rem; font-weight: 700;
          padding: 3px 10px; border-radius: 100px;
          background: rgba(140,106,93,0.08); color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.12);
        }
 
        /* ── Report row ── */
        .sr-report-row {
          width: 100%; text-align: right;
          padding: 14px 20px;
          border: 1px solid rgba(140,106,93,0.06);
          cursor: pointer; background: none;
          font-family: 'Noto Naskh Arabic', serif;
          display: flex; align-items: flex-start; gap: 14px;
          transition: background 0.18s ease;
          gap: 14px;
          -webkit-tap-highlight-color: transparent;
        }
        .sr-report-row:first-child { border-top: none; }
        .sr-report-row:hover { background: rgba(253,249,244,0.8); }
 
        .sr-report-date-block {
          flex-shrink: 0; width: 62px; text-align: center;
          background: rgba(140,106,93,0.07);
          border: 1px solid rgba(140,106,93,0.1);
          border-radius: 12px; padding: 7px 5px;
        }
 
        .sr-report-date-day {
          font-family: 'Amiri', serif;
          font-size: 1.2rem; font-weight: 700; color: #8C6A5D; line-height: 1;
        }
 
        .sr-report-date-month { font-size: 0.62rem; font-weight: 700; color: #D9B8AE; }
 
        .sr-report-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
 
        .sr-report-summary-preview {
          font-size: 0.85rem; color: #3A2A24; line-height: 1.5;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
          font-weight: 500;
        }
 
        .sr-report-rec-preview {
          font-size: 0.72rem; color: #D9B8AE;
          display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden;
        }
        .sr-report-rec-preview strong { font-weight: 700; color: #8C6A5D; }
 
        .sr-report-open-arrow {
          flex-shrink: 0; width: 28px; height: 28px; border-radius: 8px;
          background: rgba(140,106,93,0.07); border: 1px solid rgba(140,106,93,0.12);
          display: flex; align-items: center; justify-content: center;
          color: #8C6A5D; font-size: 0.85rem; margin-top: 4px;
          transition: background 0.18s ease;
        }
        .sr-report-row:hover .sr-report-open-arrow { background: rgba(140,106,93,0.13); }
 
        /* ── Skeleton ── */
        .sr-skel {
          position: relative;
          overflow: hidden;
          border-radius: 12px;

          background:
            linear-gradient(
              90deg,
              rgba(255,255,255,0.75) 0%,
              rgba(217,184,174,0.12) 35%,
              rgba(140,106,93,0.08) 50%,
              rgba(217,184,174,0.12) 65%,
              rgba(255,255,255,0.75) 100%
            );

          background-size: 250% 100%;
          animation: sr-shimmer 1.8s ease-in-out infinite;
          backdrop-filter: blur(8px);

          border: 1px solid rgba(140,106,93,0.06);
        }
        @keyframes sr-shimmer { to { background-position: -200% 0; } }
 
        /* ── Empty state ── */
        .sr-empty {
          padding: clamp(40px,8vw,60px) 24px; text-align: center;
          display: flex; flex-direction: column; align-items: center; gap: 10px;
        }
        .sr-empty-icon  { font-size: 2.6rem; opacity: 0.25; }
        .sr-empty-title { font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700; color: #3A2A24; opacity: 0.38; }
        .sr-empty-sub   { font-size: 0.8rem; color: #D9B8AE; opacity: 0.6; }
 
        /* ═══════════════════ DRAWER ═══════════════════ */
        .sr-backdrop {
          position: fixed; inset: 0;
          background: rgba(20,8,4,0.52); z-index: 50; backdrop-filter: blur(4px);
        }
 
        .sr-drawer {
          position: fixed; top: 0; left: 0; bottom: 0;
          width: min(540px, 100vw);
          background: #FFF7F2; z-index: 51;
          overflow-y: auto; display: flex; flex-direction: column;
          box-shadow: 4px 0 32px rgba(140,106,93,0.14); direction: rtl;
        }
 
        @media (max-width: 600px) {
          .sr-drawer {
            top: auto; left: 0; right: 0; bottom: 0;
            width: 100%; height: 88dvh; border-radius: 22px 22px 0 0;
          }
        }
 
        .sr-drag-handle {
          width: 40px; height: 4px; border-radius: 100px;
          background: rgba(140,106,93,0.18); margin: 10px auto 0; display: none;
        }
        @media (max-width: 600px) { .sr-drag-handle { display: block; } }
 
        .sr-drawer-header {
          padding: 16px 20px 14px; position: sticky; top: 0;
          background: #FFF7F2; z-index: 1;
          border-bottom: 1px solid rgba(140,106,93,0.08);
          display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
        }
 
        .sr-drawer-date-label {
          font-size: 9px; font-weight: 700; letter-spacing: 0.18em;
          text-transform: uppercase; color: #D9B8AE;
        }
 
        .sr-drawer-date {
          font-family: 'Amiri', serif; font-size: 1.05rem; font-weight: 700; color: #3A2A24; margin-top: 2px;
        }
 
        .sr-drawer-close {
          width: 34px; height: 34px; border-radius: 10px;
          background: rgba(140,106,93,0.07); border: 1px solid rgba(140,106,93,0.12);
          display: flex; align-items: center; justify-content: center;
          font-size: 0.85rem; color: #8C6A5D; cursor: pointer;
          transition: all 0.18s ease; flex-shrink: 0;
        }
        .sr-drawer-close:hover { background: rgba(140,106,93,0.13); }
 
        .sr-drawer-actions {
          padding: 12px 20px;
          border-bottom: 1px solid rgba(140,106,93,0.07);
          display: flex; gap: 8px;
        }
 
        .sr-edit-btn {
          padding: 8px 16px; border-radius: 11px;
          background: rgba(140,106,93,0.07); border: 1px solid rgba(140,106,93,0.14);
          color: #8C6A5D; font-size: 0.8rem; font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif; cursor: pointer; transition: all 0.18s ease;
        }
        .sr-edit-btn:hover { background: rgba(140,106,93,0.13); }
 
        .sr-delete-btn {
          padding: 8px 16px; border-radius: 11px;
          background: rgba(239,68,68,0.06); border: 1px solid rgba(239,68,68,0.15);
          color: #ef4444; font-size: 0.8rem; font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif; cursor: pointer; transition: all 0.18s ease;
        }
        .sr-delete-btn:hover { background: rgba(239,68,68,0.1); }
 
        .sr-drawer-body { padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; }
 
        .sr-detail-block {
          background: rgba(255,255,255,0.88);
          border: 1px solid rgba(140,106,93,0.1);
          border-radius: 16px; padding: 14px 16px;
        }
 
        .sr-detail-block-title {
          font-family: 'Amiri', serif; font-size: 0.9rem; font-weight: 700; color: #3A2A24;
          display: flex; align-items: center; gap: 6px; margin-bottom: 8px;
        }
 
        .sr-detail-text { font-size: 0.88rem; color: #8C6A5D; line-height: 1.75; white-space: pre-wrap; }
 
        .sr-save-edit-btn {
          width: 100%; padding: 12px; border-radius: 13px;
          background: linear-gradient(135deg, #8C6A5D, #3A2A24);
          color: white; border: none; font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem; font-weight: 700; cursor: pointer;
          box-shadow: 0 3px 12px rgba(140,106,93,0.2);
          transition: all 0.2s ease;
          display: flex; align-items: center; justify-content: center; gap: 6px;
        }
        .sr-save-edit-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .sr-save-edit-btn:hover:not(:disabled) { box-shadow: 0 5px 18px rgba(140,106,93,0.3); transform: translateY(-1px); }
        .sr-loading-card {
          background: rgba(255,255,255,0.72) !important;
          border: 1.5px solid rgba(140,106,93,0.08) !important;
        }

        @media (max-width: 859px) {
          .sr-patients-list {
            width: 100%;
            max-width: 100%;
            overflow-x: auto;
          }

          .sr-patient-btn {
            min-width: 180px;
            max-width: 220px;
          }

          .sr-loading-card {
            min-width: 180px !important;
            max-width: 220px !important;
          }
        }
      
      `}</style>
      <div className="sr-root">

        {/* ── Header ── */}
        <div className="sr-header">
          <div className="sr-header-cover" />
          <div className="sr-header-body">
            <div className="sr-page-eyebrow">لوحة المختصة</div>
            <h1 className="sr-page-title">التقارير</h1>
            <p className="sr-page-sub">اختاري مريضة، شاهدي التقارير، وافتحي تقرير محدد للتعديل/الحذف.</p>
          </div>
        </div>

        {/* Error */}
        <AnimatePresence>
          {err && (
            <motion.div className="sr-error" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span>⚠️</span> {err}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Main grid ── */}
        <div className="sr-grid">

          {/* Patients sidebar */}
          <div className="sr-patients-panel">
            <div className="sr-panel-header">
              <span className="sr-panel-title">المريضات</span>
              {!patientsLoading && <span className="sr-panel-count">{patients.length}</span>}
            </div>

            <div className="sr-patients-list">
              {patientsLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} style={{ pointerEvents: "none",opacity: 0.85, alignItems: "center", padding: "10px 14px", background: "rgba(255,255,255,0.88)", borderRadius: 16, border: "1.5px solid rgba(13,148,136,0.08)", minWidth: 200 }}>
                    <div className="sr-skel" style={{ width: 44, height: 44, borderRadius: 13, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7 }}>
                      <div className="sr-skel" style={{ width: "60%", height: 14 }} />
                      <div className="sr-skel" style={{ width: "80%", height: 10 }} />
                    </div>
                  </div>
                ))
              ) : patients.length === 0 ? (
                <div className="sr-empty" style={{ padding: 24 }}>
                  <div className="sr-empty-icon">👩</div>
                  <div className="sr-empty-title">لا يوجد مريضات مرتبطات بكِ بعد</div>
                </div>
              ) : (
                patients.map(p => {
                  const isActive = p.patient_id === selectedPatientId;
                  return (
                    <motion.button
                      key={p.patient_id}
                      className={`sr-patient-btn${isActive ? " active" : ""}`}
                      onClick={() => setSelectedPatientId(p.patient_id)}
                      whileTap={{ scale: 0.96 }}
                    >
                      <img
                        src={p.profile_image ?? `https://picsum.photos/seed/${p.patient_id}/120`}
                        className="sr-patient-avatar" alt=""
                      />
                      <div className="sr-patient-info">
                        <div className="sr-patient-name">{p.name}</div>
                        <div className="sr-patient-email">{p.email}</div>
                      </div>
                      <span className="sr-report-count-badge">{p.reports_count ?? "—"}</span>
                    </motion.button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right column */}
          <div className="sr-right">

            {/* Create report */}
            <div className="sr-create-card">
              <div className="sr-create-head">
                {selectedPatient ? (
                  <>
                    <img src={selectedPatient.profile_image ?? `https://picsum.photos/seed/${selectedPatient.patient_id}/120`} className="sr-selected-avatar" alt="" />
                    <div>
                      <div className="sr-selected-label">المريضة المختارة</div>
                      <div className="sr-selected-name">{selectedPatient.name}</div>
                    </div>
                  </>
                ) : (
                  <div className="sr-selected-name" style={{ opacity: 0.4 }}>اختاري مريضة أولاً</div>
                )}
              </div>
              <div className="sr-create-body">
                <div className="sr-form-label">تقرير جلسة جديدة</div>
                <textarea
                  className="sr-textarea" style={{ minHeight: 96 }}
                  value={summary} onChange={e => setSummary(e.target.value)}
                  placeholder="ملخص الجلسة..."
                />
                <textarea
                  className="sr-textarea" style={{ minHeight: 72 }}
                  value={recs} onChange={e => setRecs(e.target.value)}
                  placeholder="التوصيات (اختياري)..."
                />
                <button
                  className="sr-save-btn"
                  onClick={createReport}
                  disabled={!selectedPatientId || saving || !summary.trim()}
                >
                  {saving
                    ? <><span className="sr-spinner" /><span>جاري الحفظ...</span></>
                    : <><span>💾</span><span>حفظ تقرير جديد</span></>
                  }
                </button>
              </div>
            </div>

            {/* Reports list */}
            <div className="sr-list-card">
              <div className="sr-list-head">
                <div className="sr-list-title"><span>📋</span> التقارير السابقة</div>
                {!reportsLoading && <span className="sr-list-count">{reports.length}</span>}
              </div>

              {reportsLoading ? (
                <div  className="sr-report-row sr-loading-card" style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 , }}>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <div className="sr-skel" style={{ width: 62, height: 56, borderRadius: 12, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7 }}>
                        <div className="sr-skel" style={{ width: "75%", height: 13 }} />
                        <div className="sr-skel" style={{ width: "55%", height: 11 }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : reports.length === 0 ? (
                <div className="sr-empty">
                  <div className="sr-empty-icon">📄</div>
                  <div className="sr-empty-title">لا يوجد تقارير لهذه المريضة بعد</div>
                  <p className="sr-empty-sub">أنشئي أول تقرير باستخدام النموذج أعلاه</p>
                </div>
              ) : (
                reports.map((r, idx) => (
                  <motion.button
                    key={r.id}
                    className="sr-report-row"
                    onClick={() => openReport(r)}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04, duration: 0.35 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="sr-report-date-block">
                      <div className="sr-report-date-day">{new Date(r.report_date).getDate()}</div>
                      <div className="sr-report-date-month">
                        {new Date(r.report_date).toLocaleDateString("ar-SA", { month: "short" })}
                      </div>
                    </div>
                    <div className="sr-report-info">
                      <div className="sr-report-summary-preview">{r.summary}</div>
                      {r.recommendations && (
                        <div className="sr-report-rec-preview">
                          <strong>توصيات: </strong>{r.recommendations}
                        </div>
                      )}
                    </div>
                    <div className="sr-report-open-arrow">←</div>
                  </motion.button>
                ))
              )}
            </div>

          </div>
        </div>

        {/* ═══════════ REPORT DETAILS DRAWER ═══════════ */}
        <AnimatePresence>
          {open && active && (
            <>
              <motion.div className="sr-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
              <motion.div
                className="sr-drawer"
                initial={{ x: -560 }} animate={{ x: 0 }} exit={{ x: -560 }}
                transition={{ type: "spring", stiffness: 280, damping: 30 }}
                onClick={e => e.stopPropagation()}
              >
                <div className="sr-drag-handle" />

                {/* Header */}
                <div className="sr-drawer-header">
                  <div>
                    <div className="sr-drawer-date-label">تاريخ التقرير</div>
                    <div className="sr-drawer-date">{fmtDateAr(active.report_date)}</div>
                  </div>
                  <button className="sr-drawer-close" onClick={() => setOpen(false)}>✕</button>
                </div>

                {/* Actions */}
                <div className="sr-drawer-actions">
                  <button className="sr-edit-btn" onClick={() => setEditMode(v => !v)}>
                    {editMode ? "إلغاء التعديل" : "✏️ تعديل"}
                  </button>
                  <button className="sr-delete-btn" onClick={() => deleteReport(active.id)}>
                    🗑 حذف
                  </button>
                </div>

                {/* Body */}
                <div className="sr-drawer-body">
                  {!editMode ? (
                    <>
                      <div className="sr-detail-block">
                        <div className="sr-detail-block-title"><span>📝</span> الملخص</div>
                        <div className="sr-detail-text">{active.summary}</div>
                      </div>
                      <div className="sr-detail-block">
                        <div className="sr-detail-block-title"><span>💡</span> التوصيات</div>
                        <div className="sr-detail-text">{active.recommendations || "—"}</div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="sr-form-label">تعديل الملخص</div>
                      <textarea
                        className="sr-textarea" style={{ minHeight: 110 }}
                        value={editSummary} onChange={e => setEditSummary(e.target.value)}
                        placeholder="الملخص..."
                      />
                      <div className="sr-form-label">تعديل التوصيات</div>
                      <textarea
                        className="sr-textarea" style={{ minHeight: 80 }}
                        value={editRecs} onChange={e => setEditRecs(e.target.value)}
                        placeholder="التوصيات (اختياري)..."
                      />
                      <button
                        className="sr-save-edit-btn"
                        onClick={saveEdit}
                        disabled={!editSummary.trim() || savingEdit}
                      >
                        {savingEdit
                          ? <><span className="sr-spinner" /><span>جاري الحفظ...</span></>
                          : <><span>💾</span><span>حفظ التعديل</span></>
                        }
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>
    </>
  );
};

export default SpecialistReportsTabPage;