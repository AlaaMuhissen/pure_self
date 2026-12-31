/**
 * SettingsTab.tsx — admin/community/components
 *
 * Price, WhatsApp details, reminder timing, stream limit, landing page text
 * and the member terms. Saved in one PUT; the API audits every change.
 */

import React, { useEffect, useMemo, useState } from 'react';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import { fetchSettings, saveSettings, type CommunitySettings } from '../../../community/api';
import { errMsg, formatDateTime } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { useToast } from '../../dashboard/hooks/useToast';
import { CURRENCIES } from '../../../../lib/currency';

type Form = {
  price: string;
  currency: string;
  period_days: string;
  whatsapp_number: string;
  whatsapp_message: string;
  renew_whatsapp_message: string;
  welcome_email_subject: string;
  welcome_email_text: string;
  rejected_whatsapp_message: string;
  expiry_warning_days: string;
  max_concurrent_streams: string;
  title: string;
  subtitle: string;
  benefits: string[];
  terms_text: string;
};

function toForm(s: CommunitySettings): Form {
  return {
    price: String(s.price),
    currency: s.currency,
    period_days: String(s.period_days),
    whatsapp_number: s.whatsapp_number ?? '',
    whatsapp_message: s.whatsapp_message,
    renew_whatsapp_message: s.renew_whatsapp_message,
    welcome_email_subject: s.welcome_email_subject ?? '',
    welcome_email_text: s.welcome_email_text ?? '',
    rejected_whatsapp_message: s.rejected_whatsapp_message ?? '',
    expiry_warning_days: String(s.expiry_warning_days),
    max_concurrent_streams: String(s.max_concurrent_streams),
    title: s.landing_content.title ?? '',
    subtitle: s.landing_content.subtitle ?? '',
    benefits: s.landing_content.benefits?.length ? s.landing_content.benefits : [''],
    terms_text: s.terms_text,
  };
}

const SettingsTab: React.FC = () => {
  const call = useTokenCall();
  const { showToast } = useToast();
  const [saved, setSaved] = useState<CommunitySettings | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    call(fetchSettings)
      .then(s => { setSaved(s); setForm(toForm(s)); })
      .catch(e => setError(errMsg(e)));
  }, [call]);

  const dirty = useMemo(
    () => Boolean(saved && form && JSON.stringify(toForm(saved)) !== JSON.stringify(form)),
    [saved, form],
  );

  if (error) return <div className={shared.errorBanner}>⚠️ {error}</div>;
  if (!form || !saved) return <div className={shared.skeleton} style={{ height: 320 }} />;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => (f ? { ...f, [k]: v } : f));
  const currencyOptions = [...new Set([form.currency, ...CURRENCIES.map(c => c.code)])];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const next = await call(t =>
        saveSettings(t, {
          price: Number(form.price),
          currency: form.currency,
          period_days: Number(form.period_days),
          whatsapp_number: form.whatsapp_number.trim() || null,
          whatsapp_message: form.whatsapp_message,
          renew_whatsapp_message: form.renew_whatsapp_message,
          welcome_email_subject: form.welcome_email_subject.trim(),
          welcome_email_text: form.welcome_email_text,
          ...(saved.rejected_whatsapp_message !== undefined ? { rejected_whatsapp_message: form.rejected_whatsapp_message } : {}),
          expiry_warning_days: Number(form.expiry_warning_days),
          max_concurrent_streams: Number(form.max_concurrent_streams),
          landing_content: {
            title: form.title.trim(),
            subtitle: form.subtitle.trim(),
            benefits: form.benefits.map(b => b.trim()).filter(Boolean),
          },
          terms_text: form.terms_text,
        }),
      );
      setSaved(next);
      setForm(toForm(next));
      showToast('✓ تم حفظ الإعدادات', true);
    } catch (err) {
      showToast(errMsg(err), false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <section className={shared.sectionCard}>
        <div className={shared.sectionTitle}>الاشتراك</div>
        <div className={styles.grid2}>
          <div>
            <label className={shared.label} htmlFor="s-price">السعر</label>
            <input id="s-price" className={shared.input} type="number" min="0" step="0.01" dir="ltr" required
              value={form.price} onChange={e => set('price', e.target.value)} />
          </div>
          <div>
            <label className={shared.label} htmlFor="s-currency">العملة</label>
            <select id="s-currency" className={shared.select} value={form.currency} onChange={e => set('currency', e.target.value)}>
              {currencyOptions.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className={shared.label} htmlFor="s-days">مدة الاشتراك (أيام)</label>
            <input id="s-days" className={shared.input} type="number" min="1" max="366" dir="ltr" required
              value={form.period_days} onChange={e => set('period_days', e.target.value)} />
          </div>
          <div>
            <label className={shared.label} htmlFor="s-warn">بريد التذكير الأول قبل الانتهاء (أيام)</label>
            <input id="s-warn" className={shared.input} type="number" min="0" max="60" dir="ltr" required
              value={form.expiry_warning_days} onChange={e => set('expiry_warning_days', e.target.value)} />
            <div className={shared.hint}>وبريد ثانٍ في آخر يوم من الاشتراك، فيه: «إن كنتِ قد دفعتِ بالفعل، يُرجى تجاهل هذا البريد».</div>
          </div>
          <div>
            <label className={shared.label} htmlFor="s-streams">أجهزة تشاهد في نفس الوقت</label>
            <input id="s-streams" className={shared.input} type="number" min="1" max="5" dir="ltr" required
              value={form.max_concurrent_streams} onChange={e => set('max_concurrent_streams', e.target.value)} />
            <div className={shared.hint}>1 يمنع مشاركة الحساب: تشغيل الفيديو على جهاز آخر يوقف الأول.</div>
          </div>
        </div>
        <div className={shared.hint} style={{ marginTop: 10 }}>
          تغيير السعر لا يؤثر على الدفعات المسجّلة سابقًا.
        </div>
      </section>

      <section className={shared.sectionCard}>
        <div className={shared.sectionTitle}>واتساب</div>
        <div className={styles.form}>
          <div>
            <label className={shared.label} htmlFor="s-wa">رقم واتساب الإدارة</label>
            <input id="s-wa" className={shared.input} dir="ltr" placeholder="+962 7X XXX XXXX"
              value={form.whatsapp_number} onChange={e => set('whatsapp_number', e.target.value)} />
            {form.whatsapp_number.replace(/\D/g, '').length < 8 ? (
              <div className={shared.errorBanner} style={{ marginTop: 8 }}>
                ⚠️ لا يوجد رقم واتساب، فلن يُفتح واتساب للمشتركات عند الضغط على «انضمي الآن» أو «جدّدي الاشتراك». أضيفي الرقم مع رمز الدولة، مثلًا +972 50 123 4567.
              </div>
            ) : (
              <div className={shared.hint}>مع رمز الدولة، مثلًا +972 50 123 4567.</div>
            )}
          </div>
          <div>
            <label className={shared.label} htmlFor="s-wa-msg">رسالة الانضمام</label>
            <textarea id="s-wa-msg" className={shared.textarea} style={{ minHeight: 70 }} maxLength={1000}
              value={form.whatsapp_message} onChange={e => set('whatsapp_message', e.target.value)} />
          </div>
          <div>
            <label className={shared.label} htmlFor="s-wa-renew">رسالة التجديد</label>
            <textarea id="s-wa-renew" className={shared.textarea} style={{ minHeight: 70 }} maxLength={1000}
              value={form.renew_whatsapp_message} onChange={e => set('renew_whatsapp_message', e.target.value)} />
            <div className={shared.hint}>{'يمكن استخدام {name} و {email} و {username} لإضافة اسم العضوة وبريدها واسم المستخدم تلقائيًا. إن لم يكن في حسابها بريد، يُكتب اسم المستخدم مكان {email}.'}</div>
          </div>
          <div>
            <label className={shared.label} htmlFor="s-wa-rejected">رسالة «تواصلي مع الفريق» (للطلبات المرفوضة)</label>
            <textarea id="s-wa-rejected" className={shared.textarea} style={{ minHeight: 70 }} maxLength={1000}
              value={form.rejected_whatsapp_message} onChange={e => set('rejected_whatsapp_message', e.target.value)} />
            <div className={shared.hint}>تُفتح عندما تضغط من رُفض طلبها على «تواصلي مع الفريق عبر واتساب».</div>
          </div>
        </div>
      </section>

      <section className={shared.sectionCard}>
        <div className={shared.sectionTitle}>رسالة الترحيب</div>
        <div className={styles.form}>
          <div>
            <label className={shared.label} htmlFor="s-welcome-subject">عنوان البريد</label>
            <input id="s-welcome-subject" className={shared.input} dir="auto" maxLength={150} required minLength={2}
              value={form.welcome_email_subject} onChange={e => set('welcome_email_subject', e.target.value)} />
          </div>
          <div>
            <label className={shared.label} htmlFor="s-welcome-text">نص الرسالة</label>
            <textarea id="s-welcome-text" className={shared.textarea} dir="auto" style={{ minHeight: 320 }} maxLength={5000}
              required minLength={10}
              value={form.welcome_email_text} onChange={e => set('welcome_email_text', e.target.value)} />
            <div className={shared.hint}>
              {'تصل لكل عضوة عند تفعيل اشتراكها أول مرة، وتظهر أيضًا في ملف PDF. يمكن استخدام {link} لرابط الدخول إلى المجتمع، و {name} لاسمها، و {until} لتاريخ نهاية اشتراكها.'}
            </div>
          </div>
        </div>
      </section>

      <section className={shared.sectionCard}>
        <div className={shared.sectionTitle}>صفحة المجتمع</div>
        <div className={styles.form}>
          <div>
            <label className={shared.label} htmlFor="s-title">العنوان</label>
            <input id="s-title" className={shared.input} maxLength={120}
              value={form.title} onChange={e => set('title', e.target.value)} />
          </div>
          <div>
            <label className={shared.label} htmlFor="s-sub">الوصف</label>
            <textarea id="s-sub" className={shared.textarea} style={{ minHeight: 70 }} maxLength={400}
              value={form.subtitle} onChange={e => set('subtitle', e.target.value)} />
          </div>
          <div>
            <span className={shared.label}>المزايا</span>
            {form.benefits.map((b, i) => (
              <div key={i} className={styles.benefitRow}>
                <input className={shared.input} maxLength={160} value={b} aria-label={`ميزة ${i + 1}`}
                  onChange={e => set('benefits', form.benefits.map((x, j) => (j === i ? e.target.value : x)))} />
                <button type="button" className={`${shared.btnDelete} ${styles.removeBtn}`} aria-label="حذف"
                  onClick={() => set('benefits', form.benefits.filter((_, j) => j !== i))}>×</button>
              </div>
            ))}
            {form.benefits.length < 12 && (
              <button type="button" className={shared.btnEdit} onClick={() => set('benefits', [...form.benefits, ''])}>
                + ميزة
              </button>
            )}
          </div>
          <div>
            <label className={shared.label} htmlFor="s-terms">شروط المجتمع</label>
            <textarea id="s-terms" className={shared.textarea} style={{ minHeight: 140 }} maxLength={6000}
              value={form.terms_text} onChange={e => set('terms_text', e.target.value)} />
            <div className={shared.hint}>تظهر للعضوة قبل الانضمام ويجب أن توافق عليها.</div>
          </div>
        </div>
      </section>

      <div className={styles.formFooter} style={{ alignItems: 'center' }}>
        <button className={shared.btnPrimary} type="submit" disabled={saving || !dirty}>
          {saving ? <span className={shared.spinner} /> : null} حفظ الإعدادات
        </button>
        {dirty && <button type="button" className={shared.btnOutline} onClick={() => setForm(toForm(saved))}>تراجع</button>}
        <span className={shared.hint}>آخر تعديل: {formatDateTime(saved.updated_at)}</span>
      </div>
    </form>
  );
};

export default SettingsTab;
