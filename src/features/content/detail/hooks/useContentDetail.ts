/**
 * useContentDetail.ts — features/content/detail/hooks
 *
 * Fetches and normalises a single content item and its details.
 * Computes all derived display values so the component
 * never needs to do conditional logic on raw API data.
 *
 * Returns:
 *   item            — normalised ContentItem (or null)
 *   details         — type-specific details (video/book/article/session)
 *   loading         — true while fetching
 *   error           — error message or empty string
 *   hasBackendAccess — true if API confirmed access (purchase/sub)
 *   canSeeFull      — true if user can read full content_body
 *   isFreeForAll    — true if content requires no payment
 *   showBuyButton   — true if we should show the WhatsApp buy button
 *   isSession       — true if content type is "session"
 *   priceNumber     — numeric price or null
 *   typeMeta        — label/icon/color for this content type
 *   metaChips       — array of label/value metadata chips
 *   primaryLink     — { label, href } for the main CTA link (video/book/article)
 *   sessionInfo     — { minutes, meeting } for session type
 *   sessionPriceLabel — formatted price string for sessions
 */

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import type {
  ContentDetailResponse,
  ContentDetails,
  ContentItem,
} from '../../../../types';
import { apiFetch } from '../../../../lib/api';
import { formatPrice, normalizeCurrency } from '../../../../lib/currency';

export const TYPE_META: Record<string, { label: string; icon: string; color: string }> = {
  video:   { label: 'فيديو',      icon: '🎬', color: '#9e2337' },
  book:    { label: 'كتاب',       icon: '📖', color: '#d6c2b1' },
  article: { label: 'مقال',       icon: '📝', color: '#9e2337' },
  session: { label: 'جلسة خاصة', icon: '🧘‍♀️', color: '#9e2337' },
};

/** Safely converts price to number, returning null if invalid. */
function toNumber(price: ContentItem['price']): number | null {
  if (price === null || price === undefined) return null;
  const n = typeof price === 'number' ? price : Number(price);
  return Number.isNaN(n) ? null : n;
}

interface Params {
  contentId:    string | undefined;
  isAdmin:      boolean;
  isSpecialist: boolean;
}

export function useContentDetail({ contentId, isAdmin, isSpecialist }: Params) {
  const { getToken } = useAuth();

  const [item,              setItem]              = useState<ContentItem | null>(null);
  const [details,           setDetails]           = useState<ContentDetails>(null);
  const [loading,           setLoading]           = useState(true);
  const [error,             setError]             = useState('');
  const [hasBackendAccess,  setHasBackendAccess]  = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!contentId) return;
      setLoading(true);
      setError('');
      try {
        const token = await getToken().catch(() => null);
        const res = await apiFetch<ContentDetailResponse>(`/content/${contentId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });

        if (!res?.item) throw new Error('Not found');

        const api = res.item;
        // Normalise to a consistent shape — API sometimes sends price as string
        const normalised: ContentItem = {
          id:           api.id,
          type:         api.type,
          title:        api.title,
          description:  api.description  ?? null,
          image_url:    api.image_url    ?? null,
          price:        toNumber(api.price),
          currency:     normalizeCurrency(api.currency),
          is_free:      api.is_free      ?? false,
          preview_body: api.preview_body ?? null,
          content_body: api.content_body ?? null,
          is_published: api.is_published ?? true,
          created_at:   api.created_at,
        };

        if (!cancelled) {
          setItem(normalised);
          setDetails(res.details ?? null);
          setHasBackendAccess(res.access === true);
        }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load content');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [contentId, getToken]);

  // ── Derived display values ──────────────────────────────────

  const priceNumber = useMemo(() => toNumber(item?.price ?? null), [item]);
  const isSession   = item?.type === 'session';

  // Sessions are always locked — no free access regardless of price
  const isFreeForAll = !!item && !isSession && (item.is_free === true || priceNumber === 0);

  const canSeeFull = isAdmin || isSpecialist || hasBackendAccess || (!isSession && isFreeForAll);

  // Show WhatsApp buy button when content is paid and user has no access
  const showBuyButton = !canSeeFull && !isFreeForAll && priceNumber != null && priceNumber > 0;

  const typeMeta = item ? (TYPE_META[item.type] ?? TYPE_META.video) : null;

  // Short metadata chips shown below the hero
  const metaChips = useMemo(() => {
    if (!item) return [];
    const chips: { label: string; value: string }[] = [];
    if (item.type === 'video' && details && 'video_url' in details) {
      if (details.provider)          chips.push({ label: 'المصدر', value: details.provider });
      if (details.video_seconds != null)
        chips.push({ label: 'المدة', value: `${Math.max(1, Math.round(details.video_seconds / 60))} دقيقة` });
    }
    if (item.type === 'article' && details && 'source_url' in details) {
      if (details.reading_minutes != null)
        chips.push({ label: 'وقت القراءة', value: `${details.reading_minutes} دقيقة` });
    }
    if (!isSession) chips.push({ label: 'الحالة', value: item.is_published ? 'منشور' : 'غير منشور' });
    return chips.slice(0, 5);
  }, [item, details, isSession]);

  // The primary "open content" link (video URL, PDF, article source)
  const primaryLink = useMemo(() => {
    if (!item || !details) return null;
    if (item.type === 'video'   && 'video_url'   in details && details.video_url)
      return { label: 'مشاهدة الفيديو',    href: details.video_url };
    if (item.type === 'book'    && 'pdf_url'     in details && details.pdf_url)
      return { label: 'فتح الكتاب (PDF)',  href: details.pdf_url };
    if (item.type === 'article' && 'pdf_url'     in details && details.pdf_url)
      return { label: 'فتح المقال PDF',    href: details.pdf_url };
    if (item.type === 'article' && 'source_url'  in details && details.source_url)
      return { label: 'زيارة المصدر',     href: details.source_url };
    return null;
  }, [item, details]);

  // Session-specific metadata
  const sessionInfo = useMemo(() => {
    if (!isSession || !details || !('meeting_type' in details)) return null;
    return {
      minutes: details.session_minutes ?? null,
      meeting: details.meeting_type === 'zoom'     ? 'أونلاين (Zoom)'
             : details.meeting_type === 'in_person' ? 'حضوري'
             : null,
    };
  }, [isSession, details]);

  const sessionPriceLabel = useMemo(() => {
    if (!item) return '';
    return priceNumber != null
      ? formatPrice(priceNumber, item.currency)
      : '—';
  }, [item, priceNumber]);

  return {
    item, details, loading, error,
    hasBackendAccess, canSeeFull, isFreeForAll, showBuyButton,
    isSession, priceNumber, typeMeta,
    metaChips, primaryLink, sessionInfo, sessionPriceLabel,
  };
}