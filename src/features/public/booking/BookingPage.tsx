/**
 * BookingPage.tsx — features/public/booking
 *
 * Session booking flow. Pure composition — all logic in useBooking.
 *
 * Step 1: Date picker → Time picker → Confirm button
 * Step 2: Animated success card → redirect to /my-bookings
 *
 * Tree:
 *   BookingPage
 *   ├── useBooking     — dates, slots, availability, confirm API call
 *   ├── Back button
 *   ├── Error banner
 *   └── AnimatePresence
 *       ├── Step 1 card (therapist strip + date + time + confirm)
 *       └── Step 2 success card
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { UI_STRINGS } from '../../../constants';

import { useBooking, SESSION_DURATION_MINUTES } from './hooks/useBooking';

import shared from '../shared/styles/public.module.css';
import styles from './booking.module.css';

const BookingPage: React.FC = () => {
  const navigate = useNavigate();
  const b = useBooking();

  return (
    <div className={styles.root}>

      {/* Back */}
      <button className={shared.backBtn} onClick={() => navigate(-1)}>
        <span>→</span> <span>{UI_STRINGS.back}</span>
      </button>

      {/* Error */}
      <AnimatePresence>
        {b.err && (
          <motion.div
            className={shared.errorBanner}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <span>⚠️</span> {b.err}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">

        {/* ════ Step 1 ════ */}
        {b.bookingStep === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{   opacity: 0, y: -16 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={styles.card}
          >
            {/* Therapist strip */}
            <div className={styles.therapistStrip}>
              <img
                src={`https://picsum.photos/seed/therapist/200/200`}
                className={styles.therapistAvatar}
                alt=""
              />
              <div>
                <div className={styles.therapistName}>حجز جلسة مع الأخصائية</div>
                <div className={styles.therapistSpecialty}><span>✦</span> استشارات</div>
              </div>
              <div className={styles.sessionMeta}>
                <span className={styles.sessionDuration}>⏱ {SESSION_DURATION_MINUTES} دقيقة</span>
              </div>
            </div>

            {/* ── Date picker ── */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <div className={styles.stepPill}>١</div>
                <span className={styles.sectionTitle}>اختاري التاريخ</span>
              </div>
              <div className={styles.datesRow}>
                {b.dates.map(d => {
                  const unavailable = b.isDayFullyUnavailable(d.dateObj);
                  const isSelected  = b.selectedDate === d.id;
                  return (
                    <motion.button
                      key={d.id}
                      whileTap={{ scale: unavailable ? 1 : 0.92 }}
                      disabled={unavailable}
                      onClick={() => { if (unavailable) return; b.setSelectedDate(d.id); b.setSelectedSlotId(null); }}
                      className={`${styles.dateBtn} ${unavailable ? styles.dateBtnUnavailable : isSelected ? styles.dateBtnSelected : styles.dateBtnAvailable}`}
                    >
                      <span className={styles.dateBtnDay}>{d.day}</span>
                      <span className={styles.dateBtnNum}>{d.num}</span>
                      <span className={styles.dateBtnMonth}>{d.month}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className={styles.divider} style={{ margin: '20px 24px' }} />

            {/* ── Time picker ── */}
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <div className={styles.stepPill}>٢</div>
                <span className={styles.sectionTitle}>اختاري الوقت</span>
                {!b.loadingSlots && (
                  <span className={styles.sectionSub}>
                    {b.availableCount > 0 ? `${b.availableCount} مواعيد متاحة` : 'لا توجد مواعيد'}
                  </span>
                )}
              </div>

              {b.loadingSlots ? (
                <div className={styles.slotsLoading}>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className={`${shared.skeleton} ${styles.slotSkel}`} style={{ animationDelay: `${i * 0.08}s` }} />
                  ))}
                </div>
              ) : (
                <div className={styles.slotsGrid}>
                  {b.slots.map(slot => {
                    const isSelected = b.selectedSlotId === slot.id;
                    return (
                      <motion.button
                        key={slot.id}
                        whileTap={{ scale: slot.isAvailable ? 0.94 : 1 }}
                        disabled={!slot.isAvailable || b.loading}
                        onClick={() => b.setSelectedSlotId(slot.id)}
                        className={`${styles.slotBtn} ${!slot.isAvailable ? styles.slotUnavailable : isSelected ? styles.slotSelected : styles.slotAvailable}`}
                      >
                        <span>{slot.time}</span>
                        {isSelected && <span className={styles.slotCheck}>✓</span>}
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={styles.divider} style={{ margin: '20px 0 16px' }} />

            {/* Booking summary (shown when slot selected) */}
            <AnimatePresence>
              {b.selectedSlot && (
                <motion.div
                  className={styles.summary}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{   opacity: 0, height: 0 }}
                  transition={{ duration: 0.28 }}
                >
                  <span className={styles.summaryIcon}>🗓</span>
                  <div className={styles.summaryText}>
                    <div className={styles.summaryDate}>
                      {b.dates[b.selectedDate]?.day}، {b.dates[b.selectedDate]?.num} {b.dates[b.selectedDate]?.month}
                    </div>
                    <div className={styles.summaryTime}>
                      {b.selectedSlot.time} — جلسة {SESSION_DURATION_MINUTES} دقيقة
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Confirm */}
            <div className={styles.confirmWrap}>
              <button
                className={styles.confirmBtn}
                disabled={!b.selectedSlotId || b.loading || b.loadingSlots}
                onClick={b.handleConfirm}
              >
                {b.loading
                  ? <><span className={shared.spinner} /><span>جاري الحجز...</span></>
                  : <><span>✦</span><span>{UI_STRINGS.confirmBooking}</span></>
                }
              </button>
              <p className={styles.confirmHint}>المواعيد المحجوزة مسبقاً تظهر غير متاحة</p>
            </div>

          </motion.div>
        )}

        {/* ════ Step 2 — Success ════ */}
        {b.bookingStep === 2 && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, scale: 0.93 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={styles.successCard}
          >
            <div className={styles.successIconWrap}>
              <motion.div
                className={styles.successRing}
                animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0.15, 0.5] }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
              />
              <div className={styles.successEmoji}>✅</div>
            </div>

            <div className={styles.successTitle}>تم إرسال طلب الحجز!</div>
            <p className={styles.successSub}>سيتم تحويلكِ إلى صفحة حجوزاتي الآن.</p>

            <div className={styles.dotRow}>
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  className={styles.dot}
                  animate={{ y: [0, -6, 0] }}
                  transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.12 }}
                />
              ))}
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
};

export default BookingPage;