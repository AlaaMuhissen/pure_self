/**
 * SpecialistReportsTabPage.tsx — features/specialist/reports-tab
 *
 * Two-column layout: patient list (left) + report CRUD (right).
 * Selecting a patient lazy-loads their reports.
 * Each report row opens a slide-in drawer for view/edit/delete.
 * Pure composition — all logic in useSpecialistReports.
 *
 * Tree:
 *   SpecialistReportsTabPage
 *   ├── useSpecialistReports  — patients, reports, CRUD, drawer state
 *   ├── Header card
 *   ├── Error banner
 *   └── Two-column grid
 *       ├── Patients panel     — scrollable patient buttons
 *       └── Right column
 *           ├── Create form card
 *           ├── Reports list card
 *           └── Report detail drawer (slide-in)
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { useSpecialistReports } from './hooks/useSpecialistReports';
import { fmtDateTimeFull }      from '../shared/dateUtils';

import shared from '../shared/styles/specialist.module.css';
import styles from './reports-tab.module.css';

const SpecialistReportsTabPage: React.FC = () => {
  const r = useSpecialistReports();

  return (
    <div className={shared.root}>

      {/* ── Header ── */}
      <div className={shared.headerCard}>
        <div className={shared.headerCover} />
        <div className={shared.headerBody}>
          <div className={shared.headerEyebrow}>لوحة المختصة</div>
          <h1 className={shared.headerTitle}>التقارير</h1>
          <p className={shared.headerSub}>اختاري مريضة، شاهدي التقارير، وافتحي تقرير للتعديل/الحذف.</p>
        </div>
      </div>

      {/* Error */}
      <AnimatePresence>
        {r.err && (
          <motion.div className={shared.errorBanner}
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span>⚠️</span> {r.err}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Two-column grid ── */}
      <div className={styles.grid}>

        {/* Patients sidebar */}
        <div className={styles.patientsPanel}>
          <div className={styles.panelHeader}>
            <span className={styles.panelTitle}>المريضات</span>
            {!r.patientsLoading && <span className={shared.countBadge}>{r.patients.length}</span>}
          </div>

          <div className={styles.patientsList}>
            {r.patientsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'rgba(255,255,255,0.88)', borderRadius: 16, border: '1.5px solid rgba(190, 160, 136, 0.19)', minWidth: 200 }}>
                  <div className={shared.skeleton} style={{ width: 44, height: 44, borderRadius: 13, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <div className={shared.skeleton} style={{ width: '60%', height: 14 }} />
                    <div className={shared.skeleton} style={{ width: '80%', height: 10 }} />
                  </div>
                </div>
              ))
            ) : r.patients.length === 0 ? (
              <div className={shared.empty} style={{ padding: 24 }}>
                <div className={shared.emptyIcon}>👩</div>
                <div className={shared.emptyTitle}>لا يوجد مريضات مرتبطات بكِ بعد</div>
              </div>
            ) : (
              r.patients.map(p => (
                <motion.button
                  key={p.patient_id}
                  className={`${styles.patientBtn} ${r.selectedId === p.patient_id ? styles.patientBtnActive : ''}`}
                  onClick={() => r.setSelectedId(p.patient_id)}
                  whileTap={{ scale: 0.96 }}
                >
                  <img
                    src={p.profile_image ?? `https://picsum.photos/seed/${p.patient_id}/120`}
                    className={styles.patientAvatar}
                    alt=""
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className={styles.patientName}>{p.name}</div>
                    <div className={styles.patientEmail}>{p.email}</div>
                  </div>
                  <span className={styles.reportCountBadge}>{p.reports_count ?? '—'}</span>
                </motion.button>
              ))
            )}
          </div>
        </div>

        {/* Right column */}
        <div className={styles.right}>

          {/* Create form card */}
          <div className={styles.createCard}>
            <div className={styles.createHead}>
              {r.selectedPatient ? (
                <>
                  <img
                    src={r.selectedPatient.profile_image ?? `https://picsum.photos/seed/${r.selectedPatient.patient_id}/120`}
                    className={styles.selectedAvatar}
                    alt=""
                  />
                  <div>
                    <div className={styles.selectedLabel}>المريضة المختارة</div>
                    <div className={styles.selectedName}>{r.selectedPatient.name}</div>
                  </div>
                </>
              ) : (
                <div className={styles.selectedName} style={{ opacity: 0.4 }}>اختاري مريضة أولاً</div>
              )}
            </div>
            <div className={styles.createBody}>
              <div className={shared.formLabel}>تقرير جلسة جديدة</div>
              <textarea
                className={shared.textarea}
                style={{ minHeight: 96 }}
                value={r.summary}
                onChange={e => r.setSummary(e.target.value)}
                placeholder="ملخص الجلسة..."
              />
              <textarea
                className={shared.textarea}
                style={{ minHeight: 72 }}
                value={r.recs}
                onChange={e => r.setRecs(e.target.value)}
                placeholder="التوصيات (اختياري)..."
              />
              <button
                className={shared.btnSave}
                onClick={r.createReport}
                disabled={!r.selectedId || r.saving || !r.summary.trim()}
              >
                {r.saving
                  ? <><span className={shared.spinner} /><span>جاري الحفظ...</span></>
                  : <><span>💾</span><span>حفظ تقرير جديد</span></>}
              </button>
            </div>
          </div>

          {/* Reports list card */}
          <div className={styles.listCard}>
            <div className={styles.listHead}>
              <div className={styles.listTitle}><span>📋</span> التقارير السابقة</div>
              {!r.reportsLoading && <span className={shared.countBadge}>{r.reports.length}</span>}
            </div>

            {r.reportsLoading ? (
              <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div className={shared.skeleton} style={{ width: 62, height: 56, borderRadius: 12, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
                      <div className={shared.skeleton} style={{ width: '75%', height: 13 }} />
                      <div className={shared.skeleton} style={{ width: '55%', height: 11 }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : r.reports.length === 0 ? (
              <div className={shared.empty}>
                <div className={shared.emptyIcon}>📄</div>
                <div className={shared.emptyTitle}>لا يوجد تقارير لهذه المريضة بعد</div>
                <p className={shared.emptySub}>أنشئي أول تقرير باستخدام النموذج أعلاه</p>
              </div>
            ) : (
              r.reports.map((rep, idx) => (
                <motion.button
                  key={rep.id}
                  className={styles.reportRow}
                  onClick={() => r.openReport(rep)}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04, duration: 0.35 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className={styles.reportDateBlock}>
                    <div className={styles.reportDateDay}>{new Date(rep.report_date).getDate()}</div>
                    <div className={styles.reportDateMonth}>
                      {new Date(rep.report_date).toLocaleDateString('ar-SA', { month: 'short' })}
                    </div>
                  </div>
                  <div className={styles.reportInfo}>
                    <div className={styles.reportSummaryPreview}>{rep.summary}</div>
                    {rep.recommendations && (
                      <div className={styles.reportRecPreview}>
                        <strong style={{ fontWeight: 700, color: '#860f23' }}>توصيات: </strong>
                        {rep.recommendations}
                      </div>
                    )}
                  </div>
                  <div className={styles.reportOpenArrow}>←</div>
                </motion.button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ── Report detail drawer ── */}
      <AnimatePresence>
        {r.drawerOpen && r.activeReport && (
          <>
            <motion.div
              className={shared.backdrop}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => r.setDrawerOpen(false)}
            />
            <motion.div
              className={shared.drawer}
              initial={{ x: -560 }} animate={{ x: 0 }} exit={{ x: -560 }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              onClick={e => e.stopPropagation()}
            >
              <div className={shared.dragHandle} />

              {/* Sticky header */}
              <div className={shared.drawerHeader}>
                <div>
                  <div className={styles.drawerDateLabel}>تاريخ التقرير</div>
                  <div className={styles.drawerDate}>{fmtDateTimeFull(r.activeReport.report_date)}</div>
                </div>
                <button className={shared.drawerClose} onClick={() => r.setDrawerOpen(false)}>✕</button>
              </div>

              {/* Action strip */}
              <div className={styles.drawerActions}>
                <button className={shared.btnEdit} onClick={() => r.setEditMode(v => !v)}>
                  {r.editMode ? 'إلغاء التعديل' : '✏️ تعديل'}
                </button>
                <button className={shared.btnDelete} onClick={() => r.deleteReport(r.activeReport!.id)}>
                  🗑 حذف
                </button>
              </div>

              {/* Body */}
              <div className={styles.drawerBody}>
                {!r.editMode ? (
                  <>
                    <div className={styles.detailBlock}>
                      <div className={styles.detailBlockTitle}><span>📝</span> الملخص</div>
                      <div className={styles.detailText}>{r.activeReport.summary}</div>
                    </div>
                    <div className={styles.detailBlock}>
                      <div className={styles.detailBlockTitle}><span>💡</span> التوصيات</div>
                      <div className={styles.detailText}>{r.activeReport.recommendations || '—'}</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className={shared.formLabel}>تعديل الملخص</div>
                    <textarea
                      className={shared.textarea}
                      style={{ minHeight: 110 }}
                      value={r.editSummary}
                      onChange={e => r.setEditSummary(e.target.value)}
                      placeholder="الملخص..."
                    />
                    <div className={shared.formLabel}>تعديل التوصيات</div>
                    <textarea
                      className={shared.textarea}
                      style={{ minHeight: 80 }}
                      value={r.editRecs}
                      onChange={e => r.setEditRecs(e.target.value)}
                      placeholder="التوصيات (اختياري)..."
                    />
                    <button
                      className={shared.btnSave}
                      onClick={r.saveEdit}
                      disabled={!r.editSummary.trim() || r.savingEdit}
                    >
                      {r.savingEdit
                        ? <><span className={shared.spinner} /><span>جاري الحفظ...</span></>
                        : <><span>💾</span><span>حفظ التعديل</span></>}
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SpecialistReportsTabPage;