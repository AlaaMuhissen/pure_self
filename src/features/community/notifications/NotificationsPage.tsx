/**
 * NotificationsPage.tsx — features/community/notifications
 *
 * /community/notifications — the member's notifications (newest first, paged),
 * mark as read, and the settings: email, push on this device, and which
 * kinds of notifications to get.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';

import AmbientBackground from '../../public/shared/components/AmbientBackground';
import {
  fetchNotificationPrefs,
  fetchNotifications,
  markNotificationsRead,
  saveNotificationPrefs,
  type CommunityNotification,
  type NotificationPrefs,
} from '../api';
import { errMsg, NOTIFICATION_ICON, timeAgo } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import { currentSubscription, disablePush, enablePush, pushSupport } from './push';
import { setUnread as setSharedUnread } from './unreadStore';

import pageStyles from '../page/community.module.css';
import feedStyles from '../feed/feed.module.css';
import styles from './notifications.module.css';

/** Tell the bells the new count without another request. */
function announceUnread(n: number) {
  setSharedUnread(n);
}

type Topic = 'new_posts' | 'announcements' | 'replies' | 'reminders';

const TOPICS: { key: Topic; label: string; hint: string }[] = [
  { key: 'new_posts', label: 'منشورات وفيديوهات جديدة', hint: 'رسالة واحدة تجمع ما نُشر' },
  { key: 'announcements', label: 'الإعلانات', hint: 'أخبار مهمة من فريق أنا' },
  { key: 'replies', label: 'الردود على تعليقاتي', hint: '' },
  { key: 'reminders', label: 'تذكير انتهاء الاشتراك', hint: '' },
];

const NotificationsPage: React.FC = () => {
  const { isLoaded, isSignedIn } = useAuth();
  const call = useTokenCall();
  const navigate = useNavigate();

  const [items, setItems] = useState<CommunityNotification[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [more, setMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const support = pushSupport();
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMsg, setPushMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const res = await call(t => fetchNotifications(t));
      setItems(res.items);
      setUnread(res.unread);
      setMore(res.items.length === 20);
      announceUnread(res.unread);
    } catch (e) {
      setError(errMsg(e));
    }
  }, [call]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    void load();
    call(fetchNotificationPrefs).then(setPrefs).catch(e => setPrefsError(errMsg(e)));
    currentSubscription().then(s => setPushOn(Boolean(s))).catch(() => undefined);
  }, [isLoaded, isSignedIn, load, call]);

  const loadMore = async () => {
    if (!items?.length) return;
    setLoadingMore(true);
    try {
      const res = await call(t => fetchNotifications(t, items[items.length - 1].created_at));
      setItems(prev => [...(prev ?? []), ...res.items]);
      setMore(res.items.length === 20);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoadingMore(false);
    }
  };

  const markAll = async () => {
    try {
      const n = await call(t => markNotificationsRead(t, 'all'));
      const now = new Date().toISOString();
      setItems(prev => prev?.map(i => (i.read_at ? i : { ...i, read_at: now })) ?? prev);
      setUnread(n);
      announceUnread(n);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const open = async (n: CommunityNotification) => {
    if (!n.read_at) {
      const now = new Date().toISOString();
      setItems(prev => prev?.map(i => (i.id === n.id ? { ...i, read_at: now } : i)) ?? prev);
      call(t => markNotificationsRead(t, [n.id]))
        .then(c => { setUnread(c); announceUnread(c); })
        .catch(() => undefined);
    }
    if (n.link?.startsWith('/') && !n.link.startsWith('//')) navigate(n.link);
  };

  const togglePref = async (key: keyof NotificationPrefs, value: boolean) => {
    if (!prefs) return;
    const before = prefs;
    setPrefs({ ...prefs, [key]: value });
    setSavingKey(key);
    try {
      setPrefs(await call(t => saveNotificationPrefs(t, { [key]: value })));
    } catch (e) {
      setPrefs(before);
      setPrefsError(errMsg(e));
    } finally {
      setSavingKey(null);
    }
  };

  const togglePush = async () => {
    setPushBusy(true);
    setPushMsg(null);
    try {
      if (pushOn) {
        await call(t => disablePush(t));
        setPushOn(false);
      } else {
        const r = await call(t => enablePush(t));
        if (r === 'enabled') {
          setPushOn(true);
          if (prefs && !prefs.push) await togglePref('push', true);
        } else if (r === 'denied') {
          setPushMsg('رفض المتصفح الإذن. يمكنك السماح بالتنبيهات من إعدادات المتصفح لهذا الموقع ثم المحاولة مرة أخرى.');
        } else {
          setPushMsg('تنبيهات الجهاز غير متاحة حاليًا.');
        }
      }
      call(fetchNotificationPrefs).then(setPrefs).catch(() => undefined);
    } catch (e) {
      setPushMsg(errMsg(e));
    } finally {
      setPushBusy(false);
    }
  };

  const anyChannel = Boolean(prefs && (prefs.email || prefs.push));

  return (
    <div className={pageStyles.root}>
      <AmbientBackground variant="landing" />
      <div className={pageStyles.inner}>
        <Link to="/community" className={feedStyles.back}>→ العودة إلى المجتمع</Link>

        {isLoaded && !isSignedIn ? (
          <div className={pageStyles.card}>
            <p className={pageStyles.muted}>سجّلي الدخول لرؤية التنبيهات.</p>
            <Link to="/auth" className={pageStyles.btnPrimary}>تسجيل الدخول</Link>
          </div>
        ) : (
          <>
            <div className={styles.head}>
              <h1 className={styles.title}>التنبيهات</h1>
              <button className={styles.textBtn} onClick={markAll} disabled={unread === 0}>
                تحديد الكل كمقروء
              </button>
            </div>

            {error && <div className={pageStyles.noticeDanger}>{error}</div>}

            {items === null && !error ? (
              <div className={styles.list} aria-busy>
                {[0, 1, 2].map(i => (
                  <div key={i} className={styles.itemBtn}>
                    <div className={pageStyles.skeleton} style={{ width: 36, height: 36, borderRadius: '50%' }} />
                    <div style={{ flex: 1 }}>
                      <div className={pageStyles.skeleton} style={{ width: '55%', height: 14 }} />
                      <div className={pageStyles.skeleton} style={{ width: '85%', height: 12, marginTop: 8 }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : items && items.length === 0 ? (
              <div className={styles.list}>
                <div className={styles.empty}>لا توجد تنبيهات بعد. ستظهر هنا المنشورات الجديدة والردود والتذكيرات.</div>
              </div>
            ) : items ? (
              <ul className={styles.list}>
                {items.map(n => (
                  <li key={n.id} className={`${styles.item} ${n.read_at ? '' : styles.unread}`}>
                    <button className={styles.itemBtn} onClick={() => void open(n)}>
                      <span className={styles.icon} aria-hidden>{NOTIFICATION_ICON[n.kind] ?? '🔔'}</span>
                      <span className={styles.itemBody}>
                        <span className={styles.itemTitle} style={{ display: 'block' }}>{n.title}</span>
                        {n.body && <span className={styles.itemText} style={{ display: 'block' }}>{n.body}</span>}
                        <span className={styles.itemTime} style={{ display: 'block' }}>{timeAgo(n.created_at)}</span>
                      </span>
                      {!n.read_at && <span className={styles.dot} aria-label="غير مقروء" />}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {more && (
              <button className={pageStyles.btnOutline} onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'جارٍ التحميل…' : 'عرض الأقدم'}
              </button>
            )}

            <section className={pageStyles.card} aria-labelledby="prefs-title">
              <h2 id="prefs-title" className={pageStyles.cardTitle}>إعدادات التنبيهات</h2>
              {prefsError && <div className={pageStyles.noticeDanger}>{prefsError}</div>}
              {!prefs ? (
                !prefsError && <div className={pageStyles.skeleton} style={{ height: 160 }} />
              ) : (
                <>
                  <div className={styles.prefGroup}>
                    <div className={styles.prefLabel}>طريقة الوصول</div>
                    <label className={styles.toggle}>
                      <span>
                        البريد الإلكتروني
                        {!prefs.email_available && <small>غير مفعّل في الموقع حاليًا</small>}
                      </span>
                      <input type="checkbox" checked={prefs.email} disabled={savingKey === 'email'}
                        onChange={e => void togglePref('email', e.target.checked)} />
                    </label>

                    <div className={styles.toggle} style={{ cursor: 'default' }}>
                      <span>
                        تنبيهات على هذا الجهاز
                        <small>
                          {pushOn
                            ? 'مفعّلة على هذا الجهاز'
                            : prefs.push_devices > 0
                              ? `مفعّلة على ${prefs.push_devices === 1 ? 'جهاز آخر' : `${prefs.push_devices} أجهزة أخرى`}`
                              : 'تصلك حتى عندما يكون الموقع مغلقًا'}
                        </small>
                      </span>
                      {support === 'supported' && prefs.push_available ? (
                        <button
                          className={`${styles.smallBtn} ${pushOn ? '' : styles.smallBtnPrimary}`}
                          onClick={() => void togglePush()}
                          disabled={pushBusy}
                        >
                          {pushBusy ? '…' : pushOn ? 'إيقاف' : 'تفعيل'}
                        </button>
                      ) : null}
                    </div>

                    {support === 'ios-needs-install' && prefs.push_available && (
                      <div className={pageStyles.notice}>
                        على الآيفون: افتحي الموقع في Safari، اضغطي زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»، وافتحي الموقع من الأيقونة لتفعيل التنبيهات.
                      </div>
                    )}
                    {support === 'unsupported' && prefs.push_available && (
                      <div className={pageStyles.notice}>هذا المتصفح لا يدعم تنبيهات الجهاز. جرّبي Chrome أو Edge أو Firefox.</div>
                    )}
                    {!prefs.push_available && (
                      <div className={pageStyles.hint}>تنبيهات الجهاز غير مفعّلة في الموقع حاليًا.</div>
                    )}
                    {pushMsg && <div className={pageStyles.noticeWarn}>{pushMsg}</div>}

                    {pushOn && !prefs.push && (
                      <label className={styles.toggle}>
                        <span>إرسال تنبيهات الجهاز<small>الجهاز مسجّل لكن التنبيهات متوقفة</small></span>
                        <input type="checkbox" checked={false} disabled={savingKey === 'push'}
                          onChange={() => void togglePref('push', true)} />
                      </label>
                    )}
                  </div>

                  <div className={styles.prefGroup}>
                    <div className={styles.prefLabel}>ماذا يصلني</div>
                    {TOPICS.map(t => (
                      <label key={t.key} className={styles.toggle}>
                        <span>
                          {t.label}
                          {t.hint && <small>{t.hint}</small>}
                        </span>
                        <input type="checkbox" checked={prefs[t.key]} disabled={savingKey === t.key}
                          onChange={e => void togglePref(t.key, e.target.checked)} />
                      </label>
                    ))}
                    <div className={pageStyles.hint}>
                      {anyChannel
                        ? 'إيقاف أي نوع يوقفه هنا وفي البريد وعلى الجهاز. تنبيه تفعيل الاشتراك يصلك دائمًا.'
                        : 'البريد وتنبيهات الجهاز متوقفة، فستظهر التنبيهات هنا فقط.'}
                    </div>
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
