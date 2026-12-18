# home-photo-color — фото на головній не сіре

## Мета
Власник: фото на головній (AssemblyHome) не має бути сірим — показувати натуральні кольори, як на About і в BentoHome.

## Сервіси
- web (`.`)

## Факти (деталі: `.pipeline/home-photo-color/context.md`)
- Сірість дає лише `filter: grayscale(1) contrast(1.16) brightness(0.94)` у `.photo`, `src/components/AssemblyHome/AssemblyHome.module.scss` (~рядок 402).
- Інших фільтрів, blend, canvas чи шейдерів для фото немає.

## Рішення (Decisions)
| Питання | Відповідь | Хто питав | Дата |
|---|---|---|---|
| Тестувальник | не потрібен | PM | 2026-12-18 |
| Колір | натуральний: прибрати `grayscale(1)`, решту (contrast, brightness) лишити (assumed) | PM | 2026-12-18 |

## web
Прибрати `grayscale(1)` з фільтра `.photo`; решту стилів, маску й розмітку не чіпати. Оновити зачеплені тести/коментарі й згадки про ч/б у `docs/design/agents-assemble*` лише якщо вони суперечать. Нових `data-testid` немає.

## Критерії приймання
- AC-1: `filter` елемента `photo-img` не містить `grayscale`.
- AC-2: фото на головній з увімкненими ефектами кольорове (канали R, G, B на щоці відрізняються).
- AC-3: решта головної (агенти, рамки, маска фото) без змін.

## Test focus
Лише колір фото на AssemblyHome; BentoHome і About не змінюються.
