// Декоративні SVG-іконки з макета. Усі мають aria-hidden: зміст передає текст поруч або aria-label батька.
import type { ReactNode } from 'react';

/** Спільні пропси іконок: розмір у px, товщина лінії і додатковий клас. */
interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/**
 * Стрілка «завантажити» (кнопки CV, картка PDF).
 * @param props - розмір (за замовчуванням 16), товщина лінії (2) і клас
 */
export function DownloadIcon({ size = 16, strokeWidth = 2, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
    </svg>
  );
}

/**
 * Стрілка вправо («View work», «All contacts» у плитці контактів).
 * @param props - розмір (за замовчуванням 15), товщина лінії (1.9) і клас
 */
export function ArrowRightIcon({ size = 15, strokeWidth = 1.9, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/**
 * Діагональна стрілка «відкрити» (плитки Home, посилання кейсів і контактів).
 * @param props - розмір (за замовчуванням 14), товщина лінії (1.9) і клас
 */
export function ArrowUpRightIcon({ size = 14, strokeWidth = 1.9, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M7 17L17 7M9 7h8v8" />
    </svg>
  );
}

/** Пропси іконок теми: data-testid, щоб іконки в хедері й у бургер-меню не мали однакових ідентифікаторів. */
interface ThemeIconProps {
  testId?: string;
}

/**
 * Сонце — показується в темній темі на кнопці перемикання.
 * @param props - data-testid (за замовчуванням `theme-icon-sun`)
 */
export function SunIcon({ testId = 'theme-icon-sun' }: ThemeIconProps) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" data-testid={testId}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </svg>
  );
}

/**
 * Місяць — показується у світлій темі на кнопці перемикання.
 * @param props - data-testid (за замовчуванням `theme-icon-moon`)
 */
export function MoonIcon({ testId = 'theme-icon-moon' }: ThemeIconProps) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-testid={testId}>
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  );
}

/** Замок — клієнтські застосунки під NDA. */
export function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
    </svg>
  );
}

/**
 * Галочка — фінальний крок AI-процесу і позначка пройденого курсу.
 * @param props - розмір (за замовчуванням 16)
 */
export function CheckIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 12.5l5 5 10-11" />
    </svg>
  );
}

/**
 * Конверт — кнопка «Email me» і велика картка email.
 * @param props - розмір (за замовчуванням 16) і клас
 */
export function MailIcon({ size = 16, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M3.5 7l8.5 6 8.5-6" />
    </svg>
  );
}

/**
 * Силует людини — заглушка фото й аватара, поки немає справжнього зображення.
 * @param props - розмір (за замовчуванням 30), товщина лінії (1.4) і клас
 */
export function PersonIcon({ size = 30, strokeWidth = 1.4, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

/** Глобус — бейдж із мовами на фото Home. */
export function GlobeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
}

/** Три лінії — кнопка-бургер у закритому стані. */
export function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" data-testid="menu-icon-open">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

/**
 * Хрестик — закрити бургер-меню чи панель гіда.
 * @param props - data-testid (за замовчуванням `menu-icon-close`; null — без ідентифікатора)
 */
export function CloseIcon({ testId = 'menu-icon-close' }: { testId?: string | null }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" data-testid={testId ?? undefined}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/**
 * Дві чотирикінцеві зірки — кнопка ефектів; залита іконка означає «увімкнено», тож стан видно не лише кольором.
 * @param props - чи заливати і data-testid
 */
export function SparkleIcon({ filled, testId }: { filled: boolean; testId: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true" data-testid={testId}>
      <path d="M10 3.5l1.7 4.8 4.8 1.7-4.8 1.7L10 16.5l-1.7-4.8L3.5 10l4.8-1.7z" />
      <path d="M18 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </svg>
  );
}

/** Піксельне обличчя — кнопка виклику гіда. */
export function GuideIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 10 10" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M2 0h6v1H2zM1 1h8v2H1zM1 3h1v3H1zM8 3h1v3H8zM3 4h1v1H3zM6 4h1v1H6zM2 6h1v1H2zM7 6h1v1H7zM3 6h4v1H3zM3 7h4v1H3zM4 8h2v1H4z" />
    </svg>
  );
}

/** Динамік — звук гіда увімкнений. */
export function SoundIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}

/** Перекреслений динамік — звук гіда вимкнений. */
export function SoundOffIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5" />
    </svg>
  );
}

/** Подвійна стрілка — пропустити репліку. */
export function SkipIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 7l5 5-5 5M13 7l5 5-5 5" />
    </svg>
  );
}

/** Стрілка вліво — повернення до меню тем. */
export function ArrowLeftIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

/**
 * Спільна оболонка іконок збірки: 24×24, лінія 1.65 (у плашках і панелі товщину задає CSS).
 * @param props - вміст SVG, розмір і клас
 */
function AsmGlyph({ children, size = 24, className }: { children: ReactNode; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {children}
    </svg>
  );
}

/**
 * Шари — агент «Форма».
 * @param props - розмір і клас
 */
export function LayersIcon(props: IconProps) {
  return (
    <AsmGlyph {...props}>
      <path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5" />
    </AsmGlyph>
  );
}

/**
 * Літера T — агент «Текст».
 * @param props - розмір і клас
 */
export function TypeIcon(props: IconProps) {
  return (
    <AsmGlyph {...props}>
      <path d="M4 7V4h16v3M12 4v16M8.5 20h7" />
    </AsmGlyph>
  );
}

/**
 * Кадр із горами — агент «Фото».
 * @param props - розмір і клас
 */
export function ImageIcon(props: IconProps) {
  return (
    <AsmGlyph {...props}>
      <path d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM3 16l5-5 4 4 3-3 6 6M16 9.5h.01" />
    </AsmGlyph>
  );
}

/**
 * Сітка 2×2 — агент «Проєкти».
 * @param props - розмір і клас
 */
export function GridIcon(props: IconProps) {
  return (
    <AsmGlyph {...props}>
      <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />
    </AsmGlyph>
  );
}

/**
 * Конверт для агента «Контакти» (контур із макета збірки).
 * @param props - розмір і клас
 */
export function EnvelopeIcon(props: IconProps) {
  return (
    <AsmGlyph {...props}>
      <path d="M3 6l9 7 9-7M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3Z" />
    </AsmGlyph>
  );
}

/**
 * Стрілка вниз («Мої роботи»).
 * @param props - розмір і клас
 */
export function ArrowDownIcon(props: IconProps) {
  return (
    <AsmGlyph {...props}>
      <path d="M12 3v18m-7-7 7 7 7-7" />
    </AsmGlyph>
  );
}

/**
 * Стрілка вгору («Нагору»).
 * @param props - розмір і клас
 */
export function ArrowUpIcon(props: IconProps) {
  return (
    <AsmGlyph {...props}>
      <path d="M12 21V3M5 10l7-7 7 7" />
    </AsmGlyph>
  );
}

/**
 * Кругла стрілка «повторити збірку».
 * @param props - розмір і клас
 */
export function ReplayIcon(props: IconProps) {
  return (
    <AsmGlyph {...props}>
      <path d="M3 3v6h6M3 9a9 9 0 1 1 .7 8" />
    </AsmGlyph>
  );
}

/**
 * Пауза на панелі збірки.
 * @param props - розмір і клас
 */
export function PauseIcon(props: IconProps) {
  return (
    <AsmGlyph {...props}>
      <path d="M9 5v14m6-14v14" />
    </AsmGlyph>
  );
}

/**
 * Відтворення (продовжити збірку).
 * @param props - розмір і клас
 */
export function PlayIcon(props: IconProps) {
  return (
    <AsmGlyph {...props}>
      <path d="M7 5l12 7-12 7Z" />
    </AsmGlyph>
  );
}

/**
 * Монограма BH: логотип у картці агентів, у ядрі орбіти й у футері.
 * @param props - клас
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 78 44" fill="currentColor" aria-hidden="true" className={className}>
      <path fillRule="evenodd" d="M10 3h18c13 0 15 12 6 18 9 5 4 20-10 20H0zm6 8-2 7h10c6 0 9-7 2-7zm-4 14-2 8h13c6 0 9-8 2-8z" />
      <path d="M46 3h9l-4 15h13l4-15h9L67 41h-9l4-15H49l-4 15h-9z" />
    </svg>
  );
}
