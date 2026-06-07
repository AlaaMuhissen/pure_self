/**
 * ReviewsList.tsx — features/content/reviews/components
 *
 * The sorted, animated list of review cards on ContentReviewsPage.
 * Includes sort controls when there are multiple reviews.
 *
 * Each card shows:
 *  - Reviewer name + "أنتِ" badge if it's the current user
 *  - Star rating
 *  - Date (and "edited" if updated_at differs)
 *  - Comment body
 *  - Edit / Delete actions for own review
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Review, ReviewStats } from '../../../../types';

import shared  from '../../shared/content.module.css';
import styles  from '../reviews.module.css';
import StarRow from '../../shared/components/StarRow';

const SORT_LABELS = {
  newest:  'الأحدث',
  oldest:  'الأقدم',
  highest: 'الأعلى',
  lowest:  'الأدنى',
} as const;

type SortKey = keyof typeof SORT_LABELS;

interface Props {
  sorted: Review[];
  stats: ReviewStats;
  userId: string | undefined;
  sort: SortKey;
  editMode: boolean;
  submitting: boolean;
  onSetSort: (s: SortKey) => void;
  onStartEdit: () => void;
  onDelete: () => void;
}

const ReviewsList: React.FC<Props> = ({
  sorted, stats, userId, sort, editMode, submitting,
  onSetSort, onStartEdit, onDelete,
}) => (
  <div className={styles.listPanel}>

    {/* Header: title + sort controls */}
    <div className={styles.listHeader}>
      <div className={styles.listTitle}>
        جميع التقييمات {stats.review_count > 0 && `(${stats.review_count})`}
      </div>

      {stats.review_count > 1 && (
        <div className={styles.sortRow}>
          {(Object.keys(SORT_LABELS) as SortKey[]).map(s => (
            <button
              key={s}
              className={`${styles.sortBtn} ${sort === s ? styles.sortBtnActive : styles.sortBtnInactive}`}
              onClick={() => onSetSort(s)}
            >
              {SORT_LABELS[s]}
            </button>
          ))}
        </div>
      )}
    </div>

    {/* Empty state */}
    {sorted.length === 0 && (
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>⭐</div>
        <div>لا توجد تقييمات بعد</div>
        <div style={{ fontSize: '0.82rem', marginTop: 4 }}>كوني أول من يشارك رأيها!</div>
      </div>
    )}

    {/* Animated review cards */}
    <AnimatePresence mode="popLayout">
      {sorted.map((r, i) => {
        const isMe = r.internal_user_id === userId;
        return (
          <motion.div
            key={r.id}
            layout
            className={`${shared.reviewCard} ${isMe ? shared.reviewCardMine : ''}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ delay: i * 0.04, duration: 0.35 }}
          >
            <div className={shared.reviewHeader}>
              <div>
                <div className={shared.reviewerName}>
                  {r.display_name ?? 'مستخدمة'}
                  {isMe && <span className={shared.reviewerYou}>أنتِ</span>}
                </div>
                <StarRow value={r.rating} readonly size="0.95rem" />
              </div>
              <div className={shared.reviewDate}>
                {new Date(r.created_at).toLocaleDateString('ar-SA', {
                  year: 'numeric', month: 'short', day: 'numeric',
                })}
                {r.updated_at !== r.created_at && (
                  <span style={{ marginRight: 6, opacity: 0.7 }}>(معدّل)</span>
                )}
              </div>
            </div>

            {r.comment && <div className={shared.reviewComment}>{r.comment}</div>}

            {/* Own review edit/delete actions */}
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
          </motion.div>
        );
      })}
    </AnimatePresence>
  </div>
);

export default ReviewsList;