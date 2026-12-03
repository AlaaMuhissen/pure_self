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
  confirmed: { label: 'مؤكدة',           bg: 'rgba(83, 12, 24,0.09)',    color: '#530c18', dot: '#771122' },
  completed: { label: 'مكتملة',          bg: 'rgba(119, 17, 34,0.08)',   color: '#560c19', dot: '#961127' },
  rejected:  { label: 'ملغاة',           bg: 'rgba(141, 52, 66,0.09)', color: '#810e21', dot: '#8f3040' },
  cancelled: { label: 'ملغاة',           bg: 'rgba(156,163,175,0.1)',  color: '#6b7280', dot: '#9ca3af' },
};