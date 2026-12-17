/** Обмежує рух очей, навіть коли вказівник вийшов за межі сцени.
 * @param value Нормалізоване зміщення.
 * @returns Значення в межах від −1 до 1.
 */
export function limit(value: number) {
  return Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
}

/** Плавний початок і завершення окремого руху.
 * @param t Частка тривалості руху.
 * @returns Вага пози від 0 до 1.
 */
export function ease(t: number) {
  const u = Math.max(0, limit(t)); // час у межах переходу
  return u * u * (3 - 2 * u);
}

/** Верхня повіка закривається швидше, ніж відкривається.
 * @param ms Час від початку кліпання в мілісекундах.
 * @returns Частка закриття ока.
 */
export function blink(ms: number) {
  return ease(ms / 65) - ease((ms - 100) / 115);
}

/** Затримує голову відносно погляду незалежно від частоти кадрів.
 * @param current Поточна координата.
 * @param target Бажана координата.
 * @param dt Тривалість кроку в мілісекундах.
 * @param lag Час реакції в мілісекундах.
 * @returns Оновлена координата.
 */
export function follow(current: number, target: number, dt: number, lag: number) {
  return target + (current - target) * Math.exp(-dt / lag);
}

/** Дихання і легке похитування голови не залежать від вибраного жесту.
 * @param ms Активний час сцени в мілісекундах.
 * @returns Підйом плечей і нахил голови.
 */
export function idle(ms: number) {
  const phase = (ms % 4300) / 4300; // вдих коротший за видих
  const breath = ease(phase / 0.41) - ease((phase - 0.41) / 0.59); // плавна зміна напрямку
  const nod = Math.sin(ms / 1280) + 0.4 * Math.sin(ms / 690); // некратні періоди
  return { breath, nod };
}
