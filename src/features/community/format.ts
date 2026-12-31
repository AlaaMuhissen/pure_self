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
  rejected:  { label: 'طلب مرفوض',       tone: 'muted' },
};

export const METHOD_LABEL: Record<PaymentMethod | 'provider', string> = {
  bit:           'Bit',
  paybox:        'PayBox',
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
  'period.grant':        'تفعيل بدون دفعة',
  'period.update':       'تعديل فترة اشتراك',
  'payment.update':      'تعديل دفعة',
  'payment.void':        'حذف دفعة',
  'member.reject':       'رفض الطلب',
  'member.unreject':     'التراجع عن الرفض',
  'member.welcome_resend': 'إرسال الترحيب بالبريد',
  'payment.receipt_resend': 'إرسال الإيصال بالبريد',
  'period.void':         'حذف فترة اشتراك',
  'member.suspend':      'إيقاف العضوية',
  'member.revoke':       'إلغاء العضوية',
  'member.reactivate':   'إعادة التفعيل',
  'note.add':            'ملاحظة',
  'settings.update':     'تعديل الإعدادات',
  'post.create':         'منشور جديد',
  'post.update':         'تعديل منشور',
  'post.delete':         'حذف منشور',
  'comment.hide':        'إخفاء تعليق',
  'comment.restore':     'إظهار تعليق',
  'comment.delete':      'حذف تعليق',
  'comment.dismiss':     'تجاهل بلاغ',
  'member.ban':          'منع من التعليق',
  'member.unban':        'رفع المنع',
  'grant.add':           'منح منشور',
  'grant.remove':        'سحب منشور',
  'video.create':        'فيديو جديد',
  'video.update':        'تعديل فيديو',
  'video.delete':        'حذف فيديو',
  'comment.pin':         'تثبيت تعليق',
  'notification.send':   'رسالة للعضوات',
  'comment.unpin':       'إلغاء تثبيت تعليق',
  'category.create':     'تصنيف جديد',
  'category.update':     'تعديل تصنيف',
  'category.delete':     'حذف تصنيف',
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
  'Only a pending request can be rejected': 'يمكن رفض الطلبات بانتظار التفعيل فقط.',
  'Write what the other payment method is': 'اكتبي ما هي طريقة الدفع الأخرى.',
  'Membership is not suspended or revoked': 'العضوية ليست موقوفة أو ملغاة.',
  'The period must end after it starts': 'يجب أن ينتهي الاشتراك بعد تاريخ بدايته.',
  'Validation error': 'بعض الحقول غير صحيحة.',
  'Too many requests, please try again shortly': 'محاولات كثيرة، حاولي بعد قليل.',
  'Failed to fetch': 'تعذر الاتصال بالخادم.',
  'Community membership required': 'هذا المحتوى للمشتركات في المجتمع.',
  'This post is locked': 'هذا المنشور متاح للمشتركات الحاليات فقط.',
  'Only active members can like and comment': 'التفاعل متاح للعضوات ذوات الاشتراك الفعّال.',
  "You can't comment or like right now": 'لا يمكنكِ التعليق أو الإعجاب حاليًا.',
  'Comments are closed on this post': 'التعليقات مغلقة على هذا المنشور.',
  'Comments can only be edited in the first 15 minutes': 'يمكن تعديل التعليق خلال أول 15 دقيقة فقط.',
  "You can't report your own comment": 'لا يمكنكِ الإبلاغ عن تعليقكِ.',
  'Invalid reply target': 'لا يمكن الرد على هذا التعليق.',
  'Comment is empty': 'التعليق فارغ.',
  'A scheduled post needs a publish time': 'حددي وقت النشر للمنشور المجدول.',
  'Invalid file reference': 'أحد الملفات غير صالح.',
  'A post can have at most 12 files': 'الحد الأقصى 12 ملفًا للمنشور.',
  'Unsupported file type': 'نوع الملف غير مدعوم. المسموح: صور JPG وPNG وWebP وGIF وملفات PDF.',
  'The file content does not match its type': 'محتوى الملف لا يطابق نوعه.',
  'File is too large': 'الملف أكبر من 25 ميغابايت.',
  "Admins can't be banned": 'لا يمكن منع مديرة.',
  'The ban end must be in the future': 'يجب أن يكون تاريخ انتهاء المنع في المستقبل.',
  'Video posts are deleted from the video library': 'تُحذف منشورات الفيديو من مكتبة الفيديوهات.',
  'You can only edit your own posts': 'يمكنكِ تعديل منشوراتكِ فقط.',
  'You can only edit your own videos': 'يمكنكِ تعديل فيديوهاتكِ فقط.',
  'The link must be a page on the site, starting with /': 'الرابط يجب أن يكون صفحة داخل الموقع ويبدأ بـ /',
  'Only top-level comments can be pinned': 'يمكن تثبيت التعليقات الرئيسية فقط، لا الردود.',
  'Video hosting is not configured': 'لم يتم ربط خدمة الفيديو بعد.',
  'Video service error': 'خدمة الفيديو لا تستجيب حاليًا، حاولي بعد قليل.',
  'Playback continued on another device': 'بدأ تشغيل الفيديو على جهاز آخر بنفس الحساب.',
  'This video is already processed': 'هذا الفيديو جاهز بالفعل.',
  'A category with this name exists': 'يوجد تصنيف بهذا الاسم.',
};

export function errMsg(e: unknown): string {
  const msg = e instanceof Error ? e.message : '';
  return ERRORS_AR[msg] ?? (msg || 'حدث خطأ');
}

/** "منذ 5 دقائق" style relative time for comments and posts. */
const rtf = new Intl.RelativeTimeFormat('ar', { numeric: 'auto', numberingSystem: 'latn' } as Intl.RelativeTimeFormatOptions);

export function timeAgo(iso: string): string {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return 'الآن';
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 7 * 86400) return rtf.format(Math.round(diff / 86400), 'day');
  return formatDate(iso);
}

export function formatBytes(n: number | null | undefined): string {
  if (!n) return '';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export const POST_STATUS_META: Record<'draft' | 'scheduled' | 'published' | 'archived', { label: string; tone: 'ok' | 'warn' | 'muted' | 'danger' | 'info' }> = {
  draft:     { label: 'مسودة',  tone: 'muted' },
  scheduled: { label: 'مجدول',  tone: 'info' },
  published: { label: 'منشور',  tone: 'ok' },
  archived:  { label: 'مؤرشف',  tone: 'danger' },
};

export const POST_TYPE_LABEL: Record<'post' | 'announcement' | 'video', string> = {
  post: 'منشور',
  announcement: 'إعلان',
  video: 'فيديو',
};

/** 4:05, or 1:02:10 for long videos. */
export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds < 0) return '';
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

export const VIDEO_STATUS_META: Record<'uploading' | 'processing' | 'ready' | 'failed', { label: string; tone: 'ok' | 'warn' | 'muted' | 'danger' | 'info' }> = {
  uploading:  { label: 'بانتظار الرفع', tone: 'warn' },
  processing: { label: 'قيد المعالجة',  tone: 'info' },
  ready:      { label: 'جاهز',          tone: 'ok' },
  failed:     { label: 'فشلت المعالجة', tone: 'danger' },
};

export const NOTIFICATION_ICON: Record<string, string> = {
  new_post: '📝',
  new_video: '🎬',
  announcement: '📣',
  comment_reply: '💬',
  admin_reply: '💬',
  membership_activated: '🌸',
  expiring_soon: '⏳',
  expired: '🔒',
  custom: '✉️',
};
