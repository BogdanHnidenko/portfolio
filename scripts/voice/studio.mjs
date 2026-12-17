// Клієнт локального VoiceStudio: перевірка доступності та синтез. Профілі й налаштування не змінює.

/** Адреса VoiceStudio за замовчуванням; перевизначається змінною `VOICESTUDIO_URL`. */
export const STUDIO_URL = 'http://127.0.0.1:3900';
/** Межі очікування відповіді, мс: перевірка і синтез (перший запит ще й вантажить модель). */
const HEALTH_TIMEOUT_MS = 3000;
const GENERATE_TIMEOUT_MS = 600_000; // повільна машина без відеокарти

/**
 * Створює клієнт VoiceStudio.
 * @param base - адреса сервера
 * @param request - реалізація fetch (у тестах — двійник)
 * @returns методи `available`, `profileIds` і `generate`
 */
export function createStudio(base = STUDIO_URL, request = fetch) {
  return {
    /**
     * Чи відповідає сервер.
     * @returns false за будь-якої помилки
     */
    async available() {
      try {
        // Відповідь перевірки стану
        const response = await request(`${base}/health`, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) });
        return response.ok;
      } catch {
        return false;
      }
    },
    /**
     * Ідентифікатори наявних профілів голосу.
     * @returns список id
     * @throws Error якщо сервер відповів помилкою
     */
    async profileIds() {
      // Відповідь зі списком профілів
      const response = await request(`${base}/profiles`, { signal: AbortSignal.timeout(GENERATE_TIMEOUT_MS) });
      if (!response.ok) throw new Error(`GET /profiles: HTTP ${response.status}`);
      return (await response.json()).map((profile) => profile.id);
    },
    /**
     * Синтезує фразу голосом профілю.
     * @param input - `text`, `language`, `profile`, `seed`
     * @returns WAV у Buffer
     * @throws Error за помилки сервера чи порожньої відповіді
     */
    async generate({ text, language, profile, seed }) {
      // Поля форми за схемою /openapi.json
      const form = new FormData();
      form.set('text', text);
      form.set('language', language);
      form.set('profile_id', profile);
      form.set('seed', String(seed));
      // Відповідь із готовим WAV
      const response = await request(`${base}/generate`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(GENERATE_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`POST /generate: HTTP ${response.status} ${await response.text()}`);
      // Байти звуку
      const wav = Buffer.from(await response.arrayBuffer());
      if (!wav.length) throw new Error('POST /generate: порожня відповідь');
      return wav;
    },
  };
}
