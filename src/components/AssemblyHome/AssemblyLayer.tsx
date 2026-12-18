import { useLayoutEffect, useState, type MutableRefObject } from 'react';
import { createPortal } from 'react-dom';
import { ASSEMBLY_AGENTS, type AssemblyAgent } from '../../fx/motion/assembly';
import type { AsmText } from '../../i18n/types';
import { CheckIcon, EnvelopeIcon, GridIcon, ImageIcon, LayersIcon, PauseIcon, PlayIcon, TypeIcon } from '../icons/Icons';
import s from './AssemblyHome.module.scss';

/** Іконка кожного агента на плашці й у легенді. */
const AGENT_ICONS: Record<AssemblyAgent, typeof LayersIcon> = {
  shape: LayersIcon,
  text: TypeIcon,
  photo: ImageIcon,
  projects: GridIcon,
  contacts: EnvelopeIcon,
};

/** Пропси шару збірки. */
export interface AssemblyLayerProps {
  /** Тексти активної мови */
  text: AsmText;
  /** Збірка на паузі */
  paused: boolean;
  /** Натиснули паузу або «Продовжити» */
  onPause: () => void;
  /** Натиснули «Пропустити» */
  onSkip: () => void;
  /** Сюди шар кладе свій контейнер, щоб контролер знайшов його елементи */
  layerRef: MutableRefObject<HTMLElement | null>;
}

/**
 * Шар збірки: п'ять рамок і п'ять курсорів агентів у координатах документа та панель керування внизу.
 * Рендериться порталом у окремий контейнер, вставлений першим у `<body>`: так панель першою потрапляє в порядок Tab,
 * а рамки лежать над хедером. Положення й вигляд рамок пише в DOM контролер (assemblyDom), React лише дає розмітку.
 * @param props - тексти, стан паузи, обробники й ref контейнера
 * @returns портал із шаром
 */
export function AssemblyLayer({ text, paused, onPause, onSkip, layerRef }: AssemblyLayerProps) {
  // Контейнер порталу: створюється один раз, у DOM потрапляє в layout-ефекті й прибирається разом із шаром
  const [container] = useState(() => {
    // Порожній div із класом шару (токени й шрифт збірки)
    const host = document.createElement('div');
    host.className = s.layer ?? '';
    return host;
  });

  useLayoutEffect(() => {
    // Першим у body, щоб панель була першою в порядку Tab
    document.body.insertBefore(container, document.body.firstChild);
    layerRef.current = container;
    return () => {
      layerRef.current = null;
      container.remove();
    };
  }, [container, layerRef]);

  return createPortal(
    <>
      <div className={s.veil} data-testid="assembly-veil" aria-hidden="true" />
      <div className={s.asm} data-testid="assembly-root" aria-hidden="true">
        {ASSEMBLY_AGENTS.map((id) => (
          <Spark key={id} id={id} />
        ))}
        {ASSEMBLY_AGENTS.map((id, i) => (
          <FrameAndAgent key={id} id={id} index={i} name={text.agents[i] ?? ''} />
        ))}
      </div>
      <div className={s.bar} data-testid="assembly-bar" role="region" aria-label={text.barRegion} data-paused={paused ? 'true' : 'false'}>
        <span className={s.live}>
          <span className={s.liveLong}>{text.barLive}</span>
          <span className={s.liveShort}>{text.barLiveShort}</span>
        </span>
        <span className={s.pausedNote}>{text.barPaused}</span>
        <span className={s.legend} data-testid="assembly-legend">
          {ASSEMBLY_AGENTS.map((id, i) => {
            // Іконка агента в легенді
            const Icon = AGENT_ICONS[id];
            return (
              <span key={id} data-agent={id} data-state="idle" role="img" aria-label={text.agents[i]}>
                <Icon size={14} />
              </span>
            );
          })}
        </span>
        <span className={s.sep} />
        <span className={s.clock} data-testid="assembly-clock">
          0:22
        </span>
        <button type="button" className={`${s.ctl} ${s.iconOnly}`} onClick={onPause} aria-label={paused ? text.resume : text.pause} data-testid="assembly-pause">
          {paused ? <PlayIcon size={16} /> : <PauseIcon size={16} />}
        </button>
        <button type="button" className={s.ctl} onClick={onSkip} data-testid="assembly-skip">
          <span>{text.barSkip}</span>
          <span className={s.kbd} aria-hidden="true">
            Esc
          </span>
        </button>
        <span className={s.ok}>
          <CheckIcon size={16} />
          <span>{text.barDone}</span>
        </span>
        <span className={s.progress} data-testid="assembly-progress">
          <i />
        </span>
      </div>
    </>,
    container,
  );
}

/** Пропси спалаху агента. */
interface SparkProps {
  id: AssemblyAgent;
}

/**
 * Спалах агента: ядро, ореол, хвиля й слід. Положення й прозорість пише контролер (assemblyDom), колір дає `--agent` за `data-agent`.
 * Лежить у шарі збірки до курсорів, тож курсор завжди над ним.
 * @param props - ідентифікатор агента
 * @returns контейнер спалаху
 */
function Spark({ id }: SparkProps) {
  return (
    <div className={s.spark} data-testid={`assembly-spark-${id}`} data-agent={id}>
      <i className={s.sparkTrail} data-part="trail" />
      <i className={s.sparkHalo} data-part="halo" />
      <i className={s.sparkWave} data-part="wave" />
      <i className={s.sparkCore} data-part="core" />
    </div>
  );
}

/** Пропси пари «рамка + курсор» одного агента. */
interface FrameAndAgentProps {
  id: AssemblyAgent;
  index: number;
  name: string;
}

/**
 * Рамка агента (за варіантом: контур з ручками, поле тексту, видошукач, модульна сітка, пунктирна капсула) і його курсор з плашкою.
 * @param props - ідентифікатор і номер агента та його імʼя (лише для aria-label, без видимого підпису)
 * @returns два сусідні елементи шару
 */
function FrameAndAgent({ id, index, name }: FrameAndAgentProps) {
  // Іконка на плашці агента
  const Icon = AGENT_ICONS[id];
  return (
    <>
      <div className={s.frame} data-testid={`assembly-frame-${index + 1}`} data-variant={id} data-agent={id}>
        <i className={s.hot} data-part="hot" />
        <i className={s.ln} data-part="ln" />
        {['tl', 'tr', 'bl', 'br', 'ml', 'mr'].map((pos) => (
          <b key={pos} className={`${s.handle} ${s[pos] ?? ''}`} />
        ))}
        {['a', 'b', 'c', 'd'].map((pos) => (
          <i key={pos} className={`${s.corner} ${s[`corner-${pos}`] ?? ''}`} />
        ))}
        <i className={s.cross} />
        <span className={s.cols} data-part="cols">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <i key={n} />
          ))}
        </span>
        <i className={s.caret} data-part="caret" />
        <i className={s.ripple} data-part="ripple" />
        <span className={s.tag} data-part="tag">
          <span data-part="tag-label" />
          <b data-part="tag-num" />
        </span>
        <span className={s.dim} data-part="dim" />
      </div>
      <div className={s.agent} data-testid={`assembly-agent-${id}`} data-agent={id} data-on="false" role="img" aria-label={name}>
        <i className={s.tipGlow} />
        <svg className={s.arrow} viewBox="0 0 20 22" aria-hidden="true">
          <path d="M2 2l15 7.2-6.4 1.9L7.8 18Z" />
        </svg>
        <span className={`${s.pill} ${s.glass}`}>
          <Icon size={15} />
        </span>
      </div>
    </>
  );
}
