// src/pages/ContentDetailPage/ContentDetailPage.tsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@clerk/clerk-react";

import { UI_STRINGS } from "../constants";
import type { ContentItem} from "../types";

import { apiFetch } from "../lib/api";
import { useSession } from "../hooks/useSession";


type ContentVideoDetails   = { content_id: string; video_url: string; video_seconds: number | null; provider: string | null; };
type ContentBookDetails    = { content_id: string; pdf_url: string | null; pages: number | null; isbn: string | null; };
type ContentArticleDetails = { 
  content_id: string; 
  source_url: string | null; 
  reading_minutes: number | null;
  author: string | null;
  pdf_url: string | null;
};
type ContentSessionDetails = { content_id: string; therapist_id: string | null; session_minutes: number | null; meeting_type: "zoom" | "in_person" | null; };
type ContentDetails = ContentVideoDetails | ContentBookDetails | ContentArticleDetails | ContentSessionDetails | null;
type ContentDetailResponse = {
  success?: boolean;
  access?: boolean;
  item: ContentItem;
  details?: ContentDetails;
};

/* ─── Review types ─── */
type Review = {
  id: string;
  user_id: string;
  internal_user_id: string | null;
  display_name: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
};
type ReviewStats = { avg_rating: number | null; review_count: number };
type ReviewsResponse = { reviews: Review[]; stats: ReviewStats };

const formatPrice = (price: ContentItem["price"]) => {
  if (price === null || price === undefined) return null;
  const num = typeof price === "number" ? price : Number(price);
  if (Number.isNaN(num)) return null;
  return num;
};

const TYPE_META: Record<string, { label: string; icon: string; color: string }> = {
  video:   { label: "فيديو",      icon: "🎬", color: "#8C6A5D" },
  book:    { label: "كتاب",       icon: "📖", color: "#D9B8AE" },
  article: { label: "مقال",       icon: "📝", color: "#8C6A5D" },
  session: { label: "جلسة خاصة", icon: "🧘‍♀️", color: "#8C6A5D" },
};

// ⬇️ Replace with the actual admin WhatsApp number (country code + number, no + or spaces)
const ADMIN_WHATSAPP_NUMBER = "966500000000";

const openWhatsAppBuy = (title: string) => {
  const msg = encodeURIComponent(`أريد شراء هذا المحتوى: ${title}`);
  window.open(`https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${msg}`, "_blank");
};

/* ─── Reviews hook ─── */
function useReviews(contentId: string | undefined, getToken: () => Promise<string | null>) {
  const [reviews, setReviews]   = useState<Review[]>([]);
  const [stats, setStats]       = useState<ReviewStats>({ avg_rating: null, review_count: 0 });
  const [myReview, setMyReview] = useState<Review | null>(null);
  const [loadingR, setLoadingR] = useState(false);

  const fetchReviews = React.useCallback(async () => {
    if (!contentId) return;
    setLoadingR(true);
    try {
      const token = await getToken().catch(() => null);
      const res = await apiFetch<ReviewsResponse>(`/content/${contentId}/reviews`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setReviews(res.reviews ?? []);
      setStats(res.stats ?? { avg_rating: null, review_count: 0 });
    } finally {
      setLoadingR(false);
    }
  }, [contentId, getToken]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  // detect current user's review from the list (user_id matched by appUser inside component)
  return { reviews, stats, loadingR, fetchReviews, myReview, setMyReview };
}

const StarRow = ({ value, onChange, readonly = false }: { value: number; onChange?: (v: number) => void; readonly?: boolean }) => (
  <div style={{ display: "flex", gap: 4 }}>
    {[1,2,3,4,5].map(n => (
      <span
        key={n}
        onClick={() => !readonly && onChange?.(n)}
        style={{
          fontSize: readonly ? "1rem" : "1.5rem",
          cursor: readonly ? "default" : "pointer",
          color: n <= value ? "#F59E0B" : "rgba(140,106,93,0.2)",
          transition: "color 0.15s",
          lineHeight: 1,
          userSelect: "none",
        }}
      >★</span>
    ))}
  </div>
);

const ContentDetailPage: React.FC = () => {
  const { id }      = useParams<{ id: string }>();
  const navigate    = useNavigate();
  const { getToken } = useAuth();
  const { appUser, isSubscribed, isAdmin , isSpecialist } = useSession();
  console.log({ isSpecialist });
  const [item, setItem]       = useState<ContentItem | null>(null);
  const [details, setDetails] = useState<ContentDetails>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string>("");
  const [hasBackendAccess, setHasBackendAccess] = useState(false);

  /* ─── Reviews state ─── */
  const { reviews, stats, loadingR, fetchReviews } = useReviews(id, getToken);
  const [myRating, setMyRating]     = useState(0);
  const [myComment, setMyComment]   = useState("");
  const [editMode, setEditMode]     = useState(false);
  const [submittingR, setSubmittingR] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const myExistingReview = reviews.find(r => r.internal_user_id === appUser?.id) ?? null;
  // Can the user write a review? Must have access (bought, subscribed, admin, or free content)
  const [canReview, setCanReview] = useState<boolean | null>(null); // null = still checking
  useEffect(() => {
    if (!appUser || !id) { setCanReview(false); return; }
    if (isAdmin || isSubscribed) { setCanReview(true); return; }
    // Check individual purchase via the content access endpoint
    getToken().then(token =>
      apiFetch<{ access: boolean }>(`/content/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })
    ).then(r => setCanReview(r?.access === true))
      .catch(() => setCanReview(false));
  }, [appUser, id, isAdmin, isSubscribed, getToken]);

  const typeLabel = useMemo(() => {
    if (!item) return "";
    return TYPE_META[item.type]?.label ?? String(item.type);
  }, [item]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!id) return;
      setLoading(true); setError("");
      try {
        const token = await getToken().catch(() => null);
        const res = await apiFetch<ContentDetailResponse>(`/content/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        
        if (!res?.item) throw new Error("Not found");
        const apiItem = res.item;
        const normalized: ContentItem = {
          id: apiItem.id, type: apiItem.type, title: apiItem.title,
          description: apiItem.description ?? null, image_url: apiItem.image_url ?? null,
          price: apiItem.price === null || apiItem.price === undefined ? null
            : typeof apiItem.price === "number" ? apiItem.price : Number(apiItem.price),
          currency: apiItem.currency ?? "dollar", is_free: apiItem.is_free ?? false,
          preview_body: apiItem.preview_body ?? null, content_body: apiItem.content_body ?? null,
          is_published: apiItem.is_published ?? true, created_at: apiItem.created_at,
        };
        if (!cancelled) {
          setItem(normalized);
          setDetails(res.details ?? null);
          setHasBackendAccess(res.access === true);
        }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load content");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [id, getToken]);

  const priceNumber        = formatPrice(item?.price ?? null);
  const isAlwaysLockedType = item?.type === "session";
  const isFreeForAll       = !!item && !isAlwaysLockedType && (item.is_free === true || priceNumber === 0);
  const canSeeFull =
    isAdmin ||
    isSpecialist ||
    hasBackendAccess ||
    (!isAlwaysLockedType && isFreeForAll);
  console.log({canSeeFull})
  const isSession          = item?.type === "session";

  const sessionInfo = useMemo(() => {
    if (!isSession || !details || !("meeting_type" in details)) return null;
    const d = details as ContentSessionDetails;
    return {
      minutes: d.session_minutes ?? null,
      meeting: d.meeting_type === "zoom" ? "أونلاين (Zoom)" : d.meeting_type === "in_person" ? "حضوري" : null,
    };
  }, [isSession, details]);

  const sessionPriceLabel = useMemo(() => {
    if (!item) return "";
    const p = priceNumber; const cur = item.currency ?? "dollar";
    if (p == null) return `— ${cur}`;
    return `${p} ${cur}`;
  }, [item, priceNumber]);

  const metaChips = useMemo(() => {
    if (!item) return [];
    const chips: { label: string; value: string }[] = [];
    if (item.type === "video" && details && "video_url" in details) {
      if (details.provider) chips.push({ label: "المصدر", value: details.provider });
      if (details.video_seconds != null) chips.push({ label: "المدة", value: `${Math.max(1, Math.round(details.video_seconds / 60))} دقيقة` });
    }
    if (item.type === "book" && details && "pdf_url" in details) {
      // if (details.pages != null) chips.push({ label: "الصفحات", value: String(details.pages) });
      // if (details.isbn) chips.push({ label: "ISBN", value: details.isbn });
    }
    if (item.type === "article" && details && "source_url" in details) {
      if (details.reading_minutes != null) chips.push({ label: "وقت القراءة", value: `${details.reading_minutes} دقيقة` });
    }
    if (!isSession) chips.push({ label: "الحالة", value: item.is_published ? "منشور" : "غير منشور" });
    return chips.slice(0, 5);
  }, [item, details ,isSession]);

  const primaryLink = useMemo(() => {
    if (!item || !details) return null;
    if (item.type === "video" && "video_url" in details) return { label: "مشاهدة الفيديو", href: details.video_url };
    if (item.type === "book" && "pdf_url" in details && details.pdf_url) return { label: "فتح الكتاب (PDF)", href: details.pdf_url };
    if (item.type === "article" && "pdf_url" in details && details.pdf_url) {return { label: "فتح المقال PDF", href: details.pdf_url };  }
    if (item.type === "article" && "source_url" in details && details.source_url) {return { label: "زيارة المصدر", href: details.source_url };}
    return null;
  }, [item, details]);
  console.log({ primaryLink });
  const showLockOverlay = !canSeeFull && !isFreeForAll;
  console.log({  isFreeForAll, showLockOverlay , isSession });
  const typeMeta = item ? (TYPE_META[item.type] ?? TYPE_META.video) : null;

  // Show the buy button when content is paid and user has no access
  const showBuyButton = !canSeeFull && !isFreeForAll && priceNumber != null && priceNumber > 0;

  /* ─── Review handlers ─── */
  const submitReview = async () => {
    if (!id || myRating === 0) { setReviewError("يرجى اختيار عدد النجوم أولاً ⭐"); return; }
    setSubmittingR(true); setReviewError("");
    try {
      const token = await getToken().catch(() => null);
      const method = myExistingReview && editMode ? "PUT" : "POST";
      const url    = myExistingReview && editMode
        ? `/content/${id}/reviews/mine`
        : `/content/${id}/reviews`;
      await apiFetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          rating: myRating,
          comment: myComment || null,
          display_name: appUser?.name ?? null,
        }),
      });
      setMyRating(0); setMyComment(""); setEditMode(false);
      await fetchReviews();
    } catch (e: unknown) {
      setReviewError(e instanceof Error ? e.message : "حدث خطأ");
    } finally {
      setSubmittingR(false);
    }
  };

  const deleteReview = async () => {
    if (!id || !myExistingReview) return;
    setSubmittingR(true);
    try {
      const token = await getToken().catch(() => null);
      await apiFetch(`/content/${id}/reviews/mine`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      await fetchReviews();
    } finally {
      setSubmittingR(false);
    }
  };

  const startEdit = () => {
    if (!myExistingReview) return;
    setMyRating(myExistingReview.rating);
    setMyComment(myExistingReview.comment ?? "");
    setEditMode(true);
  };


  /* ─── Loading ─── */
  if (loading) return (
    <>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');`}</style>
      <div style={{ direction: "rtl", fontFamily: "'Noto Naskh Arabic', serif", maxWidth: 1100, margin: "0 auto", padding: "clamp(20px,5vw,48px) clamp(16px,4vw,32px)" }}>
        {[1,2,3].map(i => (
          <div key={i} style={{ height: i === 2 ? 320 : 28, borderRadius: 18, marginBottom: 18,
            background: "linear-gradient(90deg,rgba(140,106,93,0.06) 25%,rgba(140,106,93,0.1) 50%,rgba(140,106,93,0.06) 75%)",
            backgroundSize: "200% 100%", animation: "cdp-shimmer 1.4s infinite",
            width: i === 1 ? "40%" : "100%" }} />
        ))}
        <style>{`@keyframes cdp-shimmer{to{background-position:-200% 0}}`}</style>
      </div>
    </>
  );

  /* ─── Error ─── */
  if (error || !item) return (
    <>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');`}</style>
      <div style={{ direction: "rtl", fontFamily: "'Noto Naskh Arabic', serif", margin: "0 auto", padding: "clamp(20px,5vw,48px) clamp(16px,4vw,32px)" }}>
      
        <div style={{ background: "white", borderRadius: 20, border: "1px solid rgba(140,106,93,0.1)", padding: 24, boxShadow: "0 2px 16px rgba(140,106,93,0.06)" }}>
          <div style={{ fontFamily: "'Amiri',serif", fontSize: "1.2rem", fontWeight: 700, color: "#3D2218" }}>المحتوى غير متوفر</div>
          <div style={{ color: "#B89088", fontSize: "0.875rem", marginTop: 6 }}>{error}</div>
        </div>
      </div>
    </>
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

       .cdp-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          background: #FFF7F2;
          min-height: 100dvh;
          padding: clamp(20px, 5vw, 40px) clamp(16px, 4vw, 24px);
          padding-bottom: max(env(safe-area-inset-bottom, 0px), 100px);
          padding-top: 64px;
          width: 100%;
          box-sizing: border-box;
        }
        /* ── Top bar ── */
        .cdp-topbar {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 20px; gap: 12px;
        }

        .cdp-back {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 8px 16px; border-radius: 100px;
          border: 1.5px solid rgba(140,106,93,0.2);
          background: rgba(255,247,242,0.85); backdrop-filter: blur(10px);
          color: #8C6A5D; font-size: 0.82rem; font-weight: 700;
          cursor: pointer; font-family: 'Noto Naskh Arabic', serif;
          transition: all 0.2s ease;
        }
        .cdp-back:hover { background: rgba(140,106,93,0.08); border-color: rgba(140,106,93,0.4); transform: translateX(3px); }

        .cdp-admin-badge {
          font-size: 10px; font-weight: 700; letter-spacing: 0.12em;
          padding: 5px 12px; border-radius: 100px;
          background: rgba(0,0,0,0.05); color: #3D2218;
          border: 1px solid rgba(0,0,0,0.06);
        }

        /* ── Main card ── */
        .cdp-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(140,106,93,0.09);
          border-radius: 28px;
          overflow: hidden;
          box-shadow:
            0 4px 32px rgba(140,106,93,0.07),
            0 1px 4px rgba(0,0,0,0.04);
          backdrop-filter: blur(16px);
          max-width: 1100px;
          width: 100%;
          margin-inline: auto;
        }

        /* ── Hero image ── */
        .cdp-hero {
          position: relative;
          aspect-ratio: 16 / 9;
          overflow: hidden;
          background: linear-gradient(135deg, #FFF7F2 0%, #FFF7F2 100%);
        }

        .cdp-hero-img {
          width: 100%; height: 100%; object-fit: cover;
          transition: transform 0.8s ease;
        }

        .cdp-hero:hover .cdp-hero-img { transform: scale(1.03); }

        .cdp-hero-shade {
          position: absolute; inset: 0;
          background: linear-gradient(to top, rgba(20,8,4,0.72) 0%, rgba(0,0,0,0.15) 50%, transparent 100%);
        }

        .cdp-hero-content {
          position: absolute; bottom: 0; left: 0; right: 0;
          padding: clamp(20px, 4vw, 36px);
          display: flex; flex-direction: column; gap: 10px;
        }

        .cdp-hero-badges { display: flex; flex-wrap: wrap; gap: 8px; }

        .cdp-badge {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 6px 14px; border-radius: 100px;
          font-size: 0.75rem; font-weight: 700;
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.25);
          white-space: nowrap;
        }

        .cdp-badge-type {
          background: rgba(255,255,255,0.92); color: #3D2218;
        }

        .cdp-badge-free  { background: rgba(16,185,129,0.18); color: #ecfdf5; border-color: rgba(52,211,153,0.3); }
        .cdp-badge-price { background: rgba(255,255,255,0.85); color: #3D2218; }

        .cdp-hero-title {
          font-family: 'Amiri', serif;
          font-size: clamp(1.4rem, 5vw, 2.6rem);
          font-weight: 700; color: white; line-height: 1.2;
          text-shadow: 0 4px 20px rgba(0,0,0,0.4);
        }

        .cdp-hero-desc {
          font-size: clamp(0.82rem, 2.5vw, 1rem);
          color: rgba(255,255,255,0.85); line-height: 1.7;
          max-width: 60ch;
        }

        /* ── Lock overlay ── */
        .cdp-lock-overlay {
          position: absolute; inset: 0;
          display: flex; align-items: center; justify-content: center;
          padding: clamp(16px, 4vw, 32px);
          background: rgba(20,8,4,0.45); backdrop-filter: blur(6px);
        }

        .cdp-lock-box {
          width: 100%; max-width: 440px;
          background: rgba(255,247,242,0.97);
          border: 1px solid rgba(140,106,93,0.15);
          border-radius: 24px;
          padding: clamp(24px, 5vw, 40px);
          text-align: center;
          box-shadow: 0 16px 48px rgba(0,0,0,0.25);
        }

        .cdp-lock-icon {
          width: 64px; height: 64px; border-radius: 18px;
          background: rgba(140,106,93,0.08);
          border: 1px solid rgba(140,106,93,0.15);
          display: flex; align-items: center; justify-content: center;
          font-size: 1.8rem; margin: 0 auto 16px;
        }

        .cdp-lock-title {
          font-family: 'Amiri', serif;
          font-size: 1.4rem; font-weight: 700; color: #3D2218;
          margin-bottom: 8px;
        }

        .cdp-lock-sub { font-size: 0.875rem; color: #8C6A5D; line-height: 1.6; margin-bottom: 20px; }

        .cdp-lock-actions { display: flex; flex-direction: column; gap: 10px; }

        /* ── Body ── */
        .cdp-body { padding: clamp(20px, 5vw, 36px); display: flex; flex-direction: column; gap: 24px; }

        /* ── Meta chips ── */
        .cdp-meta-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }

        .cdp-meta-chip {
          padding: 10px 16px; border-radius: 14px;
          background: rgba(255,247,242,0.7);
          border: 1px solid rgba(140,106,93,0.1);
          display: flex; flex-direction: column; gap: 2px;
        }

        .cdp-meta-chip-label {
          font-size: 9px; font-weight: 700; letter-spacing: 0.12em;
          text-transform: uppercase; color: #D9B8AE;
        }

        .cdp-meta-chip-value {
          font-size: 0.82rem; font-weight: 700; color: #3D2218;
        }

        .cdp-primary-link {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 11px 20px; border-radius: 14px;
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 100%);
          color: white; font-weight: 700; font-size: 0.875rem;
          font-family: 'Noto Naskh Arabic', serif;
          text-decoration: none; border: none;
          box-shadow: 0 4px 16px rgba(140,106,93,0.28);
          transition: all 0.22s ease;
        }
        .cdp-primary-link:hover { box-shadow: 0 6px 24px rgba(140,106,93,0.38); transform: translateY(-1px); }

        /* ── Section cards ── */
        .cdp-section {
          border-radius: 20px;
          border: 1px solid rgba(140,106,93,0.09);
          overflow: hidden;
        }

        .cdp-section-head {
          display: flex; align-items: center; justify-content: space-between;
          padding: 16px 20px;
          background: rgba(255,247,242,0.5);
          border-bottom: 1px solid rgba(140,106,93,0.07);
          gap: 10px; flex-wrap: wrap;
        }

        .cdp-section-title {
          font-family: 'Amiri', serif;
          font-size: 1.05rem; font-weight: 700; color: #3D2218;
          display: flex; align-items: center; gap: 8px;
        }

        .cdp-status-pill {
          padding: 4px 12px; border-radius: 100px;
          font-size: 0.7rem; font-weight: 700;
        }
        .cdp-pill-free     { background: rgba(16,185,129,0.1);  color: #059669; border: 1px solid rgba(16,185,129,0.2); }
        .cdp-pill-locked   { background: rgba(140,106,93,0.08); color: #8C6A5D; border: 1px solid rgba(140,106,93,0.15); }
        .cdp-pill-open     { background: rgba(16,185,129,0.1);  color: #059669; border: 1px solid rgba(16,185,129,0.2); }
        .cdp-pill-session  { background: rgba(140,106,93,0.08); color: #8C6A5D; border: 1px solid rgba(140,106,93,0.12); }

        .cdp-section-body { padding: 20px; }

        .cdp-prose {
          color: #3D2218; line-height: 1.9; font-size: 0.95rem;
          white-space: pre-wrap;
        }

        /* ── Upgrade CTA ── */
        .cdp-upgrade-box {
          border-radius: 16px;
          background: rgba(140,106,93,0.04);
          border: 1px dashed rgba(140,106,93,0.2);
          padding: 20px; text-align: center;
        }

        .cdp-upgrade-title { font-family: 'Amiri', serif; font-size: 1.1rem; font-weight: 700; color: #3D2218; margin-bottom: 6px; }
        .cdp-upgrade-sub   { font-size: 0.85rem; color: #8C6A5D; line-height: 1.6; margin-bottom: 16px; }
        .cdp-upgrade-actions { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }

        /* ── WhatsApp buy button ── */
        .cdp-btn-whatsapp {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          padding: 13px 24px; border-radius: 16px;
          background: #25D366;
          color: white; border: none;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.9rem; font-weight: 700; cursor: pointer;
          box-shadow: 0 4px 16px rgba(37,211,102,0.3);
          transition: all 0.22s ease;
        }
        .cdp-btn-whatsapp:hover { background: #1ebe5d; box-shadow: 0 6px 24px rgba(37,211,102,0.4); transform: translateY(-1px); }

        /* ── Session layout ── */
        .cdp-session-grid {
          display: grid; grid-template-columns: 1fr;
          gap: 12px;
        }
        @media (min-width: 480px) { .cdp-session-grid { grid-template-columns: 1fr 1fr; } }

        .cdp-session-meta-card {
          padding: 16px 18px; border-radius: 16px;
          background: rgba(255,247,242,0.6);
          border: 1px solid rgba(140,106,93,0.1);
        }

        .cdp-session-meta-label {
          font-size: 9px; font-weight: 700; letter-spacing: 0.15em;
          text-transform: uppercase; color: #D9B8AE; margin-bottom: 5px;
        }

        .cdp-session-meta-val {
          font-family: 'Amiri', serif;
          font-size: 1.1rem; font-weight: 700; color: #3D2218;
        }

        .cdp-session-about {
          border-radius: 16px;
          background: rgba(255,247,242,0.5);
          border: 1px solid rgba(140,106,93,0.08);
          padding: 18px;
        }

        .cdp-session-about-title { font-family: 'Amiri', serif; font-weight: 700; color: #3D2218; margin-bottom: 8px; }

        /* ── Book CTA ── */
        .cdp-book-cta {
          border-radius: 20px;
          background: linear-gradient(135deg, rgba(255,247,242,0.9) 0%, rgba(255,255,255,0.6) 100%);
          border: 1px solid rgba(140,106,93,0.12);
          padding: clamp(24px, 5vw, 36px);
          text-align: center;
          display: flex; flex-direction: column;
          align-items: center; gap: 14px;
          box-shadow: 0 2px 16px rgba(140,106,93,0.06);
        }

        .cdp-book-icon {
          width: 64px; height: 64px; border-radius: 18px;
          background: rgba(16,185,129,0.08);
          border: 1px solid rgba(16,185,129,0.2);
          display: flex; align-items: center; justify-content: center;
          font-size: 1.8rem;
        }

        .cdp-book-title { font-family: 'Amiri', serif; font-size: 1.3rem; font-weight: 700; color: #3D2218; }
        .cdp-book-sub   { font-size: 0.875rem; color: #8C6A5D; line-height: 1.6; max-width: 32ch; }

        /* ── Shared buttons ── */
        .cdp-btn-primary {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          padding: 14px 28px; border-radius: 16px;
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 100%);
          color: white; border: none; font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.95rem; font-weight: 700; cursor: pointer;
          box-shadow: 0 4px 20px rgba(140,106,93,0.3);
          transition: all 0.22s ease; width: 100%; max-width: 320px;
        }
        .cdp-btn-primary::after { content: ''; position: absolute; inset: 0; background: linear-gradient(135deg,rgba(255,255,255,0.12) 0%,transparent 60%); pointer-events: none; border-radius: inherit; }
        .cdp-btn-primary { position: relative; overflow: hidden; }
        .cdp-btn-primary:hover { box-shadow: 0 6px 28px rgba(140,106,93,0.4); transform: translateY(-1px); }

        .cdp-btn-outline {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          padding: 13px 24px; border-radius: 16px;
          background: rgba(255,247,242,0.8);
          color: #3D2218; border: 1.5px solid rgba(140,106,93,0.18);
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.9rem; font-weight: 700; cursor: pointer;
          transition: all 0.2s ease;
        }
        .cdp-btn-outline:hover { background: rgba(140,106,93,0.06); border-color: rgba(140,106,93,0.32); }

        /* ── Reviews section ── */
        .cdp-reviews-header {
          display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
        }
        .cdp-avg-rating {
          display: flex; align-items: center; gap: 10px;
        }
        .cdp-avg-num {
          font-family: 'Amiri', serif; font-size: 2.2rem; font-weight: 700; color: #3D2218; line-height: 1;
        }
        .cdp-avg-sub { font-size: 0.78rem; color: #B89088; margin-top: 2px; }

        .cdp-review-form {
          background: rgba(255,247,242,0.6);
          border: 1px solid rgba(140,106,93,0.12);
          border-radius: 18px; padding: 20px;
          display: flex; flex-direction: column; gap: 12px;
        }
        .cdp-review-form-title {
          font-family: 'Amiri', serif; font-size: 1rem; font-weight: 700; color: #3D2218;
        }
        .cdp-review-textarea {
          width: 100%; min-height: 80px; resize: vertical;
          border: 1.5px solid rgba(140,106,93,0.18);
          border-radius: 12px; padding: 12px;
          font-family: 'Noto Naskh Arabic', serif; font-size: 0.9rem;
          color: #3D2218; background: rgba(255,255,255,0.8);
          box-sizing: border-box; direction: rtl;
          outline: none; transition: border-color 0.2s;
        }
        .cdp-review-textarea:focus { border-color: rgba(140,106,93,0.45); }
        .cdp-review-form-actions { display: flex; gap: 8px; flex-wrap: wrap; }

        .cdp-review-card {
          padding: 16px 18px; border-radius: 16px;
          background: rgba(255,247,242,0.5);
          border: 1px solid rgba(140,106,93,0.08);
          display: flex; flex-direction: column; gap: 8px;
        }
        .cdp-review-card-header {
          display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px;
        }
        .cdp-review-name {
          font-weight: 700; color: #3D2218; font-size: 0.875rem;
        }
        .cdp-review-date {
          font-size: 0.75rem; color: #B89088;
        }
        .cdp-review-comment {
          color: #3D2218; font-size: 0.9rem; line-height: 1.7; white-space: pre-wrap;
        }
        .cdp-review-mine-actions {
          display: flex; gap: 6px; margin-top: 4px;
        }
        .cdp-btn-xs {
          font-size: 0.75rem; padding: 5px 12px; border-radius: 10px; cursor: pointer;
          font-family: 'Noto Naskh Arabic', serif; font-weight: 700; border: none;
          transition: all 0.18s;
        }
        .cdp-btn-xs-edit   { background: rgba(140,106,93,0.1); color: #8C6A5D; }
        .cdp-btn-xs-edit:hover { background: rgba(140,106,93,0.18); }
        .cdp-btn-xs-delete { background: rgba(239,68,68,0.08); color: #DC2626; }
        .cdp-btn-xs-delete:hover { background: rgba(239,68,68,0.15); }

        .cdp-reviews-list { display: flex; flex-direction: column; gap: 10px; }
        .cdp-reviews-empty { text-align: center; color: #B89088; font-size: 0.875rem; padding: 20px 0; }
        .cdp-review-error  { font-size: 0.8rem; color: #DC2626; }

        @media (max-width: 600px) {
          .cdp-root {
            padding-inline: 12px;
            padding-top: 12px;
          }
          .cdp-lock-box{
            display: none
          }
          .cdp-lock-overlay {
              background: transparent;
              backdrop-filter: none;
              -webkit-backdrop-filter: none;
          }
     
          .cdp-card {
            width: 100%;
            max-width: 100%;
            margin-inline: auto;
            border-radius: 28px;
            overflow: hidden;
          }

          .cdp-topbar {
            width: 100%;
            margin-inline: auto;
            padding-inline: 4px;
            box-sizing: border-box;
          }

        }
      `}</style>

      <div className="cdp-root">

        {/* Top bar */}
        <div className="cdp-topbar">
          {appUser?.role === "admin" && (
            <span className="cdp-admin-badge">Admin View</span>
          )}
        </div>

        {/* Main card */}
        <motion.div
          className="cdp-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >

          {/* ─── Hero ─── */}
          <div className="cdp-hero">
            {item.image_url ? (
              <img src={item.image_url} alt={item.title} className="cdp-hero-img" />
            ) : (
              <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "5rem", opacity: 0.25 }}>
                {typeMeta?.icon ?? "✨"}
              </div>
            )}

            <div className="cdp-hero-shade" />

            <div className="cdp-hero-content">
              <div className="cdp-hero-badges">
                {/* Type */}
                <span className="cdp-badge cdp-badge-type">
                  <span>{typeMeta?.icon}</span>
                  <span>{typeLabel}</span>
                </span>

                {/* Price / free */}
                {isFreeForAll ? (
                  <span className="cdp-badge cdp-badge-free">مجاني ✓</span>
                ) : (
                  <span className="cdp-badge cdp-badge-price">
                    {priceNumber != null ? `${priceNumber} ${item.currency ?? "dollar"}` : `— ${item.currency ?? "dollar"}`}
                  </span>
                )}
              </div>

              <h1 className="cdp-hero-title">{item.title}</h1>

              {item.description && (
                <p className="cdp-hero-desc">{item.description}</p>
              )}
            </div>

            {/* Lock overlay */}
            {showLockOverlay && !isSession && (
              <div className="cdp-lock-overlay">
                <motion.div
                  className="cdp-lock-box"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="cdp-lock-icon">🔒</div>
                  <div className="cdp-lock-title">{UI_STRINGS.lockedContent}</div>
                  <p className="cdp-lock-sub">اشتركي للوصول إلى كل المكتبة، أو اشتري هذا المحتوى فقط.</p>
                  <div className="cdp-lock-actions">
                    <button className="cdp-btn-primary" style={{ maxWidth: "100%" }} onClick={() => navigate("/profile")}>
                      {UI_STRINGS.subscribeNow}
                    </button>
                    {showBuyButton && (
                      <button
                        className="cdp-btn-whatsapp"
                        style={{ width: "100%" }}
                        onClick={() => openWhatsAppBuy(item.title)}
                      >
                        <span>💬</span> شراء هذا المحتوى فقط
                      </button>
                    )}
                    <button className="cdp-btn-outline" style={{ width: "100%" }} onClick={() => window.scrollTo({ top: 900, behavior: "smooth" })}>
                      مشاهدة المعاينة
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </div>

          {/* ─── Body ─── */}
          <div className="cdp-body">

            {/* Meta chips + primary link */}
            {(metaChips.length > 0 || (primaryLink )) && (
              <div className="cdp-meta-row">
                {metaChips.map((c) => (
                  <div key={`${c.label}-${c.value}`} className="cdp-meta-chip">
                    <span className="cdp-meta-chip-label">{c.label}</span>
                    <span className="cdp-meta-chip-value">{c.value}</span>
                  </div>
                ))}
                
                {primaryLink && canSeeFull && (
                  <a href={primaryLink.href} target="_blank" rel="noreferrer" className="cdp-primary-link">
                    <span>↗</span> {primaryLink.label}
                  </a>
                )}
              </div>
            )}

            {/* ─── Preview section ─── */}
            {!!item.preview_body && !isSession && (
              <motion.div
                className="cdp-section"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.5 }}
              >
                <div className="cdp-section-head">
                  <div className="cdp-section-title">
                    <span>👁</span> المعاينة
                  </div>
                  {!canSeeFull && (
                    <span className="cdp-status-pill cdp-pill-free">متاح للجميع</span>
                  )}
                </div>
                <div className="cdp-section-body">
                  <div className="cdp-prose">{item.preview_body}</div>
                </div>
              </motion.div>
            )}

            {/* ─── Full content (non-session) ─── */}
            {!isSession && (
              <motion.div
                className="cdp-section"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.5 }}
              >
                <div className="cdp-section-head">
                  <div className="cdp-section-title">
                    <span>📄</span> المحتوى الكامل
                  </div>
                  <span className={`cdp-status-pill ${isSubscribed || isAdmin || canSeeFull ? "cdp-pill-open" : "cdp-pill-locked"}`}>
                    {isSubscribed || isAdmin || canSeeFull ? "متاح ✓" : "مقفل 🔒"}
                  </span>
                </div>
                <div className="cdp-section-body">
                  {canSeeFull ? (
                    <div className="cdp-prose">{item.content_body ?? "—"}</div>
                  ) : (
                    <div className="cdp-upgrade-box">
                      <div className="cdp-upgrade-title">هذا الجزء للمشتركات</div>
                      <p className="cdp-upgrade-sub">اشتركي الآن للوصول إلى المحتوى الكامل + كل المكتبة.</p>
                      <div className="cdp-upgrade-actions">
                        <button className="cdp-btn-primary" style={{ maxWidth: 220 }} onClick={() => navigate("/profile")}>
                          {UI_STRINGS.subscribeNow}
                        </button>
                        {showBuyButton && (
                          <button
                            className="cdp-btn-whatsapp"
                            onClick={() => openWhatsAppBuy(item.title)}
                          >
                            <span>💬</span> شراء هذا المحتوى فقط
                          </button>
                        )}
                        <button className="cdp-btn-outline" onClick={() => navigate("/home")}>رجوع للمكتبة</button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ─── Session layout ─── */}
            {isSession && (
              <motion.div
                style={{ display: "flex", flexDirection: "column", gap: 16 }}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.5 }}
              >
                {/* Session meta cards */}
                <div className="cdp-session-grid">
                  <div className="cdp-session-meta-card">
                    <div className="cdp-session-meta-label">مدة الجلسة</div>
                    <div className="cdp-session-meta-val">
                      {sessionInfo?.minutes ? `${sessionInfo.minutes} دقيقة` : "—"}
                    </div>
                  </div>
                  <div className="cdp-session-meta-card">
                    <div className="cdp-session-meta-label">نوع الجلسة</div>
                    <div className="cdp-session-meta-val">{sessionInfo?.meeting ?? "—"}</div>
                  </div>
                  <div className="cdp-session-meta-card">
                    <div className="cdp-session-meta-label">التكلفة</div>
                    <div className="cdp-session-meta-val" style={{ color: "#8C6A5D" }}>{sessionPriceLabel}</div>
                  </div>
                </div>

                {/* About session */}
                {!!item.preview_body && (
                  <div className="cdp-session-about">
                    <div className="cdp-session-about-title">عن الجلسة</div>
                    <div className="cdp-prose" style={{ fontSize: "0.9rem" }}>{item.preview_body}</div>
                  </div>
                )}

                {/* Book CTA */}
                <div className="cdp-book-cta">
                  <div className="cdp-book-icon">✅</div>
                  <div className="cdp-book-title">جاهزة للحجز؟</div>
                  <p className="cdp-book-sub">اختاري الموعد المناسب وأكملي الحجز بسهولة.</p>
                  <button
                    className="cdp-btn-primary"
                    onClick={() => navigate(`/private-section`)}
                  >
                    <span>🗓️</span> {UI_STRINGS.bookNow}
                  </button>
                  {!!sessionInfo?.meeting && (
                    <span style={{ fontSize: "0.78rem", color: "#B89088" }}>{sessionInfo.meeting}</span>
                  )}
                </div>

              </motion.div>
            )}

            {/* ─── Reviews section ─── */}
            <motion.div
              className="cdp-section"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <div className="cdp-section-head">
                <div className="cdp-reviews-header" style={{ width: "100%" }}>
                  <div className="cdp-section-title"><span>⭐</span> التقييمات والتعليقات</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                    {stats.review_count > 0 && (
                      <div className="cdp-avg-rating">
                        <div className="cdp-avg-num">{stats.avg_rating}</div>
                        <div>
                          <StarRow value={Math.round(stats.avg_rating ?? 0)} readonly />
                          <div className="cdp-avg-sub">{stats.review_count} تقييم</div>
                        </div>
                      </div>
                    )}
                    <button
                      onClick={() => navigate(`/content/${id}/reviews`)}
                      style={{
                        background: "none", border: "1.5px solid rgba(140,106,93,0.2)",
                        borderRadius: 100, padding: "6px 16px", cursor: "pointer",
                        fontSize: "0.78rem", fontWeight: 700, color: "#8C6A5D",
                        fontFamily: "'Noto Naskh Arabic', serif", whiteSpace: "nowrap",
                        transition: "all 0.18s",
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = "rgba(140,106,93,0.07)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "none")}
                    >
                      عرض الكل ←
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="cdp-section-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
               
                {/* ── Write / Edit form ── */}
                {appUser && canReview && !myExistingReview && (
                  <div className="cdp-review-form">
                    <div className="cdp-review-form-title">أضيفي تقييمك</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <StarRow value={myRating} onChange={setMyRating} />
                      <span style={{ fontSize: "0.72rem", color: myRating === 0 ? "#DC2626" : "#059669", fontWeight: 700, transition: "color 0.2s" }}>
                        {myRating === 0 ? "مطلوب *" : "✓"}
                      </span>
                    </div>
                    <textarea
                      className="cdp-review-textarea"
                      placeholder="اكتبي تعليقك هنا (اختياري)..."
                      value={myComment}
                      onChange={e => setMyComment(e.target.value)}
                    />
                    {reviewError && <div className="cdp-review-error">{reviewError}</div>}
                    <div className="cdp-review-form-actions">
                      <button
                        className="cdp-btn-primary"
                        style={{ maxWidth: 180, padding: "11px 20px", fontSize: "0.875rem" }}
                        onClick={submitReview}
                        disabled={submittingR || myRating === 0}
                      >
                        {submittingR ? "جارٍ الإرسال..." : "إرسال التقييم"}
                      </button>
                    </div>
                  </div>
                )}

                {/* ── Edit mode for existing review ── */}
                {appUser && canReview && myExistingReview && editMode && (
                  <div className="cdp-review-form">
                    <div className="cdp-review-form-title">تعديل تقييمك</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <StarRow value={myRating} onChange={setMyRating} />
                      <span style={{ fontSize: "0.72rem", color: myRating === 0 ? "#DC2626" : "#059669", fontWeight: 700, transition: "color 0.2s" }}>
                        {myRating === 0 ? "مطلوب *" : "✓"}
                      </span>
                    </div>
                    <textarea
                      className="cdp-review-textarea"
                      value={myComment}
                      onChange={e => setMyComment(e.target.value)}
                    />
                    {reviewError && <div className="cdp-review-error">{reviewError}</div>}
                    <div className="cdp-review-form-actions">
                      <button
                        className="cdp-btn-primary"
                        style={{ maxWidth: 180, padding: "11px 20px", fontSize: "0.875rem" }}
                        onClick={submitReview}
                        disabled={submittingR || myRating === 0}
                      >
                        {submittingR ? "جارٍ الحفظ..." : "حفظ التعديل"}
                      </button>
                      <button className="cdp-btn-outline" style={{ padding: "10px 18px", fontSize: "0.875rem" }} onClick={() => setEditMode(false)}>
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}
               
                  {/* ── Reviews list ── */}
                {loadingR ? (
                  <div className="cdp-reviews-empty">جارٍ التحميل...</div>
                ) : reviews.length === 0 ? (
                  <div className="cdp-reviews-empty">لا توجد تقييمات بعد. كوني أول من يقيّم! ✨</div>
                ) : (
                  <div className="cdp-reviews-list">
                    {reviews.map(r => (
                      <div key={r.id} className="cdp-review-card">
                        <div className="cdp-review-card-header">
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div className="cdp-review-name">{r.display_name ?? "مستخدمة"}</div>
                            <StarRow value={r.rating} readonly />
                          </div>
                          <div className="cdp-review-date">
                            {new Date(r.created_at).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric" })}
                          </div>
                        </div>
                        {r.comment && <div className="cdp-review-comment">{r.comment}</div>}
                        {/* Own review actions */}
                        {appUser && r.internal_user_id === appUser?.id && !editMode && (
                          <div className="cdp-review-mine-actions">
                            <button className="cdp-btn-xs cdp-btn-xs-edit" onClick={startEdit}>✏️ تعديل</button>
                            <button className="cdp-btn-xs cdp-btn-xs-delete" onClick={deleteReview} disabled={submittingR}>🗑 حذف</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

              </div>
            </motion.div>

          </div>
        </motion.div>
      </div>
    </>
  );
};

export default ContentDetailPage;