/**
 * VideoCard.tsx — features/community/videos
 *
 * One tile in the library or the continue-watching row: cover (or the
 * title on a warm background), duration, progress bar and "watched" badge.
 * Locked videos show a lock and no cover.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import type { LibraryItem } from '../api';
import { FillBar } from '../../../shared/motion/effects';
import { formatDate, formatDuration } from '../format';
import styles from './videos.module.css';

export const Thumb: React.FC<{
  title: string;
  cover: string | null;
  duration: number | null;
  progress?: number;
  done?: boolean;
  locked?: boolean;
  /** Continue-watching row: the play mark breathes and progress fills in. */
  live?: boolean;
}> = ({ title, cover, duration, progress, done, locked, live }) => (
  <div className={`${styles.thumb} ${locked ? styles.lockedThumb : ''}`}>
    {cover ? <img src={cover} alt="" loading="lazy" /> : <span className={styles.thumbTitle}>{title}</span>}
    {locked ? (
      <span className={styles.lockOverlay} aria-hidden>🔒</span>
    ) : (
      <span className={`${styles.playIcon} ${live ? styles.pulse : ''}`} aria-hidden>▶</span>
    )}
    {duration ? <span className={styles.duration}>{formatDuration(duration)}</span> : null}
    {done && <span className={styles.doneBadge}>تمت المشاهدة</span>}
    {!done && progress !== undefined && progress > 0 && (
      <span className={styles.progress} aria-hidden>
        {live
          ? <FillBar percent={progress * 100} />
          : <span style={{ width: `${Math.min(100, progress * 100)}%` }} />}
      </span>
    )}
  </div>
);

const VideoCard: React.FC<{ video: LibraryItem; live?: boolean }> = ({ video, live }) => {
  if (video.locked) {
    return (
      <div className={styles.card} aria-label={`${video.title} (متاح عند تجديد الاشتراك)`}>
        <Thumb title={video.title} cover={null} duration={video.duration_seconds} locked />
        <div className={styles.cardBody}>
          <div className={styles.cardTitle}>{video.title}</div>
          <div className={styles.cardMeta}>متاح عند تجديد الاشتراك</div>
        </div>
      </div>
    );
  }
  const progress = video.duration_seconds ? video.position_seconds / video.duration_seconds : 0;
  return (
    <Link to={`/community/videos/${video.id}`} className={styles.card}>
      <Thumb title={video.title} cover={video.cover_url} duration={video.duration_seconds}
        progress={progress} done={video.completed} live={live} />
      <div className={styles.cardBody}>
        <div className={styles.cardTitle}>{video.title}</div>
        <div className={styles.cardMeta}>
          {video.category_name ? `${video.category_name} · ` : ''}{formatDate(video.publish_at)}
        </div>
      </div>
    </Link>
  );
};

export default VideoCard;
