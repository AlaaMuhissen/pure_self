/**
 * api.ts — features/admin
 *
 * All HTTP calls for the admin feature.
 * No component or hook calls fetch directly.
 */

import type { AdminContentFull, AdminContentRow } from '../../../types';
import { API_BASE } from '../../../constants';

// ─── Base fetcher (JSON) ──────────────────────────────────────────────────────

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
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ─── Content library ──────────────────────────────────────────────────────────

export async function fetchContentLibrary(token: string): Promise<AdminContentRow[]> {
  const data = await apiFetch<{ ok: boolean; items: AdminContentRow[] }>(
    '/admin/content', token,
  );
  return data.items ?? [];
}

export async function fetchContentItem(token: string, id: string): Promise<AdminContentFull> {
  const data = await apiFetch<{ ok: boolean; item: AdminContentFull }>(
    `/admin/content/${id}`, token,
  );
  return data.item;
}

export async function deleteContentItem(token: string, id: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/admin/content/${id}`, token, { method: 'DELETE' });
}

/**
 * patchContentItem — plain JSON, no files.
 * Only used when neither image nor PDF has changed.
 */
export async function patchContentItem(
  token: string,
  id: string,
  payload: object,
): Promise<void> {
  await apiFetch(`/admin/content/${id}`, token, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

/**
 * patchContentItemWithFiles — FormData PATCH.
 *
 * Used when editing and the user has selected a new image and/or a new PDF.
 * Sends the payload as a JSON string under the "item" key so the backend's
 * parseBody() helper can reconstruct it alongside the file fields.
 *
 * Both imageFile and pdfFile are optional — pass whichever files are new.
 * Files that are null/undefined are simply not appended to the FormData.
 */
export async function patchContentItemWithFiles(
  token: string,
  id: string,
  payload: object,
  files: { imageFile?: File | null; pdfFile?: File | null },
): Promise<void> {
  const form = new FormData();
  form.append('item', JSON.stringify(payload));
  if (files.imageFile) form.append('image', files.imageFile);
  if (files.pdfFile)   form.append('pdf',   files.pdfFile);

  const res = await fetch(`${API_BASE}/admin/content/${id}`, {
    method: 'PATCH',
    // ← No Content-Type header — browser sets multipart/form-data + boundary automatically
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed: ${res.status}`);
  }
}

/**
 * createContentItem — always FormData.
 *
 * Image and PDF are both optional — only appended when provided.
 */
export async function createContentItem(
  token: string,
  item: object,
  details: object,
  pdfFile?: File | null,
  imageFile?: File | null,
): Promise<void> {
  const form = new FormData();
  form.append('item',    JSON.stringify(item));
  form.append('details', JSON.stringify(details));
  if (pdfFile)   form.append('pdf',   pdfFile);
  if (imageFile) form.append('image', imageFile);

  const res = await fetch(`${API_BASE}/admin/content`, {
    method:  'POST',
    headers: { Authorization: `Bearer ${token}` },
    body:    form,
  });

  if (!res.ok) throw new Error(await res.text());
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export async function fetchSubscribersCount(token: string): Promise<number> {
  const res = await fetch(`${API_BASE}/me/stats/subscribers`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to fetch subscribers');
  return (await res.json()).total;
}

export async function fetchTodaySessionsCount(token: string): Promise<number> {
  const res = await fetch(`${API_BASE}/me/stats/today-sessions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to fetch today sessions');
  return (await res.json()).total;
}