import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { errMsg, formatBytes, formatDuration, timeAgo, toDateInput } from './format';

describe('formatDuration', () => {
  it('formats minutes and hours', () => {
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(299.6)).toBe('5:00');
    expect(formatDuration(3730)).toBe('1:02:10');
  });

  it('is empty for missing or invalid values', () => {
    expect(formatDuration(null)).toBe('');
    expect(formatDuration(0)).toBe('');
    expect(formatDuration(-4)).toBe('');
  });
});

describe('formatBytes', () => {
  it('uses KB under a megabyte, never 0 KB', () => {
    expect(formatBytes(200)).toBe('1 KB');
    expect(formatBytes(50 * 1024)).toBe('50 KB');
    expect(formatBytes(3.2 * 1024 * 1024)).toBe('3.2 MB');
    expect(formatBytes(null)).toBe('');
  });
});

describe('errMsg', () => {
  it('translates known API errors to Arabic', () => {
    expect(errMsg(new Error('Unauthorized'))).toBe('يرجى تسجيل الدخول أولًا.');
    expect(errMsg(new Error('Forbidden'))).toBe('ليست لديكِ صلاحية لهذا الإجراء.');
  });

  it('shows unknown messages as they are, with a fallback for empty ones', () => {
    expect(errMsg(new Error('Something specific'))).toBe('Something specific');
    expect(errMsg('not an error')).toBe('حدث خطأ');
    expect(errMsg(new Error(''))).toBe('حدث خطأ');
  });
});

describe('timeAgo', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('says "now" under a minute', () => {
    expect(timeAgo('2026-12-01T11:59:30Z')).toBe('الآن');
  });

  it('uses relative Arabic time with Latin digits', () => {
    expect(timeAgo('2026-12-01T11:55:00Z')).toMatch(/5/);
    expect(timeAgo('2026-12-01T11:55:00Z')).toMatch(/دقائق/);
    expect(timeAgo('2026-11-30T12:00:00Z')).toBe('أمس');
  });

  it('falls back to the date after a week', () => {
    const s = timeAgo('2026-11-01T12:00:00Z');
    expect(s).toMatch(/2026/);
    expect(s).toMatch(/نوفمبر/);
  });
});

describe('toDateInput', () => {
  it('pads month and day', () => {
    expect(toDateInput(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
