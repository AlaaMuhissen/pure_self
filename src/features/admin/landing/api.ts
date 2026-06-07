/**
 * api.ts — features/landing
 *
 * All HTTP calls for the admin landing page editor.
 * Handles the hero quote and the "Why Ana?" cards.
 *
 * Note: both resources are public for GET but need auth for mutations.
 * Auth token is passed in from the calling hook — this file never
 * calls getToken() directly, keeping it pure and testable.
 */

import { apiFetch } from '../../../lib/api';
import type { Quote, WhyCard } from '../../../types';

// ─────────────────────────────────────────
// Hero quote
// ─────────────────────────────────────────

/** Fetches the current hero quote shown on the landing page. */
export async function fetchQuote(): Promise<Quote> {
  const res = await apiFetch<{ quote: Quote }>('/landing/quote');
  return res.quote;
}

/**
 * Updates the hero quote text and author.
 * Requires auth token — only admins can write.
 */
export async function updateQuote(
  token: string,
  quoteText: string,
  author: string,
): Promise<Quote> {
  const res = await apiFetch<{ quote: Quote }>('/landing/quote', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ quote_text: quoteText, author }),
  });
  return res.quote;
}

// ─────────────────────────────────────────
// Why cards
// ─────────────────────────────────────────

/** Fetches all "Why Ana?" cards sorted by sort_order. */
export async function fetchWhyCards(): Promise<WhyCard[]> {
  const res = await apiFetch<{ items: WhyCard[] }>('/landing/why');
  return res.items ?? [];
}

/** Creates a new why card. Returns the created card from the server. */
export async function createWhyCard(
  token: string,
  data: { icon: string; title: string; description: string; sort_order: number },
): Promise<WhyCard> {
  const res = await apiFetch<{ item: WhyCard }>('/landing/why', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  return res.item;
}

/** Updates an existing why card by id. */
export async function updateWhyCard(
  token: string,
  id: string,
  data: { icon: string; title: string; description: string; sort_order: number },
): Promise<WhyCard> {
  const res = await apiFetch<{ item: WhyCard }>(`/landing/why/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  return res.item;
}

/** Deletes a why card by id. */
export async function deleteWhyCard(token: string, id: string): Promise<void> {
  await apiFetch(`/landing/why/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}