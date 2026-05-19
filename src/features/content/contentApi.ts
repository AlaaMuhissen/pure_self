import type { ArticleDetails, BookDetails, ContentItem, ContentListParams, ContentType, ContentWithDetails, SessionDetails, VideoDetails } from "../../types";



const API_BASE = (import.meta).env?.VITE_API_BASE_URL ?? "http://localhost:8080";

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
  published?: boolean; // default true if you want
  freeOnly?: boolean;
  q?: string;
  limit?: number;
  offset?: number;
}) {
  const params = new URLSearchParams();

  if (options?.type) params.set("type", options.type);
  if (options?.published !== undefined) params.set("published", String(options.published));
  if (options?.freeOnly) params.set("freeOnly", "true");
  if (options?.q) params.set("q", options.q);
  if (options?.limit !== undefined) params.set("limit", String(options.limit));
  if (options?.offset !== undefined) params.set("offset", String(options.offset));

  const qs = params.toString();
  return api<{ data: ContentItem[]; limit: number; offset: number }>(`/content${qs ? `?${qs}` : ""}`);
}

/** GET /content/:id */
export async function getContentById(id: string) {
  return api<ContentWithDetails>(`/content/${encodeURIComponent(id)}`);
}

/** POST /content */
export async function createContent(payload: {
  item: {
    type: ContentType;
    title: string;
    description?: string | null;
    image_url?: string | null;
    price?: number | null;
    currency?: string;
    is_free?: boolean;
    preview_body?: string | null;
    content_body?: string | null;
    is_published?: boolean;
  };
  details?: Partial<VideoDetails | BookDetails | ArticleDetails | SessionDetails>;
}) {
  return api<{ item: ContentItem }>(`/content`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** PATCH /content/:id */
export async function patchContent(
  id: string,
  payload: {
    item?: Partial<{
      // IMPORTANT: backend blocks changing type in patch
      title: string;
      description: string | null;
      image_url: string | null;
      price: number | null;
      currency: string;
      is_free: boolean;
      preview_body: string | null;
      content_body: string | null;
      is_published: boolean;
    }>;
    details?: Partial<VideoDetails | BookDetails | ArticleDetails | SessionDetails>;
  }
) {
  return api<ContentWithDetails>(`/content/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

/** PUT /content/:id */
export async function putContent(
  id: string,
  payload: {
    // For PUT you usually send full object (backend can enforce stricter rules)
    item: {
      title: string;
      description?: string | null;
      image_url?: string | null;
      price?: number | null;
      currency?: string;
      is_free?: boolean;
      preview_body?: string | null;
      content_body?: string | null;
      is_published?: boolean;
    };
    details?: Partial<VideoDetails | BookDetails | ArticleDetails | SessionDetails>;
  }
) {
  return api<ContentWithDetails>(`/content/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** DELETE /content/:id */
export async function deleteContent(id: string) {
  return api<{ ok: true; id: string }>(`/content/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}


export async function fetchPublishedContent(params?: ContentListParams) {
  const res = await getContentList({ published: true, ...params });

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