/**
 * ReportsDrawer.tsx — features/specialist/dashboard/components
 *
 * Slide-in drawer showing a patient's report history.
 * Contains:
 *  - Patient info header
 *  - New report form (summary + recommendations + save)
 *  - Past reports list (each row opens the detail modal)
 *
 * All state and handlers live in useDashboard — this is
 * purely presentational.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ScheduleSession, ReportRow } from '../hooks/useDashboard';
import shared from '../../shared/styles/specialist.module.css';
import styles from '../dashboard.module.css';

interface Props {
  open: boolean;
  session: ScheduleSession | null;
  reports: ReportRow[];
  loading: boolean;
  summary: string;
  recs: string;
  saving: boolean;
  onClose: () => void;
  onSummaryChange: (v: string) => void;
  onRecsChange: (v: string) => void;
  onSave: () => void;
  onOpenReport: (id: string) => void;
}

const ReportsDrawer: React.FC<Props> = ({
  open, session, reports, loading, summary, recs, saving,
  onClose, onSummaryChange, onRecsChange, onSave, onOpenReport,
}) => (
  <AnimatePresence>
    {open && session && (
      <>
        <motion.div
          className={shared.backdrop}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        />
        <motion.div
          className={shared.drawer}
          initial={{ x: -540 }} animate={{ x: 0 }} exit={{ x: -540 }}
          transition={{ type: 'spring', stiffness: 280, damping: 30 }}
          onClick={e => e.stopPropagation()}
        >
          <div className={shared.dragHandle} />

          {/* Sticky header */}
          <div className={shared.drawerHeader}>
            <div className={styles.drawerPatient}>
              <img
                src={session.patient_profile_image ?? `https://picsum.photos/seed/${session.patient_id}/120`}
                className={styles.drawerPatientAvatar}
                alt=""
              />
              <div>
                <div className={styles.drawerPatientName}>{session.patient_name}</div>
                <div className={styles.drawerPatientLabel}>تقارير الجلسات</div>
              </div>
            </div>
            <button className={shared.drawerClose} onClick={onClose}>✕</button>
          </div>

          <div className={shared.drawerBody}>
            {/* New report form */}
            <div className={styles.reportForm}>
              <div className={shared.formLabel}>تقرير جلسة جديدة</div>
              <textarea
                className={shared.textarea}
                style={{ minHeight: 100 }}
                value={summary}
                onChange={e => onSummaryChange(e.target.value)}
                placeholder="ملخص الجلسة..."
              />
              <textarea
                className={shared.textarea}
                style={{ minHeight: 76 }}
                value={recs}
                onChange={e => onRecsChange(e.target.value)}
                placeholder="التوصيات (اختياري)..."
              />
              <button
                className={shared.btnSave}
                onClick={onSave}
                disabled={!summary.trim() || saving}
              >
                {saving
                  ? <><span className={shared.spinner} /><span>جاري الحفظ...</span></>
                  : <><span>💾</span><span>حفظ التقرير</span></>}
              </button>
            </div>

            {/* Past reports list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className={styles.reportsSectionTitle}>
                <span>📋</span> التقارير السابقة
                {reports.length > 0 && <span className={shared.countBadge}>{reports.length}</span>}
              </div>

              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className={shared.skeleton} style={{ height: 64, borderRadius: 14, animationDelay: `${i * 0.08}s` }} />
                ))
              ) : reports.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 0', fontSize: '0.82rem', color: '#945558' }}>
                  لا يوجد تقارير سابقة.
                </div>
              ) : (
                reports.map(r => (
                  <motion.button
                    key={r.id}
                    className={styles.reportRow}
                    onClick={() => onOpenReport(r.id)}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className={styles.reportDate}>
                      {new Date(r.report_date).toLocaleString('ar-SA')}
                    </div>
                    <div className={styles.reportSummaryPreview}>{r.summary}</div>
                  </motion.button>
                ))
              )}
            </div>
          </div>
        </motion.div>
      </>
    )}
  </AnimatePresence>
);

export default ReportsDrawer;