/**
 * ContentBody.tsx — features/content/detail/components
 *
 * Renders the preview and full content sections for non-session content.
 * Shows an upgrade CTA when the user doesn't have access to the full body.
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
  canSeeFull: boolean;
  showBuyButton: boolean;
  onBuyWhatsapp: () => void;
  /** null = progress not tracked (signed out / no access) */
  progressStatus: 'not_started' | 'in_progress' | 'completed' | null;
  savingProgress: boolean;
  onMarkCompleted: () => void;
}

const ContentBody: React.FC<Props> = ({
  item, canSeeFull, showBuyButton, onBuyWhatsapp,
  progressStatus, savingProgress, onMarkCompleted,
}) => {
  const navigate = useNavigate();

  return (
    <>
      {/* ── Preview section — visible to everyone ── */}
      {!!item.preview_body && (
        <motion.div
          className={styles.section}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
        >
          <div className={styles.sectionHead}>
            <div className={styles.sectionTitle}><span>👁</span> المعاينة</div>
            {!canSeeFull && (
              <span className={`${styles.statusPill} ${styles.pillFree}`}>متاح للجميع</span>
            )}
          </div>
          <div className={styles.sectionBody}>
            <div className={styles.prose}>{item.preview_body}</div>
          </div>
        </motion.div>
      )}

      {/* ── Full content section ── */}
      <motion.div
        className={styles.section}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5 }}
      >
        <div className={styles.sectionHead}>
          <div className={styles.sectionTitle}><span>📄</span> المحتوى الكامل</div>
          <span className={`${styles.statusPill} ${canSeeFull ? styles.pillOpen : styles.pillLocked}`}>
            {canSeeFull ? 'متاح ✓' : 'مقفل 🔒'}
          </span>
        </div>
        <div className={styles.sectionBody}>
          {canSeeFull ? (
            <>
              <div className={styles.prose}>{item.content_body ?? '—'}</div>
              {progressStatus && (
                <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
                  {progressStatus === 'completed' ? (
                    <span className={`${styles.statusPill} ${styles.pillOpen}`}>أكملتِ هذا المحتوى ✓</span>
                  ) : (
                    <button
                      className={shared.btnOutline}
                      onClick={onMarkCompleted}
                      disabled={savingProgress}
                    >
                      {savingProgress ? 'جارٍ الحفظ...' : 'تحديد كمكتمل ✓'}
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            // Upgrade CTA when locked
            <div className={styles.upgradeBox}>
              <div className={styles.upgradeTitle}>هذا الجزء للمشتركات</div>
              <p className={styles.upgradeSub}>اشتركي الآن للوصول إلى المحتوى الكامل + كل المكتبة.</p>
              <div className={styles.upgradeActions}>
                <button
                  className={shared.btnPrimary}
                  style={{ maxWidth: 220 }}
                  onClick={() => navigate('/profile')}
                >
                  {UI_STRINGS.subscribeNow}
                </button>
                {showBuyButton && (
                  <button className={shared.btnWhatsapp} onClick={onBuyWhatsapp}>
                    <span>💬</span> شراء هذا المحتوى فقط
                  </button>
                )}
                <button className={shared.btnOutline} onClick={() => navigate('/home')}>
                  رجوع للمكتبة
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
};

export default ContentBody;