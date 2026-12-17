import { describe, expect, it } from 'vitest';
import { COURSES } from '../data/courses';
import { dictionaries, htmlLang } from './index';
import type { Dictionary } from './types';

/**
 * Будує «форму» значення: ключі об'єктів, довжини масивів і типи листків, без самих текстів.
 * @param value - значення словника
 * @returns структура для порівняння між мовами
 */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, shape((value as Record<string, unknown>)[key])]),
    );
  }
  return typeof value;
}

/**
 * Замінює репліки гіда на їхню кількість: розбиття на бульбашки залежить від мови.
 * @param dict - словник однієї мови
 * @returns словник, придатний для порівняння структури
 */
function comparable(dict: Dictionary): unknown {
  // Кількість реплік кожного блоку розмови
  const lines = Object.fromEntries(Object.entries(dict.guide.lines).map(([key, speech]) => [key, speech.length]));
  return { ...dict, guide: { ...dict.guide, lines } };
}

/** Ключі макета, які розмітка не використовує, тож їх не переносимо (розділ «Тексти» специфікації). */
const DROPPED_KEYS = ['featured', 'allWork', 'openCase', 'teaserGo', 'photoBadge', 'photoCap', 'photoCap2'];

/** Ключі старих статусів «на рев'ю» і «Google Play незабаром», прибрані після виходу FieldQuote в обох магазинах. */
const REVIEW_KEYS = ['inReview', 'featStatus', 'googlePlaySoon'];

/** Ключі попередньої односторінкової версії, які більше не потрібні. */
const LEGACY_KEYS = ['docTitle', 'navApps', 'navAi', 'navStack', 'navExp', 'dirs', 'dirsLabel', 'groupNames', 'groupMeta', 'avatarLabel', 'stackHead', 'navSectionsLabel'];

/** Ключі картки курсу на About і плитці агентів, прибрані з появою сторінки Courses. */
const OLD_COURSE_KEYS = ['courseHomeMeta', 'courseLbl', 'courseIssuer', 'courseText', 'courseVerify'];

describe('словник', () => {
  it('en і ua мають однаковий набір ключів і однакову структуру', () => {
    expect(shape(comparable(dictionaries.ua))).toEqual(shape(comparable(dictionaries.en)));
  });

  it('не містить невикористаних ключів макета і ключів старої версії', () => {
    for (const dict of Object.values(dictionaries)) {
      for (const key of [...DROPPED_KEYS, ...LEGACY_KEYS, ...REVIEW_KEYS, ...OLD_COURSE_KEYS]) {
        expect(dict).not.toHaveProperty(key);
      }
    }
  });

  it('має очікувані обсяги контенту для кожної сторінки', () => {
    for (const dict of Object.values(dictionaries)) {
      expect(dict.istats).toHaveLength(3);
      expect(dict.workTiles).toHaveLength(2);
      expect(dict.stackKey).toHaveLength(8);
      expect(dict.cases).toHaveLength(3);
      expect(dict.prof).toHaveLength(4);
      expect(dict.jobs).toHaveLength(2);
      expect(dict.aiCards).toHaveLength(3);
      expect(dict.results).toHaveLength(4);
      expect(dict.stack).toHaveLength(8);
      // Рівно одна група стеку позначена як AI-інструменти: з неї бере список секція AI
      expect(dict.stack.filter((group) => group.id === 'ai')).toHaveLength(1);
    }
  });

  it('кейси мають лише заглушки замість посилань', () => {
    for (const dict of Object.values(dictionaries)) {
      // Непорожні адреси всіх кейсів
      const hrefs = dict.cases.flatMap((item) => item.links.map((link) => link.href).filter((href) => href !== ''));
      expect(hrefs).toEqual([]);
    }
  });

  it('має тексти плитки агентів з таблиць дизайну обома мовами', () => {
    // Словники обох мов для порівняння з таблицями дизайну
    const { en, ua } = dictionaries;
    expect(en).toMatchObject({
      teaserLbl: 'Built by me',
      teaserTitle: 'My own AI agents',
      teaserText: 'A Claude Code team that plans, builds, reviews and tests — plus a daily agent that sorts my Gmail into Telegram.',
      teaserMetric: '6 agents · Gmail → Telegram',
    });
    expect(ua).toMatchObject({
      teaserLbl: 'Моя розробка',
      teaserTitle: 'Мої власні AI-агенти',
      teaserText: 'Команда в Claude Code, що планує, пише, перевіряє й тестує, і щоденний агент, що сортує мій Gmail у Telegram.',
      teaserMetric: '6 агентів · Gmail → Telegram',
    });
  });

  it('має тексти для кожного курсу з даних і підпис для кожного посилання результату', () => {
    for (const dict of Object.values(dictionaries)) {
      expect(Object.keys(dict.courses).sort()).toEqual(COURSES.map((course) => course.id).sort());
      for (const course of COURSES) {
        // Тексти курсу цією мовою
        const text = dict.courses[course.id];
        expect(text.description).not.toBe('');
        if (course.resultLink) {
          expect(text.result?.text).toBeTruthy();
          expect(text.result?.linkLabel).toBeTruthy();
        }
      }
      expect(dict.courseCertificateAria).toContain('{title}');
    }
  });

  it('не містить старого статусу «на рев\'ю» в жодному тексті (крім кроку Review AI-процесу)', () => {
    for (const dict of Object.values(dictionaries)) {
      // Усі тексти словника, крім назви кроку AI-процесу, де «Review» має інше значення
      const texts = JSON.stringify({ ...dict, stReview: '' });
      expect(texts).not.toMatch(/google play review|in review|рев'ю|ревю/i);
    }
  });

  it('не містить статусу «Google Play незабаром» у жодному тексті', () => {
    for (const dict of Object.values(dictionaries)) {
      // Усі тексти словника одним рядком
      const texts = JSON.stringify(dict);
      expect(texts).not.toMatch(/coming soon|google play soon|незабаром/i);
    }
  });

  it('має тексти FieldQuote з таблиць специфікації обома мовами', () => {
    // Словники обох мов для порівняння з таблицями специфікації
    const { en, ua } = dictionaries;
    expect(en.featTitle).toBe('FieldQuote');
    expect(ua.featTitle).toBe('FieldQuote');
    expect(en.appLive).toBe('On App Store & Google Play');
    expect(ua.appLive).toBe('В App Store і Google Play');
    expect(en.featBody).toBe(
      'Quote on site. Get paid before you leave. An offline-first iOS & Android app for solo contractors: estimates, invoices, PDFs and client signatures right on the job.',
    );
    expect(ua.featBody).toBe(
      'Кошторис на обʼєкті — оплата ще до відʼїзду. Офлайн-застосунок для iOS та Android для контракторів-одинаків: кошториси, інвойси, PDF і підпис клієнта просто на місці.',
    );
    expect(en.appStoreCta).toBe('Download on the App Store');
    expect(ua.appStoreCta).toBe('Завантажити в App Store');
    expect(en.googlePlayCta).toBe('Get it on Google Play');
    expect(ua.googlePlayCta).toBe('Завантажити з Google Play');
    expect(en.workTiles[1]).toMatchObject({
      lbl: 'Own projects',
      title: 'FieldQuote',
      text: 'Offline-first quotes, invoices and client signatures for contractors.',
      metric: 'On App Store & Google Play',
    });
    expect(ua.workTiles[1]).toMatchObject({
      lbl: 'Власні проєкти',
      title: 'FieldQuote',
      text: 'Офлайн-кошториси, інвойси та підпис клієнта для контракторів.',
      metric: 'В App Store і Google Play',
    });
    expect(en.prof[0]).toEqual({ k: 'Now', v: 'FieldQuote — my own app, live on App Store & Google Play' });
    expect(ua.prof[0]).toEqual({ k: 'Зараз', v: 'FieldQuote — мій застосунок, уже в App Store і Google Play' });
    expect(en.jobs[0]?.bullets[0]).toContain('Shipped FieldQuote solo to the App Store and Google Play');
    expect(ua.jobs[0]?.bullets[0]).toContain('Самостійно випустив FieldQuote в App Store і Google Play');
    expect(en.appScreenAlts).toEqual({
      left: 'FieldQuote — estimate screen',
      center: 'FieldQuote — home screen',
      right: 'FieldQuote — preview and client signature',
    });
    expect(ua.appScreenAlts).toEqual({
      left: 'FieldQuote — екран кошторису',
      center: 'FieldQuote — головний екран',
      right: 'FieldQuote — перегляд і підпис клієнта',
    });
  });

  it('зберігає нерозривні пробіли з макета', () => {
    expect(dictionaries.en.cases[2].metric).toBe('10–20 s → <1 s');
    expect(dictionaries.en.istats[0].v).toBe('3.5+ yrs');
    expect(dictionaries.ua.istats[1].v).toBe('1 000+');
    expect(dictionaries.ua.istats[2].v).toBe('~7 днів');
  });

  it('має заголовок і досвід з резюме без старого стажу «4 роки»', () => {
    // Словники обох мов
    const { en, ua } = dictionaries;
    expect(en.hl).toEqual(['React / Next.js Developer', 'TypeScript', 'Vue.js', 'Node.js']);
    expect(ua.hl).toEqual(['React / Next.js розробник', 'TypeScript', 'Vue.js', 'Node.js']);
    expect(en.jobs.map((job) => job.period)).toEqual(['Nov 2025 – Present', 'May 2023 – Jun 2026']);
    expect(ua.jobs.map((job) => job.period)).toEqual(['лист. 2025 – дотепер', 'трав. 2023 – черв. 2026']);
    for (const dict of Object.values(dictionaries)) {
      expect(dict.jobs.map((job) => job.bullets.length)).toEqual([3, 6]);
      // Усі тексти словника з нерозривними пробілами, заміненими на звичайні
      const texts = JSON.stringify(dict).replaceAll('\u00a0', ' ');
      expect(texts).not.toMatch(/(?<![\d.,])4 (years|yrs|роки|років)/i);
      expect(texts).toMatch(/3[.,]5\+/);
    }
  });

  it('не містить номера телефону в жодному тексті', () => {
    for (const dict of Object.values(dictionaries)) {
      expect(JSON.stringify(dict)).not.toMatch(/\+38|\b0\d{2}[\s)-]*\d{3}[\s-]?\d{2}[\s-]?\d{2}\b/);
    }
  });

  it('має заголовки вкладок для кожної сторінки й коди мови html', () => {
    expect(dictionaries.en.titles).toEqual({
      home: 'Bohdan Hnidenko — React / Next.js Developer · TypeScript · Vue.js · Node.js',
      work: 'Work — Bohdan Hnidenko',
      about: 'About — Bohdan Hnidenko',
      courses: 'Courses — Bohdan Hnidenko',
      contact: 'Contact — Bohdan Hnidenko',
    });
    expect(dictionaries.ua.titles).toEqual({
      home: 'Богдан Гніденко — React / Next.js розробник · TypeScript · Vue.js · Node.js',
      work: 'Роботи — Богдан Гніденко',
      about: 'Про мене — Богдан Гніденко',
      courses: 'Курси — Богдан Гніденко',
      contact: 'Контакти — Богдан Гніденко',
    });
    expect(htmlLang).toEqual({ en: 'en', ua: 'uk' });
  });
});
