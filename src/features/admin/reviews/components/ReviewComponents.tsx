/**
 * ReviewComponents.tsx — features/reviews/components
 *
 * All presentational components for the reviews page,
 * grouped in one file since they're small and tightly related.
 *
 * Exports:
 *   Stars            — row of 5 star icons, filled up to `value`
 *   RatingBar        — single animated bar for one star level
 *   KpiCards         — 4 summary metric cards at the top of the page
 *   ContentStatsGrid — scrollable grid of per-content stat cards
 *   ReviewsList      — filterable, paginated list of review rows
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import type { ContentStat, ReviewItem } from '../../../../types';
import { REVIEWS_PAGE_SIZE } from '../hooks/useReviewFilters';
import shared from '../../shared/admin.module.css';
import styles from '../reviews.module.css';
import { TYPE_LABEL } from '../../constants';

// ─────────────────────────────────────────
// Stars
// ─────────────────────────────────────────

/** Renders 5 star icons, filled up to `value` (rounded). */
export const Stars: React.FC<{ value: number; size?: string }> = ({
  value, size = '0.85rem',
}) => (
  <span style={{ display: 'inline-flex', gap: 1 }}>
    {[1, 2, 3, 4, 5].map(n => (
      <span key={n} style={{
        fontSize: size, lineHeight: 1,
        color: n <= Math.round(value) ? '#F59E0B' : 'rgba(245,158,11,0.18)',
      }}>★</span>
    ))}
  </span>
);

// ─────────────────────────────────────────
// RatingBar
// ─────────────────────────────────────────

/** Animated horizontal bar for one star level inside a content stat card. */
export const RatingBar: React.FC<{ star: number; count: number; total: number }> = ({
  star, count, total,
}) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 6, direction: 'ltr' }}>
    <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#8C6A5D', width: 10, textAlign: 'center', flexShrink: 0 }}>{star}</span>
    <span style={{ fontSize: '0.68rem', color: '#F59E0B', flexShrink: 0 }}>★</span>
    <div style={{ flex: 1, height: 5, borderRadius: 99, background: 'rgba(140,106,93,0.08)', overflow: 'hidden' }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: total > 0 ? `${(count / total) * 100}%` : '0%' }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        style={{ height: '100%', background: 'linear-gradient(90deg,#F59E0B,#FBBF24)', borderRadius: 99 }}
      />
    </div>
    <span style={{ fontSize: '0.68rem', color: '#B89088', width: 14, textAlign: 'right', flexShrink: 0 }}>{count}</span>
  </div>
);

// ─────────────────────────────────────────
// KpiCards
// ─────────────────────────────────────────

interface KpiProps {
  loading: boolean;
  totalReviews: number;
  totalAvg: number;
  totalContentCount: number;
  reviewedCount: number;
  fiveStarPct: number;
  totalFiveStars: number;
}

export const KpiCards: React.FC<KpiProps> = ({
  loading, totalReviews, totalAvg,
  totalContentCount, reviewedCount, fiveStarPct, totalFiveStars,
}) => (
  <div className={styles.kpiGrid}>
    {loading ? (
      // Skeleton placeholders while loading
      [1, 2, 3, 4].map(i => (
        <div key={i} className={styles.kpiCard}>
          <div className={shared.skeleton} style={{ width: 28, height: 28, borderRadius: 8 }} />
          <div className={shared.skeleton} style={{ width: '55%', height: 11, marginTop: 2 }} />
          <div className={shared.skeleton} style={{ width: '40%', height: 32 }} />
          <div className={shared.skeleton} style={{ width: '70%', height: 10 }} />
        </div>
      ))
    ) : (
      [
        { icon: '⭐', label: 'إجمالي التقييمات',  value: totalReviews,         sub: 'عبر كل المحتويات' },
        { icon: '📊', label: 'متوسط التقييم العام', value: totalAvg.toFixed(1),  sub: <Stars value={totalAvg} /> },
        { icon: '📚', label: 'محتوى مُقيَّم',      value: reviewedCount,         sub: `${reviewedCount} من أصل ${totalContentCount} لديها تقييم` },
        { icon: '🏆', label: 'نسبة 5 نجوم',        value: `${fiveStarPct}%`,    sub: `${totalFiveStars} تقييم ممتاز` },
      ].map((k, i) => (
        <motion.div
          key={i} className={styles.kpiCard}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.07, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <span style={{ fontSize: '1.4rem', lineHeight: 1 }}>{k.icon}</span>
          <div className={styles.kpiLabel}>{k.label}</div>
          <div className={styles.kpiValue}>{k.value}</div>
          <div className={styles.kpiSub}>{k.sub}</div>
        </motion.div>
      ))
    )}
  </div>
);

// ─────────────────────────────────────────
// ContentStatsGrid
// ─────────────────────────────────────────

interface StatsGridProps {
  loading: boolean;
  stats: ContentStat[];
  selectedContent: string | 'ALL';
  onSelectContent: (id: string | 'ALL') => void;
}

export const ContentStatsGrid: React.FC<StatsGridProps> = ({
  loading, stats, selectedContent, onSelectContent,
}) => (
  <>
    {/* Section label + clear filter button */}
    <div className={styles.sectionLabel}>
      <span>📊</span> تفاصيل التقييمات لكل محتوى
      {selectedContent !== 'ALL' && (
        <button className={styles.clearFilterBtn} onClick={() => onSelectContent('ALL')}>
          × إلغاء التصفية
        </button>
      )}
    </div>

    {/* Horizontally scrollable on mobile, grid on desktop */}
    <div className={styles.statsScroll}>
      {loading
        ? Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={styles.statCard} style={{ cursor: 'default' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div className={shared.skeleton} style={{ width: 48, height: 48, borderRadius: '50%', flexShrink: 0 }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className={shared.skeleton} style={{ width: '35%', height: 9 }} />
                  <div className={shared.skeleton} style={{ width: '85%', height: 16 }} />
                </div>
              </div>
              {Array.from({ length: 5 }).map((_, j) => (
                <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <div className={shared.skeleton} style={{ width: 10, height: 8, borderRadius: 99 }} />
                  <div className={shared.skeleton} style={{ flex: 1, height: 5, borderRadius: 99 }} />
                  <div className={shared.skeleton} style={{ width: 12, height: 8, borderRadius: 4 }} />
                </div>
              ))}
            </div>
          ))
        : stats.map((s, i) => (
            <motion.div
              key={s.content_id}
              className={`${styles.statCard} ${selectedContent === s.content_id ? styles.statCardSelected : ''}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.4 }}
              onClick={() => onSelectContent(selectedContent === s.content_id ? 'ALL' : s.content_id)}
            >
              {/* Donut chart + title */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{ position: 'relative', flexShrink: 0, width: 48, height: 48 }}>
                  <svg width="48" height="48" viewBox="0 0 64 64" style={{ transform: 'rotate(-90deg)' }}>
                    <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(140,106,93,0.1)" strokeWidth="7" />
                    <circle cx="32" cy="32" r="22" fill="none"
                      stroke={`url(#dg-${s.content_id})`} strokeWidth="7"
                      strokeDasharray={`${(s.avg_rating / 5) * 2 * Math.PI * 22} ${2 * Math.PI * 22}`}
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id={`dg-${s.content_id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%"   stopColor="#F59E0B" />
                        <stop offset="100%" stopColor="#FBBF24" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Amiri', serif", fontSize: '0.78rem', fontWeight: 700, color: '#3D2218' }}>
                    {s.avg_rating.toFixed(1)}
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className={styles.statCardType}>{TYPE_LABEL[s.content_type] ?? s.content_type}</div>
                  <div className={styles.statCardTitle}>{s.content_title}</div>
                </div>
              </div>

              {/* Star breakdown bars */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {[
                  { star: 5, count: s.five  },
                  { star: 4, count: s.four  },
                  { star: 3, count: s.three },
                  { star: 2, count: s.two   },
                  { star: 1, count: s.one   },
                ].map(b => <RatingBar key={b.star} star={b.star} count={b.count} total={s.review_count} />)}
              </div>

              {/* Footer: stars + count + selected indicator */}
              <div style={{ marginTop: 8, fontSize: '0.68rem', color: '#B89088', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Stars value={s.avg_rating} size="0.65rem" />
                <span>{s.review_count} تقييم</span>
                {selectedContent === s.content_id && (
                  <span style={{ marginRight: 'auto', color: '#7e5646', fontWeight: 700 }}>✓ محدد</span>
                )}
              </div>
            </motion.div>
          ))
      }
    </div>

    {/* Mobile scroll hint */}
    <p className={styles.scrollHint}>← مرّري لعرض المزيد ({stats.length} محتوى)</p>
  </>
);

// ─────────────────────────────────────────
// ReviewsList
// ─────────────────────────────────────────

interface ReviewsListProps {
  filtered: ReviewItem[];
  allReviews: ReviewItem[];
  loading: boolean;
  loadingMore: boolean;
  reviewsPage: number;
  deleting: string | null;
  confirmId: string | null;
  selectedContent: string | 'ALL';
  onSetConfirmId: (id: string | null) => void;
  onDelete: (reviewId: string, contentId: string) => void;
  onLoadMore: () => void;
}

export const ReviewsList: React.FC<ReviewsListProps> = ({
  filtered, allReviews, loading, loadingMore,
  reviewsPage, deleting, confirmId, selectedContent,
  onSetConfirmId, onDelete, onLoadMore,
}) => {
  const navigate = useNavigate();

  return (
    <div className={styles.reviewsWrap}>
      {/* Header */}
      <div className={styles.reviewsHead}>
        <div className={styles.reviewsTitle}>جميع التقييمات</div>
        <span className={styles.countPill}>{filtered.length} تقييم</span>
      </div>

      {/* Nudge: prompt user to click a content card when nothing is loaded yet */}
      {selectedContent === 'ALL' && allReviews.length === 0 && !loading && (
        <div className={styles.nudge}>
          <span>💡</span>
          انقري على بطاقة محتوى أعلاه لتحميل تقييماتها وعرضها هنا
        </div>
      )}

      {/* Skeleton during lazy load */}
      {loadingMore && Array.from({ length: 3 }).map((_, i) => (
        <div key={i} style={{ padding: '18px 22px', borderBottom: '1px solid rgba(138,96,73,0.05)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className={shared.skeleton} style={{ width: '60%', height: 14 }} />
          <div className={shared.skeleton} style={{ width: '80%', height: 14 }} />
          <div className={shared.skeleton} style={{ width: 64, height: 28, borderRadius: 10 }} />
        </div>
      ))}

      {/* Empty state */}
      {filtered.length === 0 && allReviews.length > 0 && (
        <div className={styles.emptyState}>لا توجد نتائج مطابقة</div>
      )}

      {/* Review rows */}
      {filtered.length > 0 && (
        <AnimatePresence mode="popLayout">
          {filtered.slice(0, reviewsPage * REVIEWS_PAGE_SIZE).map((r, i) => (
            <motion.div
              key={r.id}
              layout
              className={styles.reviewRow}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ delay: i * 0.02, duration: 0.3 }}
            >
              {/* Meta: reviewer, stars, content tag, date */}
              <div className={styles.reviewMeta}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span className={styles.reviewer}>{r.display_name ?? 'مستخدمة'}</span>
                  <Stars value={r.rating} />
                  <span className={styles.contentTag}>
                    {TYPE_LABEL[r.content_type] ?? r.content_type} · {r.content_title}
                  </span>
                </div>
                <span className={styles.reviewDate}>
                  {new Date(r.created_at).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                  {r.updated_at !== r.created_at && <span style={{ marginRight: 5, opacity: 0.6 }}>(معدّل)</span>}
                </span>
              </div>

              {/* Comment body */}
              {r.comment && <div className={styles.reviewComment}>{r.comment}</div>}

              {/* Actions: delete with confirmation */}
              <div className={styles.reviewActions}>
                {confirmId === r.id ? (
                  <>
                    <span style={{ fontSize: '0.78rem', color: '#DC2626', fontWeight: 700 }}>هل أنتِ متأكدة؟</span>
                    <button className={shared.btnDanger} onClick={() => onDelete(r.id, r.content_id)} disabled={deleting === r.id}>
                      {deleting === r.id ? 'جارٍ الحذف...' : '🗑 نعم، احذف'}
                    </button>
                    <button className={shared.btnOutline} style={{ padding: '6px 14px', fontSize: '0.75rem' }} onClick={() => onSetConfirmId(null)}>
                      إلغاء
                    </button>
                  </>
                ) : (
                  <button className={shared.btnDelete} onClick={() => onSetConfirmId(r.id)}>
                    🗑 حذف
                  </button>
                )}
                {/* Link to full review page for this content */}
                <button
                  className={styles.viewAllLink}
                  onClick={() => navigate(`/content/${r.content_id}/reviews`)}
                >
                  عرض كل تقييمات هذا المحتوى ←
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      )}

      {/* Load more button */}
      {filtered.length > reviewsPage * REVIEWS_PAGE_SIZE && (
        <div style={{ padding: '16px 22px', borderTop: '1px solid rgba(138,96,73,0.07)', textAlign: 'center' }}>
          <button className={shared.btnOutline} style={{ width: '100%' }} onClick={onLoadMore}>
            تحميل المزيد — {filtered.length - reviewsPage * REVIEWS_PAGE_SIZE} تقييم متبقي
          </button>
        </div>
      )}
    </div>
  );
};