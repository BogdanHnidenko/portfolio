import s from './Aurora.module.scss';

/**
 * Декоративний шар фону всіх сторінок: порожній, бо фон рівний (колір дає --bg кореня).
 * Має бути першим елементом кореня застосунку; прихований від скрінрідерів і не перехоплює кліки.
 */
export function Aurora() {
  return <div className={s.aurora} aria-hidden="true" data-testid="aurora" />;
}
