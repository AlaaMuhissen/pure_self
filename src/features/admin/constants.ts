/**
 * constants.ts — features/admin
 *
 * Three things live here:
 *  1. Static display metadata (labels, icons, colors) per content type
 *  2. Default values for the add/edit form
 *  3. Pure functions that build API payloads from form state
 *
 * Keeping payload logic here (not inside hooks or components)
 * makes it easy to unit-test without mounting anything.
 */

import type { AdminPayload, ContentType } from '../../types';
import { DEFAULT_CURRENCY, normalizeCurrency } from '../../lib/currency';

// ─────────────────────────────────────────
// Display metadata
//
// Used by ContentTable and badges to render
// the correct label, icon, and color per type.
// ─────────────────────────────────────────

export const TYPE_META: Record<string, { label: string; icon: string; color: string }> = {
  video:   { label: 'فيديو',      icon: '🎬', color: '#6366f1' },
  book:    { label: 'كتاب',       icon: '📖', color: '#711e26' },
  article: { label: 'مقال',       icon: '📝', color: '#d97706' },
  session: { label: 'جلسة خاصة', icon: '🧘‍♀️', color: '#4f151b' },
};

// ─────────────────────────────────────────
// Form defaults
//
// The form resets to these values after every
// successful submit or when the modal is closed.
// ─────────────────────────────────────────

export const DEFAULT_FORM_VALUES: AdminPayload = {
  type:         'video',
  currency:     DEFAULT_CURRENCY,
  is_free:      false,
  is_published: true,
  price:        0,
  preview_body: '',
  content_body: '',
};

// ─────────────────────────────────────────
// Fallback image
//
// Shown in the table when a content item
// has no image_url set.
// ─────────────────────────────────────────

export const FALLBACK_IMAGE = (id: string) =>
  `https://picsum.photos/seed/${id}/800/450`;

// ─────────────────────────────────────────
// buildTypeChangePayload
//
// Called when the user switches content type in the form.
// Keeps shared fields (title, price, etc.) intact but
// clears type-specific fields that no longer apply —
// so a video_url doesn't accidentally get sent with a book.
// ─────────────────────────────────────────

export function buildTypeChangePayload(
  type: ContentType,
  prev: AdminPayload,
): AdminPayload {
  return {
    type,
    // Shared fields — always preserved
    title:           prev.title,
    description:     prev.description,
    image_url:       prev.image_url,
    is_free:         prev.is_free      ?? false,
    is_published:    prev.is_published ?? true,
    price:           prev.price,
    currency:        prev.currency,
    preview_body:    prev.preview_body,
    content_body:    prev.content_body,
    // Type-specific fields — only kept when type matches
    video_url:       type === 'video'   ? prev.video_url        : undefined,
    video_seconds:   type === 'video'   ? prev.video_seconds    : undefined,
    provider:        type === 'video'   ? prev.provider         : undefined,
    source_url:      type === 'article' ? prev.source_url       : undefined,
    reading_minutes: type === 'article' ? prev.reading_minutes  : undefined,
    author:          type === 'article' ? prev.author           : undefined,
    therapist_id:    type === 'session' ? prev.therapist_id     : undefined,
    session_minutes: type === 'session' ? (prev.session_minutes ?? 60)     : undefined,
    meeting_type:    type === 'session' ? (prev.meeting_type    ?? 'zoom') : undefined,
  };
}

// ─────────────────────────────────────────
// buildSubmitPayload
//
// Transforms raw form state into the two objects
// the API expects: `payload` (main fields) and
// `details` (type-specific fields stored in a
// separate table on the backend).
//
// Returns { payload, details } — used by useContentForm
// before calling createContentItem or patchContentItem.
// ─────────────────────────────────────────

export function buildSubmitPayload(item: AdminPayload) {
  // Core fields sent for every content type
  const payload: AdminPayload = {
    type:         item.type,
    title:        item.title,
    description:  item.description,
    image_url:    item.image_url    || null,
    is_free:      !!item.is_free,
    // Force price to 0 when free — don't trust the input field value
    price:        item.is_free ? 0 : item.price != null ? Number(item.price) : null,
    currency:     normalizeCurrency(item.currency),
    preview_body: item.preview_body ?? null,
    content_body: item.content_body ?? null,
    is_published: item.is_published ?? true,
  };

  // Details go to a separate backend table
  const details = {
    source_url:      item.source_url      ?? null,
    reading_minutes: item.reading_minutes  ?? null,
    author:          item.author           ?? null,
    pages:           item.pages            ?? null,
    isbn:            item.isbn             ?? null,
  };

  // Attach type-specific fields to the correct object
  if (item.type === 'video') {
    if (item.video_url?.trim())     payload.video_url     = item.video_url.trim();
    if (item.video_seconds != null) payload.video_seconds = item.video_seconds;
    if (item.provider      != null) payload.provider      = item.provider;
  }
  if (item.type === 'article') {
    details.source_url      = item.source_url?.trim() || null;
    details.reading_minutes = item.reading_minutes     ?? null;
    details.author          = item.author?.trim()       || null;
  }
  if (item.type === 'book') {
    details.pages = item.pages ?? null;
    details.isbn  = item.isbn?.trim() || null;
  }
  if (item.type === 'session') {
    payload.therapist_id    = item.therapist_id?.trim() || null;
    payload.session_minutes = item.session_minutes;
    payload.meeting_type    = item.meeting_type;
  }

  return { payload, details };
}

export const TYPE_LABEL: Record<string, string> = {
  video: 'فيديو', book: 'كتاب', article: 'مقال', session: 'جلسة',
};
