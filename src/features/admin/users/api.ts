/**
 * api.ts — features/users
 *
 * All HTTP calls for the admin users page.
 * Covers: user search, subscription toggle, and per-user content access.
 */

import { apiFetchWithToken } from '../../../lib/api';
import type { ContentRow, UserAccessRow, UserRow } from '../../../types';

// ─────────────────────────────────────────
// Users
// ─────────────────────────────────────────

/**
 * Searches users by name, username, or email.
 * Returns an empty array if the query is blank.
 */
export async function searchUsers(token: string, query: string): Promise<UserRow[]> {
  const data = await apiFetchWithToken<{ success: boolean; data: UserRow[] }>(
    `/admin/users/search?q=${encodeURIComponent(query)}`,
    token,
  );
  return data.data ?? [];
}

/**
 * Toggles subscription_active for a user.
 * Returns the updated user row.
 */
export async function setUserSubscription(
  token: string,
  userId: string,
  active: boolean,
): Promise<UserRow> {
  const data = await apiFetchWithToken<{ success: boolean; data: UserRow }>(
    `/admin/users/${userId}/subscription`,
    token,
    { method: 'PATCH', body: JSON.stringify({ subscription_active: active }) },
  );
  return data.data;
}

// ─────────────────────────────────────────
// Content library (for access panel)
// ─────────────────────────────────────────

/**
 * Fetches all published content items.
 * Used to populate the per-user content access panel.
 * Loaded lazily — only when the access panel is first opened.
 */
export async function fetchAllContent(token: string): Promise<ContentRow[]> {
  const data = await apiFetchWithToken<{ success?: boolean; data: ContentRow[] }>(
    '/content?published=true&limit=100',
    token,
  );
  return data.data ?? [];
}

// ─────────────────────────────────────────
// Per-user content access
// ─────────────────────────────────────────

/** Returns the list of content ids this user has explicit access to. */
export async function fetchUserAccess(token: string, userId: string): Promise<Set<string>> {
  const data = await apiFetchWithToken<{ success: boolean; data: UserAccessRow[] }>(
    `/admin/users/${userId}/content-access`,
    token,
  );
  return new Set((data.data ?? []).map(x => x.content_id));
}

/** Grants a user access to a specific content item. */
export async function grantContentAccess(
  token: string,
  userId: string,
  contentId: string,
): Promise<void> {
  await apiFetchWithToken<{ success: boolean }>(
    `/admin/users/${userId}/content/${contentId}/access`,
    token,
    { method: 'POST' },
  );
}

/** Revokes a user's access to a specific content item. */
export async function revokeContentAccess(
  token: string,
  userId: string,
  contentId: string,
): Promise<void> {
  await apiFetchWithToken<{ success: boolean }>(
    `/admin/users/${userId}/content/${contentId}/access`,
    token,
    { method: 'DELETE' },
  );
}

