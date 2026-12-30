/**
 * Чи увімкнена світла тема на сайті. Значення тримати однаковим із прапорцем
 * `LIGHT_THEME_ENABLED` у `src/store/themeFlag.ts`: поки `false`, сценарії світлої теми
 * й перемикача пропускаються.
 */
export const LIGHT_THEME_ENABLED: boolean = false;

/** Пояснення для звіту Playwright, чому сценарій пропущено. */
export const LIGHT_SKIP_REASON = 'світлу тему вимкнено (LIGHT_THEME_ENABLED = false)';
