/**
 * StatsCard.tsx — features/content/reviews/components
 *
 * Shows the aggregate rating stats for one content item:
 *  - Large average number
 *  - Star row
 *  - Per-star breakdown bars
 *
 * Used only on ContentReviewsPage (left panel).
 */

import React from 'react';
import type { Review, ReviewStats } from '../../../../types';

import RatingBar from '../../shared/components/RatingBar';
import styles from '../reviews.module.css';
import StarRow from '../../shared/components/StarRow';





interface Props {
  stats: ReviewStats;
  reviews: Review[];
}

const StatsCard: React.FC<Props> = ({ stats, reviews }) => {
  // Build star breakdown from the reviews list
  const breakdown = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: reviews.filter(r => r.rating === star).length,
  }));

  if (stats.review_count === 0) {
    return (
      <div className={styles.statsCard}>
        <div style={{ textAlign: 'center', color: '#B89088', fontSize: '0.875rem', padding: '8px 0' }}>
          لا توجد تقييمات بعد
        </div>
      </div>
    );
  }

  return (
    <div className={styles.statsCard}>
      <div className={styles.statsTop}>
        <div>
          <div className={styles.avgBig}>{stats.avg_rating}</div>
          <StarRow value={Math.round(stats.avg_rating ?? 0)} readonly size="1.1rem" />
          <div className={styles.avgLabel}>{stats.review_count} تقييم</div>
        </div>
        <div className={styles.bars}>
          {breakdown.map(({ star, count }) => (
            <RatingBar key={star} star={star} count={count} total={stats.review_count} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default StatsCard;