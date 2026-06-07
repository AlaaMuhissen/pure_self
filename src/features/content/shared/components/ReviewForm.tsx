/**
 * ReviewForm.tsx — features/content/shared/components
 *
 * The write / edit review form.
 * Handles both "add new" and "edit existing" modes — the title
 * and submit button label change based on `isEditing`.
 *
 * Used in:
 *  - ContentDetailPage  — inline inside the reviews section
 *  - ContentReviewsPage — in the left panel form card
 *
 * All state and submission logic lives in useReviews — this
 * component is purely presentational.
 *
 * Props:
 *   rating, comment         — controlled field values
 *   onRatingChange          — called when a star is clicked
 *   onCommentChange         — called when textarea changes
 *   onSubmit                — called when submit button is clicked
 *   onCancel                — called when cancel button is clicked (edit mode only)
 *   isEditing               — true when editing an existing review
 *   submitting              — true while request is in flight
 *   error                   — validation or server error message
 *   successMsg              — shown after successful submit (reviews page only)
 *   maxCommentLength        — character limit for the textarea
 */

import React from 'react';
import StarRow from './StarRow';
import styles from '../content.module.css';

interface Props {
  rating: number;
  comment: string;
  onRatingChange: (v: number) => void;
  onCommentChange: (v: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  isEditing?: boolean;
  submitting?: boolean;
  error?: string;
  successMsg?: string;
  maxCommentLength?: number;
}

const ReviewForm: React.FC<Props> = ({
  rating, comment,
  onRatingChange, onCommentChange,
  onSubmit, onCancel,
  isEditing = false, submitting = false,
  error, successMsg,
  maxCommentLength = 1000,
}) => (
  <div className={styles.reviewForm}>
    <div className={styles.reviewFormTitle}>
      {isEditing ? 'تعديل تقييمك' : 'أضيفي تقييمك'}
    </div>

    {/* Star selector + required indicator */}
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <StarRow value={rating} onChange={onRatingChange} size="1.8rem" />
      <span className={`${styles.ratingIndicator} ${rating === 0 ? styles.ratingRequired : styles.ratingValid}`}>
        {rating === 0 ? 'مطلوب *' : '✓'}
      </span>
    </div>

    {/* Comment textarea */}
    <textarea
      className={styles.reviewTextarea}
      placeholder="شاركي رأيك بالتفصيل (اختياري)..."
      value={comment}
      onChange={e => onCommentChange(e.target.value)}
      maxLength={maxCommentLength}
    />
    <div className={styles.charCount}>{comment.length} / {maxCommentLength}</div>

    {/* Error and success messages */}
    {error      && <div className={styles.reviewError}>{error}</div>}
    {successMsg && <div className={styles.reviewSuccess}>{successMsg}</div>}

    {/* Actions */}
    <div className={styles.reviewFormActions}>
      <button
        className={styles.btnPrimary}
        style={{ maxWidth: 200, padding: '11px 20px' }}
        onClick={onSubmit}
        disabled={submitting || rating === 0}
      >
        {submitting
          ? (isEditing ? 'جارٍ الحفظ...' : 'جارٍ الإرسال...')
          : (isEditing ? 'حفظ التعديل' : 'إرسال التقييم ✓')
        }
      </button>

      {/* Cancel only shown in edit mode */}
      {isEditing && onCancel && (
        <button className={styles.btnOutline} style={{ padding: '10px 18px' }} onClick={onCancel}>
          إلغاء
        </button>
      )}
    </div>
  </div>
);

export default ReviewForm;