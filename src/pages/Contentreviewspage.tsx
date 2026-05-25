// src/pages/ContentReviewsPage/ContentReviewsPage.tsx
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@clerk/clerk-react";

import { apiFetch } from "../lib/api";
import { useSession } from "../hooks/useSession";

/* ─── Types ─── */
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
type ReviewStats  = { avg_rating: number | null; review_count: number };
type ReviewsResponse = { reviews: Review[]; stats: ReviewStats };
type ContentMeta  = { id: string; title: string; type: string; image_url: string | null };

/* ─── Star row ─── */
const StarRow = ({
  value,
  onChange,
  readonly = false,
  size = "1.4rem",
}: {
  value: number;
  onChange?: (v: number) => void;
  readonly?: boolean;
  size?: string;
}) => {
  const [hovered, setHovered] = useState(0);
  return (
    <div style={{ display: "flex", gap: 3 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          onClick={() => !readonly && onChange?.(n)}
          onMouseEnter={() => !readonly && setHovered(n)}
          onMouseLeave={() => !readonly && setHovered(0)}
          style={{
            fontSize: size,
            cursor: readonly ? "default" : "pointer",
            color:
              n <= (hovered || value) ? "#F59E0B" : "rgba(140,106,93,0.18)",
            transition: "color 0.12s",
            lineHeight: 1,
            userSelect: "none",
          }}
        >
          ★
        </span>
      ))}
    </div>
  );
};

/* ─── Rating bar (for the breakdown) ─── */
const RatingBar = ({ star, count, total }: { star: number; count: number; total: number }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8, direction: "rtl" }}>
    <span style={{ fontSize: "0.78rem", color: "#8C6A5D", width: 14, textAlign: "center", fontWeight: 700 }}>{star}</span>
    <span style={{ fontSize: "0.78rem", color: "#F59E0B" }}>★</span>
    <div style={{ flex: 1, height: 6, borderRadius: 99, background: "rgba(140,106,93,0.1)", overflow: "hidden" }}>
      <div
        style={{
          height: "100%",
          width: total > 0 ? `${(count / total) * 100}%` : "0%",
          background: "linear-gradient(90deg, #F59E0B, #FBBF24)",
          borderRadius: 99,
          transition: "width 0.6s ease",
        }}
      />
    </div>
    <span style={{ fontSize: "0.75rem", color: "#B89088", width: 20, textAlign: "left" }}>{count}</span>
  </div>
);

/* ─── Page ─── */
const ContentReviewsPage: React.FC = () => {
  const { id }       = useParams<{ id: string }>();
  const navigate     = useNavigate();
  const { getToken } = useAuth();
  const { appUser, isAdmin, isSubscribed }  = useSession();

  /* content meta */
  const [meta, setMeta]       = useState<ContentMeta | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(true);

  /* reviews */
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats]     = useState<ReviewStats>({ avg_rating: null, review_count: 0 });
  const [loadingR, setLoadingR] = useState(true);

  /* form */
  const [myRating, setMyRating]   = useState(0);
  const [myComment, setMyComment] = useState("");
  const [editMode, setEditMode]   = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  /* sort */
  const [sort, setSort] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");

  /* ── fetch content meta ── */
  useEffect(() => {
    if (!id) return;
    setLoadingMeta(true);
    apiFetch<{ item: ContentMeta }>(`/content/${id}`)
      .then((r) => setMeta(r?.item ?? null))
      .catch(() => setMeta(null))
      .finally(() => setLoadingMeta(false));
  }, [id]);

  /* ── fetch reviews ── */
  const fetchReviews = useCallback(async () => {
    if (!id) return;
    setLoadingR(true);
    try {
      const token = await getToken().catch(() => null);
      const res = await apiFetch<ReviewsResponse>(`/content/${id}/reviews`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setReviews(res?.reviews ?? []);
      setStats(res?.stats ?? { avg_rating: null, review_count: 0 });
    } finally {
      setLoadingR(false);
    }
  }, [id, getToken]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  /* ── derived ── */
  // Match by internal_user_id (DB uuid) — same as appUser.id from /me
  const myExistingReview = reviews.find((r) => r.internal_user_id === appUser?.id) ?? null;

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

  const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
  }));

  const sorted = [...reviews].sort((a, b) => {
    if (sort === "newest")  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (sort === "oldest")  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    if (sort === "highest") return b.rating - a.rating;
    if (sort === "lowest")  return a.rating - b.rating;
    return 0;
  });

  /* ── handlers ── */
  const submitReview = async () => {
    if (!id || myRating === 0) { setFormError("اختاري تقييمًا من 1 إلى 5"); return; }
    setSubmitting(true); setFormError(""); setSuccessMsg("");
    try {
      const token  = await getToken().catch(() => null);
      const method = editMode ? "PUT" : "POST";
      const url    = editMode ? `/content/${id}/reviews/mine` : `/content/${id}/reviews`;
      await apiFetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          rating: myRating,
          comment: myComment.trim() || null,
          display_name: appUser?.name ?? null,
        }),
      });
      setMyRating(0); setMyComment(""); setEditMode(false);
      setSuccessMsg(editMode ? "تم تعديل تقييمك ✓" : "شكرًا! تم إرسال تقييمك ✓");
      await fetchReviews();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "حدث خطأ، حاولي مجددًا");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteReview = async () => {
    if (!id || !myExistingReview) return;
    setSubmitting(true);
    try {
      const token = await getToken().catch(() => null);
      await apiFetch(`/content/${id}/reviews/mine`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setSuccessMsg("تم حذف تقييمك");
      await fetchReviews();
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = () => {
    if (!myExistingReview) return;
    setMyRating(myExistingReview.rating);
    setMyComment(myExistingReview.comment ?? "");
    setEditMode(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ─── Render ─── */
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

        .crp-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          background: #FFF7F2;
          min-height: 100dvh;
          padding: 24px clamp(16px, 4vw, 32px) 100px;
          box-sizing: border-box;
        }

        /* top bar */
        .crp-topbar {
          display: flex; align-items: center; gap: 12px;
          margin-bottom: 24px; flex-wrap: wrap;
        }
        .crp-back {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 9px 18px; border-radius: 100px;
          border: 1.5px solid rgba(140,106,93,0.22);
          background: rgba(255,247,242,0.9);
          color: #8C6A5D; font-size: 0.82rem; font-weight: 700;
          cursor: pointer; font-family: 'Noto Naskh Arabic', serif;
          transition: all 0.2s;
        }
        .crp-back:hover { background: rgba(140,106,93,0.08); transform: translateX(3px); }
        .crp-breadcrumb {
          font-size: 0.8rem; color: #B89088;
          display: flex; align-items: center; gap: 6px;
        }
        .crp-breadcrumb-link {
          color: #8C6A5D; font-weight: 700; cursor: pointer; text-decoration: none;
        }
        .crp-breadcrumb-link:hover { text-decoration: underline; }

        /* layout */
        .crp-layout {
          max-width: 900px; margin: 0 auto;
          display: grid; grid-template-columns: 1fr;
          gap: 20px;
        }
        @media (min-width: 720px) {
          .crp-layout { grid-template-columns: 320px 1fr; align-items: start; }
        }

        /* ── Left panel (stats + form) ── */
        .crp-panel {
          display: flex; flex-direction: column; gap: 16px;
        }

        /* content mini card */
        .crp-content-card {
          background: white; border-radius: 20px;
          border: 1px solid rgba(140,106,93,0.1);
          overflow: hidden;
          box-shadow: 0 2px 16px rgba(140,106,93,0.06);
        }
        .crp-content-img {
          width: 100%; aspect-ratio: 16/7; object-fit: cover;
          display: block;
        }
        .crp-content-img-placeholder {
          width: 100%; aspect-ratio: 16/7;
          background: rgba(140,106,93,0.06);
          display: flex; align-items: center; justify-content: center;
          font-size: 3rem; opacity: 0.35;
        }
        .crp-content-info { padding: 14px 16px; }
        .crp-content-type {
          font-size: 0.72rem; font-weight: 700; letter-spacing: 0.1em;
          color: #D9B8AE; text-transform: uppercase; margin-bottom: 4px;
        }
        .crp-content-title {
          font-family: 'Amiri', serif; font-size: 1.05rem;
          font-weight: 700; color: #3D2218; line-height: 1.3;
        }

        /* stats card */
        .crp-stats-card {
          background: white; border-radius: 20px;
          border: 1px solid rgba(140,106,93,0.1);
          padding: 20px;
          box-shadow: 0 2px 16px rgba(140,106,93,0.06);
        }
        .crp-stats-top {
          display: flex; align-items: center; gap: 14px; margin-bottom: 16px;
        }
        .crp-avg-big {
          font-family: 'Amiri', serif; font-size: 3.2rem;
          font-weight: 700; color: #3D2218; line-height: 1;
        }
        .crp-avg-label { font-size: 0.78rem; color: #B89088; margin-top: 4px; }
        .crp-bars { display: flex; flex-direction: column; gap: 5px; }

        /* form card */
        .crp-form-card {
          background: white; border-radius: 20px;
          border: 1px solid rgba(140,106,93,0.1);
          padding: 20px;
          box-shadow: 0 2px 16px rgba(140,106,93,0.06);
        }
        .crp-form-title {
          font-family: 'Amiri', serif; font-size: 1.05rem;
          font-weight: 700; color: #3D2218; margin-bottom: 14px;
        }
        .crp-form-label { font-size: 0.8rem; color: #8C6A5D; font-weight: 700; margin-bottom: 6px; }
        .crp-textarea {
          width: 100%; min-height: 90px; resize: vertical;
          border: 1.5px solid rgba(140,106,93,0.18);
          border-radius: 12px; padding: 12px;
          font-family: 'Noto Naskh Arabic', serif; font-size: 0.9rem;
          color: #3D2218; background: rgba(255,247,242,0.5);
          box-sizing: border-box; direction: rtl; outline: none;
          transition: border-color 0.2s; margin-top: 10px;
        }
        .crp-textarea:focus { border-color: rgba(140,106,93,0.45); }
        .crp-form-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
        .crp-form-error   { font-size: 0.8rem; color: #DC2626; margin-top: 6px; }
        .crp-form-success {
          font-size: 0.85rem; color: #059669; font-weight: 700;
          background: rgba(16,185,129,0.08); border: 1px solid rgba(16,185,129,0.2);
          border-radius: 10px; padding: 10px 14px; margin-top: 8px;
        }
        .crp-login-nudge {
          text-align: center; padding: 16px;
          font-size: 0.875rem; color: #8C6A5D; line-height: 1.6;
        }
        .crp-login-nudge button {
          display: block; width: 100%; margin-top: 10px;
        }

        /* existing review display */
        .crp-my-review {
          background: rgba(255,247,242,0.7);
          border: 1.5px solid rgba(140,106,93,0.18);
          border-radius: 14px; padding: 14px; margin-bottom: 14px;
        }
        .crp-my-review-label {
          font-size: 0.72rem; font-weight: 700; letter-spacing: 0.1em;
          text-transform: uppercase; color: #D9B8AE; margin-bottom: 8px;
        }
        .crp-my-review-comment {
          font-size: 0.875rem; color: #3D2218; line-height: 1.6;
          white-space: pre-wrap; margin-top: 6px;
        }
        .crp-my-review-actions { display: flex; gap: 6px; margin-top: 10px; }

        /* ── Right panel (reviews list) ── */
        .crp-list-panel { display: flex; flex-direction: column; gap: 14px; }

        .crp-list-header {
          display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
        }
        .crp-list-title {
          font-family: 'Amiri', serif; font-size: 1.2rem;
          font-weight: 700; color: #3D2218;
        }
        .crp-sort-row { display: flex; gap: 6px; flex-wrap: wrap; }
        .crp-sort-btn {
          padding: 6px 14px; border-radius: 100px;
          font-size: 0.75rem; font-weight: 700; cursor: pointer;
          font-family: 'Noto Naskh Arabic', serif; transition: all 0.18s;
          border: 1.5px solid rgba(140,106,93,0.18);
        }
        .crp-sort-btn-active {
          background: linear-gradient(135deg, #8C6A5D, #D9B8AE);
          color: white; border-color: transparent;
        }
        .crp-sort-btn-inactive {
          background: white; color: #8C6A5D;
        }
        .crp-sort-btn-inactive:hover { background: rgba(140,106,93,0.06); }

        .crp-review-card {
          background: white; border-radius: 18px;
          border: 1px solid rgba(140,106,93,0.09);
          padding: 18px 20px;
          box-shadow: 0 2px 12px rgba(140,106,93,0.05);
          display: flex; flex-direction: column; gap: 8px;
        }
        .crp-review-card-mine {
          border-color: rgba(140,106,93,0.25);
          background: rgba(255,247,242,0.6);
        }
        .crp-review-header {
          display: flex; align-items: flex-start;
          justify-content: space-between; gap: 10px; flex-wrap: wrap;
        }
        .crp-reviewer-name { font-weight: 700; color: #3D2218; font-size: 0.9rem; }
        .crp-reviewer-you  {
          font-size: 0.7rem; background: rgba(140,106,93,0.1);
          color: #8C6A5D; padding: 2px 8px; border-radius: 100px;
          font-weight: 700; margin-right: 6px; vertical-align: middle;
        }
        .crp-review-date { font-size: 0.75rem; color: #B89088; white-space: nowrap; }
        .crp-review-comment {
          color: #3D2218; font-size: 0.9rem; line-height: 1.75;
          white-space: pre-wrap;
        }
        .crp-review-actions { display: flex; gap: 6px; }

        .crp-empty {
          text-align: center; padding: 48px 20px;
          background: white; border-radius: 20px;
          border: 1px dashed rgba(140,106,93,0.18);
          color: #B89088; font-size: 0.9rem; line-height: 1.8;
        }
        .crp-empty-icon { font-size: 2.5rem; margin-bottom: 8px; }

        /* shared buttons */
        .crp-btn-primary {
          display: inline-flex; align-items: center; justify-content: center; gap: 7px;
          padding: 12px 22px; border-radius: 14px;
          background: linear-gradient(135deg, #8C6A5D 0%, #D9B8AE 100%);
          color: white; border: none; font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.875rem; font-weight: 700; cursor: pointer;
          box-shadow: 0 4px 16px rgba(140,106,93,0.28);
          transition: all 0.2s; position: relative; overflow: hidden;
        }
        .crp-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; transform: none !important; }
        .crp-btn-primary:hover:not(:disabled) { box-shadow: 0 6px 24px rgba(140,106,93,0.38); transform: translateY(-1px); }

        .crp-btn-outline {
          display: inline-flex; align-items: center; justify-content: center; gap: 7px;
          padding: 11px 18px; border-radius: 14px;
          background: white; color: #3D2218;
          border: 1.5px solid rgba(140,106,93,0.2);
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.875rem; font-weight: 700; cursor: pointer;
          transition: all 0.18s;
        }
        .crp-btn-outline:hover { background: rgba(140,106,93,0.05); border-color: rgba(140,106,93,0.35); }

        .crp-btn-xs {
          font-size: 0.75rem; padding: 5px 13px; border-radius: 10px;
          cursor: pointer; font-family: 'Noto Naskh Arabic', serif;
          font-weight: 700; border: none; transition: all 0.18s;
        }
        .crp-btn-xs-edit   { background: rgba(140,106,93,0.1); color: #8C6A5D; }
        .crp-btn-xs-edit:hover { background: rgba(140,106,93,0.18); }
        .crp-btn-xs-delete { background: rgba(239,68,68,0.08); color: #DC2626; }
        .crp-btn-xs-delete:hover { background: rgba(239,68,68,0.15); }
        .crp-btn-xs:disabled { opacity: 0.5; cursor: not-allowed; }

        @media (max-width: 719px) {
          .crp-root { padding-top: 16px; }
        }
      `}</style>

      <div className="crp-root">

        {/* ── Top bar ── */}
        <div className="crp-topbar">
          <button className="crp-back" onClick={() => navigate(`/content/${id}`)}>
            → العودة للمحتوى
          </button>
          <div className="crp-breadcrumb">
            <span
              className="crp-breadcrumb-link"
              onClick={() => navigate("/home")}
            >المكتبة</span>
            <span>›</span>
            {loadingMeta ? (
              <span>...</span>
            ) : (
              <span
                className="crp-breadcrumb-link"
                onClick={() => navigate(`/content/${id}`)}
              >
                {meta?.title ?? "المحتوى"}
              </span>
            )}
            <span>›</span>
            <span>التقييمات</span>
          </div>
        </div>

        {/* ── Main layout ── */}
        <div className="crp-layout">

          {/* ══ Left panel ══ */}
          <div className="crp-panel">

            {/* Content mini-card */}
            {meta && (
              <motion.div
                className="crp-content-card"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                style={{ cursor: "pointer" }}
                onClick={() => navigate(`/content/${id}`)}
              >
                {meta.image_url ? (
                  <img src={meta.image_url} alt={meta.title} className="crp-content-img" />
                ) : (
                  <div className="crp-content-img-placeholder">
                    {meta.type === "video" ? "🎬" : meta.type === "book" ? "📖" : meta.type === "article" ? "📝" : "🧘‍♀️"}
                  </div>
                )}
                <div className="crp-content-info">
                  <div className="crp-content-type">{meta.type}</div>
                  <div className="crp-content-title">{meta.title}</div>
                </div>
              </motion.div>
            )}

            {/* Stats card */}
            <motion.div
              className="crp-stats-card"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              {stats.review_count === 0 ? (
                <div style={{ textAlign: "center", color: "#B89088", fontSize: "0.875rem", padding: "8px 0" }}>
                  لا توجد تقييمات بعد
                </div>
              ) : (
                <>
                  <div className="crp-stats-top">
                    <div>
                      <div className="crp-avg-big">{stats.avg_rating}</div>
                      <StarRow value={Math.round(stats.avg_rating ?? 0)} readonly size="1.1rem" />
                      <div className="crp-avg-label">{stats.review_count} تقييم</div>
                    </div>
                    <div className="crp-bars" style={{ flex: 1 }}>
                      {ratingBreakdown.map(({ star, count }) => (
                        <RatingBar key={star} star={star} count={count} total={stats.review_count} />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </motion.div>
         {canReview && (
                /* Form card */
            <motion.div
              className="crp-form-card"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              { myExistingReview && !editMode ? (
                <>
                  <div className="crp-form-title">تقييمك الحالي</div>
                  <div className="crp-my-review">
                    <div className="crp-my-review-label">تقييمك</div>
                    <StarRow value={myExistingReview.rating} readonly size="1.3rem" />
                    {myExistingReview.comment && (
                      <div className="crp-my-review-comment">{myExistingReview.comment}</div>
                    )}
                    <div className="crp-my-review-actions">
                      <button className="crp-btn-xs crp-btn-xs-edit" onClick={startEdit}>✏️ تعديل</button>
                      <button
                        className="crp-btn-xs crp-btn-xs-delete"
                        onClick={deleteReview}
                        disabled={submitting}
                      >
                        {submitting ? "..." : "🗑 حذف"}
                      </button>
                    </div>
                  </div>
                  {successMsg && <div className="crp-form-success">{successMsg}</div>}
                </>
              ) : (
                <>
                  <div className="crp-form-title">
                    {editMode ? "تعديل تقييمك" : "أضيفي تقييمك"}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="crp-form-label" style={{ margin: 0 }}>التقييم *</div>
                    <span style={{ fontSize: "0.72rem", color: myRating === 0 ? "#DC2626" : "#059669", fontWeight: 700, transition: "color 0.2s" }}>
                      {myRating === 0 ? "مطلوب" : "✓"}
                    </span>
                  </div>
                  <StarRow value={myRating} onChange={setMyRating} size="2rem" />
                  <textarea
                    className="crp-textarea"
                    placeholder="شاركي رأيك بالتفصيل (اختياري)..."
                    value={myComment}
                    onChange={(e) => setMyComment(e.target.value)}
                    maxLength={1000}
                  />
                  <div style={{ fontSize: "0.72rem", color: "#D9B8AE", textAlign: "left", marginTop: 2 }}>
                    {myComment.length} / 1000
                  </div>
                  {formError  && <div className="crp-form-error">{formError}</div>}
                  {successMsg && <div className="crp-form-success">{successMsg}</div>}
                  <div className="crp-form-actions">
                    <button
                      className="crp-btn-primary"
                      onClick={submitReview}
                      disabled={submitting || myRating === 0}
                    >
                      {submitting
                        ? "جارٍ الإرسال..."
                        : editMode
                        ? "حفظ التعديل"
                        : "إرسال التقييم ✓"}
                    </button>
                    {editMode && (
                      <button
                        className="crp-btn-outline"
                        onClick={() => { setEditMode(false); setMyRating(0); setMyComment(""); }}
                      >
                        إلغاء
                      </button>
                    )}
                  </div>
                </>
              )}
            </motion.div>
           ) }
          </div>

          {/* ══ Right panel — list ══ */}
          <div className="crp-list-panel">

            <div className="crp-list-header">
              <div className="crp-list-title">
                جميع التقييمات {stats.review_count > 0 && `(${stats.review_count})`}
              </div>
              {stats.review_count > 1 && (
                <div className="crp-sort-row">
                  {(["newest", "oldest", "highest", "lowest"] as const).map((s) => (
                    <button
                      key={s}
                      className={`crp-sort-btn ${sort === s ? "crp-sort-btn-active" : "crp-sort-btn-inactive"}`}
                      onClick={() => setSort(s)}
                    >
                      {{ newest: "الأحدث", oldest: "الأقدم", highest: "الأعلى", lowest: "الأدنى" }[s]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {loadingR ? (
              [1, 2, 3].map((i) => (
                <div
                  key={i}
                  style={{
                    height: 100, borderRadius: 18,
                    background: "linear-gradient(90deg,rgba(140,106,93,0.05) 25%,rgba(140,106,93,0.09) 50%,rgba(140,106,93,0.05) 75%)",
                    backgroundSize: "200% 100%",
                    animation: "crp-shimmer 1.4s infinite",
                  }}
                />
              ))
            ) : sorted.length === 0 ? (
              <div className="crp-empty">
                <div className="crp-empty-icon">⭐</div>
                <div>لا توجد تقييمات بعد</div>
                <div style={{ fontSize: "0.82rem", marginTop: 4 }}>كوني أول من يشارك رأيها!</div>
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                {sorted.map((r, i) => {
                  const isMe = r.internal_user_id === appUser?.id;
                  return (
                    <motion.div
                      key={r.id}
                      layout
                      className={`crp-review-card ${isMe ? "crp-review-card-mine" : ""}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ delay: i * 0.04, duration: 0.35 }}
                    >
                      <div className="crp-review-header">
                        <div>
                          <div className="crp-reviewer-name">
                            {r.display_name ?? "مستخدمة"}
                            {isMe && <span className="crp-reviewer-you">أنتِ</span>}
                          </div>
                          <StarRow value={r.rating} readonly size="0.95rem" />
                        </div>
                        <div className="crp-review-date">
                          {new Date(r.created_at).toLocaleDateString("ar-SA", {
                            year: "numeric", month: "short", day: "numeric",
                          })}
                          {r.updated_at !== r.created_at && (
                            <span style={{ marginRight: 6, opacity: 0.7 }}>(معدّل)</span>
                          )}
                        </div>
                      </div>

                      {r.comment && <div className="crp-review-comment">{r.comment}</div>}

                      {isMe && !editMode && (
                        <div className="crp-review-actions">
                          <button className="crp-btn-xs crp-btn-xs-edit" onClick={startEdit}>✏️ تعديل</button>
                          <button
                            className="crp-btn-xs crp-btn-xs-delete"
                            onClick={deleteReview}
                            disabled={submitting}
                          >
                            {submitting ? "..." : "🗑 حذف"}
                          </button>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}

          </div>

        </div>
      </div>
      <style>{`@keyframes crp-shimmer { to { background-position: -200% 0 } }`}</style>
    </>
  );
};

export default ContentReviewsPage;