import { API_BASE } from "../../constants";
/**
 * contentApi.ts — features/content
 *
 * Public content list used by SessionProvider. Content writes go through
 * the admin API (features/admin/dashboard/api.ts).
 */

import type { ContentItem, ContentListParams, ContentType } from "../../types";

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.error || `Request failed (${res.status})`);
  }

  return (await res.json()) as T;
}

/** GET /content */
export async function getContentList(options?: {
  type?: ContentType;
  freeOnly?: boolean;
  q?: string;
  limit?: number;
  offset?: number;
}) {
  const params = new URLSearchParams();

  if (options?.type) params.set("type", options.type);
  if (options?.freeOnly) params.set("freeOnly", "true");
  if (options?.q) params.set("q", options.q);
  if (options?.limit !== undefined) params.set("limit", String(options.limit));
  if (options?.offset !== undefined) params.set("offset", String(options.offset));

  const qs = params.toString();
  return api<{ data: ContentItem[]; limit: number; offset: number }>(`/content${qs ? `?${qs}` : ""}`);
}

export async function fetchPublishedContent(params?: ContentListParams) {
  const res = await getContentList(params);

  return res.data.map((x: ContentItem): ContentItem => ({
    ...x,
    price:
      x.price === null || x.price === undefined
        ? null
        : typeof x.price === "number"
        ? x.price
        : Number(x.price),
  }));
}