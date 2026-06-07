/**
 * HeroSection.tsx — features/content/detail/components
 *
 * The full-width hero image with overlaid title, badges, and
 * optional lock overlay for paid content.
 *
 * The lock overlay shows when the user has no access and the
 * content isn't free. It contains subscribe / buy / preview actions.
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
  typeMeta: { label: string; icon: string } | null;
  isFreeForAll: boolean;
  priceNumber: number | null;
  showLockOverlay: boolean;
  showBuyButton: boolean;
  onBuyWhatsapp: () => void;
}

const HeroSection: React.FC<Props> = ({
  item, typeMeta, isFreeForAll, priceNumber,
  showLockOverlay, showBuyButton, onBuyWhatsapp,
}) => {
  const navigate = useNavigate();

  return (
    <div className={styles.hero}>
      {/* Background image or icon placeholder */}
      {item.image_url ? (
        <img src={item.image_url} alt={item.title} className={styles.heroImg} />
      ) : (
        <div className={styles.heroPlaceholder}>
          {typeMeta?.icon ?? '✨'}
        </div>
      )}

      {/* Gradient shade for text legibility */}
      <div className={styles.heroShade} />

      {/* Overlaid content: badges + title + description */}
      <div className={styles.heroContent}>
        <div className={styles.heroBadges}>
          {/* Content type badge */}
          <span className={`${styles.badge} ${styles.badgeType}`}>
            <span>{typeMeta?.icon}</span>
            <span>{typeMeta?.label}</span>
          </span>

          {/* Price / free badge */}
          {isFreeForAll ? (
            <span className={`${styles.badge} ${styles.badgeFree}`}>مجاني ✓</span>
          ) : (
            <span className={`${styles.badge} ${styles.badgePrice}`}>
              {priceNumber != null
                ? `${priceNumber} ${item.currency ?? 'dollar'}`
                : `— ${item.currency ?? 'dollar'}`}
            </span>
          )}
        </div>

        <h1 className={styles.heroTitle}>{item.title}</h1>
        {item.description && <p className={styles.heroDesc}>{item.description}</p>}
      </div>

      {/* Lock overlay — only for paid content the user can't access */}
      {showLockOverlay && (
        <div className={styles.lockOverlay}>
          <motion.div
            className={styles.lockBox}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.lockIcon}>🔒</div>
            <div className={styles.lockTitle}>{UI_STRINGS.lockedContent}</div>
            <p className={styles.lockSub}>اشتركي للوصول إلى كل المكتبة، أو اشتري هذا المحتوى فقط.</p>
            <div className={styles.lockActions}>
              <button
                className={shared.btnPrimary}
                style={{ maxWidth: '100%', width: '100%' }}
                onClick={() => navigate('/profile')}
              >
                {UI_STRINGS.subscribeNow}
              </button>
              {showBuyButton && (
                <button className={shared.btnWhatsapp} style={{ width: '100%' }} onClick={onBuyWhatsapp}>
                  <span>💬</span> شراء هذا المحتوى فقط
                </button>
              )}
              <button
                className={shared.btnOutline}
                style={{ width: '100%' }}
                onClick={() => window.scrollTo({ top: 900, behavior: 'smooth' })}
              >
                مشاهدة المعاينة
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default HeroSection;