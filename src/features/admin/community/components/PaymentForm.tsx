/**
 * PaymentForm.tsx — admin/community/components
 *
 * Records a payment and the period it pays for. By default the period
 * continues from the current end date (so renewing early loses no days) or
 * starts today, and lasts the configured number of days. The admin can set
 * custom dates instead. The server applies the same rule; the preview here
 * only shows what it will do.
 *
 * The server also emails the member: a welcome the first time her
 * membership starts, and a receipt when "send receipt" is checked.
 *
 * mode "grant" opens access without a payment (a gift, a trial): same
 * dates, no amount or receipt, an optional reason kept as a private note.
 */

import React, { useMemo, useState } from 'react';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import { grantAccess, recordPayment, type CommunitySettings, type PaymentMethod } from '../../../community/api';
import { METHOD_LABEL, errMsg, formatDate, toDateInput } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { CURRENCIES } from '../../../../lib/currency';

const DAY = 86_400_000;

interface Props {
  memberId: string;
  entitledUntil: string | null;
  settings: CommunitySettings;
  onDone: (becameActive: boolean) => void;
  onCancel: () => void;
  mode?: 'payment' | 'grant';
}

/** Local midnight of a yyyy-mm-dd input value. */
function fromDateInput(v: string): Date {
  const [y, m, d] = v.split('-').map(Number);
  return new Date(y, m - 1, d);
}

const PaymentForm: React.FC<Props> = ({ memberId, entitledUntil, settings, onDone, onCancel, mode = 'payment' }) => {
  const grant = mode === 'grant';
  const call = useTokenCall();

  const [amount, setAmount] = useState(String(settings.price));
  const [currency, setCurrency] = useState(settings.currency);
  const [method, setMethod] = useState<PaymentMethod>('bit');
  const [methodDetail, setMethodDetail] = useState('');
  const [reason, setReason] = useState('');
  const [paidAt, setPaidAt] = useState(toDateInput(new Date()));
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [custom, setCustom] = useState(false);
  const [sendReceipt, setSendReceipt] = useState(true);
  const [startsAt, setStartsAt] = useState(toDateInput(new Date()));
  const [endsAt, setEndsAt] = useState(toDateInput(new Date(Date.now() + settings.period_days * DAY)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currencyOptions = useMemo(() => {
    const codes = new Set<string>([settings.currency, ...CURRENCIES.map(c => c.code)]);
    return [...codes];
  }, [settings.currency]);

  const preview = useMemo(() => {
    if (custom) return { start: fromDateInput(startsAt), end: fromDateInput(endsAt) };
    const now = new Date();
    const current = entitledUntil ? new Date(entitledUntil) : null;
    const start = current && current > now ? current : now;
    return { start, end: new Date(start.getTime() + settings.period_days * DAY) };
  }, [custom, startsAt, endsAt, entitledUntil, settings.period_days]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const value = Number(amount);
    if (!grant && (!Number.isFinite(value) || value < 0)) {
      setError('أدخلي مبلغًا صحيحًا.');
      return;
    }
    if (!grant && method === 'other' && !methodDetail.trim()) {
      setError('اكتبي ما هي طريقة الدفع الأخرى.');
      return;
    }
    if (custom && preview.end <= preview.start) {
      setError('يجب أن ينتهي الاشتراك بعد تاريخ بدايته.');
      return;
    }
    setSaving(true);
    try {
      const dates = custom ? { starts_at: preview.start.toISOString(), ends_at: preview.end.toISOString() } : {};
      if (grant) {
        const res = await call(t => grantAccess(t, memberId, { ...dates, reason: reason.trim() || null }));
        onDone(res.became_active);
        return;
      }
      // Paid date: keep the chosen day but the current time of day, so a
      // payment recorded "today" sorts after earlier ones.
      const paid = fromDateInput(paidAt);
      const now = new Date();
      paid.setHours(now.getHours(), now.getMinutes(), now.getSeconds());

      const res = await call(t =>
        recordPayment(t, memberId, {
          amount: value,
          currency,
          method,
          paid_at: paid.toISOString(),
          reference: reference.trim() || null,
          notes: notes.trim() || null,
          send_receipt: sendReceipt && value > 0,
          method_detail: method === 'other' ? methodDetail.trim() : null,
          ...dates,
        }),
      );
      onDone(res.became_active);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      {error && <div className={shared.errorBanner}>⚠️ {error}</div>}

      {grant ? (
        <div>
          <div className={styles.preview} style={{ marginBottom: 12 }}>
            تُفتح العضوية دون تسجيل دفعة ودون إيصال. تصلها رسالة الترحيب إن كانت أول مرة.
          </div>
          <label className={shared.label} htmlFor="grant-reason">السبب (اختياري)</label>
          <input id="grant-reason" className={shared.input} value={reason} maxLength={500}
            onChange={e => setReason(e.target.value)} placeholder="مثلًا هدية، فترة تجربة، شريكة" />
          <div className={shared.hint}>يُحفظ كملاحظة خاصة في صفحتها.</div>
        </div>
      ) : (
        <>
        <div className={styles.grid2}>
          <div>
            <label className={shared.label} htmlFor="pay-amount">المبلغ</label>
            <input id="pay-amount" className={shared.input} type="number" min="0" step="0.01" dir="ltr"
              value={amount} onChange={e => setAmount(e.target.value)} required />
          </div>
          <div>
            <label className={shared.label} htmlFor="pay-currency">العملة</label>
            <select id="pay-currency" className={shared.select} value={currency} onChange={e => setCurrency(e.target.value)}>
              {currencyOptions.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className={shared.label} htmlFor="pay-method">طريقة الدفع</label>
            <select id="pay-method" className={shared.select} value={method} onChange={e => setMethod(e.target.value as PaymentMethod)}>
              {(['bit', 'paybox', 'bank_transfer', 'cash', 'other'] as const).map(m => (
                <option key={m} value={m}>{METHOD_LABEL[m]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={shared.label} htmlFor="pay-date">تاريخ الدفع</label>
            <input id="pay-date" className={shared.input} type="date" value={paidAt}
              max={toDateInput(new Date())} onChange={e => setPaidAt(e.target.value)} required />
          </div>
        </div>

        {method === 'other' && (
          <div>
            <label className={shared.label} htmlFor="pay-method-detail">ما هي طريقة الدفع؟</label>
            <input id="pay-method-detail" className={shared.input} value={methodDetail} maxLength={100} required
              onChange={e => setMethodDetail(e.target.value)} placeholder="مثلًا PayPal، شيك، دفع عن طريق صديقة" />
            <div className={shared.hint}>تظهر في الإيصال مكان طريقة الدفع.</div>
          </div>
        )}

        <div>
          <label className={shared.label} htmlFor="pay-ref">رقم المرجع (اختياري)</label>
          <input id="pay-ref" className={shared.input} value={reference} maxLength={200}
            onChange={e => setReference(e.target.value)} placeholder="مثلًا رقم التحويل" />
        </div>

        <div>
          <label className={shared.label} htmlFor="pay-notes">ملاحظات (اختياري)</label>
          <textarea id="pay-notes" className={shared.textarea} style={{ minHeight: 60 }} value={notes} maxLength={1000}
            onChange={e => setNotes(e.target.value)} />
        </div>
        </>
      )}

      <label className={styles.check}>
        <input type="checkbox" checked={custom} onChange={e => setCustom(e.target.checked)} />
        تحديد تواريخ الاشتراك يدويًا
      </label>

      {custom && (
        <div className={styles.grid2}>
          <div>
            <label className={shared.label} htmlFor="pay-start">يبدأ في</label>
            <input id="pay-start" className={shared.input} type="date" value={startsAt}
              onChange={e => setStartsAt(e.target.value)} required />
          </div>
          <div>
            <label className={shared.label} htmlFor="pay-end">ينتهي في</label>
            <input id="pay-end" className={shared.input} type="date" value={endsAt}
              onChange={e => setEndsAt(e.target.value)} required />
          </div>
        </div>
      )}

      {!grant && Number(amount) > 0 && (
        <label className={styles.check}>
          <input type="checkbox" checked={sendReceipt} onChange={e => setSendReceipt(e.target.checked)} />
          إرسال إيصال الدفع للعضوة بالبريد
        </label>
      )}

      <div className={styles.preview}>
        سيكون الاشتراك فعّالًا من <strong>{formatDate(preview.start.toISOString())}</strong> حتى{' '}
        <strong>{formatDate(preview.end.toISOString())}</strong>.
        {!custom && entitledUntil && new Date(entitledUntil) > new Date() && ' (يكمل بعد نهاية الاشتراك الحالي)'}
      </div>

      <div className={styles.formFooter}>
        <button className={shared.btnPrimary} type="submit" disabled={saving}>
          {saving ? <span className={shared.spinner} /> : null} {grant ? 'تفعيل العضوية' : 'تسجيل الدفعة'}
        </button>
        <button className={shared.btnOutline} type="button" onClick={onCancel}>إلغاء</button>
      </div>
    </form>
  );
};

export default PaymentForm;
