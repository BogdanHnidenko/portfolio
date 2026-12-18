import { useCallback, useRef, type RefObject } from 'react';
import { LOGO_ORBIT_RADIUS, orbitKeyframes } from '../../fx/motion/glass';
import { springCurve } from '../../fx/motion/spring';

/** Тривалість оберту крапки, мс. */
const ORBIT_MS = 700;

/** Кількість відрізків кола. */
const ORBIT_STEPS = 40;

/** Криві руху оберту й пружного повернення. */
const ORBIT_EASE = 'cubic-bezier(.45,.05,.4,1)';

/** Пружина повернення крапки на місце. */
const RETURN_SPRING = springCurve(260, 15);

/**
 * Орбіта крапки логотипа (§6): при наведенні крапка відділяється, описує коло через початкову точку зі світловим шлейфом
 * і пружно повертається. Працює лише з Web Animations і лише поки `enabled`.
 * @param dotRef - обгортка крапки (`d` — сама крапка, `tr` — елементи шлейфу)
 * @param enabled - чи ввімкнені ефекти
 * @returns обробник `pointerenter` для логотипа
 */
export function useLogoOrbit(dotRef: RefObject<HTMLElement | null>, enabled: boolean): () => void {
  // Чи крапка вже в польоті: повторне наведення не запускає другий оберт
  const busy = useRef(false);

  return useCallback(() => {
    const wrap = dotRef.current; // обгортка крапки й шлейфу
    const head = wrap?.querySelector<HTMLElement>('[data-orbit="d"]'); // сама крапка
    if (!enabled || busy.current || !wrap || !head || typeof head.animate !== 'function') return;
    busy.current = true;
    const frames = orbitKeyframes(LOGO_ORBIT_RADIUS, ORBIT_STEPS); // шлях по колу
    const out = head.animate(frames, { duration: ORBIT_MS, easing: ORBIT_EASE, fill: 'both' }); // політ крапки
    wrap.querySelectorAll<HTMLElement>('[data-orbit="tr"]').forEach((trail, i) => {
      // Кожна наступна частинка шлейфу відстає на 26 мс і трохи тьмяніша
      const peak = 0.6 - i * 0.09;
      trail.animate(
        frames.map((k) => ({ ...k, opacity: Math.sin(Math.PI * k.offset) * peak })),
        { duration: ORBIT_MS, delay: 26 * (i + 1), easing: ORBIT_EASE, fill: 'both' },
      );
    });
    out.onfinish = () => {
      head.animate([{ transform: 'translate(0,-3px) scale(1.7)' }, { transform: 'translate(0,0) scale(1)' }], { duration: RETURN_SPRING.ms, easing: RETURN_SPRING.css, fill: 'both' });
      busy.current = false;
    };
    out.oncancel = () => {
      busy.current = false;
    };
  }, [dotRef, enabled]);
}
