/**
 * ReportDrawer.tsx — features/user/patient-reports/components
 *
 * The slide-in side panel that shows full details for one report.
 *
 * Desktop: slides in from the left.
 * Mobile:  slides up from the bottom as a sheet (85dvh, rounded top).
 *
 * Contains:
 *  - Drag handle (mobile only, via CSS)
 *  - Sticky header: date + close button
 *  - Body: specialist card + recommendations block + meta dates
 *  - Skeleton while details are loading
 *
 * All data and open/close state live in usePatientReports.
 * This component is purely presentational.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { PatientReportRow } from '../../../../types';
import { fmtDate, fmtDateShort } from '../dateUtils';
import shared from '../../shared/styles/user.module.css';
import styles from '../patient-reports.module.css';

interface Props {
  open: boolean;
  details: PatientReportRow | null;
  loading: boolean;
  onClose: () => void;
}

const ReportDrawer: React.FC<Props> = ({ open, details, loading, onClose }) => (
  <AnimatePresence>
    {open && (
      <>
        {/* Backdrop */}
        <motion.div
          className={styles.backdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />

        {/* Drawer panel */}
        <motion.div
          className={styles.drawer}
          initial={{ x: -520 }}
          animate={{ x: 0 }}
          exit={{   x: -520 }}
          transition={{ type: 'spring', stiffness: 280, damping: 30 }}
          style={{ direction: 'rtl' }}
          onClick={e => e.stopPropagation()}
        >
          {/* Mobile drag handle */}
          <div className={styles.dragHandle} />

          {/* Sticky header */}
          <div className={styles.drawerHeader}>
            <div>
              <div className={styles.drawerEyebrow}>تفاصيل التقرير</div>
              <div className={styles.drawerTitle}>
                {details ? fmtDateShort(details.report_date) : '—'}
              </div>
            </div>
            <button className={styles.drawerClose} onClick={onClose}>✕</button>
          </div>

          {/* Body */}
          {loading ? (
            // Loading skeletons
            <div className={styles.drawerLoadingWrap}>
              {[80, 120, 200].map((h, i) => (
                <div
                  key={i}
                  className={shared.skeleton}
                  style={{ height: h, borderRadius: 18, animationDelay: `${i * 0.1}s` }}
                />
              ))}
            </div>
          ) : !details ? (
            <div style={{ padding: '48px 24px', textAlign: 'center', color: '#9E7660', fontSize: '0.875rem' }}>
              لا يوجد تفاصيل.
            </div>
          ) : (
            <div className={styles.drawerBody}>

              {/* Specialist card */}
              <div className={styles.drawerSpecialist}>
                <img
                  src={details.specialist_image ?? `https://picsum.photos/seed/${details.specialist_id}/120`}
                  className={styles.drawerAvatar}
                  alt=""
                />
                <div>
                  <div className={styles.drawerSpecName}>{details.specialist_name}</div>
                  <div className={styles.drawerSpecLabel}>المختصة</div>
                </div>
              </div>

              {/* Recommendations */}
              <div className={styles.drawerRec}>
                <div className={styles.drawerRecHead}>
                  <span style={{ fontSize: '1.1rem' }}>📝</span>
                  <span className={styles.drawerRecTitle}>التوصيات</span>
                </div>
                <div className={styles.drawerRecBody}>
                  {details.recommendations ?? '—'}
                </div>
              </div>

              {/* Meta dates */}
              <div className={styles.drawerMeta}>
                تاريخ الجلسة: {fmtDate(details.report_date)}
                <br />
                تم إنشاء التقرير: {fmtDate(details.created_at)}
              </div>

            </div>
          )}
        </motion.div>
      </>
    )}
  </AnimatePresence>
);

export default ReportDrawer;