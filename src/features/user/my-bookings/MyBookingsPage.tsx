/**
 * MyBookingsPage.tsx — features/user/my-bookings
 *
 * Shows the current user's booking history with filter chips
 * and a cancel action per booking.
 * Pure composition — all logic in useMyBookings.
 *
 * Tree:
 *   MyBookingsPage
 *   ├── useMyBookings   — fetch, filter, cancel
 *   ├── Header          — title + "جلسة جديدة" button
 *   ├── Error banner
 *   ├── Summary strip   — total count + upcoming count
 *   ├── Filter chips
 *   └── Content
 *       ├── Skeleton cards (loading)
 *       ├── Empty state (no results)
 *       └── Booking card × N
 *           ├── Avatar + name + status pill + datetime + id
 *           ├── Pending hint (pending only)
 *           └── Actions (details disabled / cancel)
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

import {
  useMyBookings,
  STATUS_META, FILTERS,
  fmtDateOnly, fmtTimeOnly,
} from './hooks/useMyBookings';

import styles from './my-bookings.module.css';

const MyBookingsPage: React.FC = () => {
  const navigate = useNavigate();
  const b = useMyBookings();

  return (
    <div className={styles.root}>

      {/* ── Header ── */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>حجوزاتي</h1>
          <p className={styles.subtitle}>تابعي حالة جلساتكِ القادمة والسابقة.</p>
        </div>
        <div className={styles.headerActions}>
          <button className={styles.btnNew} onClick={() => navigate('/private-section')}>
            <span>+</span> جلسة جديدة
          </button>
        </div>
      </div>

      {/* ── Error ── */}
      <AnimatePresence>
        {b.err && (
          <motion.div className={styles.error}
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span>⚠️</span> {b.err}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Summary strip ── */}
      {!b.loading && b.items.length > 0 && (
        <div className={styles.summaryStrip}>
          <div className={styles.summaryPill}><strong>{b.items.length}</strong> إجمالي الحجوزات</div>
          {b.upcomingCount > 0 && (
            <div className={styles.summaryPill}><strong>{b.upcomingCount}</strong> قادمة</div>
          )}
        </div>
      )}

      {/* ── Filter chips ── */}
      <div className={styles.filters}>
        {FILTERS.map(f => (
          <motion.button
            key={f.value}
            whileTap={{ scale: 0.93 }}
            onClick={() => b.setFilter(f.value)}
            className={`${styles.chip} ${b.filter === f.value ? styles.chipActive : styles.chipInactive}`}
          >
            <span>{f.icon}</span> {f.label}
          </motion.button>
        ))}
      </div>

      {/* ── Content ── */}
      {b.loading ? (
        // Skeleton cards
        <div className={styles.list}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className={styles.skelCard}>
              <div className={styles.skel} style={{ width: 56, height: 56, borderRadius: 16, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className={styles.skel} style={{ width: '55%', height: 18, animationDelay: `${i * 0.1}s` }} />
                <div className={styles.skel} style={{ width: '75%', height: 14, animationDelay: `${i * 0.12}s` }} />
                <div className={styles.skel} style={{ width: '40%', height: 12, animationDelay: `${i * 0.14}s` }} />
              </div>
            </div>
          ))}
        </div>
      ) : b.filtered.length === 0 ? (
        // Empty state
        <motion.div className={styles.empty}
          initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
          <div className={styles.emptyIcon}>🗓</div>
          <div className={styles.emptyTitle}>لا توجد حجوزات</div>
          <p className={styles.emptySub}>لا يوجد حجوزات في هذا القسم بعد.</p>
        </motion.div>
      ) : (
        // Booking cards
        <div className={styles.list}>
          <AnimatePresence mode="popLayout">
            {b.filtered.map((booking, idx) => {
              const meta      = STATUS_META[booking.status] ?? STATUS_META.pending;
              const canCancel = b.canCancel(booking);

              return (
                <motion.div
                  key={booking.id}
                  layout
                  className={styles.card}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ delay: idx * 0.04, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Top: avatar + info */}
                  <div className={styles.cardTop}>
                    <img
                      src={booking.specialist_image ?? `https://picsum.photos/seed/${booking.specialist_id}/120/120`}
                      className={styles.avatar}
                      alt=""
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className={styles.infoTop}>
                        <div className={styles.name}>
                          جلسة مع {booking.specialist_name ?? 'مختصة'}
                        </div>
                        <span
                          className={styles.statusPill}
                          style={{ background: meta.bg, color: meta.color }}
                        >
                          <span className={styles.statusDot} style={{ background: meta.dot }} />
                          {meta.label}
                        </span>
                      </div>
                      <div className={styles.datetime}>
                        <span>{fmtDateOnly(booking.starts_at)}</span>
                        <span className={styles.datetimeSep}>·</span>
                        <span>{fmtTimeOnly(booking.starts_at)} — {fmtTimeOnly(booking.ends_at)}</span>
                      </div>
                      <div className={styles.bookingId}>
                        #{booking.id.slice(0, 8).toUpperCase()}
                      </div>
                    </div>
                  </div>

                  {/* Pending hint */}
                  {booking.status === 'pending' && (
                    <div className={styles.pendingHint}>
                      <span>⏳</span>
                      حجزكِ قيد المراجعة. سيتم إشعاركِ عند التأكيد.
                    </div>
                  )}

                  <div className={styles.cardDivider} />

                  {/* Actions */}
                  <div className={styles.cardActions}>
                    {booking.status === 'confirmed' && booking.google_meet_url && (
                      <a
                        className={styles.actionDetails}
                        href={booking.google_meet_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        رابط الجلسة
                      </a>
                    )}
                    <button
                      className={styles.actionCancel}
                      onClick={() => b.cancelBooking(booking.id)}
                      disabled={!canCancel}
                    >
                      إلغاء الحجز
                    </button>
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

export default MyBookingsPage;