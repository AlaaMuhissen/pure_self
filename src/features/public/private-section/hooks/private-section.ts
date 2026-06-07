/**
 * usePrivateSection.ts — features/public/private-section/hooks
 *
 * Fetches the specialists list and the "why choose us" trust items
 * for PrivateSectionPage. Both requests are independent — a failure
 * in one doesn't block the other.
 *
 * Returns:
 *   items, loading, err  — specialists list
 *   trustItems           — why-choose-us items for the trust section
 *   user                 — current appUser (for subscriber discount)
 *   onBook               — navigate to /booking/:specialistUserId
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { useSession } from '../../../../hooks/useSession';
import { API_BASE } from '../../../../constants';
import type { SpecialistRow, TrustItem } from '../../../../types';
import { apiFetch } from '../../shared/api';


export function usePrivateSection() {
  const navigate         = useNavigate();
  const { getToken }     = useAuth();
  const { appUser: user } = useSession();

  const [items,      setItems]      = useState<SpecialistRow[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [err,        setErr]        = useState<string | null>(null);
  const [trustItems, setTrustItems] = useState<TrustItem[]>([]);

  // ── Fetch trust items (no auth needed) ──────────────────
  useEffect(() => {
    fetch(`${API_BASE}/why-choose-us`)
      .then(r => r.json())
      .then(d => setTrustItems(d.items ?? []))
      .catch(e => console.error('Failed to fetch trust items', e));
  }, []);

  // ── Fetch specialists list ───────────────────────────────
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true); setErr(null);
        const token = await getToken();
        const data  = await apiFetch<{ ok: boolean; items: SpecialistRow[] }>(
          '/specialist', token ?? undefined,
        );
        if (!mounted) return;
        setItems(data.items ?? []);
      } catch (e: unknown) {
        if (!mounted) return;
        setErr((e as Error)?.message ?? 'Failed to load specialists');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [getToken]);

  const onBook = (specialistUserId: string) =>
    navigate(`/booking/${specialistUserId}`);

  return { items, loading, err, trustItems, user, onBook };
}