/**
 * dateUtils.ts — features/user/patient-reports
 *
 * Arabic locale date formatters used in PatientReportsPage.
 * Extracted so they can be unit-tested independently.
 */

/** Full date + time: "١٢ يناير ٢٠٢٥، ٠٩:٣٠ ص" */
export function fmtDate(dt: string): string {
  try {
    return new Date(dt).toLocaleString('ar-SA', {
      year:   'numeric', month:  'short',
      day:    '2-digit', hour:   '2-digit', minute: '2-digit',
    });
  } catch { return dt; }
}

/** Short date only: "١٢ يناير ٢٠٢٥" */
export function fmtDateShort(dt: string): string {
  try {
    return new Date(dt).toLocaleDateString('ar-SA', {
      month: 'short', day: '2-digit', year: 'numeric',
    });
  } catch { return dt; }
}

/** Time only: "٠٩:٣٠ ص" */
export function fmtTimeOnly(dt: string): string {
  try {
    return new Date(dt).toLocaleTimeString('ar-SA', {
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return ''; }
}