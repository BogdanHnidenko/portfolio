/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { COURSES } from './data/courses';
import { dictionaries } from './i18n';
import { useSettings } from './store/settings';

// Тести цього файлу перевіряють поведінку з увімкненою світлою темою
vi.mock('./store/themeFlag', () => ({ LIGHT_THEME_ENABLED: true }));

// Шпигун console.error: React і React Router не мають писати помилок під час рендеру
let errorSpy: ReturnType<typeof vi.spyOn>;
// Шпигун console.warn: попередження React Router (future flags тощо) теж заборонені
let warnSpy: ReturnType<typeof vi.spyOn>;

/**
 * Службовий компонент для тестів: показує поточний шлях і дає кнопки «Назад» / «Вперед», як у браузері.
 */
function RouterProbe() {
  // Поточна адреса в MemoryRouter
  const location = useLocation();
  // Навігація по історії
  const navigate = useNavigate();
  return (
    <div>
      <output data-testid="probe-path">{location.pathname}</output>
      <button type="button" data-testid="probe-back" onClick={() => navigate(-1)}>
        back
      </button>
      <button type="button" data-testid="probe-forward" onClick={() => navigate(1)}>
        forward
      </button>
    </div>
  );
}

/**
 * Рендерить застосунок на заданій адресі в памʼяті (замість BrowserRouter з main.tsx).
 * @param path - початковий шлях
 * @returns результат render з Testing Library
 */
function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <RouterProbe />
    </MemoryRouter>,
  );
}

/** Сторінки сайту: шлях і data-testid кореневого елемента. */
const PAGES = [
  { path: '/', testId: 'page-home' },
  { path: '/work', testId: 'page-work' },
  { path: '/about', testId: 'page-about' },
  { path: '/ai', testId: 'page-ai' },
  { path: '/contact', testId: 'page-contact' },
] as const;

beforeEach(() => {
  act(() => {
    useSettings.setState({ theme: 'dark', lang: 'en' });
  });
  errorSpy = vi.spyOn(console, 'error');
  warnSpy = vi.spyOn(console, 'warn');
});

afterEach(() => {
  expect(errorSpy).not.toHaveBeenCalled();
  expect(warnSpy).not.toHaveBeenCalled();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('App — маршрутизація', () => {
  it.each(PAGES)('шлях $path рендерить лише свою сторінку, хедер і футер', ({ path, testId }) => {
    renderAt(path);
    expect(screen.getByTestId(testId)).toBeInTheDocument();
    for (const other of PAGES.filter((page) => page.testId !== testId)) {
      expect(screen.queryByTestId(other.testId)).not.toBeInTheDocument();
    }
    expect(screen.getByTestId('site-header')).toBeInTheDocument();
    expect(screen.getByTestId('site-footer')).toBeInTheDocument();
    expect(screen.getByTestId('main')).toHaveAttribute('id', 'main');
  });

  it('невідомий шлях веде на Home з заміною в історії', () => {
    renderAt('/foo');
    expect(screen.getByTestId('page-home')).toBeInTheDocument();
    expect(screen.getByTestId('probe-path')).toHaveTextContent(/^\/$/);
  });

  it('шлях з кінцевою слешою відкриває ту саму сторінку', () => {
    renderAt('/work/');
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
  });

  it('активний пункт меню має клас on і aria-current="page"; Home активний лише на /', () => {
    renderAt('/');
    for (const prefix of ['nav-link', 'mnav-link']) {
      expect(screen.getByTestId(`${prefix}-home`)).toHaveAttribute('aria-current', 'page');
      expect(screen.getByTestId(`${prefix}-home`)).toHaveClass('on');
      for (const id of ['work', 'about', 'ai', 'contact']) {
        expect(screen.getByTestId(`${prefix}-${id}`)).not.toHaveAttribute('aria-current');
      }
    }
    fireEvent.click(screen.getByTestId('nav-link-about'));
    for (const prefix of ['nav-link', 'mnav-link']) {
      expect(screen.getByTestId(`${prefix}-about`)).toHaveAttribute('aria-current', 'page');
      expect(screen.getByTestId(`${prefix}-about`)).toHaveClass('on');
      expect(screen.getByTestId(`${prefix}-home`)).not.toHaveAttribute('aria-current');
      expect(screen.getByTestId(`${prefix}-home`)).not.toHaveClass('on');
    }
    expect(screen.getByTestId('nav-link-work')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('nav-link-work')).not.toHaveClass('on');
  });

  it('пункт Home у меню — перший, з текстом Home і адресою /, як у лого', () => {
    renderAt('/work');
    // Пункти десктопного меню в порядку DOM
    const items = within(screen.getByTestId('nav-desktop')).getAllByRole('link');
    expect(items.map((item) => item.textContent)).toEqual(['Home', 'Work', 'About', 'AI', 'Contact']);
    expect(screen.getByTestId('nav-link-home')).toHaveAttribute('href', '/');
    fireEvent.click(screen.getByTestId('nav-link-home'));
    expect(screen.getByTestId('page-home')).toBeInTheDocument();
    expect(screen.getByTestId('nav-link-home')).toHaveAttribute('aria-current', 'page');
  });

  it('пункти меню, лого і внутрішні посилання — справжні <a href> на правильні адреси', () => {
    renderAt('/');
    for (const [id, href] of [['home', '/'], ['work', '/work'], ['about', '/about'], ['ai', '/ai'], ['contact', '/contact']]) {
      expect(screen.getByTestId(`nav-link-${id}`)).toHaveAttribute('href', href);
      expect(screen.getByTestId(`mnav-link-${id}`)).toHaveAttribute('href', href);
    }
    expect(screen.getByTestId('logo-link')).toHaveAttribute('href', '/');
    expect(screen.getByTestId('skip-link')).toHaveAttribute('href', '#main');
    expect(screen.getByTestId('view-work')).toHaveAttribute('href', '/work');
    // Плитки робіт по порядку: POS-термінал, FieldQuote — кожна на свою групу Work
    const workTiles = screen.getAllByTestId('home-work-tile');
    expect(workTiles.map((tile) => tile.tagName)).toEqual(['A', 'A']);
    expect(workTiles.map((tile) => tile.getAttribute('href'))).toEqual([
      '/work#work-sky',
      '/work#work-apps',
    ]);
    expect(screen.getByTestId('home-ai-tile')).toHaveAttribute('href', '/ai');
    expect(screen.getByTestId('home-stack-tile')).toHaveAttribute('href', '/about#stack');
    expect(screen.getByTestId('home-link-contacts')).toHaveAttribute('href', '/contact');
  });

  it('після переходу прокручує на початок і ставить фокус на main; «Назад» і «Вперед» працюють', () => {
    renderAt('/');
    // Перший рендер не чіпає ні скрол, ні фокус
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(screen.getByTestId('main'));

    fireEvent.click(screen.getByTestId('view-work'));
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
    expect(document.activeElement).toBe(screen.getByTestId('main'));

    fireEvent.click(screen.getByTestId('band-contacts'));
    expect(screen.getByTestId('page-contact')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('probe-back'));
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('probe-back'));
    expect(screen.getByTestId('page-home')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('probe-forward'));
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledTimes(5);
  });

  it('перехід із мобільного ряду вкладок ставить фокус на main', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByTestId('mnav-link-about'));
    expect(screen.getByTestId('page-about')).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByTestId('main'));
  });

  it('редірект з невідомого шляху не забирає фокус і не скролить', () => {
    renderAt('/foo');
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(screen.getByTestId('main'));
  });

  it('клік із Cmd/Ctrl не змінює поточну сторінку (браузер відкриває нову вкладку)', () => {
    /**
     * Скасовує нативний перехід jsdom (він не вміє відкривати нові вкладки і пише про це в консоль).
     * Слухач на document спрацьовує вже після обробника React Router, тож перевірка роутера не змінюється.
     * @param event - клік по посиланню
     */
    const blockNativeNavigation = (event: MouseEvent) => event.preventDefault();
    document.addEventListener('click', blockNativeNavigation);
    renderAt('/');
    fireEvent.click(screen.getByTestId('nav-link-work'), { metaKey: true });
    fireEvent.click(screen.getByTestId('nav-link-about'), { ctrlKey: true });
    document.removeEventListener('click', blockNativeNavigation);
    expect(screen.getByTestId('page-home')).toBeInTheDocument();
    expect(screen.getByTestId('probe-path')).toHaveTextContent(/^\/$/);
  });
});

describe('App — контент сторінок', () => {
  it('Home: 3 показники, 2 плитки робіт, плитка агентів, 10 тегів стеку, CTA і 4 рядки контактів', () => {
    renderAt('/');
    expect(screen.getAllByTestId('home-stat')).toHaveLength(3);
    expect(screen.getAllByTestId('home-work-tile')).toHaveLength(2);
    expect(screen.getAllByTestId('home-work-tile')[1]).toHaveTextContent('FieldQuote');
    expect(screen.getAllByTestId('home-work-tile')[1]).toHaveTextContent('On App Store & Google Play');
    // Плитка агентів стоїть у ряду робіт одразу після FieldQuote і сама не містить вкладених посилань
    expect(screen.getAllByTestId('home-work-tile')[1]?.nextElementSibling).toBe(screen.getByTestId('home-ai-tile'));
    expect(screen.getAllByTestId('home-ai-tile')).toHaveLength(1);
    expect(screen.getByTestId('home-ai-tile').querySelectorAll('a, button')).toHaveLength(0);
    expect(screen.getByTestId('home-stack-tile').querySelectorAll('span[class~="tag"]')).toHaveLength(10);
    expect(screen.getByTestId('home-cta')).toBeInTheDocument();
    expect(within(screen.getByTestId('home-links')).getAllByRole('link')).toHaveLength(4);
    expect(screen.getByTestId('hero-name')).toHaveAttribute('aria-label', 'Bohdan Hnidenko');
    expect(screen.getByTestId('hero-status')).toHaveTextContent('Open to remote work · Worldwide');
    expect(screen.getByTestId('photo-badge')).toHaveTextContent('English B2 · Ukrainian native');
    expect(within(screen.getByTestId('home-photo')).getByTestId('photo-placeholder')).toBeInTheDocument();
  });

  it('Work: 2 групи з лічильниками 3 / 2, 3 кейси, картка застосунків і банер', () => {
    renderAt('/work');
    expect(screen.getAllByTestId('work-group')).toHaveLength(2);
    expect(screen.getAllByTestId('work-group').map((el) => el.id)).toEqual(['work-sky', 'work-apps']);
    expect(screen.getAllByTestId('work-group-title').map((el) => el.textContent)).toEqual([
      'SkyService POS',
      'Mobile apps',
    ]);
    expect(screen.getAllByTestId('work-group-count').map((el) => el.textContent)).toEqual(['3', '2']);
    expect(screen.getAllByTestId('case-card')).toHaveLength(3);
    expect(screen.getByTestId('apps-card')).toBeInTheDocument();
    expect(screen.getByTestId('app-title')).toHaveTextContent('FieldQuote');
    expect(screen.getByTestId('app-live-badge')).toHaveTextContent('On App Store & Google Play');
    expect(screen.getByTestId('app-own')).not.toHaveTextContent(/review/i);
    expect(within(screen.getByTestId('app-own')).getByText('Offline-first')).toBeInTheDocument();
    expect(within(screen.getByTestId('app-own')).getByTestId('app-store-link')).toBeInTheDocument();
    expect(within(screen.getByTestId('app-own')).getByTestId('google-play-link')).toBeInTheDocument();
    expect(screen.queryByTestId('google-play-soon')).toBeNull();
    expect(screen.getByTestId('app-own')).toHaveTextContent('iOS & Android');
    expect(screen.getByTestId('app-nda')).toHaveTextContent('NDA');
    // Скляна рамка лише навколо тексту: телефони поруч, без рамки й нахилу за курсором
    const frame = screen.getByTestId('apps-frame'); // рамка тексту
    expect(frame).toHaveAttribute('data-glass');
    expect(frame).toContainElement(screen.getByTestId('app-own'));
    expect(frame).toContainElement(screen.getByTestId('app-nda'));
    expect(frame).not.toContainElement(screen.getByTestId('apps-stage'));
    expect(screen.getByTestId('apps-card')).not.toHaveAttribute('data-glass');
    expect(screen.getByTestId('apps-card')).not.toHaveAttribute('data-tilt');
    expect(frame).not.toHaveAttribute('data-tilt');
    expect(screen.getByTestId('apps-stage')).not.toHaveAttribute('aria-hidden');
    expect(within(screen.getByTestId('apps-stage')).getAllByRole('img')).toHaveLength(3);
    expect(screen.getByTestId('cta-band')).toBeInTheDocument();
    expect(screen.getByTestId('work-title')).toHaveTextContent('Selected work');
  });

  it('About: анкета з 4 рядків, 2 посади, AI-схема, 3 AI-картки, 8 рядків стеку, банер', () => {
    renderAt('/about');
    expect(screen.getAllByTestId('profile-row')).toHaveLength(4);
    expect(screen.getAllByTestId('job')).toHaveLength(2);
    expect(screen.getByTestId('ai-flow')).toBeInTheDocument();
    expect(screen.getAllByTestId('ai-card')).toHaveLength(3);
    expect(screen.getByTestId('ai-tools')).toHaveTextContent('Claude Code');
    expect(screen.getAllByTestId('stack-row')).toHaveLength(8);
    expect(screen.getByTestId('cta-band')).toBeInTheDocument();
    for (const id of ['section-experience', 'section-ai', 'section-stack']) {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    }
    expect(screen.getByTestId('section-ai')).toHaveAttribute('id', 'ai');
    expect(screen.getByTestId('section-stack')).toHaveAttribute('id', 'stack');
    expect(within(screen.getByTestId('about-photo')).getByTestId('photo-placeholder')).toBeInTheDocument();
    expect(within(screen.getByTestId('about-avatar')).getByTestId('photo-placeholder')).toBeInTheDocument();
  });

  it.each([
    {
      lang: 'en',
      titles: ['01Summary', '02Key results', '03Experience', '04AI-Assisted Engineering', '05Stack'],
      results: ['10–20 s →<1 s', '100+', '1,000+', '~1 week'],
      certs: 'Certificates',
      all: 'All courses & certificates',
    },
    {
      lang: 'ua',
      titles: ['01Коротко', '02Ключові результати', '03Досвід', '04Розробка з AI', '05Стек'],
      results: ['10–20 с →<1 с', '100+', '1 000+', '~1 тиждень'],
      certs: 'Сертифікати',
      all: 'Усі курси й сертифікати',
    },
  ] as const)('About: секції 01–05 по порядку, 4 результати, інструменти й сертифікати (мова $lang)', (copy) => {
    act(() => {
      useSettings.setState({ lang: copy.lang });
    });
    renderAt('/about');
    // Секції сторінки в порядку DOM
    const sections = [...screen.getByTestId('page-about').querySelectorAll('section[data-testid]')];
    expect(sections.map((section) => section.getAttribute('data-testid'))).toEqual([
      'section-summary',
      'section-results',
      'section-experience',
      'section-ai',
      'section-stack',
    ]);
    sections.forEach((section, i) => {
      expect(section.querySelector('div[class~="eyebrow"]')).toHaveTextContent(copy.titles[i] ?? '');
    });
    // Картки результатів
    const results = screen.getAllByTestId('result-item');
    expect(results).toHaveLength(4);
    copy.results.forEach((value, i) => {
      // Нерозривні пробіли порівнюються як звичайні
      expect(results[i]?.textContent?.replaceAll('\u00a0', ' ')).toContain(value);
    });
    // Лише четвертий результат (AI) має синій ромбик
    expect(results.map((item) => item.querySelector('[class~="dotAi"]') !== null)).toEqual([false, false, false, true]);

    // Інструменти з групи AI стеку
    const tools = [...screen.getByTestId('ai-tools').querySelectorAll('span[class~="tag"]')];
    expect(tools.map((tool) => tool.textContent)).toEqual([
      'Claude Code (agents, hooks, rules)',
      'Gemini API (Vertex AI)',
      'ChatGPT',
      ...(copy.lang === 'en'
        ? ['AI agents', 'Multi-agent workflows', 'LLM integration (OpenAI, Claude)', 'Prompt engineering', 'MCP', 'Hermes Agent', 'Prompt-injection protection', 'Telegram Bot API']
        : ['AI-агенти', 'Мультиагентні процеси', 'Інтеграція LLM (OpenAI, Claude)', 'Prompt engineering', 'MCP', 'Hermes Agent', 'Захист від prompt injection', 'Telegram Bot API']),
    ]);
    expect(screen.getByTestId('ai-certs')).toHaveTextContent(copy.certs);
    // Посилання на перевірку сертифікатів: новіші першими
    const certs = screen.getAllByTestId('ai-cert-link');
    // Панель показує лише три найновіші сертифікати, решта — на /ai
    expect(certs.map((link) => link.getAttribute('href'))).toEqual(COURSES.slice(0, 3).map((course) => course.certificateUrl));
    for (const [i, link] of certs.entries()) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link.getAttribute('aria-label')).toContain(COURSES[i]?.title);
    }
    expect(screen.getByTestId('ai-courses-link')).toHaveTextContent(copy.all);
    expect(screen.queryByTestId('ai-repo-link')).not.toBeInTheDocument();

    expect(screen.getByTestId('ai-courses-link')).toHaveAttribute('href', '/ai#courses');
    fireEvent.click(screen.getByTestId('ai-courses-link'));
    expect(screen.getByTestId('page-ai')).toBeInTheDocument();
  });

  it.each([
    {
      lang: 'en',
      label: 'Built by me',
      title: 'My own AI agents',
      metric: '7 agents · Gmail → Telegram',
      repo: 'Repository on GitHub',
      product: 'See FieldQuote',
      newTab: 'opens in a new tab',
    },
    {
      lang: 'ua',
      label: 'Моя розробка',
      title: 'Мої власні AI-агенти',
      metric: '7 агентів · Gmail → Telegram',
      repo: 'Репозиторій на GitHub',
      product: 'Дивитись FieldQuote',
      newTab: 'відкриється в новій вкладці',
    },
  ] as const)('плитка агентів веде на /ai, а About тримає 3 картки з посиланнями (мова $lang)', (copy) => {
    act(() => {
      useSettings.setState({ lang: copy.lang });
    });
    renderAt('/');
    expect(screen.getByTestId('home-ai-tile')).toHaveTextContent(copy.label);
    expect(screen.getByTestId('home-ai-tile')).toHaveTextContent(copy.title);
    expect(screen.getByTestId('home-ai-tile').lastElementChild).toHaveTextContent(copy.metric);

    fireEvent.click(screen.getByTestId('home-ai-tile'));
    expect(screen.getByTestId('page-ai')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('nav-link-about'));
    expect(screen.getAllByTestId('ai-card')).toHaveLength(3);
    // Посилання карток: команда агентів, Gmail-агент, FieldQuote
    const links = screen.getAllByTestId('ai-card-link');
    expect(links.map((link) => link.textContent)).toEqual([copy.repo, copy.repo, copy.product]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      'https://github.com/BogdanHnidenko/claude-team-kit',
      'https://github.com/BogdanHnidenko/daily-gmail-agent',
      '/work#work-apps',
    ]);
    for (const link of links.slice(0, 2)) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link).toHaveAttribute('aria-label', `${copy.repo} (${copy.newTab})`);
    }
    expect(links[2]).not.toHaveAttribute('target');

    fireEvent.click(screen.getAllByTestId('ai-card-link')[2] as HTMLElement);
    expect(screen.getByTestId('page-work')).toBeInTheDocument();
  });

  it.each(['en', 'ua'] as const)('на Home і Work немає згадок курсів і сертифікатів (мова %s)', (lang) => {
    act(() => {
      useSettings.setState({ lang });
    });
    for (const path of ['/', '/work']) {
      // Рендер однієї сторінки; після перевірки прибирається, щоб не дублювати елементи
      const { unmount } = renderAt(path);
      // Текст лише вмісту сторінки
      expect(screen.getByTestId('main').textContent).not.toMatch(/course|certificat|курс|сертифікат|academy/i);
      unmount();
    }
  });

  it('Contact: email і 4 картки', () => {
    renderAt('/contact');
    expect(screen.getByTestId('contact-title')).toHaveTextContent('Open to full-time, contract and freelance remote work.');
    expect(screen.getByTestId('contact-email')).toHaveTextContent('bodyaghnidenko@gmail.com');
    for (const id of ['contact-linkedin', 'contact-github', 'contact-telegram', 'cv-contact']) {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    }
  });
});

describe('App — курси', () => {
  it.each([
    {
      lang: 'en',
      title: 'AI — Bohdan Hnidenko',
      heading: 'Courses & certificates',
      issued: ['Issued December 14, 2026', 'Issued December 9, 2026', 'Issued December 8, 2026', 'Issued December 7, 2026'],
      validUntil: 'Valid until June 7, 2027',
      scopeValidUntil: 'Valid until June 14, 2027',
      scopeAria: 'View certificate: Scope AI Solutions (opens in a new tab)',
      scopeSkills: ['AI opportunity assessment', 'Workflow analysis', 'Problem framing', 'Solution planning'],
      certificate: 'View certificate',
      aria: 'View certificate: AI Foundations (opens in a new tab)',
      geminiAria: 'View certificate: Explore Generative AI with the Vertex AI Gemini API Skill Badge (opens in a new tab)',
      geminiSkills: ['Gemini', 'Generative AI', 'Python', 'Vertex AI'],
      skills: ['AI and LLM fundamentals', 'Prompt writing', 'Context setting', 'Output evaluation', 'Responsible AI use'],
      result: 'What I built with it',
      resultLink: 'See the agent team',
    },
    {
      lang: 'ua',
      title: 'AI — Богдан Гніденко',
      heading: 'Курси та сертифікати',
      issued: ['Видано14 грудня 2026 р.', 'Видано9 грудня 2026 р.', 'Видано8 грудня 2026 р.', 'Видано7 грудня 2026 р.'],
      validUntil: 'Діє до7 червня 2027 р.',
      scopeValidUntil: 'Діє до14 червня 2027 р.',
      scopeAria: 'Переглянути сертифікат: Scope AI Solutions (відкриється в новій вкладці)',
      scopeSkills: ['Оцінка можливостей ШІ', 'Аналіз робочих процесів', 'Формулювання проблеми', 'Планування рішення'],
      certificate: 'Переглянути сертифікат',
      aria: 'Переглянути сертифікат: AI Foundations (відкриється в новій вкладці)',
      geminiAria: 'Переглянути сертифікат: Explore Generative AI with the Vertex AI Gemini API Skill Badge (відкриється в новій вкладці)',
      geminiSkills: ['Gemini', 'Генеративний ШІ', 'Python', 'Vertex AI'],
      skills: ['Основи AI та LLM', 'Написання промптів', 'Задання контексту', 'Оцінка відповідей', 'Відповідальне використання AI'],
      result: 'Що я зробив завдяки курсу',
      resultLink: 'Переглянути команду агентів',
    },
  ] as const)('сторінка показує всі чотири курси, новіший першим (мова $lang)', (copy) => {
    act(() => {
      useSettings.setState({ lang: copy.lang });
    });
    renderAt('/ai');
    expect(document.title).toBe(copy.title);
    expect(within(screen.getByTestId('section-courses')).getAllByRole('heading', { level: 2 })[0]).toHaveTextContent(copy.heading);
    // Картки курсів у порядку DOM
    const cards = within(screen.getByTestId('section-courses')).getAllByRole('article');
    expect(cards.map((card) => card.getAttribute('data-testid'))).toEqual([
      'course-openai-scope-ai-solutions',
      'course-vertex-ai-gemini-api',
      'course-claude-code-in-action',
      'course-openai-ai-foundations',
    ]);
    // Картки всіх курсів
    const [scope, gemini, claude, openai] = cards as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    expect(within(scope).getByRole('heading', { level: 3 })).toHaveTextContent('Scope AI Solutions');
    expect(scope).toHaveTextContent('OpenAI Academy');
    expect(within(gemini).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Explore Generative AI with the Vertex AI Gemini API Skill Badge',
    );
    expect(gemini).toHaveTextContent('Google Cloud');
    expect(within(claude).getByRole('heading', { level: 3 })).toHaveTextContent('Claude Code in action');
    expect(claude).toHaveTextContent('Claude Academy · Anthropic');
    expect(openai).toHaveTextContent('OpenAI Academy');
    // Між підписом і значенням дати відступ задає CSS (gap), тому порівнюємо без пробілів
    const compact = (element: HTMLElement) => (element.querySelector('dl')?.textContent ?? '').replace(/\s/g, '');
    // Gemini-бейдж не спливає: лише дата видачі, без «дійсний до»
    expect(compact(gemini)).toBe(copy.issued[1].replace(/\s/g, ''));
    expect(compact(claude)).toBe(copy.issued[2].replace(/\s/g, ''));
    expect(compact(openai)).toBe((copy.issued[3] + copy.validUntil).replace(/\s/g, ''));
    expect(compact(scope)).toBe((copy.issued[0] + copy.scopeValidUntil).replace(/\s/g, ''));

    for (const [id, href] of [
      ['openai-scope-ai-solutions', 'https://oaiacademy.credential.net/502514d4-4bc2-4b3a-9ddb-5f5102dc904a#acc.BG1LouJi'],
      ['vertex-ai-gemini-api', 'https://www.credly.com/badges/a96e5f27-2872-46ec-bbd8-f97a9ddcf6ce/public_url'],
      ['claude-code-in-action', 'https://academy.claude.com/verify/bbaa5bd422356f9752d446b5a9f035d7'],
      ['openai-ai-foundations', 'https://oaiacademy.credential.net/aff5342e-0a6e-4852-b60b-defff527917d#acc.GNIsnZQF'],
    ]) {
      // Кнопка сертифіката курсу
      const certificate = screen.getByTestId(`course-${id}-certificate`);
      expect(certificate).toHaveTextContent(copy.certificate);
      expect(certificate).toHaveAttribute('href', href);
      expect(certificate).toHaveAttribute('target', '_blank');
      expect(certificate).toHaveAttribute('rel', 'noopener noreferrer');
    }
    expect(screen.getByTestId('course-openai-ai-foundations-certificate')).toHaveAttribute('aria-label', copy.aria);
    expect(screen.getByTestId('course-vertex-ai-gemini-api-certificate')).toHaveAttribute('aria-label', copy.geminiAria);
    expect(screen.getByTestId('course-openai-scope-ai-solutions-certificate')).toHaveAttribute('aria-label', copy.scopeAria);
    for (const skill of copy.scopeSkills) expect(within(scope).getByText(skill)).toBeInTheDocument();
    expect(screen.queryByTestId('course-openai-scope-ai-solutions-result')).not.toBeInTheDocument();
    for (const skill of copy.geminiSkills) expect(within(gemini).getByText(skill)).toBeInTheDocument();
    expect(screen.queryByTestId('course-vertex-ai-gemini-api-result')).not.toBeInTheDocument();
    for (const skill of copy.skills) expect(within(openai).getByText(skill)).toBeInTheDocument();
    expect(screen.queryByTestId('course-openai-ai-foundations-result')).not.toBeInTheDocument();
    expect(screen.getByTestId('course-claude-code-in-action-result')).toHaveTextContent(copy.result);
    expect(screen.getByTestId('course-claude-code-in-action-result-link')).toHaveTextContent(copy.resultLink);
  });

  it('посилання результату веде на /ai#agents і прокручує до агентів на тій самій сторінці; «Назад» повертає', () => {
    // Відстань секції агентів від верху вікна, px
    const AGENTS_TOP = 640;
    // jsdom не рахує розкладку, тому задаємо позицію лише секції #agents
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return { top: this.id === 'agents' ? AGENTS_TOP : 0 } as DOMRect;
    });
    renderAt('/ai');
    // Посилання з блоку результату
    const link = screen.getByTestId('course-claude-code-in-action-result-link');
    expect(link).toHaveAttribute('href', '/ai#agents');
    expect(link).not.toHaveAttribute('target');

    fireEvent.click(link);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: AGENTS_TOP, left: 0, behavior: 'instant' });

    fireEvent.click(screen.getByTestId('probe-back'));
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
  });

  it('/courses перенаправляє на секцію курсів /ai з прокруткою, «Назад» не повертає на /courses', () => {
    // Відстань секції курсів від верху вікна, px
    const COURSES_TOP = 900;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return { top: this.id === 'courses' ? COURSES_TOP : 0 } as DOMRect;
    });
    renderAt('/courses');
    expect(screen.getByTestId('page-ai')).toBeInTheDocument();
    expect(screen.getByTestId('probe-path')).toHaveTextContent(/^\/ai$/);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: COURSES_TOP, left: 0, behavior: 'instant' });
    expect(screen.getByTestId('nav-link-ai')).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByTestId('probe-back'));
    expect(screen.getByTestId('probe-path')).toHaveTextContent(/^\/ai$/);
  });
});

describe('App — сторінка AI', () => {
  it.each(['en', 'ua'] as const)('агенти: репозиторії, посилання FieldQuote, історія й порівняння (мова %s)', (lang) => {
    act(() => {
      useSettings.setState({ lang });
    });
    renderAt('/ai');
    // Усі посилання на репозиторії й застосунок відкриваються в новій вкладці
    const external = [
      screen.getByTestId('agent-team-repo-link'),
      screen.getByTestId('agent-gmail-repo-link'),
      ...screen.getAllByTestId('agent-team-app-link'),
    ];
    expect(external.map((link) => link.getAttribute('href'))).toEqual([
      'https://github.com/BogdanHnidenko/claude-team-kit',
      'https://github.com/BogdanHnidenko/daily-gmail-agent',
      'https://apps.apple.com/us/app/fieldquote-invoices-quotes/id6822302139',
      'https://play.google.com/store/apps/details?id=com.modernapps.devstudio.fieldquote',
      'https://fieldquote.org/',
    ]);
    for (const link of external) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    // Однакові кнопки репозиторію розрізняються мітками
    expect(external[0]?.getAttribute('aria-label')).not.toBe(external[1]?.getAttribute('aria-label'));
    expect(external[2]).toHaveAttribute('aria-label', expect.stringContaining('FieldQuote: App Store'));

    expect(screen.getByTestId('agent-team')).toContainElement(screen.getByTestId('ai-flow'));
    expect(within(screen.getByTestId('agent-gmail-story')).getAllByRole('listitem')).toHaveLength(3);
    for (const fact of ['Sonnet 5.5', 'Haiku', 'Hermes Agent', 'Python', 'gpt-6-luna']) {
      expect(screen.getByTestId('agent-gmail-story')).toHaveTextContent(fact);
    }
    for (const value of ['250K–300K', '7K–10K', '$0.50', '$0.0007']) {
      expect(within(screen.getByTestId('agent-gmail-compare')).getByText(value)).toBeInTheDocument();
    }
    expect(screen.getByTestId('agent-gmail-compare-note')).toHaveTextContent('$0.0007');
    expect(screen.getByTestId('agent-gmail-compare-note')).not.toHaveTextContent('{cost}');
    // Ширини смуг у порядку DOM, %: діапазон і суцільна частина кожного рядка
    const widths = [...screen.getByTestId('agent-gmail-compare').querySelectorAll<HTMLElement>('dd span')].map((bar) =>
      parseFloat(bar.style.width),
    );
    // Очікувані частки від найбільшого значення кожного графіка
    const expected = [100, 83.33, 3.33, 2.33, 100, 0.14];
    expect(widths).toHaveLength(expected.length);
    expected.forEach((value, i) => expect(widths[i]).toBeCloseTo(value, 2));
    expect(within(screen.getByTestId('agent-gmail-safety')).getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByTestId('cta-band')).toBeInTheDocument();
  });

  it('кнопки в шапці прокручують до секцій, повторний клік прокручує знову', () => {
    // Відстань секції курсів від верху вікна, px
    const COURSES_TOP = 900;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return { top: this.id === 'courses' ? COURSES_TOP : 0 } as DOMRect;
    });
    renderAt('/ai');
    // Кнопка переходу до курсів
    const jump = screen.getByTestId('ai-jump-courses');
    expect(jump).toHaveAttribute('href', '/ai#courses');
    expect(screen.getByTestId('ai-jump-agents')).toHaveAttribute('href', '/ai#agents');
    fireEvent.click(jump);
    fireEvent.click(jump);
    expect(vi.mocked(window.scrollTo).mock.calls).toEqual([
      [{ top: COURSES_TOP, left: 0, behavior: 'instant' }],
      [{ top: COURSES_TOP, left: 0, behavior: 'instant' }],
    ]);
  });

  it('з /ai можна перейти до FieldQuote на Work і назад до агентів', () => {
    renderAt('/ai');
    // Кнопка «дізнатись більше»
    const more = screen.getByTestId('agent-team-fieldquote-link');
    expect(more).toHaveAttribute('href', '/work#work-apps');
    fireEvent.click(more);
    // Посилання назад із картки FieldQuote
    const back = screen.getByTestId('work-fieldquote-agents-link');
    expect(back).toHaveAttribute('href', '/ai#agents');
    fireEvent.click(back);
    expect(screen.getByTestId('page-ai')).toBeInTheDocument();
  });
});

describe('App — посилання', () => {
  it.each(['en', 'ua'] as const)(
    'усі кнопки CV ведуть на /cv.pdf і зберігають файл під назвою автора (мова %s)',
    (lang) => {
      // Очікувана назва файлу при завантаженні — однакова для EN і UA
      const fileName = 'Bohdan_Hnidenko_AI_Automation_Developer_CV.pdf';
      act(() => {
        useSettings.setState({ lang });
      });
      renderAt('/');
      // Кнопки CV у хедері й на Home
      const cvHome = [screen.getByTestId('cv-header'), screen.getByTestId('cv-hero')];
      for (const link of cvHome) {
        expect(link).toHaveAttribute('href', '/cv.pdf');
        expect(link).toHaveAttribute('download', fileName);
      }
      fireEvent.click(screen.getByTestId('nav-link-about'));
      expect(screen.getByTestId('band-primary')).toHaveAttribute('href', '/cv.pdf');
      expect(screen.getByTestId('band-primary')).toHaveAttribute('download', fileName);
      expect(screen.getByTestId('band-primary')).toHaveTextContent(lang === 'en' ? 'Download CV' : 'Завантажити CV');
      fireEvent.click(screen.getByTestId('nav-link-contact'));
      expect(screen.getByTestId('cv-contact')).toHaveAttribute('href', '/cv.pdf');
      expect(screen.getByTestId('cv-contact')).toHaveAttribute('download', fileName);
    },
  );

  it.each([
    { lang: 'en', fullName: 'Download CV' },
    { lang: 'ua', fullName: 'Завантажити CV' },
  ] as const)(
    'компактні кнопки CV у хедері й на Home показують лише іконку та «CV», а повну назву мають в aria-label і title (мова $lang)',
    ({ lang, fullName }) => {
      act(() => {
        useSettings.setState({ lang });
      });
      renderAt('/');
      for (const id of ['cv-header', 'cv-hero']) {
        // Одна з двох компактних кнопок CV
        const link = screen.getByTestId(id);
        expect(link.textContent).toBe('CV');
        expect(link.querySelector('svg[aria-hidden="true"]')).toBeInTheDocument();
        expect(link).toHaveAttribute('aria-label', fullName);
        expect(link).toHaveAttribute('title', fullName);
      }
    },
  );

  it('email-кнопки ведуть на mailto у тій самій вкладці', () => {
    renderAt('/');
    expect(screen.getByTestId('home-email')).toHaveAttribute('href', 'mailto:bodyaghnidenko@gmail.com');
    fireEvent.click(screen.getByTestId('nav-link-work'));
    expect(screen.getByTestId('band-primary')).toHaveAttribute('href', 'mailto:bodyaghnidenko@gmail.com');
    expect(screen.getByTestId('band-primary')).not.toHaveAttribute('download');
    fireEvent.click(screen.getByTestId('nav-link-contact'));
    expect(screen.getByTestId('contact-email')).toHaveAttribute('href', 'mailto:bodyaghnidenko@gmail.com');
    expect(screen.getByTestId('contact-email')).not.toHaveAttribute('target');
  });

  it.each(PAGES)('на $path зовнішні посилання відкриваються в новій вкладці, порожніх і #top немає', ({ path }) => {
    renderAt(path);
    for (const link of Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="https://"]'))) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
    }
    for (const link of Array.from(document.querySelectorAll<HTMLAnchorElement>('a'))) {
      expect(link.getAttribute('href') ?? '').not.toBe('');
      expect(link.getAttribute('href')).not.toBe('#top');
    }
  });

  it('контакти на Home і Contact ведуть на правильні профілі', () => {
    renderAt('/');
    expect(screen.getByTestId('home-link-linkedin')).toHaveAttribute('href', 'https://www.linkedin.com/in/bohdan-hnidenko-dev');
    expect(screen.getByTestId('home-link-github')).toHaveAttribute('href', 'https://github.com/BogdanHnidenko');
    expect(screen.getByTestId('home-link-telegram')).toHaveAttribute('href', 'https://t.me/Bohdan_Hnidenko');
    fireEvent.click(screen.getByTestId('home-link-contacts'));
    expect(screen.getByTestId('contact-linkedin')).toHaveAttribute('href', 'https://www.linkedin.com/in/bohdan-hnidenko-dev');
    expect(screen.getByTestId('contact-github')).toHaveAttribute('href', 'https://github.com/BogdanHnidenko');
    expect(screen.getByTestId('contact-telegram')).toHaveAttribute('href', 'https://t.me/Bohdan_Hnidenko');
  });

  it('кейси без реальних адрес не показують жодного посилання', () => {
    renderAt('/work');
    expect(screen.queryByTestId('case-link')).not.toBeInTheDocument();
  });
});

describe('App — мова', () => {
  it('UA перекладає тексти, напис кнопки мови, html lang і title поточної сторінки; EN повертає назад', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderAt('/about');
    expect(document.title).toBe('About — Bohdan Hnidenko');
    // Кнопка мови в хедері
    const toggle = screen.getByTestId('lang-toggle');
    expect(toggle).toHaveTextContent(/^EN$/);
    expect(toggle).toHaveAccessibleName('EN, switch to Ukrainian');
    expect(toggle).toHaveAttribute('title', 'EN, switch to Ukrainian');
    expect(toggle).not.toHaveAttribute('aria-pressed');

    await user.click(toggle);

    expect(toggle).toHaveTextContent(/^UA$/);
    expect(toggle).toHaveAccessibleName('UA, перемкнути на англійську');
    expect(toggle).toHaveAttribute('title', 'UA, перемкнути на англійську');
    expect(screen.getByTestId('about-title')).toHaveTextContent('Про мене');
    expect(screen.getByTestId('nav-link-work')).toHaveTextContent('Роботи');
    expect(screen.getByTestId('mnav-link-contact')).toHaveTextContent('Контакти');
    expect(screen.getByTestId('nav-link-home')).toHaveTextContent('Головна');
    expect(screen.getByTestId('theme-toggle')).toHaveAttribute('aria-label', 'Змінити тему');
    expect(screen.getByTestId('band-primary')).toHaveTextContent('Завантажити CV');
    expect(document.documentElement).toHaveAttribute('lang', 'uk');
    expect(document.title).toBe('Про мене — Богдан Гніденко');

    // Мова зберігається при переході на іншу сторінку
    await user.click(screen.getByTestId('nav-link-work'));
    expect(screen.getByTestId('work-title')).toHaveTextContent('Вибрані роботи');
    expect(document.title).toBe('Роботи — Богдан Гніденко');

    await user.click(toggle);
    expect(screen.getByTestId('work-title')).toHaveTextContent('Selected work');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.title).toBe('Work — Bohdan Hnidenko');
  });

  it.each([
    {
      path: '/',
      en: 'Bohdan Hnidenko — AI Automation / AI Agent Developer · Python · Node.js · TypeScript',
      ua: 'Богдан Гніденко — AI Automation / AI Agent розробник · Python · Node.js · TypeScript',
    },
    { path: '/contact', en: 'Contact — Bohdan Hnidenko', ua: 'Контакти — Богдан Гніденко' },
  ])('title на $path відповідає сторінці й мові', ({ path, en, ua }) => {
    renderAt(path);
    expect(document.title).toBe(en);
    act(() => {
      useSettings.setState({ lang: 'ua' });
    });
    expect(document.title).toBe(ua);
  });
});

describe('index.html', () => {
  it('title, meta description і UA title першого рендеру мають нове позиціонування', () => {
    // Вихідний HTML сторінки: jsdom не виконує його, тому читаємо як текст
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain(`<title>${dictionaries.en.titles.home}</title>`);
    expect(html).toContain(`document.title = '${dictionaries.ua.titles.home}'`);
    expect(html).toContain('content="Bohdan Hnidenko — AI Automation / AI Agent Developer · Python · Node.js · TypeScript.');
  });
});

describe('App — тема', () => {
  it('перемикає data-theme на корені й <html> та іконку; тема зберігається при переході', async () => {
    // Імітація користувача
    const user = userEvent.setup();
    renderAt('/');
    expect(screen.getByTestId('app-root')).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.getByTestId('theme-icon-sun')).toBeInTheDocument();
    expect(screen.queryByTestId('theme-icon-moon')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('theme-toggle'));

    expect(screen.getByTestId('app-root')).toHaveAttribute('data-theme', 'light');
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(screen.getByTestId('theme-icon-moon')).toBeInTheDocument();
    expect(screen.queryByTestId('theme-icon-sun')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('nav-link-contact'));
    expect(screen.getByTestId('app-root')).toHaveAttribute('data-theme', 'light');
  });

  it('кнопки мови й теми — справжні <button>', () => {
    renderAt('/');
    for (const id of ['lang-toggle', 'theme-toggle']) {
      expect(screen.getByTestId(id).tagName).toBe('BUTTON');
      expect(screen.getByTestId(id)).toHaveAttribute('type', 'button');
    }
  });
});
