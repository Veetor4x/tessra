import { describe, expect, it } from 'vitest';
import { localTimeWithUtc, localWithUtc } from './time';

const T = '2026-12-01T11:40:00.000Z';

describe('localWithUtc', () => {
  it.each([
    ['Africa/Lagos', '2026-12-01 12:40 WAT (11:40 UTC)'],
    ['Africa/Nairobi', '2026-12-01 14:40 EAT (11:40 UTC)'],
    ['America/New_York', '2026-12-01 06:40 EST (11:40 UTC)'],
    ['Asia/Kolkata', '2026-12-01 17:10 IST (11:40 UTC)'],
    ['Australia/Sydney', '2026-12-01 22:40 GMT+11 (11:40 UTC)'],
  ])('%s', (tz, out) => expect(localWithUtc(T, tz)).toBe(out));

  it('shows the UTC date when the local date differs', () => {
    expect(localWithUtc('2026-12-01T23:30:00Z', 'Africa/Lagos')).toBe('2026-12-02 00:30 WAT (2026-12-01 23:30 UTC)');
  });
  it('falls back to UTC for unknown, invalid or UTC zones', () => {
    expect(localWithUtc(T, null)).toBe('2026-12-01 11:40 UTC');
    expect(localWithUtc(T, 'Mars/Olympus')).toBe('2026-12-01 11:40 UTC');
    expect(localWithUtc(T, 'UTC')).toBe('2026-12-01 11:40 UTC');
    expect(localWithUtc(null, 'Africa/Lagos')).toBe('-');
  });
  it('time-only form', () => {
    expect(localTimeWithUtc(T, 'Africa/Lagos')).toBe('12:40 WAT (11:40 UTC)');
    expect(localTimeWithUtc(T, null)).toBe('11:40 UTC');
  });
});
