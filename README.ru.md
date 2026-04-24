# Замкни контур: Вырежи лишнее

Минималистичная desktop puzzle-arcade на сетке для публикации как статический web build. Игрок мышью ведёт замкнутый контур по узлам, оставляет синие точки внутри, выносит красные наружу и старается сделать фигуру как можно компактнее.

## Что внутри

- `Путь`: 36 вручную собранных уровней.
- `Бесконечный`: процедурные раскладки по seed.
- Canvas 2D для поля и DOM/CSS для интерфейса.
- Локальные сохранения через `localStorage`.
- Интеграция Yandex Games SDK с production `/sdk.js` и безопасным локальным mock-режимом.
- Только полноэкранные объявления в логических паузах.
- Полностью русскоязычный UI.
- Мягкая runtime-защита desktop-only: при окне меньше `1024 x 576` или touch-only окружении показывается экран несовместимости.

## Команды

```bash
npm install
npm run dev
npm run build
npm run preview
npm run lint
npm run check
npm run test
npm run test:unit
npm run test:integration
npm run test:e2e
npm run coverage
npm run generate:assets
npm run generate:promo
```

## Локальная разработка

- Обычный локальный запуск идёт в mock-режиме SDK автоматически.
- Для скрытой диагностики можно открыть `?debug=1`.
- Для просмотра эталонного контура при внутренней проверке можно добавить `?showIdeal=1`.
- На неподходящем окне или touch-only окружении игра не запускает геймплей, а показывает объясняющий desktop-only экран.

## Production и архив

- Production build лежит в `dist/`.
- В корне сборки остаётся `index.html`.
- В production-коде SDK подключается через `/sdk.js` строго после загрузки скрипта.
- Для локальной проверки production-сборки можно временно открыть build с `?sdk=mock`.
- Готовый zip для загрузки в draft можно положить в `release/`.

## Структура

```text
src/
  app/            состояние и контроллер
  core/           геометрия, scoring, endless, layout, runtime support
  render/         Canvas-рендер поля
  ui/             DOM-экраны и шаблоны
  sdk/            Yandex SDK и mock
  ads/            policy показа полноэкранной рекламы
  audio/          процедурный звук
  levels/         путь и DSL уровней
  storage/        localStorage
  localization/   словарь русских строк
  debug/          логгер и глобальные перехваты
tests/
  unit/
  integration/
  e2e/
scripts/
docs/
promo/
assets/generated/
release/
```

## Основные документы

- [GDD](./docs/gdd-ru.md)
- [План разработки](./docs/development-plan-ru.md)
- [Соответствие требованиям](./docs/yandex-compliance-ru.md)
- [Уникальность](./docs/uniqueness-ru.md)
- [Монетизация](./docs/monetization-plan-ru.md)
- [Публикация](./docs/publication-notes-ru.md)
- [План тестирования](./docs/test-plan-ru.md)
- [Отчёт по тестам](./docs/test-report-ru.md)
- [QA-чеклист](./docs/qa-checklist-ru.md)

## Важные технические решения

- Core logic не зависит от DOM и тестируется отдельно.
- Если игра не на платформе, используется `MockYandexSdk`.
- `LoadingAPI.ready()` вызывается после первого интерактивного рендера и без собственного loading screen поверх интерфейса.
- `GameplayAPI.start()/stop()` синхронизируются с реальным входом в геймплей, меню, паузой, рекламой и desktop-only guard.
- Звук останавливается при сворачивании, рекламе и при неподходящей desktop-среде.

## Сгенерированные материалы

- Аудио-ассеты: `assets/generated/audio/`
- Иконка, cover, скриншоты: `promo/`
- Русские публичные тексты: `promo/public-texts-ru.md`
