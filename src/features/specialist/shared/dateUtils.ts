/**
 * dateUtils.ts — features/specialist/shared
 *
 * Date/time formatters and helpers used across specialist pages.
 * Extracting them here keeps the hooks clean and makes them
 * easy to unit-test without mounting anything.
 *
 * Used by:
 *   Dashboard    — toYmd, addDays, fmtTimeRange, fmtDateAr
 *   Sessions     — fmtDateOnly, fmtTimeOnly
 *   Schedule     — fmtTimeOnly, fmtDayLong, toLocalInputValue, localInputToIso
 *   ReportsTab   — fmtDateAr
 */

/** "YYYY-MM-DD" in the browser's local time zone (for API date params and map keys). */
export function toYmd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Returns a new Date offset by n days. */
export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** "HH:MM - HH:MM" for session time range display. */
export function fmtTimeRange(starts: string, ends: string): string {
  const sd = new Date(starts);
  const ed = new Date(ends);
  const p  = (n: number) => String(n).padStart(2, '0');
  return `${p(sd.getHours())}:${p(sd.getMinutes())} - ${p(ed.getHours())}:${p(ed.getMinutes())}`;
}

/** Arabic short date: "السبت، ٢٤ مايو" */
export function fmtDateAr(dt: string): string {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(dt)
      ? new Date(Number(dt.slice(0, 4)), Number(dt.slice(5, 7)) - 1, Number(dt.slice(8, 10)))
      : new Date(dt);
    return date.toLocaleDateString('ar-SA', {
      weekday: 'short', month: 'short', day: 'numeric',
    });
  } catch { return dt; }
}

/** Arabic full weekday + date: "السبت، ٢٤ مايو ٢٠٢٥" */
export function fmtDayLong(dateStr: string): string {
  try {
    // "YYYY-MM-DD" → local midnight (new Date("YYYY-MM-DD") would be UTC)
    const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('ar-SA', {
      weekday: 'long', year: 'numeric', month: 'long', day: '2-digit',
    });
  } catch { return dateStr; }
}

/** Long date only: "السبت، ٢٤ مايو ٢٠٢٥" — for session cards */
export function fmtDateOnly(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ar-SA', {
      weekday: 'long', month: 'long', day: 'numeric',
    });
  } catch { return iso; }
}

/** Time only: "٠٩:٣٠" */
export function fmtTimeOnly(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('ar-SA', {
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return ''; }
}

/** Full datetime: "السبت، ٢٤ مايو ٢٠٢٥، ٠٩:٣٠" */
export function fmtDateTimeFull(dt: string): string {
  try {
    return new Date(dt).toLocaleString('ar-SA', {
      year: 'numeric', month: 'short', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return dt; }
}

/**
 * Formats a Date for use in <input type="datetime-local">.
 * Returns "YYYY-MM-DDTHH:MM".
 */
export function toLocalInputValue(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`;
}

/** Parses a datetime-local input value back to ISO string. */
export function localInputToIso(v: string): string {
  return new Date(v).toISOString();
}