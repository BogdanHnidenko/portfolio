import { render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Refraction } from './Refraction';
import { refractionMap } from './refractionMap';

/** Капсула з фільтром заломлення для тестів. */
function Capsule() {
  // Ref капсули
  const ref = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={ref} data-testid="capsule" />
      <Refraction targetRef={ref} />
    </>
  );
}

/**
 * Імітує браузер: розміри елементів, ширину екрана і (для Chromium) userAgentData.
 * @param options - чи це Chromium і чи екран ширший за 900 px
 */
function mockBrowser({ chromium, wide }: { chromium: boolean; wide: boolean }): void {
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 400 });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 48 });
  if (chromium) Object.defineProperty(navigator, 'userAgentData', { configurable: true, value: {} });
  vi.stubGlobal('matchMedia', () => ({ matches: wide }));
}

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'offsetWidth');
  Reflect.deleteProperty(HTMLElement.prototype, 'offsetHeight');
  Reflect.deleteProperty(navigator, 'userAgentData');
  vi.unstubAllGlobals();
});

describe('Refraction', () => {
  it('у Chromium на широкому екрані підключає фільтр і прибирає його після демонтажу', () => {
    mockBrowser({ chromium: true, wide: true });
    // Відрендерена капсула
    const view = render(<Capsule />);
    // Фільтр і капсула
    const filter = view.container.querySelector('filter');
    const capsule = view.getByTestId('capsule'); // елемент із розмиттям
    expect(filter).not.toBeNull();
    expect(capsule.style.getPropertyValue('--glass-blur')).toContain(`url(#${filter?.id})`);
    view.unmount();
    expect(capsule.style.getPropertyValue('--glass-blur')).toBe('');
  });

  it.each([
    ['не Chromium', { chromium: false, wide: true }],
    ['вузький екран', { chromium: true, wide: false }],
  ])('%s: фільтра немає, лишається звичайне розмиття', (_name, options) => {
    mockBrowser(options);
    // Відрендерена капсула
    const view = render(<Capsule />);
    expect(view.container.querySelector('filter')).toBeNull();
    expect(view.getByTestId('capsule').style.getPropertyValue('--glass-blur')).toBe('');
  });

  it('карта обмежує радіус половиною висоти', () => {
    // Декодований SVG карти
    const svg = decodeURIComponent(refractionMap({ width: 400, height: 48, radius: 100 }));
    expect(svg).toContain('rx="24"');
    expect(svg).toContain('width="400"');
  });
});
