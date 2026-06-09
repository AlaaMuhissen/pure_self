/**
 * api.ts — src/lib
 *
 * Base HTTP fetchers used across the entire application.
 *
 * Two variants are exported:
 *   apiFetch          — unauthenticated requests (public endpoints)
 *   apiFetchWithToken — authenticated requests (requires a Bearer token)
 *
 * Both functions:
 *   - Prepend API_BASE to every path so callers never hard-code the base URL
 *   - Set Content-Type: application/json by default
 *   - Throw a meaningful error on non-2xx responses (using the response body
 *     as the error message when available)
 *   - Are generic so the return type is inferred at the call site
 *
 * Usage:
 *   // Public endpoint
 *   const data = await apiFetch<{ items: ContentItem[] }>('/content');
 *
 *   // Authenticated endpoint
 *   const token = await getToken();
 *   const data  = await apiFetchWithToken<{ ok: boolean }>('/me', token, {
 *     method: 'PATCH',
 *     body: JSON.stringify(payload),
 *   });
 */

import { API_BASE } from '../constants';

/**
 * Base fetcher for public (unauthenticated) endpoints.
 *
 * Use this for requests that do not require a logged-in user —
 * e.g. fetching the public content library or landing page data.
 *
 * For protected endpoints use `apiFetchWithToken` instead.
 *
 * @param path - API path relative to API_BASE (e.g. '/content')
 * @param init - Optional fetch options (method, body, headers, etc.)
 * @returns    Parsed JSON response cast to T
 *
 * @throws {Error} If the response status is not 2xx.
 *                 The error message is the response body text when available,
 *                 otherwise "Request failed: <status>".
 */
export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed: ${res.status}`);
  }

  return res.json() as Promise<T>;
}

/**
 * Authenticated fetcher for protected endpoints.
 *
 * Identical to `apiFetch` but injects an Authorization header with
 * the provided Bearer token. Use this for any endpoint that requires
 * a logged-in user.
 *
 * Token is obtained from Clerk:
 *   const token = await getToken();   // from useAuth()
 *   if (!token) throw new Error('Missing auth token');
 *
 * @param path  - API path relative to API_BASE (e.g. '/me')
 * @param token - Bearer token from Clerk's getToken()
 * @param init  - Optional fetch options (method, body, headers, etc.)
 * @returns     Parsed JSON response cast to T
 *
 * @throws {Error} If the response status is not 2xx.
 *                 The error message is the response body text when available,
 *                 otherwise "Request failed: <status>".
 */
export async function apiFetchWithToken<T>(
  path: string,
  token: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization:  `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(msg || `Request failed: ${res.status}`);
  }

  return res.json() as Promise<T>;
}