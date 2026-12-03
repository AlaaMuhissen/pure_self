/**
 * calendar.ts — features/community/events
 *
 * Date helpers for the community calendar. Everything is in the viewer's own
 * time zone: an event at 19:00 in Jerusalem shows 18:00 for a member in
 * Amman in winter, and that is the time she should join.
 *
 * Weeks start on Sunday. Dates use the Gregorian calendar with Latin digits,
 * like the rest of the community.
 */

import type { CommunityEvent, MeetingProvider } from '../api';

const fmt = (o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('ar', { calendar: 'gregory', numberingSystem: 'latn', ...o });

const monthFmt = fmt({ month: 'long', year: 'numeric' });
const dayFmt = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const timeFmt = fmt({ hour: '2-digit', minute: '2-digit', hour12: false });
const weekdayFmt = fmt({ weekday: 'narrow' });
const shortMonthFmt = fmt({ month: 'short' });

export const monthLabel = (d: Date) => monthFmt.format(d);
export const dayLabel = (d: Date) => dayFmt.format(d);
export const timeLabel = (d: Date) => timeFmt.format(d);
export const shortMonth = (d: Date) => shortMonthFmt.format(d);

/** "19:00 - 20:30" */
export function timeRange(e: Pick<CommunityEvent, 'starts_at' | 'ends_at'>): string {
  return `${timeLabel(new Date(e.starts_at))} - ${timeLabel(new Date(e.ends_at))}`;
}

/** Sunday to Saturday, one or two letters each. */
export function weekdayLetters(): string[] {
  const sunday = new Date(2024, 0, 7); // a Sunday
  return Array.from({ length: 7 }, (_, i) => weekdayFmt.format(new Date(2024, 0, 7 + i)) || String(sunday));
}

export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
export const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const sameDay = (a: Date, b: Date) => dayKey(a) === dayKey(b);

/**
 * The 6 x 7 grid shown for a month: from the Sunday on or before the 1st,
 * so every month has the same height and nothing jumps when paging.
 */
export function monthGrid(month: Date): Date[] {
  const first = startOfMonth(month);
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/** Events grouped by the local day they start on. */
export function byDay(events: CommunityEvent[]): Map<string, CommunityEvent[]> {
  const m = new Map<string, CommunityEvent[]>();
  for (const e of events) {
    const k = dayKey(new Date(e.starts_at));
    m.set(k, [...(m.get(k) ?? []), e]);
  }
  return m;
}

export type EventPhase = 'upcoming' | 'soon' | 'live' | 'over' | 'cancelled';

/** soon = starts within 15 minutes: the join button lights up. */
export function phaseOf(e: CommunityEvent, now = new Date()): EventPhase {
  if (e.status === 'cancelled') return 'cancelled';
  const s = new Date(e.starts_at).getTime();
  const t = now.getTime();
  if (t >= new Date(e.ends_at).getTime()) return 'over';
  if (t >= s) return 'live';
  if (s - t <= 15 * 60_000) return 'soon';
  return 'upcoming';
}

export const PROVIDER_LABEL: Record<MeetingProvider, string> = {
  zoom: 'Zoom',
  meet: 'Google Meet',
  teams: 'Microsoft Teams',
  other: 'رابط اللقاء',
};

const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** "Add to Google Calendar" link with the meeting link in the details. */
export function googleCalendarUrl(e: CommunityEvent): string {
  const details = [e.description, e.host_name ? `مع ${e.host_name}` : '', `رابط اللقاء: ${e.meeting_url}`]
    .filter(Boolean)
    .join('\n\n');
  const qs = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${icsDate(e.starts_at)}/${icsDate(e.ends_at)}`,
    details,
    location: e.meeting_url,
  });
  return `https://calendar.google.com/calendar/render?${qs}`;
}

const icsText = (v: string) => v.replace(/\\/g, '\\\\').replace(/[,;]/g, c => `\\${c}`).replace(/\r?\n/g, '\\n');

/** A one-event calendar file (Apple Calendar, Outlook). Same UID as the emailed invite. */
export function icsFile(e: CommunityEvent): string {
  const description = [e.description, e.host_name ? `مع ${e.host_name}` : '', `رابط اللقاء: ${e.meeting_url}`]
    .filter(Boolean)
    .join('\n\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lubna Space//Community//AR',
    'BEGIN:VEVENT',
    `UID:${e.id}@lubnaspace`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(e.starts_at)}`,
    `DTEND:${icsDate(e.ends_at)}`,
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(description)}`,
    `LOCATION:${icsText(e.meeting_url)}`,
    `URL:${e.meeting_url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/** For <input type="datetime-local">: "2026-12-10T19:00" in local time. */
export function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Zoom, Google Meet, Teams or another https link; anything else is refused. */
export function checkMeetingUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  const v = raw.trim();
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    return { ok: false, error: 'الصقي رابط اللقاء كاملًا، مثل https://zoom.us/j/…' };
  }
  if (u.protocol !== 'https:') return { ok: false, error: 'يجب أن يبدأ الرابط بـ https://' };
  return { ok: true, url: v };
}
