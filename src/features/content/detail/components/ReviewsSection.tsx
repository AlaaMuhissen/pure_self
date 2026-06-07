/**
 * ReviewsSection.tsx — features/content/detail/components
 *
 * The inline reviews block shown at the bottom of ContentDetailPage.
 * Shows:
 *   - Average rating + count
 *   - "View all" link → ContentReviewsPage
 *   - Write / edit review form (if user can review)
 *   - A short list of recent reviews (not paginated here — full list on /reviews)
 *
 * Uses shared StarRow, ReviewForm, and useReviews.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { Review, ReviewStats } from '../../../../types';
import StarRow    from '../../shared/components/StarRow';
import ReviewForm from '../../shared/components/ReviewForm';
import styles  from '../detail.module.css';
import shared  from '../../shared/content.module.css';

interface Props {
  contentId: string;
  userId: string | undefined;
  displayName: string | null;
  reviews: Review[];
  stats: ReviewStats;
  loading: boolean;
  canReview: boolean | null;
  // Form state (from useReviews)
  rating: number;
  comment: string;
  editMode: boolean;
  submitting: boolean;
  reviewError: string;
  myExistingReview: Review | null;
  onRatingChange: (v: number) => void;
  onCommentChange: (v: string) => void;
  onSubmit: () => void;
  onCancelEdit: () => void;
  onStartEdit: () => void;
  onDelete: () => void;
}

const ReviewsSection: React.FC<Props> = ({
  contentId, userId,
  reviews, stats, loading, canReview,
  rating, comment, editMode, submitting, reviewError,
  myExistingReview,
  onRatingChange, onCommentChange, onSubmit, onCancelEdit, onStartEdit, onDelete,
}) => {
  const navigate = useNavigate();

  return (
    <motion.div
      className={styles.section}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.5 }}
    >
      {/* Section header */}
      <div className={styles.sectionHead}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: 10 }}>
          <div className={styles.sectionTitle}><span>⭐</span> التقييمات والتعليقات</div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {/* Average rating summary */}
            {stats.review_count > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: "'Amiri', serif", fontSize: '2rem', fontWeight: 700, color: '#3d2218', lineHeight: 1 }}>
                  {stats.avg_rating}
                </span>
                <div>
                  <StarRow value={Math.round(stats.avg_rating ?? 0)} readonly />
                  <div style={{ fontSize: '0.78rem', color: '#b89088', marginTop: 2 }}>
                    {stats.review_count} تقييم
                  </div>
                </div>
              </div>
            )}

            {/* Link to full reviews page */}
            <button
              className={styles.viewAllBtn}
              onClick={() => navigate(`/content/${contentId}/reviews`)}
            >
              عرض الكل ←
            </button>
          </div>
        </div>
      </div>

      <div className={styles.sectionBody} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Write form — shown when user can review and has no existing review */}
        {canReview && !myExistingReview && (
          <ReviewForm
            rating={rating}
            comment={comment}
            onRatingChange={onRatingChange}
            onCommentChange={onCommentChange}
            onSubmit={() => onSubmit()}
            isEditing={false}
            submitting={submitting}
            error={reviewError}
          />
        )}

        {/* Edit form — shown when user is editing their existing review */}
        {canReview && myExistingReview && editMode && (
          <ReviewForm
            rating={rating}
            comment={comment}
            onRatingChange={onRatingChange}
            onCommentChange={onCommentChange}
            onSubmit={() => onSubmit()}
            onCancel={onCancelEdit}
            isEditing={true}
            submitting={submitting}
            error={reviewError}
          />
        )}

        {/* Reviews list */}
        {loading ? (
          <div className={shared.emptyState}>جارٍ التحميل...</div>
        ) : reviews.length === 0 ? (
          <div className={shared.emptyState}>لا توجد تقييمات بعد. كوني أول من يقيّم! ✨</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {reviews.map(r => {
              const isMe = r.internal_user_id === userId;
              return (
                <div
                  key={r.id}
                  className={`${shared.reviewCard} ${isMe ? shared.reviewCardMine : ''}`}
                >
                  <div className={shared.reviewHeader}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={shared.reviewerName}>{r.display_name ?? 'مستخدمة'}</span>
                      <StarRow value={r.rating} readonly size="0.95rem" />
                    </div>
                    <span className={shared.reviewDate}>
                      {new Date(r.created_at).toLocaleDateString('ar-SA', {
                        year: 'numeric', month: 'short', day: 'numeric',
                      })}
                    </span>
                  </div>

                  {r.comment && <div className={shared.reviewComment}>{r.comment}</div>}

                  {/* Edit / delete actions for own review */}
                  {isMe && !editMode && (
                    <div className={shared.reviewActions}>
                      <button className={`${shared.btnXs} ${shared.btnXsEdit}`} onClick={onStartEdit}>
                        ✏️ تعديل
                      </button>
                      <button
                        className={`${shared.btnXs} ${shared.btnXsDelete}`}
                        onClick={onDelete}
                        disabled={submitting}
                      >
                        {submitting ? '...' : '🗑 حذف'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ReviewsSection;