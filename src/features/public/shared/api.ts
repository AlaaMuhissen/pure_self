/**
 * api.ts — features/public/shared
 *
 * Lightweight API fetcher for the public-facing pages.
 * BookingPage and PrivateSectionPage each defined their own
 * identical copy of apiFetch — this replaces both.
 *
 * Note: This is separate from the lib/api apiFetch because public
 * pages sometimes call endpoints without auth tokens.
 * The token is optional here.
 */

import { API_BASE } from '../../../constants';

export async function apiFetch<T>(
  path: string,
  token?: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed: ${res.status}`);
  }

  return res.json() as Promise<T>;
}