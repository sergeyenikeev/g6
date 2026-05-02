# Соответствие требованиям публикации

## Проверенная официальная документация

Проверены страницы:

- https://yandex.ru/dev/games/doc/ru/sdk
- https://yandex.ru/dev/games/doc/ru/sdk/sdk-about
- https://yandex.ru/dev/games/doc/ru/sdk/sdk-game-events
- https://yandex.ru/dev/games/doc/ru/sdk/sdk-adv
- https://yandex.ru/dev/games/doc/ru/concepts/requirements
- https://yandex.ru/dev/games/doc/ru/concepts/moderation
- https://yandex.ru/dev/games/doc/ru/concepts/quick-start
- https://yandex.ru/dev/games/doc/ru/console/add-new-game/draft
- https://yandex.ru/dev/games/doc/ru/console/adv-monetization
- https://yandex.ru/dev/games/doc/ru/requirements/1/10
- https://yandex.ru/dev/games/doc/ru/requirements/1/12
- https://yandex.ru/dev/games/doc/ru/requirements/1/14
- https://yandex.ru/dev/games/doc/ru/requirements/1/19
- https://yandex.ru/dev/games/doc/ru/requirements/3/6
- https://yandex.ru/dev/games/doc/ru/requirements/4/4
- https://yandex.ru/dev/games/doc/ru/requirements/5/1/3

## Как проект соответствует

Проект работает как статический desktop web архив. В production-архиве `index.html` находится в корне. Сервер, backend, внешняя база данных, мультиплеер, UGC, чат, сторонняя авторизация и внешние API не используются.

## SDK

В `index.html` подключён `/sdk.js` до основного module-скрипта. В коде SDK изолирован в `src/sdk/yandexSdk.ts`. Локальная разработка использует mock при отсутствии `window.YaGames`, поэтому игра запускается без ошибок вне платформы.

## I18N

После `YaGames.init()` игра читает `ysdk.environment.i18n.lang` через SDK-адаптер и передаёт язык в модуль `src/localization/i18n.ts`. В MVP доступен русский словарь, поэтому неподдержанные значения безопасно используют русский fallback. Это сохраняет русскоязычный MVP и одновременно задействует SDK I18N.

## Game Ready

`LoadingAPI.ready()` вызывается один раз через адаптер после инициализации приложения, отрисовки главного меню и готовности UI к взаимодействию. Повторный вызов защищён флагом.

## Gameplay API

`GameplayAPI.start()` вызывается при старте активного уровня и после возврата из паузы. `GameplayAPI.stop()` вызывается в меню, паузе, результате, при уходе вкладки в скрытое состояние и перед полноэкранной рекламой.

## Реклама

Реализован `AdsService` и `AdPolicy`. Используется только полноэкранная реклама через SDK. Показы разрешены после завершения уровня, завершения серии на время и в других логических паузах. Реклама не вызывается в активном игровом процессе.

## Почему нет покупок и rewarded video

В игре нет магазина, валюты, покупок, наград за рекламу, кнопок просмотра рекламы и rewarded video. Это снижает риски модерации и соответствует выбранному MVP.

## Платформы в черновике

Для MVP нужно выбрать desktop web. Мобильные платформы не заявлять до отдельной адаптации touch-управления и мобильного layout.

## Языки в черновике

Выбрать русский язык. Пользовательские строки игры, описание и промоматериалы подготовлены на русском.

## Риски модерации

Остались внешние ручные риски: корректно включить монетизацию в Консоли разработчика, проверить загрузку `/sdk.js` внутри песочницы платформы, загрузить русские промоматериалы без лишних брендов и выбрать только фактически поддерживаемые платформы.

## Что сделать вручную

Создать черновик, загрузить ZIP, выбрать desktop web, выбрать русский язык, загрузить иконку 512x512, обложку 800x470 и скриншоты из `promo`, включить полноэкранную рекламу, проверить запуск в черновике и отправить на модерацию.

## Конфликты

Конфликтов между ТЗ и официальной документацией не найдено. При публикации источником истины остаётся актуальная документация платформы.
