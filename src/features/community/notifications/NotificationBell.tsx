/**
 * NotificationBell.tsx — features/community/notifications
 *
 * Bell with the unread count, in the top bar on desktop and as a small
 * floating button on mobile. Both bells read one shared count from
 * unreadStore, which polls every minute and on tab focus.
 */

import React, { useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { fetchUnreadCount } from '../api';
import { useTokenCall } from '../hooks/useTokenCall';
import { refreshUnread, resetUnread, subscribeUnread } from './unreadStore';
import styles from './notifications.module.css';

const NotificationBell: React.FC<{ variant: 'top' | 'floating' }> = ({ variant }) => {
  const { isSignedIn } = useAuth();
  const call = useTokenCall();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [unread, setUnread] = useState(0);

  // Every bell shares one count and one poll (unreadStore)
  useEffect(() => {
    if (!isSignedIn) { resetUnread(); return; }
    return subscribeUnread(setUnread, () => call(fetchUnreadCount));
  }, [call, isSignedIn]);

  // Fresh count after moving between pages (skipped if one just finished)
  useEffect(() => { if (isSignedIn) void refreshUnread(); }, [pathname, isSignedIn]);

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
