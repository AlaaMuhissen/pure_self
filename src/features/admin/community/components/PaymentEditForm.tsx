/**
 * PaymentEditForm.tsx — admin/community/components
 *
 * Edits a payment that was already recorded (amount, currency, method,
 * date, reference, notes). The receipt number stays the same; the admin
 * can send the corrected receipt again from the payments table.
 */

import React, { useMemo, useState } from 'react';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import { updatePayment, type MemberPayment, type PaymentMethod } from '../../../community/api';
import { METHOD_LABEL, errMsg, toDateInput } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { CURRENCIES } from '../../../../lib/currency';

interface Props {
  memberId: string;
  payment: MemberPayment;
  onDone: () => void;
  onCancel: () => void;
}

const METHODS = ['bit', 'paybox', 'bank_transfer', 'cash', 'other'] as const;

const PaymentEditForm: React.FC<Props> = ({ memberId, payment, onDone, onCancel }) => {
  const call = useTokenCall();
  const [amount, setAmount] = useState(String(payment.amount));
  const [currency, setCurrency] = useState(payment.currency);
  const [method, setMethod] = useState<PaymentMethod>(payment.method as PaymentMethod);
  const [methodDetail, setMethodDetail] = useState(payment.method_detail ?? '');
  const [paidAt, setPaidAt] = useState(toDateInput(new Date(payment.paid_at)));
  const [reference, setReference] = useState(payment.reference ?? '');
  const [notes, setNotes] = useState(payment.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currencyOptions = useMemo(
    () => [...new Set([payment.currency, ...CURRENCIES.map(c => c.code)])],
    [payment.currency],
  );
  // Older payments can have a method that is no longer offered (واتساب)
  const methodOptions: PaymentMethod[] = METHODS.includes(payment.method as never)
    ? [...METHODS]
    : [payment.method as PaymentMethod, ...METHODS];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 0) {
      setError('أدخلي مبلغًا صحيحًا.');
      return;
    }
    if (method === 'other' && !methodDetail.trim()) {
      setError('اكتبي ما هي طريقة الدفع الأخرى.');
      return;
    }
    setSaving(true);
    try {
      // Keep the original time of day when only the date changes
      const original = new Date(payment.paid_at);
      const [y, mo, d] = paidAt.split('-').map(Number);
      const paid = new Date(original);
      paid.setFullYear(y, mo - 1, d);
      await call(t =>
        updatePayment(t, memberId, payment.id, {
          amount: value,
          currency,
          method,
          method_detail: method === 'other' ? methodDetail.trim() : null,
          paid_at: paid.toISOString(),
          reference: reference.trim() || null,
          notes: notes.trim() || null,
        }),
      );
      onDone();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      {error && <div className={shared.errorBanner}>⚠️ {error}</div>}

      <div className={styles.grid2}>
        <div>
          <label className={shared.label} htmlFor="edit-amount">المبلغ</label>
          <input id="edit-amount" className={shared.input} type="number" min="0" step="0.01" dir="ltr"
            value={amount} onChange={e => setAmount(e.target.value)} required />
        </div>
        <div>
          <label className={shared.label} htmlFor="edit-currency">العملة</label>
          <select id="edit-currency" className={shared.select} value={currency} onChange={e => setCurrency(e.target.value)}>
            {currencyOptions.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className={shared.label} htmlFor="edit-method">طريقة الدفع</label>
          <select id="edit-method" className={shared.select} value={method} onChange={e => setMethod(e.target.value as PaymentMethod)}>
            {methodOptions.map(m => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}
          </select>
        </div>
        <div>
          <label className={shared.label} htmlFor="edit-date">تاريخ الدفع</label>
          <input id="edit-date" className={shared.input} type="date" value={paidAt}
            max={toDateInput(new Date())} onChange={e => setPaidAt(e.target.value)} required />
        </div>
      </div>

      {method === 'other' && (
        <div>
          <label className={shared.label} htmlFor="edit-method-detail">ما هي طريقة الدفع؟</label>
          <input id="edit-method-detail" className={shared.input} value={methodDetail} maxLength={100} required
            onChange={e => setMethodDetail(e.target.value)} />
        </div>
      )}

      <div>
        <label className={shared.label} htmlFor="edit-ref">رقم المرجع (اختياري)</label>
        <input id="edit-ref" className={shared.input} value={reference} maxLength={200}
          onChange={e => setReference(e.target.value)} />
      </div>
      <div>
        <label className={shared.label} htmlFor="edit-notes">ملاحظات (اختياري)</label>
        <textarea id="edit-notes" className={shared.textarea} style={{ minHeight: 60 }} value={notes} maxLength={1000}
          onChange={e => setNotes(e.target.value)} />
      </div>

      <div className={shared.hint}>رقم الإيصال لا يتغيّر. يمكنكِ إرسال الإيصال المعدّل من جدول الدفعات.</div>

      <div className={styles.formFooter}>
        <button className={shared.btnPrimary} type="submit" disabled={saving}>
          {saving ? <span className={shared.spinner} /> : null} حفظ التعديل
        </button>
        <button className={shared.btnOutline} type="button" onClick={onCancel}>إلغاء</button>
      </div>
    </form>
  );
};

export default PaymentEditForm;
