import { useRef } from 'react';
import { ABOUT_ANCHORS, PATHS, withAnchor } from '../../data/routes';
import { FxSplit } from '../../fx/FxSplit';
import { spherePoint, sphereTags } from '../../fx/math';
import { matchesMedia, REDUCED_MOTION_QUERY } from '../../fx/media';
import { useFrameLoop } from '../../fx/useFrameLoop';
import { useT } from '../../i18n';
import ui from '../../styles/ui.module.scss';
import { cx } from '../../utils/cx';
import { ArrowUpRightIcon } from '../icons/Icons';
import { RouteLink } from '../RouteLink/RouteLink';
import s from './CinematicHome.module.scss';
import { SceneEyebrow } from './SceneEyebrow';

/** Радіус сфери на десктопі й на вузьких екранах, px. */
const RADIUS = 250;
const RADIUS_NARROW = 120; // до 900 px
/** Швидкість автообертання, градусів за секунду (оберт за 30 с). */
const SPIN_SPEED = 12;
/** Прискорення під курсором. */
const HOVER_BOOST = 3;
/** Поворот на піксель прокрутки, градуси. */
const SCROLL_SPIN = 0.1;
/** Найбільший нахил за курсором: по горизонтальній і вертикальній осях. */
const TILT_X = 20;
const TILT_Y = 30; // градуси
/** Частка відстані до цільового нахилу за кадр. */
const LERP = 0.06;
/** Кути нерухомої сфери (до першого кадру). */
const REST = { tilt: -14, turn: 24 };

/**
 * Радіус сфери за шириною вікна.
 * @returns радіус, px
 */
function sphereRadius(): number {
  return window.innerWidth > 900 ? RADIUS : RADIUS_NARROW;
}

/**
 * Стиль мітки за її точкою на сфері: ближчі — непрозорі й більші.
 * @param index - номер мітки
 * @param count - кількість міток
 * @param tilt - нахил, градуси
 * @param turn - поворот, градуси
 * @returns inline-стиль
 */
function tagStyle(index: number, count: number, tilt: number, turn: number) {
  // Точка після повороту
  const point = spherePoint(index, count, sphereRadius(), tilt, turn);
  return {
    transform: `translate(-50%, -50%) translate(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px) scale(${(0.8 + 0.2 * point.near).toFixed(3)})`,
    opacity: Number((0.28 + 0.72 * point.near).toFixed(3)),
    zIndex: Math.round(point.near * 100),
  };
}

/**
 * Сцена 5 «Стек»: заголовок і сфера технологій, що обертається й тягнеться за курсором.
 * Уся сцена — одне посилання на стек на /about.
 * @returns сцена стеку
 */
export function StackScene() {
  // Тексти активної мови
  const t = useT();
  // Контейнер сфери
  const globeRef = useRef<HTMLSpanElement>(null);
  // Накопичений кут, ціль і поточний нахил за курсором, чи курсор над посиланням
  const motion = useRef({ spin: REST.turn, x: 0, y: 0, tiltX: 0, tiltY: 0, hover: false });
  // Мітки: справжні й декоративні
  const tags = sphereTags(t.stackKey, t.stack.flatMap((group) => group.items));

  useFrameLoop(globeRef, (dt) => {
    // Стан руху
    const state = motion.current;
    if (!matchesMedia(REDUCED_MOTION_QUERY)) state.spin += SPIN_SPEED * dt * (state.hover ? HOVER_BOOST : 1);
    state.tiltX += (state.x - state.tiltX) * LERP;
    state.tiltY += (state.y - state.tiltY) * LERP;
    // Поворот разом із прокруткою
    const turn = state.spin + window.scrollY * SCROLL_SPIN + state.tiltY;
    // Мітки в порядку розкладання
    const nodes = globeRef.current?.querySelectorAll<HTMLElement>('[data-tag]') ?? [];
    nodes.forEach((node, i) => Object.assign(node.style, tagStyle(i, nodes.length, REST.tilt + state.tiltX, turn)));
  });

  return (
    <section
      className={s.stackScene}
      data-scene="5"
      data-testid="fx-scene"
      onPointerMove={(event) => {
        // Положення курсора відносно вікна, -1..1
        motion.current.x = -((event.clientY / window.innerHeight) * 2 - 1) * TILT_X;
        motion.current.y = ((event.clientX / window.innerWidth) * 2 - 1) * TILT_Y;
      }}
    >
      <RouteLink
        className={s.stackLink}
        to={withAnchor(PATHS.about, ABOUT_ANCHORS.stack)}
        onPointerEnter={() => (motion.current.hover = true)}
        onPointerLeave={() => (motion.current.hover = false)}
        data-testid="home-stack-tile"
      >
        <span className={cx(s.stackText, ui.reveal)}>
          <SceneEyebrow index="05" title={t.stackTitle} />
          <span className={s.stackRow}>
            <h2 className={s.display} aria-label={t.stackTitle}>
              <FxSplit text={t.stackTitle} by="word" />
              <em aria-hidden="true">.</em>
            </h2>
            <span className={s.arrInline} aria-hidden="true" data-fx-magnet-el="">
              <ArrowUpRightIcon />
            </span>
          </span>
        </span>
        <span ref={globeRef} className={s.globe} data-testid="fx-sphere">
          <span className={s.core} aria-hidden="true" />
          {tags.map((tag, i) => (
            <span
              key={tag.text}
              className={cx(s.orbit, tag.real && ui.tag, tag.real && s.orbitReal, /^(Claude Code|Gemini API)$/.test(tag.text) && s.orbitAi)}
              style={tagStyle(i, tags.length, REST.tilt, REST.turn)}
              aria-hidden={tag.real ? undefined : true}
              data-tag=""
            >
              {tag.text}
            </span>
          ))}
        </span>
      </RouteLink>
    </section>
  );
}
