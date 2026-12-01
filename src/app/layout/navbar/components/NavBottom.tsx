/**
 * NavBottom.tsx — components/navbar/components
 *
 * The mobile bottom tab bar (hidden on desktop).
 * Purely presentational — receives everything from Navbar via props.
 */

import React from 'react';
import { motion } from 'framer-motion';
import type { NavItem, NavTokens } from '../hooks/useNavbar';
import styles from '../navbar.module.css';

interface Props {
  tokens:       NavTokens;
  items:        NavItem[];
  isActive:     (id: string) => boolean;
  isLoggedIn:   boolean;
  userInitial:  string;
  profileImage?: string | null;
  onNavigate:   (path: string) => void;
}

const NavBottom: React.FC<Props> = ({
  tokens: C, items, isActive,
  isLoggedIn, userInitial, profileImage,
  onNavigate,
}) => (
  <nav
    aria-label="قائمة التنقل السفلية"
    className={styles.bottom}
    style={{
      background: C.tabBg,
      borderTop:  `1px solid ${C.tabBorder}`,
      boxShadow:  `0 -8px 32px ${C.tabShadow}`,
      // Inject CSS vars for hover/active states defined in the CSS module
      ['--nav-primary']           : C.primary,
      ['--nav-primary-border']    : C.primaryBorder,
      ['--nav-tab-active']        : C.tabActive,
      ['--nav-tab-label']         : C.tabLabel,
      ['--nav-tab-label-muted']   : C.tabLabelMuted,
      ['--nav-avatar-grad']       : C.avatarGrad,
      ['--nav-indicator-grad']    : C.indicatorGrad,
      ['--nav-indicator-shadow']  : C.indicatorShadow,
    } as React.CSSProperties}
  >
    <div className={styles.tabRow}>

      {items.map(item => {
        const active        = isActive(item.id);
        const isProfileTab  = item.id === 'profile';

        return (
          <button
            key={item.id}
            aria-current={active ? 'page' : undefined}
            aria-label={item.label}
            className={`${styles.tab} ${active ? styles.active : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            {/* Active indicator line at top */}
            {active && (
              <motion.div
                layoutId="nbx-tab-indicator"
                className={styles.tabIndicator}
              />
            )}

            {/* Icon */}
            <div className={styles.tabIconWrap} aria-hidden="true">
              {isProfileTab && isLoggedIn ? (
                <div className={styles.tabAvatar}>
                  {profileImage
                    ? <img src={profileImage} alt="" />
                    : userInitial}
                </div>
              ) : (
                <span>{item.icon}</span>
              )}
            </div>

            {/* Label */}
            <span className={styles.tabLabel}>{item.label}</span>
          </button>
        );
      })}

      {/* Login tab — only shown when logged out */}
      {!isLoggedIn && (
        <button
          className={`${styles.tab} ${isActive('auth') ? styles.active : ''}`}
          onClick={() => onNavigate('auth')}
          aria-label="دخول"
          aria-current={isActive('auth') ? 'page' : undefined}
        >
          <div className={styles.tabIconWrap} aria-hidden="true">
            <span>🔐</span>
          </div>
          <span className={styles.tabLabel}>دخول</span>
        </button>
      )}

    </div>
  </nav>
);

export default NavBottom;