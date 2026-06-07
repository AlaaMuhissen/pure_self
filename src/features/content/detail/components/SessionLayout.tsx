/**
 * SessionLayout.tsx — features/content/detail/components
 *
 * Layout for content items of type "session".
 * Sessions have no preview/full body split — instead they show:
 *   - Session metadata cards (duration, meeting type, price)
 *   - About section (preview_body)
 *   - A booking CTA
 *
 * Sessions are always "locked" to anonymous users but the lock
 * is handled at the hero level — this component renders for
 * all users regardless of access.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UI_STRINGS } from '../../../../constants';
import type { ContentItem } from '../../../../types';
import styles from '../detail.module.css';
import shared from '../../shared/content.module.css';

interface Props {
  item: ContentItem;
  sessionInfo: { minutes: number | null; meeting: string | null } | null;
  sessionPriceLabel: string;
}

const SessionLayout: React.FC<Props> = ({ item, sessionInfo, sessionPriceLabel }) => {
  const navigate = useNavigate();

  return (
    <motion.div
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1, duration: 0.5 }}
    >
      {/* Session metadata cards */}
      <div className={styles.sessionGrid}>
        <div className={styles.sessionMetaCard}>
          <div className={styles.sessionMetaLabel}>مدة الجلسة</div>
          <div className={styles.sessionMetaValue}>
            {sessionInfo?.minutes ? `${sessionInfo.minutes} دقيقة` : '—'}
          </div>
        </div>
        <div className={styles.sessionMetaCard}>
          <div className={styles.sessionMetaLabel}>نوع الجلسة</div>
          <div className={styles.sessionMetaValue}>{sessionInfo?.meeting ?? '—'}</div>
        </div>
        <div className={styles.sessionMetaCard}>
          <div className={styles.sessionMetaLabel}>التكلفة</div>
          <div className={styles.sessionMetaValue} style={{ color: '#8C6A5D' }}>
            {sessionPriceLabel}
          </div>
        </div>
      </div>

      {/* About the session */}
      {!!item.preview_body && (
        <div className={styles.sessionAbout}>
          <div className={styles.sessionAboutTitle}>عن الجلسة</div>
          <div className={styles.prose} style={{ fontSize: '0.9rem' }}>{item.preview_body}</div>
        </div>
      )}

      {/* Booking CTA */}
      <div className={styles.bookCta}>
        <div className={styles.bookIcon}>✅</div>
        <div className={styles.bookTitle}>جاهزة للحجز؟</div>
        <p className={styles.bookSub}>اختاري الموعد المناسب وأكملي الحجز بسهولة.</p>
        <button
          className={shared.btnPrimary}
          onClick={() => navigate('/private-section')}
        >
          <span>🗓️</span> {UI_STRINGS.bookNow}
        </button>
        {sessionInfo?.meeting && (
          <span style={{ fontSize: '0.78rem', color: '#B89088' }}>{sessionInfo.meeting}</span>
        )}
      </div>
    </motion.div>
  );
};

export default SessionLayout;