/**
 * ContentReviewsPage.tsx — features/content/reviews
 *
 * Full-page reviews view for a single content item.
 * Two-column layout: left panel (mini card + stats + form),
 * right panel (sorted review list).
 *
 * Tree:
 *   ContentReviewsPage
 *   ├── useReviews          (shared) — review list + write/edit/delete
 *   ├── useCanReview        (shared) — access check for review form
 *   ├── useContentReviews           — content meta + sort state
 *   ├── Topbar              — back button + breadcrumb
 *   ├── Left panel
 *   │   ├── Content mini card
 *   │   ├── StatsCard       — average + breakdown bars
 *   │   └── ReviewForm / existing review display
 *   └── ReviewsList         — sorted, animated review cards
 */

import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useSession } from '../../../hooks/useSession';

import { useReviews }         from '../shared/hooks/useReviews';
import { useCanReview }       from '../shared/hooks/useCanReview';
import { useContentReviews }  from './hooks/useContentReviews';
import StatsCard              from './components/StatsCard';
import ReviewsList            from './components/ReviewsList';
import ReviewForm             from '../shared/components/ReviewForm';
import StarRow                from '../shared/components/StarRow';

import shared  from '../shared/content.module.css';
import styles  from './reviews.module.css';

const TYPE_ICONS: Record<string, string> = {
  video: '🎬', book: '📖', article: '📝', session: '🧘‍♀️',
};

const ContentReviewsPage: React.FC = () => {
  const { id }      = useParams<{ id: string }>();
  const navigate    = useNavigate();
  const { appUser, isSubscribed, isAdmin } = useSession();

  // ── Hooks ──
  const reviews = useReviews(id, appUser?.id);
  const { canReview } = useCanReview({
    contentId:    id,
    userId:       appUser?.id,
    isAdmin,
    isSubscribed,
  });
  const { meta, loadingMeta, sort, setSort, sorted } = useContentReviews(id, reviews.reviews);

  return (
    <div className={shared.root} style={{ padding: 24 }}>

      {/* ── Topbar ── */}
      <div className={styles.topbar}>
        <button className={styles.backBtn} onClick={() => navigate(`/content/${id}`)}>
          → العودة للمحتوى
        </button>
        <div className={styles.breadcrumb}>
          <span className={styles.breadcrumbLink} onClick={() => navigate('/home')}>المكتبة</span>
          <span>›</span>
          {loadingMeta ? (
            <span>...</span>
          ) : (
            <span className={styles.breadcrumbLink} onClick={() => navigate(`/content/${id}`)}>
              {meta?.title ?? 'المحتوى'}
            </span>
          )}
          <span>›</span>
          <span>التقييمات</span>
        </div>
      </div>

      {/* ── Two-column layout ── */}
      <div className={styles.layout}>

        {/* ══ Left panel ══ */}
        <div className={styles.panel}>

          {/* Content mini card */}
          {meta && (
            <motion.div
              className={styles.contentCard}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => navigate(`/content/${id}`)}
            >
              {meta.image_url ? (
                <img src={meta.image_url} alt={meta.title} className={styles.contentImg} />
              ) : (
                <div className={styles.contentImgPlaceholder}>
                  {TYPE_ICONS[meta.type] ?? '✨'}
                </div>
              )}
              <div className={styles.contentInfo}>
                <div className={styles.contentType}>{meta.type}</div>
                <div className={styles.contentTitle}>{meta.title}</div>
              </div>
            </motion.div>
          )}

          {/* Stats card */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <StatsCard stats={reviews.stats} reviews={reviews.reviews} />
          </motion.div>

          {/* Form card — only when user can review */}
          {canReview && (
            <motion.div
              className={styles.formCard}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              {reviews.myExistingReview && !reviews.editMode ? (
                // Show existing review with edit/delete actions
                <>
                  <div style={{ fontFamily: "'Amiri', serif", fontSize: '1.05rem', fontWeight: 700, color: '#431217', marginBottom: 14 }}>
                    تقييمك الحالي
                  </div>
                  <div className={styles.myReview}>
                    <div className={styles.myReviewLabel}>تقييمك</div>
                    <StarRow value={reviews.myExistingReview.rating} readonly size="1.3rem" />
                    {reviews.myExistingReview.comment && (
                      <div className={styles.myReviewComment}>{reviews.myExistingReview.comment}</div>
                    )}
                    <div className={styles.myReviewActions}>
                      <button className={`${shared.btnXs} ${shared.btnXsEdit}`} onClick={reviews.startEdit}>
                        ✏️ تعديل
                      </button>
                      <button
                        className={`${shared.btnXs} ${shared.btnXsDelete}`}
                        onClick={reviews.deleteReview}
                        disabled={reviews.submitting}
                      >
                        {reviews.submitting ? '...' : '🗑 حذف'}
                      </button>
                    </div>
                  </div>
                  {reviews.successMsg && (
                    <div className={shared.reviewSuccess}>{reviews.successMsg}</div>
                  )}
                </>
              ) : (
                // Write / edit form
                <ReviewForm
                  rating={reviews.rating}
                  comment={reviews.comment}
                  onRatingChange={reviews.setRating}
                  onCommentChange={reviews.setComment}
                  onSubmit={() => reviews.submit(appUser?.name ?? null)}
                  onCancel={reviews.cancelEdit}
                  isEditing={reviews.editMode}
                  submitting={reviews.submitting}
                  error={reviews.error}
                  successMsg={reviews.successMsg}
                  maxCommentLength={1000}
                />
              )}
            </motion.div>
          )}
        </div>

        {/* ══ Right panel — reviews list ══ */}
        {reviews.loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className={shared.skeleton}
                style={{ height: 100, borderRadius: 18 }}
              />
            ))}
          </div>
        ) : (
          <ReviewsList
            sorted={sorted}
            stats={reviews.stats}
            userId={appUser?.id}
            sort={sort}
            editMode={reviews.editMode}
            submitting={reviews.submitting}
            onSetSort={setSort}
            onStartEdit={reviews.startEdit}
            onDelete={reviews.deleteReview}
          />
        )}

      </div>
    </div>
  );
};

export default ContentReviewsPage;