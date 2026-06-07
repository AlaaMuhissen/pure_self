/**
 * api.ts — features/user/shared
 *
 * Auth-required API fetcher for user-domain pages.
 * MyJourneyPage, PatientReportsPage, and any future user
 * pages import from here instead of defining their own copy.
 *
 * Unlike the public-domain apiFetch, the token is required here —
 * all user-domain endpoints are protected.
 */

import { API_BASE } from '../../../constants';

export async function apiFetch<T>(
  path: string,
  token: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...init?.headers,
    },
  });

  if (!res.ok) {
    // Try JSON error body first (richer message), fall back to raw text
    let msg = '';
    try {
      const body = await res.json();
      msg = body?.error ?? JSON.stringify(body);
    } catch {
      msg = await res.text().catch(() => '');
    }
    throw new Error(msg || `Request failed: ${res.status}`);
  }

  return res.json() as Promise<T>;
}