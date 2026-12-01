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
 *
 * Motion on phones: the cards stick and stack as the visitor scrolls. While
 * the next card slides up, the one under it shrinks back and fades out
 * completely, so two cards' text never shows at once (cards have different
 * heights, so fading the whole card is what keeps it clean). On wider
 * screens the cards stay in their grid. Inside the cards: the newest titles
 * slide in, the faces pop in, the price counts up.
 */

import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { arrive, ease, press, spring } from '../../../../shared/motion/motion';
import { CountUp } from '../../../../shared/motion/effects';
import { useIsPhone } from '../../../../shared/motion/hooks';
import { currencyLabel, formatPrice } from '../../../../lib/currency';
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

const MotionLink = motion.create(Link);

/**
 * How much the next card has slid up over this one: 0 while it is below
 * the screen, 1 when its top reaches the top of the screen.
 */
function useCovered(next: React.RefObject<HTMLElement | null>, active: boolean) {
  const { scrollYProgress } = useScroll({ target: next, offset: ['start end', 'start start'] });
  const scale = useTransform(scrollYProgress, [0.35, 0.85], [1, 0.92]);
  const opacity = useTransform(scrollYProgress, [0.4, 0.7], [1, 0]);
  return active ? { scale, opacity } : undefined;
}

interface Props {
  latest: LatestItem[] | null | undefined;
  specialists: LandingSpecialist[] | null | undefined;
  community: LandingCommunity | null | undefined;
}

const PathsSection: React.FC<Props> = ({ latest, specialists, community }) => {
  const reduce = useReducedMotion();
  const phone = useIsPhone();
  const stack = phone && !reduce;

  const sessionsRef = useRef<HTMLAnchorElement>(null);
  const communityRef = useRef<HTMLAnchorElement>(null);
  const libraryCover = useCovered(sessionsRef, stack);
  const sessionsCover = useCovered(communityRef, stack);

  // Lift on hover only where there is a mouse; a light press everywhere
  const hover = phone ? {} : { whileHover: { y: -3 } };

  return (
    <section className={styles.paths} aria-labelledby="paths-title">
      <motion.h2
        id="paths-title"
        className={styles.sectionTitle}
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: ease.out }}
      >
        ماذا تجدين في أنا؟
      </motion.h2>

      <div className={`${styles.pathsGrid} ${stack ? styles.pathsStack : ''}`}>
        {/* ── Library ─────────────────────────── */}
        <motion.article
          className={`${styles.path} ${styles.pathLibrary}`}
          style={libraryCover}
          variants={arrive}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
        >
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
              <motion.ul
                className={styles.latest}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-30px' }}
                variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } } }}
              >
                {latest.map(item => (
                  <motion.li
                    key={item.id}
                    variants={{
                      hidden: { opacity: 0, x: -30 },
                      visible: { opacity: 1, x: 0, transition: { duration: 0.5, ease: ease.out } },
                    }}
                  >
                    <Link to={`/content/${item.id}`} className={styles.latestItem}>
                      <span className={styles.latestType}>{TYPE_LABEL[item.type] ?? item.type}</span>
                      <span className={styles.latestTitle}>{item.title}</span>
                      {item.is_free && <span className={styles.freeTag}>مجاني</span>}
                    </Link>
                  </motion.li>
                ))}
              </motion.ul>
            </>
          ) : null}

          <Link to="/home" className={styles.pathLink}>تصفّحي المكتبة</Link>
        </motion.article>

        {/* ── Sessions ────────────────────────── */}
        <MotionLink
          ref={sessionsRef}
          to="/private-section"
          className={styles.path}
          style={sessionsCover}
          variants={arrive}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          whileTap={press.whileTap}
          {...hover}
        >
          <h3 className={styles.pathTitle}>جلسات مع مختصات</h3>
          <p className={styles.pathText}>جلسات خاصة عبر الإنترنت، تختارين المختصة والوقت المناسب لكِ.</p>
          {specialists && specialists.length > 0 ? (
            <div className={styles.faces}>
              <div className={styles.faceStack} aria-hidden="true">
                {specialists.slice(0, 5).map((s, i) => (
                  <motion.span
                    key={s.user_id}
                    className={styles.faceWrap}
                    initial={{ scale: 0, rotate: -20 }}
                    whileInView={{ scale: 1, rotate: 0 }}
                    viewport={{ once: true }}
                    transition={{ ...spring, delay: 0.2 + i * 0.08 }}
                  >
                    {s.profile_image ? (
                      <img src={s.profile_image} alt="" className={styles.face} loading="lazy" />
                    ) : (
                      <span className={`${styles.face} ${styles.faceInitials}`}>{initial(s.name)}</span>
                    )}
                  </motion.span>
                ))}
              </div>
              <span className={styles.facesText}>{specialistsAvailable(specialists.length)}</span>
            </div>
          ) : specialists === undefined ? (
            <div className={styles.latestSkeleton} style={{ width: '60%' }} />
          ) : null}
          <span className={styles.pathLink}>تعرّفي على المختصات</span>
        </MotionLink>

        {/* ── Community ───────────────────────── */}
        <MotionLink
          ref={communityRef}
          to="/community"
          className={`${styles.path} ${styles.pathCommunity}`}
          variants={arrive}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          whileTap={press.whileTap}
          {...hover}
        >
          <h3 className={styles.pathTitle}>مجتمع أنا</h3>
          <p className={styles.pathText}>منشورات وفيديوهات للمشتركات فقط، ونقاشات هادئة مع فريق أنا.</p>
          {community ? (
            <div className={styles.price}>
              <span className={styles.priceValue}>
                {Number.isInteger(community.price)
                  ? <><CountUp value={community.price} /> {currencyLabel(community.currency)}</>
                  : formatPrice(community.price, community.currency)}
              </span>
              <span className={styles.priceUnit}>{periodText(community.period_days)}</span>
            </div>
          ) : community === undefined ? (
            <div className={styles.latestSkeleton} style={{ width: '40%' }} />
          ) : null}
          <span className={styles.pathLink}>اكتشفي المجتمع</span>
        </MotionLink>
      </div>
    </section>
  );
};

export default PathsSection;
