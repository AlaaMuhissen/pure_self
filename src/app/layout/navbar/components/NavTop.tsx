/**
 * NavTop.tsx — components/navbar/components
 *
 * The desktop floating pill navbar (hidden on mobile).
 * Purely presentational — receives everything from Navbar via props.
 */

import React from 'react';
import { motion } from 'framer-motion';
import Wordmark from '../../../../shared/brand/Wordmark';
import { UI_STRINGS } from '../../../../constants';
import type { NavItem, NavTokens } from '../hooks/useNavbar';
import styles from '../navbar.module.css';

interface Props {
  tokens:       NavTokens;
  scrolled:     boolean;
  items:        NavItem[];
  isActive:     (id: string) => boolean;
  isLoggedIn:   boolean;
  userName?:    string | null;
  userRole:     string;
  userInitial:  string;
  profileImage?: string | null;
  onNavigate:   (path: string) => void;
  /** Extra controls before the profile pill (the notifications bell) */
  extra?:       React.ReactNode;
}

const NavTop: React.FC<Props> = ({
  tokens: C, scrolled, items, isActive,
  isLoggedIn, userName, userRole, userInitial, profileImage,
  onNavigate, extra,
}) => (
  <nav
    aria-label="القائمة العلوية"
    className={styles.top}
    style={{
      background:   scrolled ? C.bgScrolled : C.bgFlat,
      border:       `1px solid ${C.border}`,
      boxShadow:    scrolled
        ? `0 10px 35px ${C.shadowScrolled}`
        : `0 6px 24px ${C.shadowScrolled}`,
      // Inject CSS custom properties so CSS :hover rules pick up the right colours
      ['--nav-primary']         : C.primary,
      ['--nav-primary-faint']   : C.primaryFaint,
      ['--nav-primary-hover']   : C.primaryHover,
      ['--nav-primary-border']  : C.primaryBorder,
      ['--nav-link-color']      : C.linkColor,
      ['--nav-link-active']     : C.linkActive,
      ['--nav-pip-shadow']      : C.pipShadow,
      ['--nav-avatar-grad']     : C.avatarGrad,
      ['--nav-pill-border']     : C.pillBorder,
      ['--nav-pill-bg']         : C.pillBg,
      ['--nav-pill-hover-bg']   : C.pillHoverBg,
      ['--nav-pill-hover-border']: C.pillHoverBorder,
      ['--nav-role-color']      : C.roleColor,
      ['--nav-login-grad']      : C.loginGrad,
      ['--nav-login-shadow']    : C.loginShadow,
      ['--nav-sep-color']       : C.sepColor,
      ['--nav-name-color']      : C.nameColor,
    } as React.CSSProperties}
  >
    {/* Left: logo + links */}
    <div className={styles.topLeft}>
      <button
        className={styles.logo}
        onClick={() => onNavigate('landing')}
        aria-label="الذهاب للرئيسية"
      >
        <Wordmark size="nav" />
      </button>

      <nav className={styles.links} role="menubar">
        {items.map(item => {
          const active = isActive(item.id);
          return (
            <button
              key={item.id}
              role="menuitem"
              aria-current={active ? 'page' : undefined}
              className={`${styles.link} ${active ? styles.linkActive : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
              {active && (
                <motion.span
                  layoutId="nbx-underline"
                  className={styles.pip}
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>

    {/* Right: separator + profile / login */}
    <div className={styles.right}>
      <div className={styles.sep} />
      {isLoggedIn && extra}

      {isLoggedIn ? (
        <button
          className={styles.profilePill}
          onClick={() => onNavigate('profile')}
          aria-label="الملف الشخصي"
        >
          <div style={{ textAlign: 'right' }}>
            <div className={styles.profileName}>{userName}</div>
            <div className={styles.profileRole}>{userRole}</div>
          </div>
          <div className={styles.avatar}>
            {profileImage
              ? <img src={profileImage} alt="" />
              : userInitial}
          </div>
        </button>
      ) : (
        <button
          className={styles.loginBtn}
          onClick={() => onNavigate('auth')}
        >
          {UI_STRINGS.login}
        </button>
      )}
    </div>
  </nav>
);

export default NavTop;