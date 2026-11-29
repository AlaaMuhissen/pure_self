/**
 * Navbar.tsx — components/navbar
 *
 * Root navbar component. Pure composition — wires useNavbar
 * to NavTop (desktop) and NavBottom (mobile).
 *
 * No logic here. No inline styles. No inline <style> blocks.
 *
 * Tree:
 *   Navbar
 *   ├── useNavbar   — tokens, scroll state, nav items, active check
 *   ├── NavTop      — floating pill bar (desktop only, ≥768px)
 *   └── NavBottom   — bottom tab bar (mobile only, <768px)
 */

import React from 'react';
import { useNavbar } from './hooks/useNavbar';
import NavTop        from './components/NavTop';
import NavBottom     from './components/NavBottom';
import styles        from './navbar.module.css';
import NotificationBell from '../../../features/community/notifications/NotificationBell';

interface Props {
  navigate:         (path: string) => void;
  currentPath:      string;
  // dark mode is currently unused 
  isDarkMode?:      boolean;
  toggleDarkMode?:  () => void;
}

const Navbar: React.FC<Props> = ({ navigate, currentPath }) => {
  const {
    tokens, scrolled, isActive, isLoggedIn,
    desktopItems, mobileItems,
    appUser, userInitial, userRole,
  } = useNavbar(currentPath);

  return (
    <div className={styles.root}>
      <NavTop
        tokens={tokens}
        scrolled={scrolled}
        items={desktopItems}
        isActive={isActive}
        isLoggedIn={isLoggedIn}
        userName={appUser?.name}
        userRole={userRole}
        userInitial={userInitial}
        profileImage={appUser?.profile_image}
        onNavigate={navigate}
        extra={<NotificationBell variant="top" />}
      />
      {isLoggedIn && <NotificationBell variant="floating" />}
      <NavBottom
        tokens={tokens}
        items={mobileItems}
        isActive={isActive}
        isLoggedIn={isLoggedIn}
        userInitial={userInitial}
        profileImage={appUser?.profile_image}
        onNavigate={navigate}
      />
    </div>
  );
};

export default Navbar;