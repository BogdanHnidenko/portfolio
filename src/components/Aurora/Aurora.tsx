import s from './Aurora.module.scss';

/**
 * Декоративний живий фон усіх сторінок: три шари глибини (сітка, дальнє світло, ближнє світло), що повільно
 * рухаються самі й зміщуються за курсором (`--px` / `--py` ставить useRimLight).
 * Має бути першим елементом кореня застосунку; прихований від скрінрідерів і не перехоплює кліки.
 */
export function Aurora() {
  return (
    <div className={s.aurora} aria-hidden="true" data-testid="aurora" data-parallax data-vt-layer="aurora">
      <div className={`${s.layer} ${s.grid}`}>
        <i />
      </div>
      <div className={`${s.layer} ${s.far}`}>
        <i className={`${s.blob} ${s.b1}`} />
        <i className={`${s.blob} ${s.b3}`} />
      </div>
      <div className={`${s.layer} ${s.near}`}>
        <i className={`${s.blob} ${s.b2}`} />
      </div>
    </div>
  );
}
