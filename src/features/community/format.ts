/**
 * format.ts — features/community
 *
 * Display helpers shared by the member and admin community screens.
 * Dates use the Gregorian calendar with Latin digits so payment dates read
 * the same for every member (the plain 'ar-SA' locale switches to Hijri).
 */

import type { MemberStatus, PaymentMethod } from './api';
import { formatPrice } from '../../lib/currency';

const dateFmt = new Intl.DateTimeFormat('ar', {
  calendar: 'gregory',
  numberingSystem: 'latn',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const dateTimeFmt = new Intl.DateTimeFormat('ar', {
  calendar: 'gregory',
  numberingSystem: 'latn',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return dateFmt.format(new Date(iso));
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return dateTimeFmt.format(new Date(iso));
}

/** "30 دولار" — same wording as prices elsewhere on the site. */
export function formatMoney(amount: number, currency: string): string {
  return formatPrice(amount, currency);
}

export type StatusKey = MemberStatus | 'expiring' | 'none';

export const STATUS_META: Record<StatusKey, { label: string; tone: 'ok' | 'warn' | 'muted' | 'danger' | 'info' }> = {
  none:      { label: 'غير مشتركة',      tone: 'muted' },
  pending:   { label: 'بانتظار التفعيل', tone: 'info' },
  active:    { label: 'فعّالة',          tone: 'ok' },
  expiring:  { label: 'تنتهي قريبًا',    tone: 'warn' },
  expired:   { label: 'منتهية',          tone: 'muted' },
  suspended: { label: 'موقوفة',          tone: 'danger' },
  revoked:   { label: 'ملغاة',           tone: 'danger' },
};

export const METHOD_LABEL: Record<PaymentMethod | 'provider', string> = {
  whatsapp:      'واتساب',
  cash:          'نقدًا',
  bank_transfer: 'تحويل بنكي',
  other:         'أخرى',
  provider:      'بوابة دفع',
};

export const ACTION_LABEL: Record<string, string> = {
  'member.join_request': 'طلب انضمام',
  'member.create':       'إضافة عضوة',
  'payment.record':      'تسجيل دفعة',
  'period.void':         'إلغاء فترة',
  'member.suspend':      'إيقاف العضوية',
  'member.revoke':       'إلغاء العضوية',
  'member.reactivate':   'إعادة التفعيل',
  'note.add':            'ملاحظة',
  'settings.update':     'تعديل الإعدادات',
};

/** yyyy-mm-dd for <input type="date"> in local time. */
export function toDateInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const ERRORS_AR: Record<string, string> = {
  'Unauthorized': 'يرجى تسجيل الدخول أولًا.',
  'Forbidden': 'ليست لديكِ صلاحية لهذا الإجراء.',
  'User not found': 'لا يوجد حساب بهذا البريد. يجب أن تنشئ العضوة حسابًا أولًا.',
  'Not found': 'العنصر غير موجود أو تم تعديله.',
  'Membership is revoked. Reactivate it first.': 'العضوية ملغاة. أعيدي تفعيلها أولًا.',
  'Membership is revoked': 'العضوية ملغاة.',
  'Membership is not suspended or revoked': 'العضوية ليست موقوفة أو ملغاة.',
  'The period must end after it starts': 'يجب أن ينتهي الاشتراك بعد تاريخ بدايته.',
  'Validation error': 'بعض الحقول غير صحيحة.',
  'Too many requests, please try again shortly': 'محاولات كثيرة، حاولي بعد قليل.',
  'Failed to fetch': 'تعذر الاتصال بالخادم.',
};

export function errMsg(e: unknown): string {
  const msg = e instanceof Error ? e.message : '';
  return ERRORS_AR[msg] ?? (msg || 'حدث خطأ');
}
