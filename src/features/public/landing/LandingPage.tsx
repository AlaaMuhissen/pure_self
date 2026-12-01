/**
 * LandingPage.tsx — features/public/landing
 *
 * The public first page at "/".
 *
 * Sections (in order):
 *   1. Hero      — the logo, one sentence, two actions. One short load sequence.
 *   2. Paths     — library, sessions, community, with live data (PathsSection)
 *   3. Bio       — Lubna's story; the photo drifts slightly with the scroll
 *   4. Why Ana   — feature list from the API (hidden when empty)
 *   5. Quote
 *   6. Closing   — final call to action
 *
 * Motion: the growing stem (GrowingStem) is the page's signature and follows
 * the scroll. Everything else is quiet: the hero arrives once, the paths
 * arrive once, and the bio photo moves with the scroll. Timing comes from
 * shared/motion; MotionProvider turns movement off for reduced motion.
 */

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { UI_STRINGS } from '../../../constants';
import { arrive, press, stagger } from '../../../shared/motion/motion';

import AmbientBackground from '../shared/components/AmbientBackground';
import GrowingStem from './components/GrowingStem';
import PathsSection from './components/PathsSection';
import { useLanding } from './hooks/useLanding';

import styles from './landing.module.css';

const LandingPage: React.FC = () => {
  const { features, latest, specialists, community, isSignedIn, onStart, onBrowse } = useLanding();

  // Hero recedes a little as the visitor scrolls past it
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroOut } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroScale = useTransform(heroOut, [0, 1], [1, 0.94]);
  const heroOpacity = useTransform(heroOut, [0, 0.8], [1, 0.2]);

  // Bio photo drifts against the scroll
  const bioRef = useRef<HTMLElement>(null);
  const { scrollYProgress: bioIn } = useScroll({ target: bioRef, offset: ['start end', 'end start'] });
  const photoY = useTransform(bioIn, [0, 1], [40, -40]);

  return (
    <div className={styles.root}>
      <AmbientBackground variant="landing" />
      <GrowingStem />

      {/* ══════════════════════ 1. HERO ══════════════════════ */}
      <section ref={heroRef} className={styles.hero}>
        <motion.div
          className={styles.heroInner}
          style={{ scale: heroScale, opacity: heroOpacity }}
          variants={stagger(0.14, 0.1)}
          initial="hidden"
          animate="visible"
        >
          <motion.h1
            variants={{
              hidden: { opacity: 0, scale: 0.97 },
              visible: { opacity: 1, scale: 1, transition: { duration: 1, ease: [0.22, 1, 0.36, 1] } },
            }}
            className={styles.heroLogoWrap}
          >
            <img src="/ana_logo_2.jpeg" alt="أنا، مساحتكِ للتشافي والنمو" className={styles.heroLogo} />
          </motion.h1>

          <motion.p variants={arrive} className={styles.heroLead}>
            مقالات وكتب وجلسات مع مختصات، ومجتمع خاص بالمشتركات، لتقتربي من نفسكِ خطوة بخطوة.
          </motion.p>

          <motion.div variants={arrive} className={styles.heroActions}>
            <motion.button {...press} className={styles.btnPrimary} onClick={onStart}>
              {isSignedIn ? 'تابعي رحلتكِ' : UI_STRINGS.startJourney}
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
      <section ref={bioRef} className={styles.bio} aria-labelledby="bio-title">
        <div className={styles.bioWrap}>
          <motion.div className={styles.bioImgCol} style={{ y: photoY }}>
            <div className={styles.bioImgFrame}>
              <div className={styles.bioShape} aria-hidden="true" />
              <div className={styles.bioPhotoCard}>
                <img className={styles.bioPhotoImg} src="/lubna_pic.jpg" alt="لبنى، مؤسسة أنا" loading="lazy" />
              </div>
              <div className={styles.bioFloatTag}>رفيقتكِ في الرحلة</div>
            </div>
          </motion.div>

          <div className={styles.bioTextCol}>
            <h2 id="bio-title" className={styles.bioName}>أنا لبنى،</h2>
            <div className={styles.bioBody}>
              <p>
                كاتبة تحمل بين كلماتها رحلة امرأة اختارت أن تعود إلى نفسها، وأن تعيش الحياة بوعي أعمق وقلب أكثر صدقًا.
              </p>
              <p>
                وُلدت كتاباتي من التجربة، من لحظات الألم والتشافي، من السقوط الذي علّمني كيف أنهض من جديد، ومن الرحلة الطويلة نحو فهم الذات والتحرر الداخلي.
              </p>
              <blockquote className={styles.bioQuote}>
                أؤمن أن داخل كل امرأة نسخة حقيقية تستحق أن تُرى، وأن التشافي ليس تغييرًا لما نحن عليه، بل عودة هادئة إلى جوهرنا الحقيقي.
              </blockquote>
              <p>
                من خلال "أنا" أشارك رسائل، مشاعر، ومساحات تساعدكِ على الاقتراب من نفسكِ أكثر، وعلى بناء علاقة مليئة بالحب، الوعي، والسلام الداخلي.
              </p>
            </div>
            <p className={styles.bioClosing}>لأنكِ تستحقين 🤍</p>
          </div>
        </div>
      </section>

      {/* ═════════════════════ 4. WHY ANA ═════════════════════ */}
      {features.length > 0 && (
        <section className={styles.why} aria-labelledby="why-title">
          <h2 id="why-title" className={styles.sectionTitle}>لماذا "أنا"؟</h2>
          <ul className={styles.whyList}>
            {features.map((f, i) => (
              <li key={i} className={styles.whyItem}>
                <span className={styles.whyIcon} aria-hidden="true">{f.icon}</span>
                <div>
                  <h3 className={styles.whyTitle}>{f.title}</h3>
                  <p className={styles.whyDesc}>{f.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ══════════════════════ 5. QUOTE ══════════════════════ */}
      <section className={styles.quote}>
        <blockquote className={styles.quoteText}>
          أجمل رحلة هي التي تخوضينها للداخل، لتكتشفي القوة والسكينة التي تسكن قلبكِ دومًا.
        </blockquote>
      </section>

      {/* ═════════════════════ 6. CLOSING ═════════════════════ */}
      <footer className={styles.closing}>
        <h2 className={styles.closingTitle}>هل أنتِ مستعدة للبدء؟</h2>
        <p className={styles.closingText}>إنشاء الحساب مجاني، ويمكنكِ تصفّح المحتوى المجاني فورًا.</p>
        <motion.button {...press} className={`${styles.btnPrimary} ${styles.closingBtn}`} onClick={onStart}>
          {isSignedIn ? 'تابعي رحلتكِ' : 'أنشئي حسابكِ مجانًا'}
        </motion.button>
        <p className={styles.footerCopy}>صُمم بكل حب لدعم المرأة العربية</p>
      </footer>
    </div>
  );
};

export default LandingPage;
