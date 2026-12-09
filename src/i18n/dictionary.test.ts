import { describe, expect, it } from 'vitest';
import { COURSES } from '../data/courses';
import { dictionaries, htmlLang } from './index';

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
    expect(shape(dictionaries.ua)).toEqual(shape(dictionaries.en));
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
      expect(dict.stack).toHaveLength(7);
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
      teaserTitle: 'My own team of AI agents',
      teaserText: 'Orchestrator, builders, pre-tester and QA: one job each, every change reviewed and tested.',
    });
    expect(ua).toMatchObject({
      teaserLbl: 'Моя розробка',
      teaserTitle: 'Моя команда AI-агентів',
      teaserText: 'Оркестратор, розробники, пре-тестер і QA: у кожного одна роль, кожна зміна перевірена й протестована.',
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
    expect(en.jobs[0].bullets[0]).toBe('Own product FieldQuote — live on the App Store and Google Play.');
    expect(ua.jobs[0].bullets[0]).toBe('Власний продукт FieldQuote — уже в App Store і Google Play.');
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
    expect(dictionaries.en.istats[0].v).toBe('4 yrs');
    expect(dictionaries.ua.istats[1].v).toBe('1 000+');
    expect(dictionaries.ua.istats[2].v).toBe('~7 днів');
  });

  it('має заголовки вкладок для кожної сторінки й коди мови html', () => {
    expect(dictionaries.en.titles).toEqual({
      home: 'Bohdan Hnidenko — React / Next.js Developer',
      work: 'Work — Bohdan Hnidenko',
      about: 'About — Bohdan Hnidenko',
      courses: 'Courses — Bohdan Hnidenko',
      contact: 'Contact — Bohdan Hnidenko',
    });
    expect(dictionaries.ua.titles).toEqual({
      home: 'Богдан Гніденко — React / Next.js розробник',
      work: 'Роботи — Богдан Гніденко',
      about: 'Про мене — Богдан Гніденко',
      courses: 'Курси — Богдан Гніденко',
      contact: 'Контакти — Богдан Гніденко',
    });
    expect(htmlLang).toEqual({ en: 'en', ua: 'uk' });
  });
});
