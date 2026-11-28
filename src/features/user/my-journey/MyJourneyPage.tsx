/**
 * MyJourneyPage.tsx — features/user/my-journey
 *
 * The user's personal progress page.
 * Pure composition — all logic in useMyJourney.
 *
 * Tree:
 *   MyJourneyPage
 *   ├── useMyJourney   — fetch, derived stats, top-4 items
 *   ├── Header         — eyebrow + title + personalised subtitle
 *   ├── Stats grid
 *   │   ├── Hero card  — level label + animated progress bar
 *   │   ├── Mini card  — completed sessions count
 *   │   └── Mini card  — completed books count
 *   └── Continue section
 *       ├── Skeleton cards (loading)
 *       ├── Empty state (no items)
 *       └── ContinueCard × N
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSession } from '../../../hooks/useSession';

import { useMyJourney } from './hooks/useMyJourney';

import shared from '../shared/styles/user.module.css';
import styles from './my-journey.module.css';

const TYPE_ICON: Record<string, string> = {
  video: '🎬', book: '📖', article: '📝', session: '🧘‍♀️',
};

const STATUS_LABEL: Record<string, string> = {
  completed:   'مكتمل ✓',
  in_progress: 'جارٍ',
  not_started: 'لم يبدأ',
};

const STATUS_CLASS: Record<string, string> = {
  completed:   styles.statusCompleted,
  in_progress: styles.statusInProgress,
  not_started: styles.statusNotStarted,
};

const MyJourneyPage: React.FC = () => {
  const { appUser: user }                      = useSession();
  const { continueItems, loading, err, stats, myProgress, onSelect } = useMyJourney();

  return (
    <div className={styles.root}>

      {/* ── Header ── */}
      <motion.header
        className={styles.header}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className={styles.eyebrow}>رحلتي الشخصية</div>
        <h1 className={styles.title}>رحلتي مع أنا</h1>
        <p className={styles.subtitle}>
          {loading
            ? 'جاري التحميل...'
            : err
              ? 'حدث خطأ في تحميل بيانات الرحلة'
              : `مرحباً بكِ مجدداً يا ${user?.name ?? '...'} ✦ فخورون بتقدمكِ اليوم.`}
        </p>
      </motion.header>

      {/* Error */}
      <AnimatePresence>
        {err && (
          <motion.div
            className={shared.alertError}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <span>⚠️</span> {err}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Stats grid ── */}
      <div className={styles.stats}>

        {/* Hero: current level */}
        <motion.div
          className={styles.statHero}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={styles.heroLabel}>مستوى الوعي</div>
          <div className={styles.heroValue}>{loading ? '...' : stats.levelLabel}</div>
          <div className={styles.progressTrack}>
            <motion.div
              className={styles.progressFill}
              initial={{ width: 0 }}
              animate={{ width: `${loading ? 0 : stats.levelProgress}%` }}
              transition={{ delay: 0.3, duration: 1.2, ease: 'easeOut' }}
            />
          </div>
          <p className={styles.heroHint}>
            {stats.toNextLevel > 0
              ? `أكملي ${stats.toNextLevel} محتوى أو جلسة للوصول للمستوى التالي ✨`
              : 'وصلتِ لأعلى مستوى ✨'}
          </p>
        </motion.div>

        {/* Mini: sessions */}
        <motion.div
          className={styles.statMini}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6 }}
        >
          <div className={styles.miniIcon}>🧘‍♀️</div>
          <div className={styles.miniLabel}>الجلسات المكتملة</div>
          <div className={styles.miniValue}>
            {loading ? '...' : stats.completedSessions}
            <span className={styles.miniSuffix}>جلسة</span>
          </div>
        </motion.div>

        {/* Mini: books */}
        <motion.div
          className={styles.statMini}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, duration: 0.6 }}
        >
          <div className={styles.miniIcon}>📖</div>
          <div className={styles.miniLabel}>الكتب المقروءة</div>
          <div className={styles.miniValue}>
            {loading ? '...' : stats.completedBooks}
            <span className={styles.miniSuffix}>كتاب</span>
          </div>
        </motion.div>

      </div>

      {/* ── Continue section ── */}
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>تابعي من حيث توقفتِ</h2>
          {!loading && continueItems.length > 0 && (
            <span className={styles.sectionCount}>{continueItems.length}</span>
          )}
        </div>

        {loading ? (
          // Skeleton cards
          <div className={styles.continueGrid}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={styles.skelCard}>
                <div
                  className={shared.skeleton}
                  style={{ width: 120, height: '100%', flexShrink: 0, borderRadius: 0, animationDelay: `${i * 0.08}s` }}
                />
                <div style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className={shared.skeleton} style={{ width: '40%', height: 10 }} />
                  <div className={shared.skeleton} style={{ width: '80%', height: 16 }} />
                  <div className={shared.skeleton} style={{ width: '60%', height: 12, marginTop: 'auto' }} />
                  <div className={shared.skeleton} style={{ width: '100%', height: 5, borderRadius: 100 }} />
                </div>
              </div>
            ))}
          </div>
        ) : continueItems.length === 0 && !err ? (
          <motion.div className={styles.empty} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className={styles.emptyIcon}>✨</div>
            <div className={styles.emptyTitle}>لا يوجد محتوى قيد المتابعة</div>
            <p className={styles.emptySub}>ابدئي فيديو أو كتاب وسيظهر هنا تلقائياً</p>
          </motion.div>
        ) : (
          <div className={styles.continueGrid}>
            <AnimatePresence>
              {myProgress.map((item, idx) => {
                // Pull live progress data from the full continueItems list
                const raw    = continueItems.find(x => x.content_id === item.id);
                const pct    = raw?.progress_percent ?? 0;
                const status = raw?.status ?? 'not_started';

                return (
                  <motion.div
                    key={item.id}
                    layout
                    className={styles.continueCard}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{   opacity: 0, scale: 0.95 }}
                    transition={{ delay: idx * 0.06, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onSelect(item.id)}
                  >
                    {/* Thumbnail */}
                    <div className={styles.cardThumb}>
                      <img
                        src={item.image_url ?? ''}
                        className={styles.cardImg}
                        alt={item.title}
                        loading="lazy"
                      />
                      <div className={styles.cardTypeBadge}>
                        {TYPE_ICON[item.type] ?? '✦'}
                      </div>
                    </div>

                    {/* Body */}
                    <div className={styles.cardBody}>
                      <div className={styles.cardTypeLabel}>{item.type}</div>
                      <div className={styles.cardTitle}>{item.title}</div>

                      <div className={styles.cardProgressWrap}>
                        <div className={styles.cardPct}>مكتمل {pct}٪</div>
                        <div className={styles.cardTrack}>
                          <motion.div
                            className={styles.cardFill}
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ delay: 0.3 + idx * 0.08, duration: 0.9, ease: 'easeOut' }}
                          />
                        </div>
                        <span className={`${styles.cardStatus} ${STATUS_CLASS[status] ?? styles.statusNotStarted}`}>
                          {STATUS_LABEL[status] ?? status}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>

    </div>
  );
};

export default MyJourneyPage;