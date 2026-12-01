/**
 * useLanding.ts — features/public/landing/hooks
 *
 * Everything the landing page shows that comes from the API, loaded in
 * parallel. Each part fails on its own: if one request fails, its section
 * shows its fallback and the rest of the page still works.
 *
 *   features     — "Why Ana?" cards (/landing/why)
 *   latest       — newest published library items (/content)
 *   specialists  — specialists taking bookings (/specialist)
 *   community    — community price and period (/community/landing)
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { apiFetch } from '../../../../lib/api';
import type { FeatureItem } from '../../../../types';

export interface LatestItem {
  id: string;
  type: 'video' | 'book' | 'article' | 'session';
  title: string;
  is_free: boolean;
  image_url: string | null;
}

export interface LandingSpecialist {
  user_id: string;
  name: string | null;
  profile_image: string | null;
}

export interface LandingCommunity {
  price: number;
  currency: string;
  period_days: number;
}

/** undefined = still loading, null = failed or unavailable */
export interface LandingData {
  features: FeatureItem[];
  latest: LatestItem[] | null | undefined;
  specialists: LandingSpecialist[] | null | undefined;
  community: LandingCommunity | null | undefined;
}

export function useLanding() {
  const navigate = useNavigate();
  const { isSignedIn } = useAuth();
  const [data, setData] = useState<LandingData>({
    features: [],
    latest: undefined,
    specialists: undefined,
    community: undefined,
  });

  useEffect(() => {
    let alive = true;
    const set = (patch: Partial<LandingData>) => alive && setData(d => ({ ...d, ...patch }));

    apiFetch<{ items?: FeatureItem[] }>('/landing/why')
      .then(r => set({ features: r.items ?? [] }))
      .catch(() => set({ features: [] }));

    apiFetch<{ data?: LatestItem[] }>('/content?limit=4')
      .then(r => set({ latest: r.data ?? [] }))
      .catch(() => set({ latest: null }));

    apiFetch<{ items?: LandingSpecialist[] }>('/specialist')
      .then(r => set({ specialists: r.items ?? [] }))
      .catch(() => set({ specialists: null }));

    apiFetch<{ data?: LandingCommunity }>('/community/landing')
      .then(r => set({ community: r.data ?? null }))
      .catch(() => set({ community: null }));

    return () => { alive = false; };
  }, []);

  // Signed-in visitors already have an account: send them into the app
  const onStart = () => navigate(isSignedIn ? '/home' : '/auth');
  const onBrowse = () => navigate('/home');

  return { ...data, isSignedIn: Boolean(isSignedIn), onStart, onBrowse, go: navigate };
}
