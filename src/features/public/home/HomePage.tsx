/**
 * HomePage.tsx — features/public/home
 *
 * Content library page. Wires useHome to the UI.
 * No logic here — pure composition.
 *
 * Admin behaviour:
 *  - Fetches from /admin/content so drafts are included
 *  - Shows a "مسودة" badge on unpublished cards
 *  - Shows a "مسودة" chip in the results count when drafts are present
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

import { useHome, FILTERS } from './hooks/useHome';
import ContentCard from './components/ContentCard';

import styles from './home.module.css';
import shared from '../shared/styles/public.module.css';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    filteredLibrary, activeFilter, searchQuery,
    libraryLoading, ratingsLoading,
    ratingsMap, isAdmin, isDraft,
    setActiveFilter, setSearchQuery, hasItemAccess,
  } = useHome();

  const isSessionFilter = activeFilter === 'session';

  const typeLabel = (type: string) =>
    FILTERS.find(f => f.value === type)?.label ?? type;

  const draftCount = isAdmin
    ? filteredLibrary.filter(item => isDraft(item.id)).length
    : 0;

  return (
    <div className={styles.root}>
      <div className={styles.page}>

        {/* ── Hero ── */}
        <motion.div
          className={styles.hero}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className={styles.heroEyebrow}>اكتشفي · تعلّمي · انمي</span>
          <h2 className={styles.heroTitle}>مكتبة أنا</h2>
          <p className={styles.heroSub}>رحلتكِ لاكتشاف الذات تبدأ من هنا...</p>
        </motion.div>

        {/* ── Search ── */}
        <motion.div
          className={styles.searchWrap}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <input
            type="text"
            className={styles.searchInput}
            placeholder="ابحثي عن موضوع يهمكِ..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          <span className={styles.searchIcon}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
        </motion.div>

        {/* ── Filter chips ── */}
        <motion.div
          className={styles.filtersScroll}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, duration: 0.6 }}
        >
          {FILTERS.map(f => (
            <motion.button
              key={f.value}
              whileTap={{ scale: 0.93 }}
              onClick={() => setActiveFilter(f.value)}
              className={`${styles.chip} ${activeFilter === f.value ? styles.chipActive : styles.chipInactive}`}
            >
              <span className={styles.chipIcon}>{f.icon}</span>
              {f.label}
            </motion.button>
          ))}
        </motion.div>

        {/* ── Results count bar ── */}
        <div className={styles.resultsBar}>
          <div className={styles.resultsCount}>
            <strong>{filteredLibrary.length}</strong>
            <span>
              {searchQuery
                ? `نتيجة للبحث عن "${searchQuery}"`
                : activeFilter === 'ALL'
                  ? isAdmin
                    ? `محتوى (${filteredLibrary.filter(x => !isDraft(x.id)).length} منشور · ${draftCount} مسودة)`
                    : 'محتوى متاح'
                  : FILTERS.find(f => f.value === activeFilter)?.label}
            </span>
          </div>
        </div>

        {/* ── Cards grid ── */}
        <div className={styles.grid}>
          {libraryLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={styles.cardSkeleton} style={{ animationDelay: `${i * 0.06}s` }}>
                <div className={shared.skeleton} style={{ aspectRatio: '16/8', width: '100%' }} />
                <div style={{ padding: '18px 18px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className={shared.skeleton} style={{ width: '75%', height: 20 }} />
                  <div className={shared.skeleton} style={{ width: '90%', height: 14 }} />
                  <div className={shared.skeleton} style={{ width: '55%', height: 14 }} />
                </div>
                <div style={{ padding: '12px 18px 16px', borderTop: '1px solid rgba(138,96,73,0.07)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className={shared.skeleton} style={{ width: 40, height: 9 }} />
                    <div className={shared.skeleton} style={{ width: 70, height: 16 }} />
                  </div>
                  <div className={shared.skeleton} style={{ width: 40, height: 40, borderRadius: 12 }} />
                </div>
              </div>
            ))
          ) : (
            <AnimatePresence mode="popLayout">
              {filteredLibrary.length === 0 ? (
                <motion.div
                  key="empty"
                  className={styles.empty}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className={styles.emptyIcon}>🔍</div>
                  <div className={styles.emptyTitle}>لا توجد نتائج</div>
                  <p className={styles.emptySub}>جربي كلمة بحث مختلفة أو اختاري فئة أخرى</p>
                </motion.div>
              ) : (
                filteredLibrary.map((item, idx) => (
                  <ContentCard
                    key={item.id}
                    item={item}
                    hasAccess={hasItemAccess(item.id, !!item.is_free)}
                    rating={ratingsMap[item.id]}
                    ratingsLoading={ratingsLoading}
                    index={idx}
                    typeLabel={typeLabel(item.type)}
                    isSessionFilter={isSessionFilter}
                    isDraft={isDraft(item.id)}
                    onClick={() => navigate(`/content/${item.id}`)}
                  />
                ))
              )}
            </AnimatePresence>
          )}
        </div>

      </div>
    </div>
  );
};

export default HomePage;