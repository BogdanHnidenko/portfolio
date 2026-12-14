# Спека: сертифікат OpenAI Academy (Scope AI Solutions)

## 1. Мета
Додати на вкладку «Курси та сертифікати» (`/courses`) новий сертифікат за існуючим патерном (`src/data/courses.ts` + тексти EN/UA). Дизайн не змінюється (design=no).

## 2. Сервіс web

### Дані (`src/data/courses.ts`, `RECORDS`)
- `id`: `openai-scope-ai-solutions`
- `title`: `Scope AI Solutions` (не перекладається)
- `issuer`: `OpenAI Academy`
- `issuedAt`: `2026-12-14`
- `expiresAt`: `2027-06-14`
- `certificateUrl`: `https://oaiacademy.credential.net/502514d4-4bc2-4b3a-9ddb-5f5102dc904a#acc.BG1LouJi`
- `resultLink` немає, `result` немає.

### Тексти (`src/i18n/en.ts`, `src/i18n/ua.ts`, блок `courses`)
- EN description: «Identifying AI opportunities in workflows, comparing potential value with implementation requirements, and framing a problem statement and solution plan.»
- UA description: «Пошук можливостей для ШІ в робочих процесах, зіставлення потенційної цінності з вимогами до впровадження, формулювання проблеми та плану рішення.»
- EN skills: `AI opportunity assessment`, `Workflow analysis`, `Problem framing`, `Solution planning`
- UA skills: `Оцінка можливостей ШІ`, `Аналіз робочих процесів`, `Формулювання проблеми`, `Планування рішення`

### Тести
Оновити очікування в `src/App.test.tsx` (список карток тепер 4, нова перша; кнопки, дати, `validUntil`, aria, навички). `courses.test.ts` і `dictionary.test.ts` мають проходити.

## 3. Критерії приймання
- AC-1: на `/courses` 4 картки, нова перша (сортування за датою видачі).
- AC-2: картка `course-openai-scope-ai-solutions` показує назву, видавця OpenAI Academy, дату видачі 14 грудня 2026, «дійсний до» 14 червня 2027, 4 навички, без блоку результату.
- AC-3: кнопка `course-openai-scope-ai-solutions-certificate` веде на URL сертифіката з розділу 2.
- AC-4: EN і UA словники мають однакову форму; тести, lint, typecheck, build проходять.

## 4. Test focus
Лише дані й тексти; CourseCard і стилі не чіпати.

## 5. Decisions
| Питання | Відповідь | Хто | Дата |
|---|---|---|---|
| Тестувальник | не потрібен | користувач | 2026-12-14 |
| Опис і навички EN/UA | складено за описом курсу на сторінці сертифіката (assumed) | PM | 2026-12-14 |
