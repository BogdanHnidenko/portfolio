import { describe, expect, it } from 'vitest';
import { formatDate } from './date';

describe('formatDate', () => {
  it('форматує дату мовою інтерфейсу без зсуву на день', () => {
    expect(formatDate('2026-12-08', 'en')).toBe('December 8, 2026');
    expect(formatDate('2027-06-07', 'en')).toBe('June 7, 2027');
    expect(formatDate('2026-12-08', 'ua')?.replace(/\s/g, ' ')).toBe('8 грудня 2026 р.');
    expect(formatDate('2027-01-01', 'en')).toBe('January 1, 2027');
  });

  it.each(['', '2026-12', '08.12.2026', '2026-02-30', '2026-13-01', '2026-12-08T00:00:00Z'])(
    'повертає null для некоректної дати «%s»',
    (value) => {
      expect(formatDate(value, 'en')).toBeNull();
    },
  );
});
