import { describe, expect, it } from 'vitest';
import { formatDate } from '../utils/date';
import { COURSES, sortByIssueDate } from './courses';

describe('дані курсів', () => {
  it('sortByIssueDate ставить новіші першими і не змінює вхідний масив', () => {
    // Курси в довільному порядку
    const input = [{ issuedAt: '2025-12-31' }, { issuedAt: '2026-10-01' }, { issuedAt: '2026-02-15' }];
    expect(sortByIssueDate(input).map((course) => course.issuedAt)).toEqual(['2026-10-01', '2026-02-15', '2025-12-31']);
    expect(input[0]?.issuedAt).toBe('2025-12-31');
    expect(sortByIssueDate([])).toEqual([]);
  });

  it('мають унікальні id, справжні дати й https-адреси сертифікатів', () => {
    expect(new Set(COURSES.map((course) => course.id)).size).toBe(COURSES.length);
    for (const course of COURSES) {
      expect(formatDate(course.issuedAt, 'en')).not.toBeNull();
      if (course.expiresAt) expect(formatDate(course.expiresAt, 'en')).not.toBeNull();
      expect(course.certificateUrl).toMatch(/^https:\/\//);
    }
  });
});
