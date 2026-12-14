import { ABOUT_ANCHORS, PATHS, withAnchor } from './routes';

/**
 * Куди веде посилання з блоку результату: `internal` — сторінка цього сайту (шлях з якорем, та сама вкладка),
 * `external` — інший ресурс (повний https URL, нова вкладка). Обирає власник сайту лише даними.
 */
export type CourseLink = { kind: 'internal'; path: string } | { kind: 'external'; href: string };

/** Неперекладні дані курсу; опис, навички й результат лежать у словнику (`courses[id]`). */
interface CourseRecord {
  /** Стабільний ідентифікатор: ключ текстів у словнику, `id` картки на сторінці та частина data-testid */
  id: string;
  /** Назва курсу — власна назва, однакова для всіх мов */
  title: string;
  /** Хто видав сертифікат (не перекладається) */
  issuer: string;
  /** Дата видачі у форматі `YYYY-MM-DD` */
  issuedAt: string;
  /** Дата завершення дії у форматі `YYYY-MM-DD`; відсутня для безстрокових сертифікатів */
  expiresAt?: string;
  /** Сторінка перевірки сертифіката */
  certificateUrl: string;
  /** Посилання з блоку результату; без нього блок (якщо є текст) показується без посилання */
  resultLink?: CourseLink;
}

/**
 * Усі курси й сертифікати. Новий курс = запис тут + його тексти в `en.ts` і `ua.ts`
 * (без текстів TypeScript не збере проєкт). Порядок записів довільний: сторінка сортує за датою видачі.
 */
const RECORDS = [
  {
    id: 'openai-scope-ai-solutions',
    title: 'Scope AI Solutions',
    issuer: 'OpenAI Academy',
    issuedAt: '2026-12-14',
    expiresAt: '2027-06-14',
    certificateUrl: 'https://oaiacademy.credential.net/502514d4-4bc2-4b3a-9ddb-5f5102dc904a#acc.BG1LouJi',
  },
  {
    id: 'vertex-ai-gemini-api',
    title: 'Explore Generative AI with the Vertex AI Gemini API Skill Badge',
    issuer: 'Google Cloud',
    issuedAt: '2026-12-09',
    certificateUrl: 'https://www.credly.com/badges/a96e5f27-2872-46ec-bbd8-f97a9ddcf6ce/public_url',
  },
  {
    id: 'claude-code-in-action',
    title: 'Claude Code in action',
    issuer: 'Claude Academy · Anthropic',
    issuedAt: '2026-12-08',
    certificateUrl: 'https://academy.claude.com/verify/bbaa5bd422356f9752d446b5a9f035d7',
    resultLink: { kind: 'internal', path: withAnchor(PATHS.about, ABOUT_ANCHORS.ai) },
  },
  {
    id: 'openai-ai-foundations',
    title: 'AI Foundations',
    issuer: 'OpenAI Academy',
    issuedAt: '2026-12-07',
    expiresAt: '2027-06-07',
    certificateUrl: 'https://oaiacademy.credential.net/aff5342e-0a6e-4852-b60b-defff527917d#acc.GNIsnZQF',
  },
] as const satisfies readonly CourseRecord[];

/** Ідентифікатори наявних курсів; словник кожної мови мусить мати тексти для кожного з них. */
export type CourseId = (typeof RECORDS)[number]['id'];

/** Курс зі списку сайту. */
export interface Course extends CourseRecord {
  id: CourseId;
}

/**
 * Впорядковує курси від найновішої дати видачі до найстарішої; вхідний масив не змінює.
 * @param courses - курси з датами `YYYY-MM-DD` (такі рядки порівнюються лексикографічно)
 * @returns новий відсортований масив
 */
export function sortByIssueDate<T extends { issuedAt: string }>(courses: readonly T[]): T[] {
  return [...courses].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
}

/** Курси в порядку показу: новіші першими. */
export const COURSES: readonly Course[] = sortByIssueDate<Course>(RECORDS);
