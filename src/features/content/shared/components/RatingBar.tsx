/**
 * RatingBar.tsx — features/content/shared/components
 *
 * A single horizontal bar representing one star level in a rating breakdown.
 * e.g. "5 ★ ████████░░ 12"
 *
 * Used in:
 *  - ContentDetailPage  — stats section (inline)
 *  - ContentReviewsPage — stats card (left panel)
 *
 * Props:
 *   star  — the star level this bar represents (1–5)
 *   count — how many reviews have this rating
 *   total — total number of reviews (used to calculate fill %)
 */

import React from 'react';
import styles from '../content.module.css';

interface Props {
  star: number;
  count: number;
  total: number;
}

const RatingBar: React.FC<Props> = ({ star, count, total }) => (
  <div className={styles.ratingBar}>
    <span style={{ fontSize: '0.78rem', color: '#8C6A5D', width: 14, textAlign: 'center', fontWeight: 700 }}>
      {star}
    </span>
    <span style={{ fontSize: '0.78rem', color: '#F59E0B' }}>★</span>
    <div className={styles.ratingBarTrack}>
      <div
        className={styles.ratingBarFill}
        style={{ width: total > 0 ? `${(count / total) * 100}%` : '0%' }}
      />
    </div>
    <span style={{ fontSize: '0.75rem', color: '#B89088', width: 20, textAlign: 'left' }}>
      {count}
    </span>
  </div>
);

export default RatingBar;