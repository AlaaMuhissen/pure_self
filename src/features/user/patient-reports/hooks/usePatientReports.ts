/**
 * usePatientReports.ts — features/user/patient-reports/hooks
 *
 * All logic for PatientReportsPage:
 *  - Parallel fetch of patient profile + reports list on mount
 *  - Client-side search/filter across specialist name + recommendations
 *  - Drawer state: open / close / lazy-load single report detail
 *
 * Returns everything the page needs — the component stays
 * pure composition.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type { PatientProfileRow, PatientReportRow } from '../../../../types';
import { apiFetch } from '../../shared/api';

export function usePatientReports() {
  const { getToken } = useAuth();

  // ── List state ──
  const [profile, setProfile] = useState<PatientProfileRow | null>(null);
  const [items,   setItems]   = useState<PatientReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err,     setErr]     = useState<string | null>(null);

  // ── Search ──
  const [query, setQuery] = useState('');

  // ── Drawer state ──
  const [drawerOpen,     setDrawerOpen]     = useState(false);
  const [details,        setDetails]        = useState<PatientReportRow | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // ── Initial load (profile + reports in parallel) ────────

  const loadAll = useCallback(async () => {
    const token = await getToken();
    if (!token) throw new Error('Missing auth token');

    const [p, r] = await Promise.all([
      apiFetch<{ ok: boolean; item:  PatientProfileRow  }>('/patient/profile',  token),
      apiFetch<{ ok: boolean; items: PatientReportRow[] }>('/patient/reports',  token),
    ]);

    setProfile(p.item   ?? null);
    setItems  (r.items  ?? []);
  }, [getToken]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true); setErr(null);
        await loadAll();
      } catch (e: unknown) {
        if (!mounted) return;
        setErr(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [loadAll]);

  // ── Search filter ────────────────────────────────────────

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(r => {
      const hay = `${r.specialist_name ?? ''} ${r.recommendations ?? ''} ${r.specialist_id ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, query]);

  // ── Derived counts ───────────────────────────────────────

  const recsCount = items.filter(r => r.recommendations).length;

  // ── Drawer: open + lazy-load single report ───────────────

  const openReport = async (id: string) => {
    setDrawerOpen(true);
    setDetails(null);
    setDetailsLoading(true);
    try {
      const token = await getToken();
      if (!token) throw new Error('Missing auth token');
      const data = await apiFetch<{ ok: boolean; item: PatientReportRow }>(
        `/patient/reports/${id}`, token,
      );
      setDetails(data.item ?? null);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Failed to load report');
      setDrawerOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDrawer = () => setDrawerOpen(false);

  return {
    // List
    profile, items, filtered, loading, err, recsCount,
    // Search
    query, setQuery,
    // Drawer
    drawerOpen, details, detailsLoading,
    openReport, closeDrawer,
  };
}