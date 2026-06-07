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
  confirmed: { label: 'مؤكدة',           bg: 'rgba(74,44,26,0.09)',    color: '#4a2c1a', dot: '#7b4a2d' },
  completed: { label: 'مكتملة',          bg: 'rgba(123,74,45,0.08)',   color: '#5a3520', dot: '#9a6040' },
  rejected:  { label: 'ملغاة',           bg: 'rgba(156,120,100,0.09)', color: '#7a5540', dot: '#9e7660' },
  cancelled: { label: 'ملغاة',           bg: 'rgba(156,163,175,0.1)',  color: '#6b7280', dot: '#9ca3af' },
};