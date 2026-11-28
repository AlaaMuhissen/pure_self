/**
 * api.ts — src/lib
 *
 * The app's HTTP helpers. Every feature imports from here.
 *
 *   apiFetch(path, init?)                   public or custom-header requests
 *   apiFetchWithToken(path, token?, init?)  adds `Authorization: Bearer <token>`
 *
 * Both prepend API_BASE, send JSON by default (FormData bodies are left
 * alone so the browser sets the multipart boundary), and throw an Error
 * whose message is the API's `error` field when there is one.
 */

import { API_BASE } from '../constants';

async function request<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && init.body instanceof FormData;

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let message = text;
    try {
      const body = JSON.parse(text);
      message = body?.error ?? body?.message ?? text;
    } catch { /* not JSON */ }
    throw new Error(message || `Request failed: ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  return request<T>(path, init);
}

export function apiFetchWithToken<T>(
  path: string,
  token?: string | null,
  init?: RequestInit,
): Promise<T> {
  return request<T>(path, init, token);
}
