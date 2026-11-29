/**
 * NotificationBell.tsx — features/community/notifications
 *
 * Bell with the unread count. Checks every minute and when the tab gets
 * focus again. Rendered in the top bar on desktop and as a small floating
 * button on mobile.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { fetchUnreadCount } from '../api';
import { useTokenCall } from '../hooks/useTokenCall';
import styles from './notifications.module.css';

/** Other parts of the page call this after marking notifications read. */
export const UNREAD_EVENT = 'community:unread-changed';

const NotificationBell: React.FC<{ variant: 'top' | 'floating' }> = ({ variant }) => {
  const { isSignedIn } = useAuth();
  const call = useTokenCall();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(() => {
    if (!isSignedIn || document.visibilityState === 'hidden') return;
    call(fetchUnreadCount).then(setUnread).catch(() => undefined);
  }, [call, isSignedIn]);

  useEffect(() => {
    refresh();
    const t = window.setInterval(refresh, 60_000);
    const onFocus = () => refresh();
    const onChanged = (e: Event) => {
      const n = (e as CustomEvent<number>).detail;
      if (typeof n === 'number') setUnread(n);
      else refresh();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener(UNREAD_EVENT, onChanged);
    return () => {
      window.clearInterval(t);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener(UNREAD_EVENT, onChanged);
    };
  }, [refresh]);

  // Fresh count after moving between pages
  useEffect(() => { refresh(); }, [pathname, refresh]);

  if (!isSignedIn) return null;
  // The floating button would cover the page's own header on the notifications page
  if (variant === 'floating' && pathname === '/community/notifications') return null;

  const label = unread > 0 ? `التنبيهات: ${unread} غير مقروءة` : 'التنبيهات';
  return (
    <button
      className={variant === 'top' ? styles.bellTop : styles.bellFloating}
      onClick={() => navigate('/community/notifications')}
      aria-label={label}
      title={label}
    >
      <span aria-hidden>🔔</span>
      {unread > 0 && <span className={styles.badge}>{unread > 99 ? '99+' : unread}</span>}
    </button>
  );
};

export default NotificationBell;
