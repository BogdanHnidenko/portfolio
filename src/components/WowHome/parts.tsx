// Дрібні складові сцен вау-головної: слова, що «загораються», побуквений імʼя, одометр, телефони й шкала сцен.
import { FIELDQUOTE_SCREENS, type AppScreenPosition } from '../../data/apps';
import { PHONE_ORDER } from '../../fx/motion/phones';
import { cx } from '../../utils/cx';
import s from './WowHome.module.scss';

/** Кількість шарів товщини корпусу телефона (по осі Z). */
const SLICES = [-4, -3, -2, -1, 0, 1, 2, 3, 4];

/** Кількість сцен (довжина шкали). */
const SCENES = 6;

/**
 * Розбиває текст на слова, кожне з яких може «загорятися» (`--lt`) за прогресом лінії дуги.
 * @param props - текст сцени
 * @returns слова й пробіли між ними
 */
export function LitWords({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\s+)/).map((part, i) =>
        /^\s*$/.test(part) ? (
          part
        ) : (
          <span key={i} className={s.w} data-wow-word="">
            {part}
          </span>
        ),
      )}
    </>
  );
}

/**
 * Імʼя по літерах: кожна літера в масці (для підйому при інтро) і з металевим бліком за курсором.
 * @param props - слово
 * @returns літери
 */
export function Letters({ text }: { text: string }) {
  return (
    <>
      {[...text].map((ch, i) => (
        <span key={i} className={s.ch} aria-hidden="true">
          <span className={s.ci} data-wow-letter="">
            {ch}
          </span>
        </span>
      ))}
    </>
  );
}

/**
 * Одометр: кожна цифра — вертикальна стрічка 0–9 (тричі), яку рушій прокручує до потрібного значення.
 * @param props - число одним рядком, напр. «1 000+»; `label` — текст для скрінрідерів
 * @returns число з цифр-стрічок і символів
 */
export function Odo({ value }: { value: string }) {
  return (
    <strong className={s.odo} data-wow-odo="" aria-label={value}>
      {[...value].map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={i} className={s.dg} aria-hidden="true">
            <span className={s.strip} data-wow-strip="" data-v={ch}>
              {Array.from({ length: 30 }, (_, n) => (
                <b key={n}>{n % 10}</b>
              ))}
            </span>
          </span>
        ) : (
          <span key={i} className={s.sy} aria-hidden="true">
            {ch}
          </span>
        ),
      )}
    </strong>
  );
}

/**
 * Три телефони FieldQuote з 3D-корпусом (шари товщини, бокові грані, задня стінка) і екранами застосунку.
 * @returns шар телефонів із тінями
 */
export function Phones() {
  return (
    <div className={s.phones} data-wow="phones" aria-hidden="true">
      {PHONE_ORDER.map((k) => (
        <div key={k} className={s.ph} data-ph={k}>
          <div className={s.phBox} data-wow="phbox">
            {SLICES.map((z) => (
              <i key={z} className={s.sl2} style={{ transform: `translateZ(${z}px)` }} />
            ))}
            <i className={cx(s.side, s.sideL)} />
            <i className={cx(s.side, s.sideR)} />
            <div className={s.bk} />
            <div className={s.fr} data-wow="phfr">
              <div className={s.scr} style={{ backgroundImage: `url(${FIELDQUOTE_SCREENS[k as AppScreenPosition]})` }} />
              <div className={s.dim} />
              <div className={s.gl} />
              <div className={s.isl} />
            </div>
          </div>
        </div>
      ))}
      {PHONE_ORDER.map((k) => (
        <div key={k} className={s.phSh} data-wow-sh={k} />
      ))}
    </div>
  );
}

/**
 * Бічна шкала сцен «01 / 06» з індикатором активної.
 * @param props - номер активної сцени з нуля
 * @returns шкала (декоративна)
 */
export function SceneRail({ active }: { active: number }) {
  return (
    <div className={s.rail} aria-hidden="true" data-testid="wow-rail">
      <span className={s.rn}>
        <b>{`0${active + 1}`}</b>
        {` / 0${SCENES}`}
      </span>
      {Array.from({ length: SCENES }, (_, i) => (
        <i key={i} data-on={i === active ? '' : undefined} />
      ))}
    </div>
  );
}
