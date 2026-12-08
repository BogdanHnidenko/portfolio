import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Course } from '../../data/courses';
import type { CourseText } from '../../i18n/types';
import { useSettings } from '../../store/settings';
import { CourseCard } from './CourseCard';

/** Базовий курс для тестів: лише обовʼязкові поля. */
const BASE: Course = {
  id: 'claude-code-in-action',
  title: 'Test course',
  issuer: 'Test issuer',
  issuedAt: '2026-12-08',
  certificateUrl: 'https://example.com/cert',
};

/** Тексти з результатом і підписом посилання. */
const WITH_RESULT: CourseText = {
  description: 'Description',
  result: { text: 'Built something', linkLabel: 'See it' },
};

/** Префікс data-testid картки тестового курсу. */
const ID = 'course-claude-code-in-action';

/**
 * Рендерить картку в роутері в памʼяті.
 * @param course - дані курсу
 * @param text - тексти курсу
 * @returns результат render з Testing Library
 */
function renderCard(course: Course, text: CourseText) {
  return render(
    <MemoryRouter>
      <CourseCard course={course} text={text} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  act(() => {
    useSettings.setState({ lang: 'en' });
  });
});

describe('CourseCard', () => {
  it('внутрішнє посилання результату веде на шлях з якорем у тій самій вкладці', () => {
    renderCard({ ...BASE, resultLink: { kind: 'internal', path: '/about#ai' } }, WITH_RESULT);
    // Посилання з блоку результату
    const link = screen.getByTestId(`${ID}-result-link`);
    expect(link).toHaveAttribute('href', '/about#ai');
    expect(link).not.toHaveAttribute('target');
    expect(link).toHaveTextContent('See it');
  });

  it('зовнішнє посилання результату відкривається в новій вкладці', () => {
    renderCard({ ...BASE, resultLink: { kind: 'external', href: 'https://example.com/work' } }, WITH_RESULT);
    // Посилання з блоку результату
    const link = screen.getByTestId(`${ID}-result-link`);
    expect(link).toHaveAttribute('href', 'https://example.com/work');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it.each([
    { kind: 'internal', path: '' },
    { kind: 'internal', path: 'https://example.com' },
    { kind: 'internal', path: '//example.com' },
    { kind: 'external', href: '' },
    { kind: 'external', href: 'javascript:alert(1)' },
  ] as const)('непридатна адреса %o: посилання немає, текст результату лишається', (resultLink) => {
    renderCard({ ...BASE, resultLink }, WITH_RESULT);
    expect(screen.queryByTestId(`${ID}-result-link`)).not.toBeInTheDocument();
    expect(screen.getByTestId(`${ID}-result`)).toHaveTextContent('Built something');
  });

  it('результат без посилання в даних або без підпису показує лише текст', () => {
    // Перший рендер: у даних немає посилання
    const { unmount } = renderCard(BASE, WITH_RESULT);
    expect(screen.getByTestId(`${ID}-result`).querySelector('a')).toBeNull();
    unmount();
    renderCard(
      { ...BASE, resultLink: { kind: 'internal', path: '/about' } },
      { description: 'Description', result: { text: 'Built something' } },
    );
    expect(screen.getByTestId(`${ID}-result`).querySelector('a')).toBeNull();
  });

  it('без необовʼязкових полів немає терміну дії, навичок і блоку результату', () => {
    renderCard(BASE, { description: 'Description', skills: [] });
    // Картка курсу
    const card = screen.getByTestId(ID);
    expect(card).toHaveTextContent('Issued');
    expect(card).not.toHaveTextContent('Valid until');
    expect(card).not.toHaveTextContent('Skills');
    expect(screen.queryByTestId(`${ID}-result`)).not.toBeInTheDocument();
  });

  it.each(['', 'javascript:alert(1)'])('адреса сертифіката «%s»: кнопки немає', (certificateUrl) => {
    renderCard({ ...BASE, certificateUrl }, { description: 'Description' });
    expect(screen.queryByTestId(`${ID}-certificate`)).not.toBeInTheDocument();
  });

  it('некоректні дати не ламають картку і не показуються', () => {
    renderCard({ ...BASE, issuedAt: 'soon', expiresAt: '2026-02-30' }, { description: 'Description' });
    expect(screen.getByTestId(ID)).not.toHaveTextContent('Issued');
    expect(screen.getByTestId(ID)).not.toHaveTextContent('Valid until');
  });
});
