/**
 * SpecialistDashboard.tsx — features/specialist/dashboard
 *
 * Weekly schedule view with per-session report management.
 * Pure composition — all logic in useDashboard.
 *
 * Tree:
 *   SpecialistDashboard
 *   ├── useDashboard       — schedule, status, reports, modal
 *   ├── Header card        — avatar + name + date range filter
 *   ├── Stats strip
 *   ├── Main grid
 *   │   ├── Days panel     — scrollable day buttons (left/top)
 *   │   └── Sessions panel — active day's sessions (right)
 *   ├── ReportsDrawer      — per-patient report history + new form
 *   └── ReportDetailModal  — single report view + inline edit
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { useDashboard }      from './hooks/useDashboard';
import ReportsDrawer         from './components/ReportsDrawer';
import ReportDetailModal     from './components/ReportDetailModal';
import { STATUS_META }       from '../shared/constants';
import { fmtDateAr, fmtTimeRange } from '../shared/dateUtils';

import shared from '../shared/styles/specialist.module.css';
import styles from './dashboard.module.css';

const SpecialistDashboard: React.FC = () => {
  const d = useDashboard();

  return (
    <div className={shared.root}>

      {/* ── Header card ── */}
      <div className={shared.headerCard}>
        <div className={shared.headerCover} />
        <div className={styles.headerBodyRow}>
          {/* Specialist identity */}
          <div className={styles.specialistRow}>
            <div className={styles.avatar}>{d.appUser?.name?.charAt(0) ?? 'S'}</div>
            <div>
              <div className={styles.specTitle}>لوحة المختصة</div>
              <div className={styles.specGreet}>أهلاً بكِ {d.appUser?.name ? `د. ${d.appUser.name}` : ''}</div>
            </div>
          </div>

          {/* Date range filter */}
          <div className={styles.dateFilter}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'center' }}>
              <div className={styles.dateGroup}>
                <div className={styles.dateLabel}>من</div>
                <input className={styles.dateInput} type="date" value={d.from} onChange={e => d.setFrom(e.target.value)} />
              </div>
              <div className={styles.dateGroup}>
                <div className={styles.dateLabel}>إلى</div>
                <input className={styles.dateInput} type="date" value={d.to}   onChange={e => d.setTo(e.target.value)} />
              </div>
            </div>
            <button className={styles.weekBtn} onClick={d.resetToThisWeek}>هذا الأسبوع</button>
          </div>
        </div>
      </div>

      {/* Error */}
      <AnimatePresence>
        {d.err && (
          <motion.div className={shared.errorBanner} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span>⚠️</span> {d.err}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats strip */}
      {!d.loading && (
        <div className={shared.statsStrip}>
          <div className={shared.statPill}><strong>{d.totalSessions}</strong> جلسة إجمالاً</div>
          <div className={shared.statPill}><strong>{d.days.length}</strong> أيام</div>
        </div>
      )}

      {/* Main grid */}
      <div className={styles.mainGrid}>

        {/* Days panel */}
        <div className={styles.daysPanel}>
          <div className={styles.panelTitle}>برنامج الأيام</div>

          {d.loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={shared.skeleton} style={{ height: 62, borderRadius: 16, animationDelay: `${i * 0.08}s` }} />
            ))
          ) : (
            d.days.map(day => (
              <motion.button
                key={day.date}
                className={`${styles.dayBtn} ${d.activeDay === day.date ? styles.dayBtnActive : ''}`}
                onClick={() => d.setActiveDay(day.date)}
                whileTap={{ scale: 0.96 }}
              >
                <div className={styles.dayDate}>{fmtDateAr(day.date)}</div>
                <div className={styles.dayCount}>
                  <span>{day.sessions.length} جلسة</span>
                  <span className={styles.dayCountBadge}>{day.sessions.length}</span>
                </div>
              </motion.button>
            ))
          )}
        </div>

        {/* Sessions panel */}
        <div className={styles.sessionsPanel}>
          <div className={styles.sessionsHead}>
            <span className={styles.sessionsTitle}>
              جلسات {d.activeDay ? fmtDateAr(d.activeDay) : ''}
            </span>
            {d.activeSessions.length > 0 && (
              <span className={shared.countBadge}>{d.activeSessions.length}</span>
            )}
          </div>

          {d.loading ? (
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <div className={shared.skeleton} style={{ width: 52, height: 52, borderRadius: 15, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <div className={shared.skeleton} style={{ width: '50%', height: 15 }} />
                    <div className={shared.skeleton} style={{ width: '35%', height: 11 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : d.activeSessions.length === 0 ? (
            <div className={shared.empty}>
              <div className={shared.emptyIcon}>☕</div>
              <div className={shared.emptyTitle}>لا توجد جلسات لهذا اليوم</div>
            </div>
          ) : (
            d.activeSessions.map((s, idx) => {
              const meta = STATUS_META[s.status];
              return (
                <motion.div
                  key={s.id}
                  className={styles.sessionRow}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05, duration: 0.35 }}
                >
                  <img
                    src={s.patient_profile_image ?? `https://picsum.photos/seed/${s.patient_id}/120`}
                    className={styles.patientAvatar}
                    alt=""
                  />
                  <div style={{ flex: 1, minWidth: 120 }}>
                    <div className={styles.patientName}>{s.patient_name}</div>
                    <div className={styles.sessionTime}>{fmtTimeRange(s.starts_at, s.ends_at)}</div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      <span className={styles.statusPillInline} style={{ background: meta.bg, color: meta.color }}>
                        <span style={{ width: 5, height: 5, borderRadius: '50%', background: meta.dot, flexShrink: 0 }} />
                        {meta.label}
                      </span>
                      <span className={styles.reportChip}>📝 {s.reports_count ?? '—'} تقرير</span>
                    </div>
                  </div>
                  <div className={styles.sessionActions}>
                    <button className={styles.reportsBtn} onClick={() => d.openReports(s)}>التقارير</button>
                    <select
                      className={styles.statusSelect}
                      value={s.status}
                      onChange={e => d.updateStatus(s.id, e.target.value as typeof s.status)}
                      disabled={d.updating === s.id}
                      style={{ opacity: d.updating === s.id ? 0.5 : 1, cursor: d.updating === s.id ? 'not-allowed' : 'pointer' }}
                    >
                      <option value="pending">بانتظار التأكيد</option>
                      <option value="confirmed">مؤكدة</option>
                      <option value="completed">مكتملة</option>
                      <option value="rejected">ملغاة</option>
                    </select>
                    {d.updating === s.id && <span className={shared.spinnerDark} />}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* Reports drawer */}
      <ReportsDrawer
        open={d.reportsOpen}
        session={d.selectedSession}
        reports={d.reports}
        loading={d.reportsLoading}
        summary={d.summary}
        recs={d.recs}
        saving={d.savingReport}
        onClose={() => d.setReportsOpen(false)}
        onSummaryChange={d.setSummary}
        onRecsChange={d.setRecs}
        onSave={d.saveReport}
        onOpenReport={d.openReportDetail}
      />

      {/* Report detail modal */}
      <ReportDetailModal
        open={d.reportModalOpen}
        report={d.reportDetails}
        loading={d.reportDetailLoading}
        editMode={d.editingReport}
        editSummary={d.editSummary}
        editRecs={d.editRecs}
        saving={d.savingEdit}
        onClose={() => d.setReportModalOpen(false)}
        onStartEdit={() => d.setEditingReport(true)}
        onCancelEdit={() => d.setEditingReport(false)}
        onEditSummaryChange={d.setEditSummary}
        onEditRecsChange={d.setEditRecs}
        onSave={d.updateReport}
      />
    </div>
  );
};

export default SpecialistDashboard;