/**
 * PrivateSectionPage.tsx — features/public/private-section
 *
 * Specialists listing page. Pure composition — all logic in usePrivateSection.
 *
 * Tree:
 *   PrivateSectionPage
 *   ├── usePrivateSection   — specialists + trust items fetch
 *   ├── Hero header         — badge + title + subtitle
 *   ├── Ornament divider
 *   ├── Specialists grid    — cards with book button
 *   └── Trust section       — "why choose us" cards
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UI_STRINGS } from '../../../constants';



import shared from '../shared/styles/public.module.css';
import styles from './private-section.module.css';
import { usePrivateSection } from './hooks/private-section';

// Helper: safely cast price to number
const toNumber = (v: number | string | null | undefined): number => {
  if (v == null) return 0;
  if (typeof v === 'number') return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const PrivateSectionPage: React.FC = () => {
  const { items, loading, err, trustItems, user, onBook } = usePrivateSection();

  return (
    <div className={styles.root}>

      {/* ── Hero ── */}
      <motion.header
        className={styles.hero}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.span
          className={styles.heroBadge}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.6 }}
        >
          خدمة متميزة
        </motion.span>

        <h1 className={styles.heroTitle}>{UI_STRINGS.privateSection}</h1>

        <p className={styles.heroSub}>
          مساحة آمنة وخاصة جداً للحديث عما يدور في خاطركِ مع نخبة من المختصات في جو من السرية التامة.
        </p>
      </motion.header>

      {/* Error */}
      <AnimatePresence>
        {err && (
          <motion.div className={shared.errorBanner} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span>⚠️</span> {err}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ornament divider */}
      <div className={styles.ornament}>
        <div className={styles.ornLine} />
        <span style={{ fontSize: 16, color: '#c96b52', opacity: 1 }}>✦</span>
        <div className={`${styles.ornLine} ${styles.ornLineRev}`} />
      </div>

      {/* ── Specialists grid ── */}
      <div className={styles.grid}>
        {loading ? (
          // Skeleton cards
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={styles.skelCard}>
              <div className={shared.skeleton} style={{ height: 5, borderRadius: 0 }} />
              <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                  <div className={shared.skeleton} style={{ width: 72, height: 72, borderRadius: 20, flexShrink: 0 }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className={shared.skeleton} style={{ width: '55%', height: 18 }} />
                    <div className={shared.skeleton} style={{ width: '40%', height: 13 }} />
                  </div>
                </div>
                <div className={shared.skeleton} style={{ height: 50 }} />
                <div style={{ display: 'flex', gap: 7 }}>
                  {[60, 50, 70].map((w, j) => (
                    <div key={j} className={shared.skeleton} style={{ width: w, height: 22, borderRadius: 100 }} />
                  ))}
                </div>
              </div>
            </div>
          ))
        ) : items.length === 0 ? (
          <div className={shared.emptyState}>
            <div className={shared.emptyIcon}>👩‍⚕️</div>
            <div className={shared.emptyTitle}>لا يوجد مختصات متاحات حالياً</div>
            <p className={shared.emptySub}>يُرجى المحاولة لاحقاً</p>
          </div>
        ) : (
          items.map((sp, idx) => {
            const price        = toNumber(sp.hourly_price);
            const displayPrice = user?.subscription_active
              ? Math.max(0, Math.round(price * 0.9))
              : price;

            return (
              <motion.div
                key={sp.user_id}
                className={styles.card}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -5 }}
              >
                {/* Animated gradient top strip */}
                <div className={styles.cardStrip} />

                <div className={styles.cardBody}>
                  {/* Avatar + name + specialty */}
                  <div className={styles.profileRow}>
                    <div className={styles.avatarWrap}>
                      <img
                        src={sp.profile_image ?? `https://picsum.photos/seed/${sp.user_id}/200/200`}
                        alt={sp.name ?? 'Specialist'}
                        className={styles.avatar}
                      />
                      <div className={`${styles.availDot} ${sp.available ? styles.availDotOn : styles.availDotOff}`} />
                    </div>
                    <div className={styles.profileInfo}>
                      <div className={styles.name}>{sp.name ?? 'مستشارة'}</div>
                      <div className={styles.specialty}>
                        {sp.tags?.slice(0, 3)?.join(' • ') || 'جلسات استشارة خاصة'}
                      </div>
                      <span className={styles.expertBadge}>★ مستشارة معتمدة</span>
                    </div>
                  </div>

                  {/* Bio */}
                  <p className={styles.bio}>{sp.bio ?? 'وصف المستشارة غير متوفر حالياً.'}</p>

                  {/* Tags */}
                  {sp.tags && sp.tags.length > 0 && (
                    <div className={styles.tags}>
                      {sp.tags.slice(0, 6).map(t => (
                        <span key={t} className={styles.tag}>{t}</span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer: price + book button */}
                <div className={styles.cardFooter}>
                  <div className={styles.priceBlock}>
                    <div className={styles.priceLabel}>سعر الجلسة</div>
                    <div className={styles.priceRow}>
                      <span className={styles.priceValue}>{displayPrice}</span>
                      <span className={styles.priceCurrency}>{UI_STRINGS.dollar}</span>
                      {user?.subscription_active && (
                        <span className={styles.discountBadge}>خصم 10٪</span>
                      )}
                    </div>
                  </div>

                  <motion.button
                    className={styles.bookBtn}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onBook(sp.user_id)}
                  >
                    <span>🗓</span> {UI_STRINGS.bookNow}
                  </motion.button>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* ── Trust section ── */}
      <motion.div
        className={styles.trust}
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      >
        <h3 className={styles.trustTitle}>لماذا تختارين "أنا" للاستشارة؟</h3>
        <div className={styles.trustGrid}>
          {trustItems.map((item, i) => (
            <motion.div
              key={i}
              className={styles.trustItem}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <div className={styles.trustIcon}>{item.icon}</div>
              <div className={styles.trustItemTitle}>{item.title}</div>
              <p className={styles.trustItemDesc}>{item.description}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>

    </div>
  );
};

export default PrivateSectionPage;