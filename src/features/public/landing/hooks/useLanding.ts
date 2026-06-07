/**
 * useLanding.ts — features/public/landing/hooks
 *
 * Fetches the "Why Ana?" feature cards from the API.
 * The rest of the LandingPage is fully static (hero, bio, quote, footer).
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../../../../constants';
import type { FeatureItem } from '../../../../types';

export function useLanding() {
  const navigate = useNavigate();
  const [features, setFeatures] = useState<FeatureItem[]>([]);

  useEffect(() => {
    fetch(`${API_BASE}/landing/why`)
      .then(r => r.json())
      .then(d => setFeatures(d.items ?? []))
      .catch(e => console.error('Failed to fetch landing features', e));
  }, []);

  const onStart  = () => navigate('/auth');
  const onBrowse = () => navigate('/home');

  return { features, onStart, onBrowse };
}