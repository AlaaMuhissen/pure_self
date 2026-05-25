// src/pages/AdminReviewsPage/AdminReviewsPage.tsx
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@clerk/clerk-react";
import { apiFetch } from "../lib/api";
import { useSession } from "../hooks/useSession";

/* ─── Types ─── */
type ReviewItem = {
  id: string;
  content_id: string;
  content_title: string;
  content_type: string;
  user_id: string;
  internal_user_id: string | null;
  display_name: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
};

type ContentStat = {
  content_id: string;
  content_title: string;
  content_type: string;
  avg_rating: number;
  review_count: number;
  five: number; four: number; three: number; two: number; one: number;
};

type ReviewsResponse = {
  reviews: Omit<ReviewItem, "content_title" | "content_type">[];
  stats: { avg_rating: number | null; review_count: number };
};

/* ─── Mini star display ─── */
const Stars = ({ value, size = "0.85rem" }: { value: number; size?: string }) => (
  <span style={{ display: "inline-flex", gap: 1 }}>
    {[1,2,3,4,5].map(n => (
      <span key={n} style={{
        fontSize: size, lineHeight: 1,
        color: n <= Math.round(value) ? "#F59E0B" : "rgba(245,158,11,0.18)",
      }}>★</span>
    ))}
  </span>
);

/* ─── Rating bar ─── */
const RatingBar = ({ star, count, total }: { star: number; count: number; total: number }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 6, direction: "ltr" }}>
    <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#8C6A5D", width: 10, textAlign: "center", flexShrink: 0 }}>{star}</span>
    <span style={{ fontSize: "0.68rem", color: "#F59E0B", flexShrink: 0 }}>★</span>
    <div style={{ flex: 1, height: 5, borderRadius: 99, background: "rgba(140,106,93,0.08)", overflow: "hidden" }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: total > 0 ? `${(count / total) * 100}%` : "0%" }}
        transition={{ duration: 0.7, ease: [0.22,1,0.36,1] }}
        style={{ height: "100%", background: "linear-gradient(90deg,#F59E0B,#FBBF24)", borderRadius: 99 }}
      />
    </div>
    <span style={{ fontSize: "0.68rem", color: "#B89088", width: 14, textAlign: "right", flexShrink: 0 }}>{count}</span>
  </div>
);

/* ══════════════════════════════════════════════════════════════
   PAGE
══════════════════════════════════════════════════════════════ */
const AdminReviewsPage: React.FC = () => {
  const navigate     = useNavigate();
  const { getToken } = useAuth();
  const { isAdmin }  = useSession();

  /* ── state ── */
  const [contentStats,   setContentStats]   = useState<ContentStat[]>([]);
  const [allReviews,     setAllReviews]     = useState<ReviewItem[]>([]);
  const [loading,        setLoading]        = useState(true);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [deleting,       setDeleting]       = useState<string | null>(null);
  const [confirmId,      setConfirmId]      = useState<string | null>(null);
  const [search,         setSearch]         = useState("");
  const [filterStar,     setFilterStar]     = useState<number | "ALL">("ALL");
  const [filterType,     setFilterType]     = useState<string>("ALL");
  const [sortBy,         setSortBy]         = useState<"newest" | "oldest" | "lowest" | "highest">("newest");
  const [selectedContent, setSelectedContent] = useState<string | "ALL">("ALL");
  const [toast,          setToast]          = useState<{ msg: string; ok: boolean } | null>(null);

  // Pagination
  const STATS_PAGE_SIZE   = 6;
  const REVIEWS_PAGE_SIZE = 20;
  const [statsPage, ]   = useState(1);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [totalContentCount, setTotalContentCount] = useState(0);
  // Track which content ids have had reviews loaded
  const [loadedContentIds, setLoadedContentIds] = useState<Set<string>>(new Set());

  /* ── guard ── */
  useEffect(() => {
    if (isAdmin === false) navigate("/home");
  }, [isAdmin, navigate]);

  /* ── Step 1: fetch content list + stats only (fast, no review bodies) ── */
  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken().catch(() => null);
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

      // Get all content items
      const contentRes = await apiFetch<{ data: { id: string; title: string; type: string }[] }>(
        "/content?limit=100", { headers }
      );
      const items = contentRes?.data ?? [];
      setTotalContentCount(items.length);

      // Fetch stats + full reviews for all items in parallel
      // We store reviews in allReviews so KPIs and breakdowns are correct on mount
      const statResults = await Promise.all(
        items.map(async (c) => {
          try {
            const r = await apiFetch<ReviewsResponse>(`/content/${c.id}/reviews?limit=200`, { headers });
            if (!r?.stats?.review_count) return null;
            // Compute breakdown from review bodies
            const reviews: ReviewItem[] = (r?.reviews ?? []).map(rv => ({
              ...rv,
              content_id:    c.id,
              content_title: c.title,
              content_type:  c.type,
            }));
            const breakdown = { five: 0, four: 0, three: 0, two: 0, one: 0 };
            reviews.forEach(rv => {
              if (rv.rating === 5) breakdown.five++;
              else if (rv.rating === 4) breakdown.four++;
              else if (rv.rating === 3) breakdown.three++;
              else if (rv.rating === 2) breakdown.two++;
              else breakdown.one++;
            });
            return {
              stat: {
                content_id:    c.id,
                content_title: c.title,
                content_type:  c.type,
                avg_rating:    r.stats.avg_rating ?? 0,
                review_count:  r.stats.review_count,
                ...breakdown,
              } as ContentStat,
              reviews,
            };
          } catch { return null; }
        })
      );

      const validResults = statResults.filter(Boolean) as { stat: ContentStat; reviews: ReviewItem[] }[];
      const stats   = validResults.map(r => r.stat).sort((a, b) => b.review_count - a.review_count);
      const reviews = validResults.flatMap(r => r.reviews)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      setContentStats(stats);
      setAllReviews(reviews);
      // Mark all as loaded so clicking a card doesn't re-fetch
      setLoadedContentIds(new Set(stats.map(s => s.content_id)));
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => { loadAll(); }, [loadAll]);

  /* ── Step 2: load reviews for a specific content on demand ── */
  const loadReviewsForContent = useCallback(async (contentId: string, contentTitle: string, contentType: string) => {
    if (loadedContentIds.has(contentId)) return; // already loaded
    setLoadingReviews(true);
    try {
      const token = await getToken().catch(() => null);
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
      const r = await apiFetch<ReviewsResponse>(`/content/${contentId}/reviews?limit=200`, { headers });
      const reviews: ReviewItem[] = (r?.reviews ?? []).map(rv => ({
        ...rv,
        content_id:    contentId,
        content_title: contentTitle,
        content_type:  contentType,
      }));
      // Update breakdown on the stat card
      const breakdown = { five: 0, four: 0, three: 0, two: 0, one: 0 };
      reviews.forEach(rv => {
        if (rv.rating === 5) breakdown.five++;
        else if (rv.rating === 4) breakdown.four++;
        else if (rv.rating === 3) breakdown.three++;
        else if (rv.rating === 2) breakdown.two++;
        else breakdown.one++;
      });
      setContentStats(prev => prev.map(s =>
        s.content_id === contentId ? { ...s, ...breakdown } : s
      ));
      setAllReviews(prev => {
        const others = prev.filter(r => r.content_id !== contentId);
        return [...others, ...reviews].sort((a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
      setLoadedContentIds(prev => new Set([...prev, contentId]));
      setReviewsPage(1);
    } catch {
      showToast("فشل تحميل التقييمات", false);
    } finally {
      setLoadingReviews(false);
    }
  }, [getToken, loadedContentIds]);

  /* ── delete ── */
  const deleteReview = async (reviewId: string, contentId: string) => {
    setDeleting(reviewId);
    try {
      const token = await getToken().catch(() => null);
      await apiFetch(`/content/${contentId}/reviews/${reviewId}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setAllReviews(prev => prev.filter(r => r.id !== reviewId));
      setContentStats(prev => prev.map(s => {
        if (s.content_id !== contentId) return s;
        const deleted = allReviews.find(r => r.id === reviewId);
        if (!deleted) return s;
        const newCount = s.review_count - 1;
        const newAvg   = newCount === 0 ? 0
          : (s.avg_rating * s.review_count - deleted.rating) / newCount;
        return { ...s, review_count: newCount, avg_rating: Math.round(newAvg * 10) / 10 };
      }).filter(s => s.review_count > 0));
      showToast("تم حذف التقييم بنجاح ✓", true);
    } catch {
      showToast("فشل الحذف، حاول مجدداً", false);
    } finally {
      setDeleting(null);
      setConfirmId(null);
    }
  };

  const showToast = (msg: string, ok: boolean) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  /* ── derived ── */
  // KPI totals come from contentStats (loaded on mount for all content)
  // so they show correct numbers even before any reviews are lazy-loaded
  const totalReviews = contentStats.reduce((s, c) => s + c.review_count, 0);
  const totalAvg     = totalReviews > 0
    ? contentStats.reduce((s, c) => s + c.avg_rating * c.review_count, 0) / totalReviews
    : 0;
  const totalFiveStars = contentStats.reduce((s, c) => s + c.five, 0);
  const fiveStarPct  = totalReviews > 0
    ? Math.round((totalFiveStars / totalReviews) * 100) : 0;

  const contentTypes = Array.from(new Set(allReviews.map(r => r.content_type)));

  const filtered = allReviews
    .filter(r => selectedContent === "ALL" || r.content_id === selectedContent)
    .filter(r => filterType  === "ALL" || r.content_type === filterType)
    .filter(r => filterStar  === "ALL" || r.rating === filterStar)
    .filter(r => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (r.display_name ?? "").toLowerCase().includes(q)
          || (r.comment ?? "").toLowerCase().includes(q)
          || r.content_title.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === "newest")  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (sortBy === "oldest")  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sortBy === "highest") return b.rating - a.rating;
      if (sortBy === "lowest")  return a.rating - b.rating;
      return 0;
    });

  const typeLabel: Record<string, string> = { video: "فيديو", book: "كتاب", article: "مقال", session: "جلسة" };


  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

        .arp-root {
          direction: rtl; font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh; background: #FFF7F2;
          padding: clamp(18px,4vw,40px) clamp(14px,3vw,24px);
          padding-top: clamp(80px,12vw,96px);
          padding-bottom: max(env(safe-area-inset-bottom,0px), 100px);
          margin: 0 auto; box-sizing: border-box;
        }
        @media (max-width: 860px) { .arp-root { padding-top: 40px; } }

        /* ── header card (matches AdminDashboard) ── */
        .arp-header-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(138,96,73,0.11);
          border-radius: 22px; overflow: hidden;
          box-shadow: 0 2px 16px rgba(138,96,73,0.07);
          margin-bottom: 22px;
        }
        .arp-header-cover {
          height: 54px;
          background: linear-gradient(135deg, #7e5646 0%, #B89088 55%, #FFF7F2 100%);
          position: relative;
        }
        .arp-header-cover::before {
          content: ''; position: absolute; inset: 0; opacity: 0.08;
          background-image:
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E"),
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='10' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E");
          background-size: 28px 28px, 44px 44px;
        }
        .arp-header-body {
          padding: 16px 22px 20px;
          display: flex; align-items: center; justify-content: space-between; gap: 14px;
          flex-wrap: wrap;
        }
        .arp-eyebrow { font-size: 9px; font-weight: 700; letter-spacing: 0.15em; text-transform: uppercase; color: #B89088; }
        .arp-title { font-family: 'Amiri', serif; font-size: clamp(1.4rem,5vw,2rem); font-weight: 700; color: #664f40; line-height: 1.1; }
        .arp-subtitle { font-size: 0.82rem; color: #7e5646; margin-top: 2px; }
        .arp-back {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 11px 20px; border-radius: 13px;
          background: rgba(255,247,242,0.9); color: #7e5646;
          border: 1.5px solid rgba(138,96,73,0.15);
          font-size: 0.85rem; font-weight: 700;
          cursor: pointer; font-family: 'Noto Naskh Arabic', serif;
          transition: all 0.2s; white-space: nowrap; flex-shrink: 0;
        }
        .arp-back:hover { background: rgba(138,96,73,0.07); border-color: rgba(138,96,73,0.28); }

        /* ── KPI cards (matches ad-stat-card) ── */
        .arp-kpis {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 12px; margin-bottom: 22px;
        }
        .arp-kpi {
          background: rgba(255,255,255,0.92);
          border-radius: 18px; padding: 18px 16px;
          border: 1px solid rgba(138,96,73,0.08);
          box-shadow: 0 2px 10px rgba(138,96,73,0.05);
          display: flex; flex-direction: column; gap: 7px;
          color: #4a2c1a;
        }
        .arp-kpi-icon { font-size: 1.4rem; line-height: 1; }
        .arp-kpi-label {
          font-size: 0.72rem; font-weight: 600; opacity: 0.7;
        }
        .arp-kpi-value {
          font-family: 'Amiri', serif; font-size: 1.8rem;
          font-weight: 700; line-height: 1;
        }
        .arp-kpi-sub { font-size: 0.7rem; opacity: 0.65; margin-top: 1px; }

        /* ── Content stats — horizontal scroll on mobile, grid on desktop ── */
        .arp-content-scroll {
          display: flex;
          gap: 12px;
          overflow-x: auto;
          padding-bottom: 8px;
          margin-bottom: 20px;
          scrollbar-width: none;
          -ms-overflow-style: none;
          scroll-snap-type: x mandatory;
        }
        .arp-content-scroll::-webkit-scrollbar { display: none; }
        .arp-scroll-hint { display: block; }
        @media (min-width: 720px) { .arp-scroll-hint { display: none !important; } }
        @media (min-width: 720px) {
          .arp-content-scroll {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
            overflow-x: visible;
          }
        }
        .arp-content-card {
          background: rgba(255,255,255,0.92); border-radius: 18px;
          border: 1px solid rgba(138,96,73,0.08);
          padding: 16px;
          box-shadow: 0 2px 10px rgba(138,96,73,0.05);
          cursor: pointer; transition: all 0.2s;
          flex-shrink: 0;
          width: 220px;
          scroll-snap-align: start;
        }
        @media (min-width: 720px) {
          .arp-content-card { width: auto; flex-shrink: unset; }
        }
        .arp-content-card:hover { border-color: rgba(138,96,73,0.22); box-shadow: 0 5px 18px rgba(138,96,73,0.1); }
        .arp-content-card.selected { border-color: #7e5646; box-shadow: 0 0 0 3px rgba(138,96,73,0.1); background: rgba(255,247,242,0.8); }

        /* ── Toolbar ── */
        .arp-toolbar {
          display: flex; align-items: center; flex-wrap: wrap; gap: 10px;
          margin-bottom: 20px;
        }
        .arp-search {
          flex: 1; min-width: 200px;
          padding: 12px 14px; border-radius: 13px;
          border: 1.5px solid rgba(138,96,73,0.12);
          background: rgba(255,247,242,0.6); font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem; color: #664f40; direction: rtl;
          outline: none; transition: all 0.2s;
        }
        .arp-search:focus { border-color: rgba(140,106,93,0.45); background: white; box-shadow: 0 0 0 3px rgba(138,96,73,0.07); }
        .arp-search::placeholder { color: #B89088; }
        .arp-select {
          padding: 12px 14px; border-radius: 13px;
          border: 1.5px solid rgba(138,96,73,0.12);
          background: rgba(255,247,242,0.6); font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.82rem; color: #664f40; cursor: pointer;
          outline: none; -webkit-appearance: none; transition: all 0.2s;
        }
        .arp-select:focus { border-color: rgba(140,106,93,0.45); background: white; }

        /* ── Reviews table ── */
        .arp-reviews-wrap {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(138,96,73,0.09);
          border-radius: 22px; overflow: hidden;
          box-shadow: 0 2px 14px rgba(138,96,73,0.06);
        }
        .arp-reviews-head {
          padding: 15px 20px;
          border-bottom: 1px solid rgba(138,96,73,0.07);
          display: flex; align-items: center; justify-content: space-between;
          flex-wrap: wrap; gap: 8px;
        }
        .arp-reviews-title {
          font-family: 'Amiri', serif; font-size: 1rem;
          font-weight: 700; color: #664f40;
        }
        .arp-count-pill {
          padding: 3px 10px; border-radius: 100px;
          font-size: 0.72rem; font-weight: 700; color: #7e5646;
          border: 1px solid rgba(138,96,73,0.12);
        }

        .arp-review-row {
          padding: 18px 22px;
          border-bottom: 1px solid rgba(140,106,93,0.05);
          display: flex; flex-direction: column; gap: 8px;
          transition: background 0.15s;
        }
        .arp-review-row:last-child { border-bottom: none; }
        .arp-review-row:hover { background: rgba(255,247,242,0.5); }

        .arp-review-meta {
          display: flex; align-items: center;
          justify-content: space-between; flex-wrap: wrap; gap: 8px;
        }
        .arp-reviewer { font-weight: 700; font-size: 0.875rem; color: #3D2218; }
        .arp-review-date { font-size: 0.72rem; color: #B89088; }
        .arp-content-tag {
          font-size: 0.7rem; padding: 3px 10px; border-radius: 100px;
          background: rgba(140,106,93,0.07);
          color: #8C6A5D; font-weight: 700;
          border: 1px solid rgba(140,106,93,0.1);
          white-space: nowrap;
        }
        .arp-review-comment {
          font-size: 0.875rem; color: #3D2218;
          line-height: 1.7; white-space: pre-wrap;
        }
        .arp-review-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

        .arp-btn-delete {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 6px 14px; border-radius: 10px;
          background: rgba(239,68,68,0.07);
          color: #DC2626; border: 1px solid rgba(239,68,68,0.15);
          font-size: 0.75rem; font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif;
          cursor: pointer; transition: all 0.18s;
        }
        .arp-btn-delete:hover { background: rgba(239,68,68,0.13); border-color: rgba(239,68,68,0.28); }
        .arp-btn-delete:disabled { opacity: 0.5; cursor: not-allowed; }

        .arp-btn-confirm {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 6px 14px; border-radius: 10px;
          background: #DC2626; color: white;
          border: none; font-size: 0.75rem; font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif;
          cursor: pointer; transition: all 0.18s;
        }
        .arp-btn-confirm:hover { background: #B91C1C; }

        .arp-btn-cancel {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 6px 14px; border-radius: 10px;
          background: rgba(140,106,93,0.08); color: #8C6A5D;
          border: 1px solid rgba(140,106,93,0.15);
          font-size: 0.75rem; font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif;
          cursor: pointer; transition: all 0.18s;
        }
        .arp-btn-cancel:hover { background: rgba(140,106,93,0.14); }

        .arp-empty {
          padding: 48px; text-align: center;
          color: #B89088; font-size: 0.875rem;
        }

        /* ── Toast ── */
        .arp-toast {
          position: fixed; bottom: 28px; left: 50%; transform: translateX(-50%);
          padding: 12px 24px; border-radius: 100px;
          font-size: 0.875rem; font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif;
          box-shadow: 0 8px 32px rgba(0,0,0,0.15);
          z-index: 9999; white-space: nowrap;
        }
        .arp-toast-ok  { background: #3D2218; color: white; }
        .arp-toast-err { background: #DC2626; color: white; }

        /* ── Section label (matches ad-table-title) ── */
        .arp-section-label {
          font-family: 'Amiri', serif; font-size: 1rem;
          font-weight: 700; color: #664f40; margin-bottom: 14px;
          display: flex; align-items: center; gap: 8px;
        }

        @media (max-width: 600px) {
          .arp-root { padding: 20px 14px 80px; }
          .arp-kpi-value { font-size: 1.6rem; }
        }
        .arp-skel {
          border-radius: 10px;
          background: linear-gradient(90deg,rgba(138,96,73,0.05) 25%,rgba(138,96,73,0.1) 50%,rgba(138,96,73,0.05) 75%);
          background-size: 200% 100%;
          animation: arp-shim 1.4s infinite;
        }
        @keyframes arp-shim { to { background-position: -200% 0; } }
      `}</style>

      <div className="arp-root">

        {/* ── Header card (matches AdminDashboard) ── */}
        <div className="arp-header-card">
          <div className="arp-header-cover" />
          <div className="arp-header-body">
            <div>
              <div className="arp-eyebrow">لوحة الإدارة</div>
              <h1 className="arp-title">إدارة التقييمات</h1>
              <p className="arp-subtitle">عرض وحذف تقييمات المستخدمين لجميع المحتويات</p>
            </div>
          </div>
        </div>

        {/* ── KPI Cards ── */}
        <div className="arp-kpis">
          {loading ? (
            [1,2,3,4].map(i => (
              <div key={i} className="arp-kpi">
                <div className="arp-skel" style={{ width: 28, height: 28, borderRadius: 8 }} />
                <div className="arp-skel" style={{ width: "55%", height: 11, marginTop: 2 }} />
                <div className="arp-skel" style={{ width: "40%", height: 32 }} />
                <div className="arp-skel" style={{ width: "70%", height: 10 }} />
              </div>
            ))
          ) : (
            [
              { icon: "⭐", label: "إجمالي التقييمات", value: totalReviews, sub: "عبر كل المحتويات" },
              { icon: "📊", label: "متوسط التقييم العام", value: totalAvg.toFixed(1), sub: <Stars value={totalAvg} /> },
              { icon: "📚", label: "محتوى مُقيَّم", value: contentStats.length, sub: `${contentStats.length} من أصل ${totalContentCount} لديها تقييم واحد عالأقل`, },
              { icon: "🏆", label: "نسبة 5 نجوم", value: `${fiveStarPct}%`, sub: `${totalFiveStars} تقييم ممتاز` },
            ].map((k, i) => (
              <motion.div
                key={i} className="arp-kpi"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.45, ease: [0.22,1,0.36,1] }}
              >
                <span style={{ fontSize: "1.4rem", lineHeight: 1 }}>{k.icon}</span>
                <div className="arp-kpi-label">{k.label}</div>
                <div className="arp-kpi-value">{k.value}</div>
                <div className="arp-kpi-sub">{k.sub}</div>
              </motion.div>
            ))
          )}
        </div>

        {/* ── Per-content stats ── */}
        {(loading || contentStats.length > 0) && (
          <>
            <div className="arp-section-label">
              <span>📊</span> تفاصيل التقييمات لكل محتوى
              {selectedContent !== "ALL" && (
                <button
                  onClick={() => setSelectedContent("ALL")}
                  style={{ fontSize: "0.72rem", background: "rgba(140,106,93,0.08)", border: "1px solid rgba(140,106,93,0.15)", borderRadius: 100, padding: "3px 10px", color: "#8C6A5D", cursor: "pointer", fontFamily: "'Noto Naskh Arabic', serif", fontWeight: 700 }}
                >
                  × إلغاء التصفية
                </button>
              )}
            </div>
            <div className="arp-content-scroll">
                {loading
                      ? Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="arp-content-card" style={{ cursor: "default" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                        <div className="arp-skel" style={{ width: 48, height: 48, borderRadius: "50%", flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                            <div className="arp-skel" style={{ width: "35%", height: 9, animationDelay: `${i * 0.08}s` }} />
                            <div className="arp-skel" style={{ width: "85%", height: 16, animationDelay: `${i * 0.1}s` }} />
                        </div>
                        </div>
                        {Array.from({ length: 5 }).map((_, j) => (
                        <div key={j} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                            <div className="arp-skel" style={{ width: 10, height: 8, borderRadius: 99 }} />
                            <div className="arp-skel" style={{ flex: 1, height: 5, borderRadius: 99 }} />
                            <div className="arp-skel" style={{ width: 12, height: 8, borderRadius: 4 }} />
                        </div>
                        ))}
                        <div className="arp-skel" style={{ width: "50%", height: 10, marginTop: 8 }} />
                    </div>
                    ))
                : contentStats.slice(0, statsPage * STATS_PAGE_SIZE).map((s, i) => (
                <motion.div
                  key={s.content_id}
                  className={`arp-content-card ${selectedContent === s.content_id ? "selected" : ""}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.4 }}
                  onClick={() => {
                    const next = selectedContent === s.content_id ? "ALL" : s.content_id;
                    setSelectedContent(next);
                    setReviewsPage(1);
                    if (next !== "ALL") loadReviewsForContent(s.content_id, s.content_title, s.content_type);
                  }}
                >
                  {/* Top: donut + title */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    <div style={{ position: "relative", flexShrink: 0, width: 48, height: 48 }}>
                      <svg width="48" height="48" viewBox="0 0 64 64" style={{ transform: "rotate(-90deg)" }}>
                        <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(140,106,93,0.1)" strokeWidth="7" />
                        <circle cx="32" cy="32" r="22" fill="none"
                          stroke="url(#dg-{s.content_id})" strokeWidth="7"
                          strokeDasharray={`${(s.avg_rating / 5) * 2 * Math.PI * 22} ${2 * Math.PI * 22}`}
                          strokeLinecap="round"
                        />
                        <defs>
                          <linearGradient id={`dg-${s.content_id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#F59E0B" />
                            <stop offset="100%" stopColor="#FBBF24" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Amiri', serif", fontSize: "0.78rem", fontWeight: 700, color: "#3D2218" }}>
                        {s.avg_rating.toFixed(1)}
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "0.62rem", fontWeight: 700, color: "#D9B8AE", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 2 }}>
                        {typeLabel[s.content_type] ?? s.content_type}
                      </div>
                      <div style={{ fontFamily: "'Amiri', serif", fontSize: "0.88rem", fontWeight: 700, color: "#3D2218", lineHeight: 1.25, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                        {s.content_title}
                      </div>
                    </div>
                  </div>
                  {/* Compact bars */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    {[
                      { star: 5, count: s.five },
                      { star: 4, count: s.four },
                      { star: 3, count: s.three },
                      { star: 2, count: s.two },
                      { star: 1, count: s.one },
                    ].map(b => <RatingBar key={b.star} star={b.star} count={b.count} total={s.review_count} />)}
                  </div>
                  <div style={{ marginTop: 8, fontSize: "0.68rem", color: "#B89088", display: "flex", alignItems: "center", gap: 4 }}>
                    <Stars value={s.avg_rating} size="0.65rem" />
                    <span>{s.review_count} تقييم</span>
                    {selectedContent === s.content_id && <span style={{ marginRight: "auto", color: "#7e5646", fontWeight: 700 }}>✓ محدد</span>}
                  </div>
                </motion.div>
              ))}
           
            </div>
            {/* Scroll hint on mobile */}
            <p style={{ fontSize: "0.72rem", color: "#D9B8AE", marginBottom: 8, display: "block" }}
               className="arp-scroll-hint">
              ← مرّري لعرض المزيد ({contentStats.length} محتوى)
            </p>
          </>
        )}

        {/* ── Toolbar ── */}
        <div className="arp-toolbar">
          <input
            className="arp-search"
            placeholder="ابحث باسم المستخدم، التعليق، أو المحتوى..."
            value={search}
            onChange={e => { setSearch(e.target.value); setReviewsPage(1); }}
          />
          <select className="arp-select" value={filterStar} onChange={e => setFilterStar(e.target.value === "ALL" ? "ALL" : Number(e.target.value))}>
            <option value="ALL">كل النجوم</option>
            {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} ★</option>)}
          </select>
          <select className="arp-select" value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="ALL">كل الأنواع</option>
            {contentTypes.map(t => <option key={t} value={t}>{typeLabel[t] ?? t}</option>)}
          </select>
          <select className="arp-select" value={sortBy} onChange={e => setSortBy(e.target.value as "newest" | "oldest" | "lowest" | "highest")}>
            <option value="newest">الأحدث</option>
            <option value="oldest">الأقدم</option>
            <option value="highest">الأعلى تقييمًا</option>
            <option value="lowest">الأدنى تقييمًا</option>
          </select>
        </div>

        {/* ── Reviews list ── */}
        <div className="arp-reviews-wrap">
          <div className="arp-reviews-head">
            <div className="arp-reviews-title">جميع التقييمات</div>
            <span className="arp-count-pill">{filtered.length} تقييم</span>
          </div>

          {/* Load all reviews nudge when no content selected */}
          {selectedContent === "ALL" && allReviews.length === 0 && !loading && (
            <div style={{ padding: "20px 22px", background: "rgba(255,247,242,0.5)", borderBottom: "1px solid rgba(138,96,73,0.07)", fontSize: "0.82rem", color: "#8C6A5D", display: "flex", alignItems: "center", gap: 8 }}>
              <span>💡</span>
              انقري على بطاقة محتوى أعلاه لتحميل تقييماتها وعرضها هنا
            </div>
          )}

        {loadingReviews && (
            <>
                {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} style={{ padding: "18px 22px", borderBottom: "1px solid rgba(138,96,73,0.05)", display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="arp-skel" style={{ width: 80, height: 14, animationDelay: `${i * 0.08}s` }} />
                        <div className="arp-skel" style={{ width: 65, height: 14, borderRadius: 99, animationDelay: `${i * 0.08}s` }} />
                        <div className="arp-skel" style={{ width: 90, height: 20, borderRadius: 100, animationDelay: `${i * 0.1}s` }} />
                    </div>
                    <div className="arp-skel" style={{ width: 60, height: 12, animationDelay: `${i * 0.1}s` }} />
                    </div>
                    <div className="arp-skel" style={{ width: `${50 + i * 12}%`, height: 14, animationDelay: `${i * 0.08}s` }} />
                    <div className="arp-skel" style={{ width: 64, height: 28, borderRadius: 10 }} />
                </div>
                ))}
            </>
            )}
          {filtered.length === 0 && allReviews.length > 0 ? (
            <div className="arp-empty">لا توجد نتائج مطابقة</div>
          ) : filtered.length === 0 ? null : (
            <AnimatePresence mode="popLayout">
              {filtered.slice(0, reviewsPage * REVIEWS_PAGE_SIZE).map((r, i) => (
                <motion.div
                  key={r.id}
                  layout
                  className="arp-review-row"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 40 }}
                  transition={{ delay: i * 0.02, duration: 0.3 }}
                >
                  {/* Meta row */}
                  <div className="arp-review-meta">
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <span className="arp-reviewer">{r.display_name ?? "مستخدمة"}</span>
                      <Stars value={r.rating} />
                      <span className="arp-content-tag">
                        {typeLabel[r.content_type] ?? r.content_type} · {r.content_title}
                      </span>
                    </div>
                    <span className="arp-review-date">
                      {new Date(r.created_at).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric" })}
                      {r.updated_at !== r.created_at && <span style={{ marginRight: 5, opacity: 0.6 }}>(معدّل)</span>}
                    </span>
                  </div>

                  {/* Comment */}
                  {r.comment && (
                    <div className="arp-review-comment">{r.comment}</div>
                  )}

                  {/* Actions */}
                  <div className="arp-review-actions">
                    {confirmId === r.id ? (
                      <>
                        <span style={{ fontSize: "0.78rem", color: "#DC2626", fontWeight: 700 }}>هل أنتِ متأكدة؟</span>
                        <button
                          className="arp-btn-confirm"
                          onClick={() => deleteReview(r.id, r.content_id)}
                          disabled={deleting === r.id}
                        >
                          {deleting === r.id ? "جارٍ الحذف..." : "🗑 نعم، احذف"}
                        </button>
                        <button className="arp-btn-cancel" onClick={() => setConfirmId(null)}>
                          إلغاء
                        </button>
                      </>
                    ) : (
                      <button
                        className="arp-btn-delete"
                        onClick={() => setConfirmId(r.id)}
                      >
                        🗑 حذف
                      </button>
                    )}
                    <button
                      style={{ fontSize: "0.72rem", color: "#8C6A5D", background: "none", border: "none", cursor: "pointer", padding: "4px 8px", fontFamily: "'Noto Naskh Arabic', serif" }}
                      onClick={() => navigate(`/content/${r.content_id}/reviews`)}
                    >
                      عرض كل تقييمات هذا المحتوى ←
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
          {/* Load more reviews */}
          {filtered.length > reviewsPage * REVIEWS_PAGE_SIZE && (
            <div style={{ padding: "16px 22px", borderTop: "1px solid rgba(138,96,73,0.07)", textAlign: "center" }}>
              <button
                onClick={() => setReviewsPage(p => p + 1)}
                style={{
                  padding: "10px 28px", borderRadius: 13,
                  border: "1.5px solid rgba(138,96,73,0.15)",
                  background: "rgba(255,247,242,0.8)", color: "#7e5646",
                  fontFamily: "'Noto Naskh Arabic', serif",
                  fontSize: "0.85rem", fontWeight: 700, cursor: "pointer",
                  width: "100%",
                }}
              >
                تحميل المزيد — {filtered.length - reviewsPage * REVIEWS_PAGE_SIZE} تقييم متبقي
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Toast ── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className={`arp-toast ${toast.ok ? "arp-toast-ok" : "arp-toast-err"}`}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AdminReviewsPage;