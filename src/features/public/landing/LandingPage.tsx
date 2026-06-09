/**
 * LandingPage.tsx — features/public/landing
 *
 * The public-facing marketing page. Mostly static content with
 * one dynamic section (Why Ana? cards fetched from the API).
 * Pure composition — all logic in useLanding.
 *
 * Sections (in order):
 *   1. Hero           — logo, welcome badge, CTA buttons, scroll hint
 *   2. Therapist bio  — photo frame, personal story text, quote
 *   3. Benefits       — "Why Ana?" dynamic feature cards
 *   4. Quote          — single pullquote with decorative marks
 *   5. Footer CTA     — final call-to-action + social icons
 *
 * Shared:
 *   AmbientBackground — the animated orbs + particles backdrop
 *   All CSS vars      — inherited from shared/styles/public.module.css :root
 */

import React from 'react';
import { motion, type Variants } from 'framer-motion';
import { UI_STRINGS } from '../../../constants';

import AmbientBackground from '../shared/components/AmbientBackground';
import { useLanding }    from './hooks/useLanding';

import styles from './landing.module.css';

// ─────────────────────────────────────────
// Animation variants — staggered hero entrance
// ─────────────────────────────────────────

const containerVariants: Variants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.18, delayChildren: 0.2 } },
};

const itemVariants: Variants = {
  hidden:  { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } },
};

// ─────────────────────────────────────────
// Component
// ─────────────────────────────────────────

const LandingPage: React.FC = () => {
  const { features, onStart, onBrowse } = useLanding();

  return (
    <div className={styles.root}>

      {/* Fixed ambient orbs + floating particles */}
      <AmbientBackground variant="landing" />

      {/* ══════════════════════ 1. HERO ══════════════════════ */}
      <section className={styles.heroSection}>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          style={{ maxWidth: 520, width: '100%', display: 'flex', flexDirection: 'column', gap: 32, alignItems: 'center' }}
        >
          {/* Welcome badge */}
          <motion.div variants={itemVariants}>
            <span className={styles.badge}>أهلاً بكِ في عالمكِ الخاص</span>
          </motion.div>

          {/* App logo */}
          <motion.div variants={itemVariants} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <img
              src="/ana_logo_2.jpeg"
              alt="أنا"
              style={{ width: 'clamp(200px, 90vw, 320px)', height: 'auto', borderRadius: 24 }}
            />
          </motion.div>

          {/* CTA buttons */}
          <motion.div variants={itemVariants} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <motion.button
              className={styles.btnPrimary}
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={onStart}
            >
              {UI_STRINGS.startJourney}
            </motion.button>

            <motion.button
              className={styles.btnSecondary}
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={onBrowse}
            >
              {UI_STRINGS.browseContent}
            </motion.button>
          </motion.div>

          {/* Bouncing scroll hint */}
          <motion.div
            variants={itemVariants}
            className={styles.scrollHint}
            style={{ marginTop: 24 }}
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span className={styles.scrollHintText}>اكتشفي المزيد</span>
            <div className={styles.scrollLine} />
          </motion.div>
        </motion.div>
      </section>

      {/* ═══════════════════ 2. THERAPIST BIO ══════════════════ */}
      <section className={styles.bioSection}>
        <div className={styles.bioWrap}>

          {/* Photo column */}
          <motion.div
            className={styles.bioImgCol}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.8 }}
          >
            <div className={styles.bioImgFrame}>
              {/* Slow-rotating organic border */}
              <div className={styles.bioRotatingBox} />

              {/* Portrait photo in pill-shaped card */}
              <div className={styles.bioPhotoCard}>
                <img className={styles.bioPhotoImg} src="/lubna_pic.jpg" alt="لبنى" />
              </div>

              {/* Floating label over photo */}
              <div className={styles.bioFloatTag}>رفيقتكِ في الرحلة ✨</div>
            </div>
          </motion.div>

          {/* Text column */}
          <motion.div
            className={styles.bioTextCol}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.8, delay: 0.12 }}
          >
            <div className={styles.bioPill}>رسالة من القلب</div>

            <h2 className={styles.bioName}>أنا لبنى،</h2>

            <div className={styles.bioBody}>
              <p>
                كاتبة تحمل بين كلماتها رحلة امرأة اختارت أن تعود إلى نفسها، وأن تعيش الحياة بوعي أعمق وقلب أكثر صدقًا.
              </p>
              <p>
                وُلدت كتاباتي من التجربة، من لحظات الألم والتشافي، من السقوط الذي علّمني كيف أنهض من جديد، ومن الرحلة الطويلة نحو فهم الذات والتحرر الداخلي.
              </p>
              <div className={styles.bioQuoteCard}>
                أؤمن أن داخل كل امرأة نسخة حقيقية تستحق أن تُرى، وأن التشافي ليس تغييرًا لما نحن عليه، بل عودة هادئة إلى جوهرنا الحقيقي.
              </div>
              <p>
                من خلال "أنا" أشارك رسائل، مشاعر، ومساحات تساعدكِ على الاقتراب من نفسكِ أكثر، وعلى بناء علاقة مليئة بالحب، الوعي، والسلام الداخلي.
              </p>
            </div>

            <div className={styles.bioClosing}>لأنكِ تستحقين 🤍</div>
          </motion.div>

        </div>
      </section>

      {/* ════════════════════ 3. BENEFITS ═══════════════════ */}
      <section className={styles.benefitsSection}>
        <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 48 }}>

          {/* Section header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}
          >
            <span className={styles.sectionLabel}>مميزاتنا</span>
            <h2 className={styles.sectionTitle}>لماذا "أنا"؟</h2>
            <div className={styles.sectionUnderline} />
          </motion.div>

          {/* Dynamic feature cards from API */}
          <div className={styles.featuresGrid}>
            {features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -6 }}
                className={styles.featureCard}
              >
                <div className={styles.featureIcon}>
                  <span role="img">{feature.icon}</span>
                </div>
                <div className={styles.featureTitle}>{feature.title}</div>
                <p className={styles.featureDesc}>{feature.description}</p>
              </motion.div>
            ))}
          </div>

        </div>
      </section>

      {/* ══════════════════════ 4. QUOTE ════════════════════ */}
      <section className={styles.quoteSection}>
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className={styles.quoteBox}
        >
          <span className={styles.quoteMark} style={{ top: -20, right: 24 }}>"</span>

          <p className={styles.quoteText}>
            أجمل رحلة هي التي تخوضينها للداخل، لتكتشفي القوة والسكينة التي تسكن قلبكِ دوماً.
          </p>

          <span className={styles.quoteMark} style={{ bottom: -60, left: 24, transform: 'rotate(180deg)' }}>
            "
          </span>

          <div className={styles.ornament}>
            <div className={styles.ornLine} />
            <span className={styles.ornLabel}>أنا</span>
            <div className={`${styles.ornLine} ${styles.ornLineRev}`} />
          </div>
        </motion.div>
      </section>

      {/* ═══════════════════ 5. FOOTER CTA ══════════════════ */}
      <footer className={styles.footer}>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}
        >
          <span className={styles.sectionLabel}>ابدئي رحلتكِ</span>
          <h3 className={styles.footerHeadline}>هل أنتِ مستعدة للتغيير؟</h3>
        </motion.div>

        <motion.button
          className={styles.btnPrimary}
          style={{ maxWidth: 340 }}
          whileHover={{ scale: 1.04, y: -3 }}
          whileTap={{ scale: 0.96 }}
          onClick={onStart}
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2, duration: 0.7 }}
        >
          ابدئي الآن مجاناً ✦
        </motion.button>

        {/* Social links */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          style={{ display: 'flex', gap: 14, justifyContent: 'center' }}
        >
          {[
            { label: 'Instagram', icon: '◈' },
            { label: 'X',         icon: '✕' },
            { label: 'Facebook',  icon: 'ƒ' },
          ].map(s => (
            <button key={s.label} className={styles.socialBtn} title={s.label}>
              {s.icon}
            </button>
          ))}
        </motion.div>

        <p className={styles.footerCopy}>صُمم بكل حب لدعم المرأة العربية</p>
      </footer>

    </div>
  );
};

export default LandingPage;