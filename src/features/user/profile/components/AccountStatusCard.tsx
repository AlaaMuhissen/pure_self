/**
 * AccountStatusCard.tsx — features/user/profile/components
 *
 * The left card on ProfilePage showing subscription status.
 * Renders one of three states:
 *  1. Free user → subscription plan buttons
 *  2. Subscribed user → active status + cancel link
 *  3. Specialist / admin → professional profile status
 *
 * The cancel confirmation popup is also rendered here since
 * it's triggered from within this card.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import shared from '../../shared/styles/user.module.css';
import styles from '../profile.module.css';

interface Props {
  isSubscribed: boolean;
  isSpecialist: boolean;
  isAdmin: boolean;
  showCancelPopup: boolean;
  onSubscribeMonthly: () => void;
  onSubscribeAnnual: () => void;
  onCancelSubscription: () => void;
  onCloseCancelPopup: () => void;
}

const AccountStatusCard: React.FC<Props> = ({
  isSubscribed, isSpecialist, isAdmin,
  showCancelPopup,
  onSubscribeMonthly, onSubscribeAnnual,
  onCancelSubscription, onCloseCancelPopup,
}) => {
  const isPro = isSpecialist || isAdmin;

  return (
    <div className={styles.sectionCard}>
      <div className={styles.sectionHead}>
        <span style={{ fontSize: '1rem' }}>{isPro ? '🧑‍⚕️' : isSubscribed ? '✅' : '💎'}</span>
        <span className={styles.sectionTitle}>تفاصيل الحساب</span>
      </div>

      <div className={styles.sectionBody}>
        {!isSubscribed && !isPro ? (
          // Free user — show upgrade buttons
          <>
            <p className={styles.subHint}>أنتِ حالياً على الخطة المجانية. اشتركي لتصلي لجميع الدورات والكتب.</p>
            <button className={shared.btnPrimary} onClick={onSubscribeMonthly}>
              <span>⚡</span> اشتراك شهري — 49 د
            </button>
            <button className={shared.btnOutline} onClick={onSubscribeAnnual}>
              <span>🌟</span> اشتراك سنوي — 399 د
            </button>
          </>
        ) : (
          // Active subscription or professional account
          <>
            <div className={styles.subActive}>
              <span>{isPro ? '🟢' : '✓'}</span>
              {isPro
                ? 'ملفكِ المهني نشط ويظهر للمستخدمين'
                : 'اشتراككِ فعال'}
            </div>

            {/* Cancel subscription — only for regular subscribers */}
            {!isPro && (
              <button className={styles.cancelLink} onClick={onCancelSubscription}>
                إلغاء الاشتراك
              </button>
            )}

            {isSpecialist && (
              <div className={styles.proNote}>التحقق من البيانات متاح عبر لوحة التحكم</div>
            )}
          </>
        )}
      </div>

      {/* Cancel confirmation popup */}
      <AnimatePresence>
        {showCancelPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 999,
              background: 'rgba(190, 160, 136, 0.42)',
              backdropFilter: 'blur(8px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
            }}
            onClick={onCloseCancelPopup}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1,   y: 0  }}
              exit={{    opacity: 0, scale: 0.92, y: 10 }}
              transition={{ duration: 0.22 }}
              onClick={e => e.stopPropagation()}
              style={{
                width: 'min(92vw, 360px)',
                background: 'rgba(255,255,255,0.96)',
                borderRadius: 28, padding: 24,
                boxShadow: '0 20px 50px rgba(119, 17, 34,0.18)',
                border: '1px solid rgba(172, 41, 63,0.12)',
                direction: 'rtl', position: 'relative',
                fontFamily: "'Noto Naskh Arabic', serif",
              }}
            >
              {/* Close button */}
              <button
                onClick={onCloseCancelPopup}
                style={{
                  position: 'absolute', top: 14, left: 14,
                  width: 38, height: 38, borderRadius: 999,
                  border: '1px solid rgba(172, 41, 63,0.14)',
                  background: 'rgba(251, 245, 241,0.9)',
                  cursor: 'pointer', fontSize: '1rem', color: '#991128',
                }}
              >✕</button>

              <div style={{ fontSize: '2.4rem', marginBottom: 14, textAlign: 'center' }}>💬</div>

              <h3 style={{ margin: 0, textAlign: 'center', color: '#751122', fontSize: '1.2rem', fontWeight: 700, marginBottom: 10 }}>
                تم إرسال طلب الإلغاء
              </h3>

              <p style={{ margin: 0, textAlign: 'center', color: '#8f3040', fontSize: '0.92rem', lineHeight: 1.7 }}>
                سيتواصل معكِ الفريق عبر واتساب لإتمام الإلغاء. يبقى اشتراككِ فعالاً حتى ذلك الحين 🌷
              </p>

              <button
                onClick={onCloseCancelPopup}
                style={{
                  marginTop: 22, width: '100%', border: 'none', borderRadius: 16, padding: 14,
                  background: 'linear-gradient(135deg,#8e1025,#b0142e)',
                  color: 'white', fontWeight: 700, cursor: 'pointer',
                  fontFamily: "'Noto Naskh Arabic', serif",
                  boxShadow: '0 8px 24px rgba(172, 41, 63,0.25)',
                }}
              >حسناً</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AccountStatusCard;