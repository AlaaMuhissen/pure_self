/**
 * ProfilePage.tsx — features/user/profile
 *
 * User profile view. Composes the shared cover + identity block,
 * account status card, quick links, and logout button.
 *
 * No business logic here — everything lives in useProfile.
 *
 * Tree:
 *   ProfilePage
 *   ├── useProfile         — all logic, actions, and derived state
 *   ├── ProfileCover       (shared) — cover + avatar
 *   ├── Identity block     — name, email, role badges
 *   ├── AccountStatusCard  — subscription state + cancel popup
 *   ├── QuickLinksCard     — navigation shortcuts
 *   └── Logout button
 */

import React from 'react';
import { motion } from 'framer-motion';
import { UI_STRINGS } from '../../../constants';

import { useProfile }        from './hooks/useProfile';
import ProfileCover          from '../shared/components/ProfileCover';
import AccountStatusCard     from './components/AccountStatusCard';
import QuickLinksCard        from './components/QuickLinksCard';

import shared  from '../shared/styles/user.module.css';
import styles  from './profile.module.css';

const ProfilePage: React.FC = () => {
  const p = useProfile();

  // Auth guard — useProfile redirects, this just avoids a flash render
  if (!p.clerkUser) return null;

  const { appUser, isAdmin, isSpecialist, isSubscribed } = p;

  return (
    <div className={shared.root}>
      <motion.div
        className={styles.card}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >

        {/* ── Cover + avatar ── */}
        <div style={{ position: 'relative' }}>
          <ProfileCover
            src={appUser?.profile_image}
            initial={appUser?.name?.charAt(0) ?? '؟'}
            variant="profile"
          />
        </div>

        {/* ── Identity ── */}
        <div className={styles.identity}>
          <div className={styles.name}>{appUser?.name}</div>
          <div className={styles.email}>{appUser?.email}</div>

          <div className={styles.badgeRow}>
            {isSpecialist ? (
              <span className={`${styles.badge} ${styles.badgeSpecialist}`}>
                <span className={styles.badgeDot} style={{ background: '#0d9488' }} />
                مختصة أنا
              </span>
            ) : isAdmin ? (
              <span className={`${styles.badge} ${styles.badgeAdmin}`}>
                <span className={styles.badgeDot} style={{ background: '#6366f1' }} />
                مديرة
              </span>
            ) : isSubscribed ? (
              <span className={`${styles.badge} ${styles.badgeSubscribed}`}>
                <span className={styles.badgeDot} style={{ background: '#10b981' }} />
                مشتركة فعالة
              </span>
            ) : (
              <span className={`${styles.badge} ${styles.badgeLimited}`}>عضوية محدودة</span>
            )}
          </div>
        </div>

        {/* ── Body ── */}
        <div className={styles.body}>
          <div className={styles.grid}>

            {/* Account status / subscription */}
            <AccountStatusCard
              isSubscribed={isSubscribed}
              isSpecialist={isSpecialist}
              isAdmin={isAdmin}
              showCancelPopup={p.showCancelPopup}
              onSubscribeMonthly={() => p.handleSubscribe('monthly')}
              onSubscribeAnnual={() => p.handleSubscribe('annual')}
              onCancelSubscription={p.handleCancelSubscription}
              onCloseCancelPopup={() => p.setShowCancelPopup(false)}
            />

            {/* Quick links */}
            <QuickLinksCard links={p.quickLinks} />

          </div>
        </div>

        {/* ── Logout ── */}
        <div className={styles.logoutWrap}>
          <motion.button
            className={shared.btnLogout}
            onClick={p.handleLogout}
            whileTap={{ scale: 0.96 }}
          >
            <span>🚪</span> {UI_STRINGS.logout}
          </motion.button>
        </div>

      </motion.div>
    </div>
  );
};

export default ProfilePage;