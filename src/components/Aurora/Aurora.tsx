import s from './Aurora.module.scss';

/**
 * Декоративний фон усіх сторінок: три мʼякі плями світла (тепла, синя і слабка тепла), щоб скло було видно.
 * Має бути першим елементом кореня застосунку; прихований від скрінрідерів і не перехоплює кліки.
 */
export function Aurora() {
  return (
    <div className={s.aurora} aria-hidden="true" data-testid="aurora">
      <i className={s.warm} />
      <i className={s.cool} />
      <i className={s.low} />
    </div>
  );
}
