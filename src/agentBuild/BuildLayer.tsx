import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { dictionaries } from '../i18n';
import { useSettings } from '../store/settings';
import { pageIdOf } from '../utils/pageTransitionKind';
import { trackActivity } from './memory';
import { startBuildSession, type BuildSession } from './session';

/** Пропси збірки. */
export interface BuildLayerProps {
  /** Корінь застосунку, в який додається шар */
  rootRef: RefObject<HTMLDivElement | null>;
  /** Шлях сторінки, яка зараз на екрані */
  pathname: string;
}

/**
 * «Агенти збирають сторінку»: запускає збірку щойно відкритої сторінки. Сам нічого не рендерить —
 * шар живе в DOM лише під час збірки.
 * @param props - корінь і шлях сторінки
 * @returns null
 */
export function BuildLayer({ rootRef, pathname }: BuildLayerProps) {
  // Сторінка на екрані; null для адрес, що одразу перенаправляються
  const page = pageIdOf(pathname);
  // Активна мова: її зміна пропускає збірку
  const lang = useSettings((state) => state.lang);
  // Поточна збірка
  const session = useRef<BuildSession | null>(null);
  // Мова, якою почали
  const startLang = useRef(lang);

  useEffect(() => trackActivity(), []);

  // Layout-ефект: вміст ховається ще до першого кадру нової сторінки (і до її знімка в переході)
  useLayoutEffect(() => {
    if (!page) return;
    startLang.current = useSettings.getState().lang;
    session.current = startBuildSession({
      page,
      getRoot: () => rootRef.current,
      getText: () => dictionaries[useSettings.getState().lang].build,
    });
    return () => session.current?.dispose();
  }, [page, rootRef]);

  useLayoutEffect(() => {
    if (lang !== startLang.current) session.current?.skip();
  }, [lang]);

  return null;
}
