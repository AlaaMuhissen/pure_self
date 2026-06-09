/**
 * translateClerkError.ts — shared/utils
 *
 * Translates raw Clerk error messages to Arabic using CLERK_ERRORS map.
 *
 * Accepts two shapes:
 *   1. A Clerk error object  { errors: [{ message: string }] }
 *      → used in catch blocks:  translateClerkError(err, 'fallback')
 *
 *   2. A plain string
 *      → used in AlertBanner as a safety net to translate any message
 *         that slipped through untranslated:  translateClerkError(message)
 *
 * Falls back to the original message if no translation exists,
 * or to `fallback` if there is no message at all.
 */

import { CLERK_ERRORS } from '../constants';

interface ClerkErrorObject {
  errors?: { code?: string; message?: string }[];
}

export function translateClerkError(
  err: unknown,
  fallback = 'حدث خطأ. حاولي مرة أخرى.',
): string {
  /* ── Shape 1: plain string (AlertBanner safety-net path) ── */
  if (typeof err === 'string') {
    return CLERK_ERRORS[err] ?? err;
  }

  /* ── Shape 2: Clerk error object (catch block path) ── */
  const raw = (err as ClerkErrorObject)?.errors?.[0]?.message ?? '';
  if (!raw) return fallback;
  return CLERK_ERRORS[raw] ?? raw;
}