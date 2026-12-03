/**
 * LandingPage.tsx — features/public/landing
 *
 * The public first page at "/".
 *
 * Sections (in order):
 *   1. Hero      — the logo, one sentence, two actions
 *   2. Paths     — library, sessions, community, with live data (PathsSection)
 *   3. Bio       — Lubna's story
 *   4. Why Ana   — feature list from the API (hidden when empty)
 *   5. Quote
 *   6. Closing   — final call to action
 *
 * Motion (built for phones, every piece still for reduced motion):
 *   - Hero: the logo opens from its centre and comes into focus, the sentence
 *     and buttons rise after it; the hero sinks back as the visitor scrolls on
 *   - Buttons: a ripple from the exact point pressed
 *   - Paths: on phones the three cards stack (PathsSection)
 *   - Bio: the photo is revealed from the bottom up with the scroll; the
 *     quote's words darken one by one
 *   - Why Ana: items slide in as they arrive
 *   - Quote: words darken one by one
 */

import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { UI_STRINGS } from '../../../constants';
import { arrive, ease, press, stagger } from '../../../shared/motion/motion';
import { InkWords } from '../../../shared/motion/effects';
import { useRipple } from '../../../shared/motion/hooks';

import AmbientBackground from '../shared/components/AmbientBackground';
import PathsSection from './components/PathsSection';
import { useLanding } from './hooks/useLanding';

import Wordmark, { BrandStar } from '../../../shared/brand/Wordmark';
import styles from './landing.module.css';

/** Rises once when it scrolls into view. */
const Rise: React.FC<{ children: React.ReactNode; className?: string; delay?: number }> = ({ children, className, delay = 0 }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-40px' }}
    transition={{ duration: 0.7, delay, ease: ease.out }}
  >
    {children}
  </motion.div>
);

const LandingPage: React.FC = () => {
  const { features, latest, specialists, community, isSignedIn, onStart, onBrowse } = useLanding();
  const reduce = useReducedMotion();
  const heroRipple = useRipple();
  const closingRipple = useRipple();

  // The hero sinks back as the visitor scrolls past it
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroOut } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroScale = useTransform(heroOut, [0, 1], [1, 0.86]);
  const heroY = useTransform(heroOut, [0, 1], [0, 40]);
  const heroOpacity = useTransform(heroOut, [0, 0.85], [1, 0.15]);

  // Lubna's photo is revealed from the bottom up as it scrolls into view
  const photoRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: photoIn } = useScroll({ target: photoRef, offset: ['start 0.95', 'center 0.6'] });
  const photoClip = useTransform(photoIn, [0, 1], ['inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 0%)']);

  return (
    <div className={styles.root}>
      <AmbientBackground variant="landing" />

      {/* ══════════════════════ 1. HERO ══════════════════════ */}
      <section ref={heroRef} className={styles.hero}>
        <motion.div
          className={styles.heroInner}
          style={reduce ? undefined : { scale: heroScale, y: heroY, opacity: heroOpacity }}
          variants={stagger(0.15, 0.1)}
          initial="hidden"
          animate="visible"
        >
          <motion.h1
            className={styles.heroLogoWrap}
            variants={{
              hidden: { clipPath: 'circle(0% at 50% 50%)', filter: 'blur(10px)', scale: 1.08 },
              visible: {
                clipPath: 'circle(75% at 50% 50%)', filter: 'blur(0px)', scale: 1,
                transition: { duration: 1.2, ease: [0.6, 0, 0.2, 1] },
                // Drop the clip once open so nothing stays cut
                transitionEnd: { clipPath: 'none', filter: 'none' },
              },
            }}
          >
            <span className={styles.heroBrand}>
              <BrandStar />
              <Wordmark size="hero" />
              <span className={styles.heroTagline}>مساحتكِ للتشافي والنمو</span>
            </span>
          </motion.h1>

          <motion.p variants={arrive} className={styles.heroLead}>
            مقالات وكتب وجلسات مع مختصة، ومجتمع خاص بالمشتركات، لتقتربي من نفسكِ خطوة بخطوة.
          </motion.p>

          <motion.div variants={arrive} className={styles.heroActions}>
            <motion.button {...press} className={styles.btnPrimary} onClick={onStart} onPointerDown={heroRipple.onPointerDown}>
              {isSignedIn ? 'تابعي رحلتكِ' : UI_STRINGS.startJourney}
              {heroRipple.ripples}
            </motion.button>
            <motion.button {...press} className={styles.btnSecondary} onClick={onBrowse}>
              {UI_STRINGS.browseContent}
            </motion.button>
          </motion.div>
        </motion.div>
      </section>

      {/* ══════════════════════ 2. PATHS ═════════════════════ */}
      <PathsSection latest={latest} specialists={specialists} community={community} />

      {/* ══════════════════════ 3. BIO ═══════════════════════ */}
      <section className={styles.bio} aria-labelledby="bio-title">
        <div className={styles.bioWrap}>
          <div className={styles.bioImgCol}>
            <div className={styles.bioImgFrame}>
              <div className={styles.bioShape} aria-hidden="true" />
              <motion.div ref={photoRef} className={styles.bioPhotoCard} style={reduce ? undefined : { clipPath: photoClip }}>
                <img className={styles.bioPhotoImg} src="/lubna_pic.jpg" alt="لبنى، مؤسسة Lubna Space" loading="lazy" />
              </motion.div>
              <Rise className={styles.bioFloatTag} delay={0.2}>رفيقتكِ في الرحلة</Rise>
            </div>
          </div>

          <div className={styles.bioTextCol}>
            <Rise><h2 id="bio-title" className={styles.bioName}>أنا لبنى،</h2></Rise>
            <div className={styles.bioBody}>
              <Rise>
                <p>
                  كاتبة تحمل بين كلماتها رحلة امرأة اختارت أن تعود إلى نفسها، وأن تعيش الحياة بوعي أعمق وقلب أكثر صدقًا.
                </p>
              </Rise>
              <Rise>
                <p>
                  وُلدت كتاباتي من التجربة، من لحظات الألم والتشافي، من السقوط الذي علّمني كيف أنهض من جديد، ومن الرحلة الطويلة نحو فهم الذات والتحرر الداخلي.
                </p>
              </Rise>
              <InkWords
                as="blockquote"
                className={styles.bioQuote}
                text="أؤمن أن داخل كل امرأة نسخة حقيقية تستحق أن تُرى، وأن التشافي ليس تغييرًا لما نحن عليه، بل عودة هادئة إلى جوهرنا الحقيقي."
              />
              <Rise>
                <p>
                  من خلال هذه المساحة أشارك رسائل، مشاعر، ومساحات تساعدكِ على الاقتراب من نفسكِ أكثر، وعلى بناء علاقة مليئة بالحب، الوعي، والسلام الداخلي.
                </p>
              </Rise>
            </div>
            <Rise><p className={styles.bioClosing}>لأنكِ تستحقين 🤍</p></Rise>
          </div>
        </div>
      </section>

      {/* ═════════════════════ 4. WHY THIS SPACE ═════════════════════ */}
      {features.length > 0 && (
        <section className={styles.why} aria-labelledby="why-title">
          <Rise><h2 id="why-title" className={styles.sectionTitle}>لماذا هذه المساحة؟</h2></Rise>
          <ul className={styles.whyList}>
            {features.map((f, i) => (
              <motion.li
                key={i}
                className={styles.whyItem}
                initial={{ opacity: 0, x: -36 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.6, delay: (i % 2) * 0.08, ease: ease.out }}
              >
                <span className={styles.whyIcon} aria-hidden="true">{f.icon}</span>
                <div>
                  <h3 className={styles.whyTitle}>{f.title}</h3>
                  <p className={styles.whyDesc}>{f.description}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </section>
      )}

      {/* ══════════════════════ 5. QUOTE ══════════════════════ */}
      <section className={styles.quote}>
        <InkWords
          as="blockquote"
          className={styles.quoteText}
          color="#fbe9e3"
          faded="rgba(251, 233, 227, 0.26)"
          text="أجمل رحلة هي التي تخوضينها للداخل، لتكتشفي القوة والسكينة التي تسكن قلبكِ دومًا."
        />
      </section>

      {/* ═════════════════════ 6. CLOSING ═════════════════════ */}
      <footer className={styles.closing}>
        <Rise><h2 className={styles.closingTitle}>هل أنتِ مستعدة للبدء؟</h2></Rise>
        <Rise delay={0.08}><p className={styles.closingText}>إنشاء الحساب مجاني، ويمكنكِ تصفّح المحتوى المجاني فورًا.</p></Rise>
        <motion.button
          {...press}
          className={`${styles.btnPrimary} ${styles.closingBtn}`}
          onClick={onStart}
          onPointerDown={closingRipple.onPointerDown}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.15, ease: ease.out }}
        >
          {isSignedIn ? 'تابعي رحلتكِ' : 'أنشئي حسابكِ مجانًا'}
          {closingRipple.ripples}
        </motion.button>
        <p className={styles.footerCopy}>صُمم بكل حب لدعم المرأة العربية</p>
      </footer>
    </div>
  );
};

export default LandingPage;
