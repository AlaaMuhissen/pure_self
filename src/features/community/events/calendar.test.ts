import { describe, expect, it } from 'vitest';
import { byDay, checkMeetingUrl, googleCalendarUrl, icsFile, monthGrid, phaseOf, toLocalInput } from './calendar';
import type { CommunityEvent } from '../api';

const ev = (o: Partial<CommunityEvent> = {}): CommunityEvent => ({
  id: 'e1', title: 'لقاء, التنفّس; معًا', description: 'سطر\nسطر', starts_at: '2026-12-10T17:00:00.000Z',
  ends_at: '2026-12-10T18:00:00.000Z', meeting_url: 'https://meet.google.com/abc-defg-hij', provider: 'meet',
  host_name: 'لبنى', status: 'scheduled', cancelled_at: null, can_edit: false, ...o,
});

describe('monthGrid', () => {
  it('is 6 weeks from the Sunday on or before the 1st', () => {
    const g = monthGrid(new Date(2026, 11, 15)); // December 2026 starts on a Tuesday
    expect(g).toHaveLength(42);
    expect(g[0].getDay()).toBe(0);
    expect(g[0].getDate()).toBe(29); // Sunday 29 November
    expect(g[2].getDate()).toBe(1);
  });
});

describe('phaseOf', () => {
  const e = ev();
  it('follows the clock', () => {
    expect(phaseOf(e, new Date('2026-12-10T16:00:00Z'))).toBe('upcoming');
    expect(phaseOf(e, new Date('2026-12-10T16:50:00Z'))).toBe('soon');
    expect(phaseOf(e, new Date('2026-12-10T17:10:00Z'))).toBe('live');
    expect(phaseOf(e, new Date('2026-12-10T18:00:00Z'))).toBe('over');
    expect(phaseOf(ev({ status: 'cancelled' }), new Date('2026-12-10T17:10:00Z'))).toBe('cancelled');
  });
});

describe('calendar links', () => {
  it('builds a Google Calendar link with UTC times and the meeting link', () => {
    const u = new URL(googleCalendarUrl(ev()));
    expect(u.searchParams.get('dates')).toBe('20261210T170000Z/20261210T180000Z');
    expect(u.searchParams.get('details')).toContain('https://meet.google.com/abc-defg-hij');
  });
  it('escapes ICS text and keeps the emailed UID', () => {
    const f = icsFile(ev());
    expect(f).toContain('UID:e1@lubnaspace');
    expect(f).toContain('SUMMARY:لقاء\\, التنفّس\\; معًا');
    expect(f).toContain('DESCRIPTION:سطر\\nسطر');
  });
});

describe('helpers', () => {
  it('groups by local day', () => {
    const m = byDay([ev(), ev({ id: 'e2' })]);
    expect([...m.values()][0]).toHaveLength(2);
  });
  it('formats local input values', () => {
    expect(toLocalInput(new Date(2026, 0, 5, 9, 7))).toBe('2026-01-05T09:07');
  });
  it('accepts https meeting links only', () => {
    expect(checkMeetingUrl(' https://us02web.zoom.us/j/1 ').ok).toBe(true);
    expect(checkMeetingUrl('http://zoom.us/j/1').ok).toBe(false);
    expect(checkMeetingUrl('zoom.us/j/1').ok).toBe(false);
    expect(checkMeetingUrl('javascript:alert(1)').ok).toBe(false);
  });
});
