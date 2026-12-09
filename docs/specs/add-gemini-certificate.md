# Спека: сертифікат Google Cloud (Vertex AI Gemini API)

## 1. Мета
Додати на вкладку «Курси та сертифікати» (`/courses`) новий сертифікат за існуючим патерном (`src/data/courses.ts` + тексти EN/UA). Дизайн не змінюється (design=no).

## 2. Сервіс web

### Дані (`src/data/courses.ts`, `RECORDS`)
- `id`: `vertex-ai-gemini-api`
- `title`: `Explore Generative AI with the Vertex AI Gemini API Skill Badge` (не перекладається)
- `issuer`: `Google Cloud`
- `issuedAt`: `2026-12-09`; `expiresAt` відсутнє (не спливає)
- `certificateUrl`: `https://www.credly.com/badges/a96e5f27-2872-46ec-bbd8-f97a9ddcf6ce/public_url`
- `resultLink` немає, `result` немає.

### Тексти (`src/i18n/en.ts`, `src/i18n/ua.ts`, блок `courses`)
- EN description: «Intermediate Google Cloud skill badge: building generative AI applications with the Gemini API on Vertex AI.»
- UA description: «Бейдж середнього рівня від Google Cloud: створення застосунків із генеративним ШІ за допомогою Gemini API у Vertex AI.»
- EN skills: `Gemini`, `Generative AI`, `Python`, `Vertex AI`
- UA skills: `Gemini`, `Генеративний ШІ`, `Python`, `Vertex AI` (звірити стиль з перекладом навичок `openai-ai-foundations`)

### Тести
Оновити `src/App.test.tsx` (~313-379): список id карток (3 шт., нова першою — найновіша дата), `[id, href]` кнопок, `issued` («Issued December 9, 2026» / укр. відповідник), `validUntil`, `aria`, `skills`. `courses.test.ts` і `dictionary.test.ts` мають проходити без змін.

## 3. Критерії приймання
- AC-1: на `/courses` є 3 картки, нова — перша (сортування за датою).
- AC-2: картка `course-vertex-ai-gemini-api` показує назву, видавця Google Cloud, дату видачі 9 грудня 2026, без «дійсний до», 4 навички, без блоку результату.
- AC-3: кнопка `course-vertex-ai-gemini-api-certificate` веде на Credly URL.
- AC-4: EN і UA словники мають однакову форму; `npm test`, lint, typecheck, build проходять.

## 4. Test focus
Лише дані й тексти; не чіпати CourseCard і стилі. Довга назва може переноситись — це штатне.

## 5. Decisions
| Питання | Відповідь | Хто | Дата |
|---|---|---|---|
| Тестувальник | не потрібен | користувач | 2026-12-09 |
| Опис EN/UA, переклад навичок | складено за описом бейджа (assumed) | PM | 2026-12-09 |
