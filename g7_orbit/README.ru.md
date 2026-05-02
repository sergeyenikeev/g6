# Орбитальные кольца

«Поверни орбиты — открой путь свету.»

Минималистичная desktop web игра для публикации в каталоге браузерных игр. Игрок поворачивает целые концентрические кольца и синхронизирует световые каналы от центрального ядра к внешним выходам.

## Запуск

```bash
npm install
npm run dev
```

## Сборка

```bash
npm run build
npm run package:yandex
```

Готовый архив: `release/orbital-rings-yandex.zip`.

## Проверки

```bash
npm run test
npm run test:unit
npm run test:integration
npm run test:e2e
npm run coverage
npm run lint
npm run check
```

## Ассеты

```bash
npm run generate:audio
npm run generate:promo
```

Звуки создаются процедурно в `assets/audio`. Промоматериалы создаются локальным генератором в `promo`.

## Структура

- `src/core` — детерминированная модель колец, поворотов, маршрутов и оценок.
- `src/levels` — 40 ручных уровней.
- `src/generator` — seed-генератор для режима на время и задачи дня.
- `src/render` — Canvas 2D отрисовка игрового поля.
- `src/ui` — DOM-интерфейс, экраны, управление.
- `src/sdk` — адаптер SDK и локальный mock.
- `src/ads` — политика и сервис полноэкранной рекламы.
- `src/audio` — процедурный звук и музыка.
- `src/storage` — localStorage с восстановлением после повреждённых данных.
- `docs` — документы для разработки, QA и публикации.
- `promo` — иконка, обложка и скриншоты.
