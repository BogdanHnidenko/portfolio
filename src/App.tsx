import { useRef } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { BuildLayer } from './agentBuild/BuildLayer';
import { Aurora } from './components/Aurora/Aurora';
import { Footer } from './components/Footer/Footer';
import { Header } from './components/Header/Header';
import { AI_ANCHORS, LEGACY_COURSES_PATH, PATHS, withAnchor } from './data/routes';
import { useDocumentSettings } from './hooks/useDocumentSettings';
import { usePageTransition } from './hooks/usePageTransition';
import { useRimLight } from './hooks/useRimLight';
import { useViewTransition } from './hooks/useViewTransition';
import { useT } from './i18n';
import { AboutPage } from './pages/AboutPage';
import { AiPage } from './pages/AiPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { WorkPage } from './pages/WorkPage';
import { useSettings } from './store/settings';
import s from './App.module.scss';

/**
 * Корінь портфоліо: задає тему (`data-theme`) і контейнер для адаптиву, рендерить skip-link, хедер,
 * поточну сторінку за адресою (/, /work, /about, /ai, /contact; /courses → /ai#courses; невідомі шляхи → /) і футер.
 * Роутер (BrowserRouter) підключається в main.tsx, щоб тести могли рендерити App у MemoryRouter.
 */
export function App() {
  // Активна тема; від неї залежать CSS-токени кольорів
  const theme = useSettings((state) => state.theme);
  // Тексти активної мови
  const t = useT();
  // <main>, на який переходить фокус після зміни сторінки
  const mainRef = useRef<HTMLElement>(null);
  // Корінь застосунку: на ньому слухаємо курсор (відблиск скла, паралакс, нахил)
  const rootRef = useRef<HTMLDivElement>(null);
  useRimLight(rootRef);
  useDocumentSettings();
  // Адреса сторінки на екрані: під час 3D / паралакс-переходу вона відстає від адреси роутера
  const shown = useViewTransition(mainRef);
  usePageTransition(mainRef, shown);

  return (
    <div ref={rootRef} className={s.root} data-theme={theme} data-testid="app-root">
      <Aurora />
      <a className={s.skip} href="#main" data-testid="skip-link">
        {t.skip}
      </a>
      <Header />
      <main id="main" ref={mainRef} tabIndex={-1} className={s.main} data-testid="main" data-vt-layer="page">
        <Routes location={shown.location}>
          <Route path={PATHS.home} element={<HomePage />} />
          <Route path={PATHS.work} element={<WorkPage />} />
          <Route path={PATHS.about} element={<AboutPage />} />
          <Route path={PATHS.ai} element={<AiPage />} />
          <Route path={LEGACY_COURSES_PATH} element={<Navigate to={withAnchor(PATHS.ai, AI_ANCHORS.courses)} replace />} />
          <Route path={PATHS.contact} element={<ContactPage />} />
          <Route path="*" element={<Navigate to={PATHS.home} replace />} />
        </Routes>
      </main>
      <Footer />
      <BuildLayer rootRef={rootRef} pathname={shown.location.pathname} />
    </div>
  );
}
