/**
 * constants.ts — features/specialist/shared
 *
 * Shared constants used across specialist pages.
 *
 * STATUS_META is defined here once — Dashboard and Sessions
 * both used identical (or nearly identical) copies.
 */

export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'completed' | 'cancelled';

export const STATUS_META: Record<BookingStatus, {
  label: string;
  bg: string;
  color: string;
  dot: string;
}> = {
  pending:   { label: 'بانتظار التأكيد', bg: 'rgba(245,158,11,0.09)',  color: '#b45309', dot: '#f59e0b' },
  confirmed: { label: 'مؤكدة',           bg: 'rgba(79, 21, 27,0.09)',    color: '#4f151b', dot: '#711e26' },
  completed: { label: 'مكتملة',          bg: 'rgba(113, 30, 38,0.08)',   color: '#52161c', dot: '#922732' },
  rejected:  { label: 'ملغاة',           bg: 'rgba(146, 89, 91,0.09)', color: '#752a31', dot: '#945558' },
  cancelled: { label: 'ملغاة',           bg: 'rgba(156,163,175,0.1)',  color: '#6b7280', dot: '#9ca3af' },
};