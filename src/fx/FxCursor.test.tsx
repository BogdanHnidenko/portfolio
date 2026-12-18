import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '../store/settings';
import { FxCursor } from './FxCursor';

/**
 * Імітує media-запити.
 * @param matching - фрагменти запитів, що виконуються
 */
function stubMedia(...matching: string[]): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matching.some((part) => query.includes(part)),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

beforeEach(() => {
  useSettings.setState({ lang: 'en' });
  // Кадри виконуються одразу, щоб перевірити стан після руху
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('data-fx-cursor');
});

describe('FxCursor', () => {
  it('на пристрої без точного вказівника нічого не рендерить', () => {
    stubMedia();
    render(<FxCursor />);
    expect(screen.queryByTestId('fx-cursor')).toBeNull();
  });

  it('крапка + кільце + мітка «Відкрити ↗»; сам по собі прихований до першого руху', () => {
    stubMedia('hover: hover');
    render(<FxCursor />);
    // Корінь курсора
    const cursor = screen.getByTestId('fx-cursor');
    expect(cursor.querySelector('[data-part="dot"]')).not.toBeNull();
    expect(cursor.querySelector('[data-part="ring"]')).not.toBeNull();
    expect(cursor.querySelector('[data-part="label"]')).toHaveTextContent('Open ↗');
    expect(cursor).not.toHaveAttribute('data-visible');
  });

  it('стан за елементом: рядок роботи → open, кнопка → link, абзац → text; крапка йде за мишею', () => {
    stubMedia('hover: hover');
    // Контейнер з курсором і елементами під ним
    const { container } = render(
      <div>
        <FxCursor />
        <a data-cursor="project" data-testid="row" href="/">
          row
        </a>
        <button type="button">btn</button>
        <p>text</p>
      </div>,
    );
    // Корінь курсора й його крапка
    const cursor = screen.getByTestId('fx-cursor');
    // Крапка курсора
    const dot = cursor.querySelector<HTMLElement>('[data-part="dot"]')!;
    act(() => {
      fireEvent.pointerMove(screen.getByTestId('row'), { clientX: 120, clientY: 80, pointerType: 'mouse' });
    });
    expect(cursor).toHaveAttribute('data-state', 'open');
    expect(cursor).toHaveAttribute('data-visible');
    expect(dot.style.transform).toBe('translate3d(120px, 80px, 0px)');
    expect(document.documentElement).toHaveAttribute('data-fx-cursor');
    act(() => {
      fireEvent.pointerMove(container.querySelector('button')!, { clientX: 5, clientY: 5, pointerType: 'mouse' });
    });
    expect(cursor).toHaveAttribute('data-state', 'link');
    act(() => {
      fireEvent.pointerMove(container.querySelector('p')!, { clientX: 6, clientY: 6, pointerType: 'mouse' });
    });
    expect(cursor).toHaveAttribute('data-state', 'text');
  });

  it('натискання стискає кільце, дотик ховає курсор, розмонтування повертає системний курсор', () => {
    stubMedia('hover: hover');
    // Змонтований курсор
    const { unmount } = render(<FxCursor />);
    // Корінь курсора
    const cursor = screen.getByTestId('fx-cursor');
    act(() => {
      fireEvent.pointerMove(document.body, { clientX: 10, clientY: 10, pointerType: 'mouse' });
      fireEvent.pointerDown(document.body);
    });
    expect(cursor).toHaveAttribute('data-down');
    act(() => {
      fireEvent.pointerUp(document.body);
      fireEvent.pointerMove(document.body, { clientX: 20, clientY: 20, pointerType: 'touch' });
    });
    expect(cursor).not.toHaveAttribute('data-down');
    expect(cursor).not.toHaveAttribute('data-visible');
    unmount();
    expect(document.documentElement).not.toHaveAttribute('data-fx-cursor');
  });
});
