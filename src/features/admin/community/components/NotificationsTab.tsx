/**
 * NotificationsTab.tsx — admin/community/components
 *
 * Send a message to a group of members (in the site, by email and to their
 * devices, per each member's settings) and see how deliveries are going.
 * Admins only; every send is in the change log.
 */

import React, { useCallback, useEffect, useState } from 'react';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import {
  fetchDeliveryStats,
  sendCustomNotification,
  type Audience,
  type DeliveryStats,
} from '../../../community/api';
import { errMsg, formatDateTime } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { useToast } from '../../dashboard/hooks/useToast';
import Modal from './Modal';

const AUDIENCES: { id: Audience; label: string; hint: string }[] = [
  { id: 'active', label: 'المشتركات حاليًا', hint: 'كل من اشتراكها فعّال' },
  { id: 'expiring', label: 'قريبات الانتهاء', hint: 'ينتهي اشتراكها خلال أيام التذكير' },
  { id: 'expired', label: 'انتهى اشتراكهن', hint: 'لتذكيرهن بالتجديد' },
  { id: 'pending', label: 'بانتظار الدفع', hint: 'طلبن الانضمام ولم يُسجَّل الدفع' },
  { id: 'all', label: 'كل العضوات', hint: 'الفعّالات والمنتهيات وبانتظار الدفع، دون الموقوفات' },
  { id: 'non_members', label: 'غير المشتركات', hint: 'كل من لها حساب في الموقع وليست مشتركة الآن: لدعوتهن إلى المجتمع' },
  { id: 'everyone', label: 'كل مستخدمات الموقع', hint: 'العضوات وغير المشتركات، دون الموقوفات' },
];

const CHANNEL_LABEL = { email: 'البريد', push: 'الجهاز' } as const;
const STATUS_LABEL = { sent: 'وصلت', pending: 'بالانتظار', failed: 'فشلت', skipped: 'تخطّي' } as const;

const NotificationsTab: React.FC = () => {
  const call = useTokenCall();
  const { showToast } = useToast();

  const [audience, setAudience] = useState<Audience>('active');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);

  const [stats, setStats] = useState<DeliveryStats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);

  const loadStats = useCallback(() => {
    call(fetchDeliveryStats).then(s => { setStats(s); setStatsError(null); }).catch(e => setStatsError(errMsg(e)));
  }, [call]);

  useEffect(() => { loadStats(); }, [loadStats]);

  const linkValue = link.trim();
  const linkInvalid = linkValue !== '' && (!linkValue.startsWith('/') || linkValue.startsWith('//'));
  const canSend = title.trim().length >= 2 && !linkInvalid;

  const send = async () => {
    setSending(true);
    try {
      const { recipients } = await call(t =>
        sendCustomNotification(t, { audience, title: title.trim(), body: body.trim(), link: linkValue || null }),
      );
      setConfirming(false);
      setTitle('');
      setBody('');
      setLink('');
      showToast(recipients ? `✓ أُرسلت إلى ${recipients}` : 'لا توجد عضوات في هذه المجموعة', recipients > 0);
      loadStats();
    } catch (e) {
      showToast(errMsg(e), false);
    } finally {
      setSending(false);
    }
  };

  const count = (channel: 'email' | 'push', status: keyof typeof STATUS_LABEL) =>
    stats?.by_status.find(r => r.channel === channel && r.status === status)?.n ?? 0;

  const audienceMeta = AUDIENCES.find(a => a.id === audience)!;

  return (
    <>
      <section className={shared.sectionCard}>
        <div className={shared.sectionTitle}>إرسال رسالة</div>
        <div className={shared.hint} style={{ marginBottom: 12 }}>
          تظهر في صفحة التنبيهات، وتصل بالبريد وعلى الجهاز لمن فعّلت ذلك ولم توقف الإعلانات.
        </div>
        <form
          className={styles.form}
          onSubmit={e => { e.preventDefault(); if (canSend) setConfirming(true); }}
        >
          <div>
            <span className={shared.label}>إلى</span>
            <div className={styles.radioRow} style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }} role="radiogroup" aria-label="المستلمات">
              {AUDIENCES.map(a => (
                <label key={a.id} className={`${styles.radio} ${audience === a.id ? styles.radioChecked : ''}`}>
                  <input type="radio" name="audience" checked={audience === a.id} onChange={() => setAudience(a.id)} />
                  <span>
                    <strong>{a.label}</strong>
                    <span className={shared.hint} style={{ display: 'block' }}>{a.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className={shared.label} htmlFor="n-title">العنوان</label>
            <input id="n-title" className={shared.input} maxLength={120} required value={title}
              onChange={e => setTitle(e.target.value)} />
          </div>
          <div>
            <label className={shared.label} htmlFor="n-body">النص (اختياري)</label>
            <textarea id="n-body" className={shared.textarea} style={{ minHeight: 100 }} maxLength={500}
              value={body} onChange={e => setBody(e.target.value)} />
            <div className={shared.charCount}>{body.length}/500</div>
          </div>
          <div>
            <label className={shared.label} htmlFor="n-link">رابط (اختياري)</label>
            <input id="n-link" className={shared.input} dir="ltr" placeholder="/community/posts/…" value={link}
              onChange={e => setLink(e.target.value)} aria-invalid={linkInvalid} />
            <div className={shared.hint} style={linkInvalid ? { color: '#b91c1c' } : undefined}>
              {linkInvalid ? 'الرابط يجب أن يكون صفحة داخل الموقع ويبدأ بـ /' : 'صفحة داخل الموقع تُفتح عند الضغط على التنبيه.'}
            </div>
          </div>
          <div className={styles.formFooter}>
            <button type="submit" className={shared.btnPrimary} disabled={!canSend}>إرسال</button>
          </div>
        </form>
      </section>

      <section className={shared.sectionCard}>
        <div className={styles.sectionHead}>
          <div className={shared.sectionTitle}>حالة الإرسال</div>
          <button className={shared.btnEdit} onClick={loadStats}>تحديث</button>
        </div>
        {statsError ? (
          <div className={shared.errorBanner}>⚠️ {statsError}</div>
        ) : !stats ? (
          <div className={shared.skeleton} style={{ height: 120 }} />
        ) : (
          <>
            {(!stats.email_available || !stats.push_available) && (
              <div className={shared.hint} style={{ marginBottom: 10 }}>
                {!stats.email_available && 'البريد غير مُعدّ على الخادم. '}
                {!stats.push_available && 'تنبيهات الجهاز غير مُعدّة على الخادم (مفاتيح VAPID).'}
              </div>
            )}
            <div className={styles.stats}>
              {(['email', 'push'] as const).map(ch => (
                <div key={ch} className={styles.stat}>
                  <div className={styles.statLabel}>{CHANNEL_LABEL[ch]} · آخر 7 أيام</div>
                  <div className={styles.statValue}>{count(ch, 'sent')}</div>
                  <div className={styles.statSub}>
                    {STATUS_LABEL.sent}
                    {count(ch, 'pending') > 0 && ` · ${count(ch, 'pending')} ${STATUS_LABEL.pending}`}
                    {count(ch, 'failed') > 0 && ` · ${count(ch, 'failed')} ${STATUS_LABEL.failed}`}
                  </div>
                </div>
              ))}
            </div>
            {stats.recent_failures.length > 0 ? (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr><th>الوقت</th><th>القناة</th><th>التنبيه</th><th>المستلمة</th><th>الخطأ</th></tr>
                  </thead>
                  <tbody>
                    {stats.recent_failures.map((f, i) => (
                      <tr key={i}>
                        <td>{formatDateTime(f.created_at)}</td>
                        <td>{CHANNEL_LABEL[f.channel as 'email' | 'push'] ?? f.channel}</td>
                        <td>{f.title}</td>
                        <td dir="ltr">{f.email ?? '—'}</td>
                        <td dir="ltr" style={{ fontSize: '0.78rem' }}>{f.error ?? '—'} ({f.attempts})</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className={shared.hint}>لا توجد أخطاء إرسال.</div>
            )}
          </>
        )}
      </section>

      {confirming && (
        <Modal title="تأكيد الإرسال" onClose={() => !sending && setConfirming(false)}>
          <p style={{ lineHeight: 1.8, margin: '0 0 8px' }}>
            إرسال «{title.trim()}» إلى: <strong>{audienceMeta.label}</strong>.
          </p>
          <p className={shared.hint} style={{ margin: '0 0 16px' }}>لا يمكن التراجع بعد الإرسال.</p>
          <div className={styles.formFooter}>
            <button className={shared.btnPrimary} onClick={() => void send()} disabled={sending}>
              {sending ? 'جارٍ الإرسال…' : 'إرسال الآن'}
            </button>
            <button className={shared.btnOutline} onClick={() => setConfirming(false)} disabled={sending}>إلغاء</button>
          </div>
        </Modal>
      )}
    </>
  );
};

export default NotificationsTab;
