import { useLayoutEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer/Footer';
import { Guide } from './components/Guide/Guide';
import { Header } from './components/Header/Header';
import { PATHS } from './data/routes';
import { FxLayer } from './fx/FxLayer';
import { clearAssemblyBoot } from './fx/assemblySession';
import { useFxDocument } from './fx/useFxDocument';
import { useFxInteractions } from './fx/useFxInteractions';
import { useFxPhase } from './fx/useFxPhase';
import { useAssemblyHomeOn } from './fx/useAssemblyHome';
import { useDocumentSettings } from './hooks/useDocumentSettings';
import { usePageTransition } from './hooks/usePageTransition';
import { useT } from './i18n';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { CoursesPage } from './pages/CoursesPage';
import { HomePage } from './pages/HomePage';
import { WorkPage } from './pages/WorkPage';
import { useSettings } from './store/settings';
import s from './App.module.scss';
import './styles/effects.scss';
import './styles/wowGuide.scss';

/**
 * Корінь портфоліо: задає тему (`data-theme`), режим ефектів (`data-effects`) і контейнер для адаптиву, рендерить skip-link, хедер,
 * поточну сторінку за адресою (/, /work, /about, /courses, /contact; невідомі шляхи → /) і футер.
 * Роутер (BrowserRouter) підключається в main.tsx, щоб тести могли рендерити App у MemoryRouter.
 */
export function App() {
  // Активна тема; від неї залежать CSS-токени кольорів
  const theme = useSettings((state) => state.theme);
  // Тексти активної мови
  const t = useT();
  // <main>, на який переходить фокус після зміни сторінки
  const mainRef = useRef<HTMLElement>(null);
  // Корінь сторінки: стає inert, поки відкрита панель гіда
  const rootRef = useRef<HTMLDivElement>(null);
  // Поточний шлях: нові блоки сторінки треба підхопити для fx-появи
  const { pathname } = useLocation();
  // Фаза ефектів: увімкнені, згасають чи вимкнені
  const phase = useFxPhase();
  // Головна в режимі «збирають агенти»: темна, зі своїм футером
  const assemblyOn = useAssemblyHomeOn();
  // Чи зараз показана саме така головна
  const darkHome = assemblyOn && pathname === PATHS.home;
  // Збірка головної не гратиме (інша сторінка, bento-режим): знімаємо чорний стартовий екран з index.html
  useLayoutEffect(() => {
    if (!darkHome) clearAssemblyBoot();
  }, [darkHome]);
  useDocumentSettings();
  usePageTransition(mainRef);
  useFxDocument(phase);
  useFxInteractions(phase, pathname);

  return (
    <div
      ref={rootRef}
      className={s.root}
      data-theme={theme}
      data-effects={phase === 'off' ? 'off' : 'on'}
      data-fx-leaving={phase === 'leaving' ? '' : undefined}
      data-home-dark={darkHome ? '' : undefined}
      data-testid="app-root"
    >
      <a className={s.skip} href="#main" data-testid="skip-link">
        {t.skip}
      </a>
      {phase !== 'off' && <FxLayer phase={phase} />}
      <Header />
      <main id="main" ref={mainRef} tabIndex={-1} className={s.main} data-testid="main">
        <Routes>
          <Route path={PATHS.home} element={<HomePage />} />
          <Route path={PATHS.work} element={<WorkPage />} />
          <Route path={PATHS.about} element={<AboutPage />} />
          <Route path={PATHS.courses} element={<CoursesPage />} />
          <Route path={PATHS.contact} element={<ContactPage />} />
          <Route path="*" element={<Navigate to={PATHS.home} replace />} />
        </Routes>
      </main>
      {!darkHome && <Footer />}
      <Guide rootRef={rootRef} mainRef={mainRef} />
    </div>
  );
}
