/**
 * api.ts — features/user/shared
 *
 * Shared API calls for the user domain.
 * All functions here require an authenticated token.
 *
 * Used by:
 *   useEditProfile  — updateMe (name, username, email, profile image)
 */

import { apiFetch } from '../../../../lib/api';
import type { AppUser, ApiResponse, UpdateMePayload } from '../../../../types';

/**
 * Updates the currently logged-in user's profile.
 *
 * Sends a PATCH to /me with the provided payload.
 * Only the fields included in the payload are updated —
 * omitted fields are left unchanged on the server.
 *
 * @param getToken - Clerk's getToken() function from useAuth()
 * @param payload  - Partial profile fields to update (name, username, email, profile_image)
 * @returns        The updated AppUser object from the server
 *
 * @throws If the auth token is missing
 * @throws If the server returns success: false or an empty data field
 *
 * @example
 * const updated = await updateMe(getToken, { name: 'لبنى' });
 */
export async function updateMe(
  getToken: () => Promise<string | null>,
  payload: UpdateMePayload,
): Promise<AppUser> {
  const token = await getToken();

  if (!token) {
    throw new Error('Missing auth token');
  }

  const res = await apiFetch<ApiResponse<AppUser>>('/me', {
    method: 'PATCH',
    headers: {
      Authorization:  `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.success || !res.data) {
    throw new Error(res.error || 'حدث خطأ. حاولي مرة أخرى.');
  }

  return res.data;
}