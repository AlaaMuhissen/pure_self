/**
 * PatientReportsPage.tsx — features/user/patient-reports
 *
 * Session reports list with a slide-in detail drawer.
 * Pure composition — all logic in usePatientReports.
 *
 * Tree:
 *   PatientReportsPage
 *   ├── usePatientReports   — fetch, search filter, drawer state
 *   ├── Header              — eyebrow + title + subtitle
 *   ├── Stats strip         — total reports + reports with recs
 *   ├── Reports card
 *   │   ├── Search bar
 *   │   ├── Skeleton rows (loading)
 *   │   ├── Empty state (no results)
 *   │   └── Report rows × N (animated)
 *   └── ReportDrawer        — side panel / bottom sheet
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { usePatientReports } from './hooks/usePatientReports';
import ReportDrawer           from './components/ReportDrawer';
import { fmtTimeOnly }        from './dateUtils';

import shared from '../shared/styles/user.module.css';
import styles from './patient-reports.module.css';

const PatientReportsPage: React.FC = () => {
  const {
    items, filtered, loading, err, recsCount,
    query, setQuery,
    drawerOpen, details, detailsLoading,
    openReport, closeDrawer,
  } = usePatientReports();

  return (
    <div className={styles.root}>

      {/* ── Header ── */}
      <motion.div
        className={styles.header}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className={styles.eyebrow}>سجل الجلسات</div>
        <h1 className={styles.title}>التقارير والتوصيات</h1>
        <p className={styles.subtitle}>هنا كل الجلسات السابقة + توصيات المختصة بعد كل جلسة.</p>
      </motion.div>

      {/* Error */}
      <AnimatePresence>
        {err && (
          <motion.div
            className={shared.alertError}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}
          >
            <span>⚠️</span> {err}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats strip — only after data loads */}
      {!loading && items.length > 0 && (
        <div className={styles.statsStrip}>
          <div className={styles.statPill}><strong>{items.length}</strong> تقرير إجمالاً</div>
          <div className={styles.statPill}><strong>{recsCount}</strong> بتوصيات مختصة</div>
        </div>
      )}

      {/* ── Reports card ── */}
      <motion.div
        className={styles.card}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Search row */}
        <div className={styles.searchRow}>
          <span className={styles.listTitle}>التقارير</span>
          <div className={styles.searchWrap}>
            <input
              className={styles.searchInput}
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="بحث في التوصيات..."
            />
            <span className={styles.searchIcon}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          // Skeleton rows
          <div style={{ padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <div
                  className={shared.skeleton}
                  style={{ width: 76, height: 68, borderRadius: 14, flexShrink: 0, animationDelay: `${i * 0.08}s` }}
                />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className={shared.skeleton} style={{ width: '55%', height: 14 }} />
                  <div className={shared.skeleton} style={{ width: '80%', height: 11 }} />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>📋</div>
            <div className={styles.emptyTitle}>لا يوجد تقارير</div>
            <p className={styles.emptySub}>
              {query ? 'لا توجد نتائج لهذا البحث' : 'لا يوجد تقارير حتى الآن.'}
            </p>
          </div>
        ) : (
          <div>
            {filtered.map((r, idx) => (
              <motion.button
                key={r.id}
                className={styles.row}
                onClick={() => openReport(r.id)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.35 }}
                whileTap={{ scale: 0.98 }}
              >
                {/* Date block */}
                <div className={styles.rowDate}>
                  <span className={styles.dateDay}>{new Date(r.report_date).getDate()}</span>
                  <span className={styles.dateMonth}>
                    {new Date(r.report_date).toLocaleDateString('ar-SA', { month: 'short' })}
                  </span>
                  <span className={styles.dateTime}>{fmtTimeOnly(r.report_date)}</span>
                </div>

                {/* Info */}
                <div className={styles.rowInfo}>
                  <div className={styles.rowSpecialist}>
                    <img
                      src={r.specialist_image ?? `https://picsum.photos/seed/${r.specialist_id}/80/80`}
                      className={styles.specialistAvatar}
                      alt=""
                    />
                    <span className={styles.specialistName}>{r.specialist_name}</span>
                  </div>
                  {r.recommendations && (
                    <div className={styles.rowPreview}>{r.recommendations}</div>
                  )}
                </div>

                {/* Right side: badge + arrow */}
                <div className={styles.rowRight}>
                  <span className={`${styles.recBadge} ${r.recommendations ? styles.recBadgeHas : styles.recBadgeNone}`}>
                    {r.recommendations ? '✓ توصيات' : 'بدون توصيات'}
                  </span>
                  <div className={styles.openArrow}>←</div>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </motion.div>

      {/* ── Detail drawer ── */}
      <ReportDrawer
        open={drawerOpen}
        details={details}
        loading={detailsLoading}
        onClose={closeDrawer}
      />

    </div>
  );
};

export default PatientReportsPage;