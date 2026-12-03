/**
 * PathsSection.tsx — features/public/landing/components
 *
 * "ماذا تجدين في أنا؟" — the three ways into Ana, each with live data:
 *   - Library:   the newest titles, each opening its page
 *   - Sessions:  specialists taking bookings (faces + count)
 *   - Community: the real price and period
 *
 * Every part handles loading (quiet placeholders), failure and emptiness on
 * its own, so a slow or failed request never blocks the rest.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { arrive, lift, stagger } from '../../../../shared/motion/motion';
import { formatPrice } from '../../../../lib/currency';
import type { LandingCommunity, LandingSpecialist, LatestItem } from '../hooks/useLanding';
import styles from '../landing.module.css';

const TYPE_LABEL: Record<LatestItem['type'], string> = {
  article: 'مقال',
  book: 'كتاب',
  video: 'فيديو',
  session: 'جلسة مسجّلة',
};

/** "مختصة واحدة متاحة", "مختصتان متاحتان", "3 مختصات متاحات", "12 مختصة متاحة" */
function specialistsAvailable(n: number): string {
  if (n === 1) return 'مختصة واحدة متاحة للحجز';
  if (n === 2) return 'مختصتان متاحتان للحجز';
  if (n <= 10) return `${n} مختصات متاحات للحجز`;
  return `${n} مختصة متاحة للحجز`;
}

function periodText(days: number): string {
  if (days === 30) return 'شهريًا';
  if (days === 1) return 'يوميًا';
  if (days === 7) return 'أسبوعيًا';
  return `لكل ${days} يومًا`;
}

/** First letter of the name (Arabic letters joined in pairs read as a word) */
function initial(name: string | null): string {
  return Array.from((name ?? '').trim())[0] ?? 'أ';
}

interface Props {
  latest: LatestItem[] | null | undefined;
  specialists: LandingSpecialist[] | null | undefined;
  community: LandingCommunity | null | undefined;
}

const PathsSection: React.FC<Props> = ({ latest, specialists, community }) => (
  <section className={styles.paths} aria-labelledby="paths-title">
    <h2 id="paths-title" className={styles.sectionTitle}>ماذا تجدين في أنا؟</h2>

    <motion.div
      className={styles.pathsGrid}
      variants={stagger(0.1)}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
    >
      {/* ── Library ─────────────────────────── */}
      <motion.article variants={arrive} className={`${styles.path} ${styles.pathLibrary}`}>
        <h3 className={styles.pathTitle}>المكتبة</h3>
        <p className={styles.pathText}>مقالات وكتب وفيديوهات وجلسات مسجّلة، تقرئينها وتشاهدينها في وقتكِ.</p>

        {latest === undefined ? (
          <ul className={styles.latest} aria-busy="true" aria-label="جارٍ التحميل">
            {[0, 1, 2].map(i => (
              <li key={i} className={styles.latestSkeleton} />
            ))}
          </ul>
        ) : latest && latest.length > 0 ? (
          <>
            <div className={styles.latestLabel}>أُضيف مؤخرًا</div>
            <ul className={styles.latest}>
              {latest.map(item => (
                <li key={item.id}>
                  <Link to={`/content/${item.id}`} className={styles.latestItem}>
                    <span className={styles.latestType}>{TYPE_LABEL[item.type] ?? item.type}</span>
                    <span className={styles.latestTitle}>{item.title}</span>
                    {item.is_free && <span className={styles.freeTag}>مجاني</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}

        <Link to="/home" className={styles.pathLink}>تصفّحي المكتبة</Link>
      </motion.article>

      {/* ── Sessions ────────────────────────── */}
      <motion.div variants={arrive}>
        <motion.div {...lift} className={styles.pathCardWrap}>
          <Link to="/private-section" className={styles.path}>
            <h3 className={styles.pathTitle}>جلسات مع المختصة</h3>
            <p className={styles.pathText}>
              جلسات خاصة عبر الإنترنت، احجزي جلستكِ في الوقت المناسب لكِ.
            </p>
            {specialists && specialists.length > 0 ? (
              <div className={styles.faces}>
                <div className={styles.faceStack} aria-hidden="true">
                  {specialists.slice(0, 5).map(s =>
                    s.profile_image ? (
                      <img key={s.user_id} src={s.profile_image} alt="" className={styles.face} loading="lazy" />
                    ) : (
                      <span key={s.user_id} className={`${styles.face} ${styles.faceInitials}`}>{initial(s.name)}</span>
                    ),
                  )}
                </div>
                <span className={styles.facesText}>{specialistsAvailable(specialists.length)}</span>
              </div>
            ) : specialists === undefined ? (
              <div className={styles.latestSkeleton} style={{ width: '60%' }} />
            ) : null}
            <span className={styles.pathLink}>تعرّفي على المختصات</span>
          </Link>
        </motion.div>
      </motion.div>

      {/* ── Community ───────────────────────── */}
      <motion.div variants={arrive}>
        <motion.div {...lift} className={styles.pathCardWrap}>
          <Link to="/community" className={`${styles.path} ${styles.pathCommunity}`}>
            <h3 className={styles.pathTitle}>مجتمع أنا</h3>
            <p className={styles.pathText}>منشورات وفيديوهات للمشتركات فقط، ونقاشات هادئة مع فريق أنا.</p>
            {community ? (
              <div className={styles.price}>
                <span className={styles.priceValue}>{formatPrice(community.price, community.currency)}</span>
                <span className={styles.priceUnit}>{periodText(community.period_days)}</span>
              </div>
            ) : community === undefined ? (
              <div className={styles.latestSkeleton} style={{ width: '40%' }} />
            ) : null}
            <span className={styles.pathLink}>اكتشفي المجتمع</span>
          </Link>
        </motion.div>
      </motion.div>
    </motion.div>
  </section>
);

export default PathsSection;
