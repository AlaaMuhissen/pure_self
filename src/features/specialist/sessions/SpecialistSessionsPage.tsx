/**
 * SpecialistSessionsPage.tsx — features/specialist/sessions
 *
 * Lists all specialist bookings with filter chips and per-booking
 * status actions (confirm / cancel / complete).
 * Pure composition — all logic in useSpecialistSessions.
 *
 * Tree:
 *   SpecialistSessionsPage
 *   ├── useSpecialistSessions  — fetch, filter, status update
 *   ├── Header card
 *   ├── Error banner
 *   ├── Stats strip
 *   ├── Filter chips
 *   └── List
 *       ├── Skeleton cards (loading)
 *       ├── Empty state
 *       └── Session card × N
 *           ├── Avatar + name + status pill + datetime
 *           ├── Pending hint (pending only)
 *           └── Action buttons (confirm / cancel / complete)
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { useSpecialistSessions, SESSION_FILTERS } from './hooks/useSpecialistSessions';
import { STATUS_META }    from '../shared/constants';
import { fmtDateOnly, fmtTimeOnly } from '../shared/dateUtils';

import shared from '../shared/styles/specialist.module.css';
import styles from './sessions.module.css';

const SpecialistSessionsPage: React.FC = () => {
  const s = useSpecialistSessions();

  return (
    <div className={shared.root}>

      {/* ── Header ── */}
      <div className={shared.headerCard}>
        <div className={shared.headerCover} />
        <div className={shared.headerBody}>
          <div className={shared.headerEyebrow}>لوحة المختصة</div>
          <h1 className={shared.headerTitle}>جلساتي</h1>
          <p className={shared.headerSub}>إدارة الحجوزات: قبول / إلغاء / إنهاء.</p>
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
      {!s.loading && s.items.length > 0 && (
        <div className={shared.statsStrip}>
          <div className={shared.statPill}><strong>{s.items.length}</strong> إجمالي الجلسات</div>
          {s.pendingCount > 0 && (
            <div className={`${shared.statPill} ${shared.statPillAlert}`}>
              <strong>{s.pendingCount}</strong> بانتظار ردّكِ
            </div>
          )}
          {s.confirmedCount > 0 && (
            <div className={shared.statPill}><strong>{s.confirmedCount}</strong> مؤكدة</div>
          )}
        </div>
      )}

      {/* Filter chips */}
      <div className={styles.filters}>
        {SESSION_FILTERS.map(f => (
          <motion.button
            key={f.value}
            whileTap={{ scale: 0.93 }}
            onClick={() => s.setFilter(f.value)}
            className={`${styles.chip} ${s.filter === f.value ? styles.chipActive : styles.chipInactive}`}
          >
            <span>{f.icon}</span> {f.label}
          </motion.button>
        ))}
      </div>

      {/* ── Content ── */}
      {s.loading ? (
        <div className={styles.list}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className={styles.skelCard}>
              <div className={shared.skeleton} style={{ width: 52, height: 52, borderRadius: 15, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className={shared.skeleton} style={{ width: '50%', height: 16 }} />
                <div className={shared.skeleton} style={{ width: '75%', height: 12 }} />
                <div className={shared.skeleton} style={{ width: '40%', height: 10 }} />
              </div>
            </div>
          ))}
        </div>
      ) : s.filtered.length === 0 ? (
        <motion.div className={shared.empty} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
          <div className={shared.emptyIcon}>🗓</div>
          <div className={shared.emptyTitle}>لا يوجد جلسات</div>
          <p className={shared.emptySub}>
            {s.filter === 'ALL' ? 'لا يوجد جلسات حالياً.' : 'لا يوجد جلسات في هذه الفئة.'}
          </p>
        </motion.div>
      ) : (
        <div className={styles.list}>
          <AnimatePresence mode="popLayout">
            {s.filtered.map((b, idx) => {
              const meta       = STATUS_META[b.status];
              const isUpdating = s.updating === b.id;

              return (
                <motion.div
                  key={b.id}
                  layout
                  className={styles.card}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ delay: idx * 0.04, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Top section */}
                  <div className={styles.cardTop}>
                    <img
                      src={b.user_image ?? `https://picsum.photos/seed/${b.user_id}/120`}
                      className={styles.patientAvatar}
                      alt=""
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className={styles.infoTop}>
                        <div className={styles.patientName}>جلسة مع {b.user_name ?? 'مستخدمة'}</div>
                        <span className={styles.statusPill} style={{ background: meta.bg, color: meta.color }}>
                          <span className={styles.statusDot} style={{ background: meta.dot }} />
                          {meta.label}
                        </span>
                      </div>
                      <div className={styles.datetime}>
                        <span>{fmtDateOnly(b.starts_at)}</span>
                        <span className={styles.datetimeSep}>·</span>
                        <span>{fmtTimeOnly(b.starts_at)} — {fmtTimeOnly(b.ends_at)}</span>
                      </div>
                      <div className={styles.bookingId}>#{b.id.slice(0, 8).toUpperCase()}</div>
                    </div>
                  </div>

                  {/* Pending hint */}
                  {b.status === 'pending' && (
                    <div className={styles.pendingHint}>
                      <span>⏳</span>
                      هذه الجلسة بانتظار قبولكِ. عند القبول تصبح "مؤكدة".
                    </div>
                  )}

                  <div className={styles.cardDivider} />

                  {/* Actions */}
                  <div className={styles.actions}>
                    <motion.button
                      className={`${styles.actionBtn} ${styles.btnConfirm}`}
                      onClick={() => s.updateStatus(b.id, 'confirmed')}
                      disabled={b.status !== 'pending' || isUpdating}
                      whileTap={{ scale: 0.95 }}
                    >
                      {isUpdating
                        ? <span className={shared.spinner} />
                        : <><span>✓</span><span>قبول</span></>}
                    </motion.button>

                    <motion.button
                      className={`${styles.actionBtn} ${styles.btnCancel}`}
                      onClick={() => s.updateStatus(b.id, 'cancelled')}
                      disabled={b.status === 'cancelled' || b.status === 'completed' || isUpdating}
                      whileTap={{ scale: 0.95 }}
                    >
                      {isUpdating
                        ? <span className={shared.spinner} style={{ borderTopColor: '#ef4444', borderColor: 'rgba(239,68,68,0.2)' }} />
                        : <><span>✕</span><span>إلغاء</span></>}
                    </motion.button>

                    <motion.button
                      className={`${styles.actionBtn} ${styles.btnComplete}`}
                      onClick={() => s.updateStatus(b.id, 'completed')}
                      disabled={b.status !== 'confirmed' || isUpdating}
                      whileTap={{ scale: 0.95 }}
                    >
                      {isUpdating
                        ? <span className={shared.spinner} />
                        : <><span>🎉</span><span>إنهاء</span></>}
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default SpecialistSessionsPage;