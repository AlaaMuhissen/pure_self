/**
 * SpecialistSchedulePage.tsx — features/specialist/schedule
 *
 * Two-column layout: block form (left) + blocked schedule list (right).
 * Create manual time blocks or full-day holidays.
 * Pure composition — all logic in useSpecialistSchedule.
 *
 * Tree:
 *   SpecialistSchedulePage
 *   ├── useSpecialistSchedule  — blocks fetch, create, delete, group by day
 *   ├── Header card
 *   ├── Error banner
 *   ├── Stats strip
 *   └── Two-column grid
 *       ├── Form card          — mode toggle + datetime inputs + save
 *       └── Schedule list card — day groups with block rows
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { useSpecialistSchedule } from './hooks/useSpecialistSchedule';
import { fmtDayLong, fmtTimeOnly } from '../shared/dateUtils';

import shared from '../shared/styles/specialist.module.css';
import styles from './schedule.module.css';

const SpecialistSchedulePage: React.FC = () => {
  const s = useSpecialistSchedule();

  return (
    <div className={shared.root}>

      {/* ── Header ── */}
      <div className={shared.headerCard}>
        <div className={shared.headerCover} />
        <div className={shared.headerBody}>
          <div className={shared.headerEyebrow}>لوحة المختصة</div>
          <h1 className={shared.headerTitle}>إدارة البرنامج والمواعيد</h1>
          <p className={shared.headerSub}>احجبي ساعات أو أيام كاملة كإجازة حتى لا تظهر للحجز.</p>
        </div>
      </div>

      {/* Error */}
      <AnimatePresence>
        {s.err && (
          <motion.div className={shared.errorBanner}
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span>⚠️</span> {s.err}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats strip */}
      {!s.loading && (
        <div className={shared.statsStrip}>
          <div className={shared.statPill}><strong>{s.items.length}</strong> فترة محجوبة</div>
          {s.holidayCount > 0 && (
            <div className={shared.statPill}><strong>{s.holidayCount}</strong> إجازة</div>
          )}
        </div>
      )}

      {/* ── Main grid ── */}
      <div className={styles.grid}>

        {/* ── Form card ── */}
        <div className={styles.formCard}>
          <div className={styles.formHead}>
            <span style={{ fontSize: '1rem' }}>🚫</span>
            <span className={styles.formTitle}>إضافة حظر جديد</span>
          </div>

          <div className={styles.formBody}>
            {/* Mode toggle */}
            <div className={styles.modeToggle}>
              <button
                type="button"
                className={`${styles.modeBtn} ${s.mode === 'manual' ? styles.modeBtnActive : ''}`}
                onClick={() => s.setMode('manual')}
              >
                <span>⏰</span> وقت محدد
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${s.mode === 'holiday' ? styles.modeBtnActive : ''}`}
                onClick={() => s.setMode('holiday')}
              >
                <span>🏖️</span> يوم إجازة
              </button>
            </div>

            {/* Manual mode: datetime range + note */}
            {s.mode === 'manual' && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div className={styles.fieldLabel}>من</div>
                  <input className={shared.input} type="datetime-local" value={s.startsAt} onChange={e => s.setStartsAt(e.target.value)} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div className={styles.fieldLabel}>إلى</div>
                  <input className={shared.input} type="datetime-local" value={s.endsAt} onChange={e => s.setEndsAt(e.target.value)} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div className={styles.fieldLabel}>ملاحظة</div>
                  <input className={shared.input} value={s.note} onChange={e => s.setNote(e.target.value)} placeholder="مثال: مؤتمر / غير متاحة" />
                </div>
                <button type="button" className={shared.btnSave} style={{ borderRadius: 13 }} onClick={s.saveBlock} disabled={s.saving}>
                  {s.saving
                    ? <><span className={shared.spinner} /><span>جاري الحفظ...</span></>
                    : <><span>💾</span><span>حفظ الحظر</span></>}
                </button>
              </>
            )}

            {/* Holiday mode: single date picker */}
            {s.mode === 'holiday' && (
              <div className={styles.quickStrip}>
                <div className={styles.quickLabel}><span>⚡</span> إجازة سريعة ليوم كامل</div>
                <input
                  className={shared.input}
                  type="date"
                  style={{ marginTop: 2 }}
                  onChange={e => { if (e.target.value) s.createHolidayForDay(e.target.value); }}
                />
                <button className={shared.btnSave} style={{ borderRadius: 13 }} onClick={s.saveBlock} disabled={s.saving}>
                  {s.saving
                    ? <><span className={shared.spinner} /><span>جاري الحفظ...</span></>
                    : <><span>💾</span><span>حفظ الحظر</span></>}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── Schedule list card ── */}
        <div className={styles.scheduleCard}>
          <div className={styles.scheduleHead}>
            <div className={styles.scheduleTitle}><span>📅</span> البرنامج المحجوب</div>
            {!s.loading && s.items.length > 0 && (
              <span className={shared.countBadge}>{s.items.length} فترة</span>
            )}
          </div>

          {s.loading ? (
            <div style={{ padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div className={shared.skeleton} style={{ width: 38, height: 38, borderRadius: 11, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <div className={shared.skeleton} style={{ width: '45%', height: 12 }} />
                    <div className={shared.skeleton} style={{ width: '70%', height: 11 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : s.grouped.length === 0 ? (
            <div className={shared.empty}>
              <div className={shared.emptyIcon}>🗓</div>
              <div className={shared.emptyTitle}>لا يوجد أوقات محجوبة</div>
              <p className={shared.emptySub}>أضيفي حظراً أو إجازة من النموذج المجاور</p>
            </div>
          ) : (
            <div>
              {s.grouped.map(([day, blocks]) => (
                <div key={day} className={styles.dayGroup}>
                  <div className={styles.dayHeader}>
                    <span className={styles.dayLabel}>{fmtDayLong(day)}</span>
                    <span className={styles.dayCountBadge}>{blocks.length}</span>
                  </div>

                  {blocks.map((b, idx) => (
                    <motion.div
                      key={b.id}
                      className={styles.blockRow}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05, duration: 0.32 }}
                    >
                      <div className={`${styles.blockIcon} ${b.block_type === 'holiday' ? styles.blockIconHoliday : styles.blockIconManual}`}>
                        {b.block_type === 'holiday' ? '🏖️' : '⏰'}
                      </div>

                      <div className={styles.blockInfo}>
                        <span className={`${styles.blockTypeBadge} ${b.block_type === 'holiday' ? styles.blockTypeBadgeHoliday : styles.blockTypeBadgeManual}`}>
                          {b.block_type === 'holiday' ? 'إجازة' : 'حظر يدوي'}
                        </span>
                        <div className={styles.blockTime}>
                          {fmtTimeOnly(b.starts_at)} ← {fmtTimeOnly(b.ends_at)}
                        </div>
                        {b.note && <div className={styles.blockNote}>{b.note}</div>}
                      </div>

                      <button
                        className={shared.btnDelete}
                        onClick={() => s.deleteBlock(b.id)}
                        disabled={s.deleting === b.id}
                      >
                        {s.deleting === b.id
                          ? <span className={shared.spinnerDanger} />
                          : <><span>🗑</span><span>حذف</span></>}
                      </button>
                    </motion.div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SpecialistSchedulePage;