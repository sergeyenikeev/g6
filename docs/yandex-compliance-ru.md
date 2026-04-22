# Соответствие требованиям Яндекс Игр

Ниже зафиксировано, что именно было перепроверено по официальной документации и как проект под это подогнан.

## Какие страницы были сверены

- SDK overview: https://yandex.com/dev/games/doc/en/sdk
- About SDK: https://yandex.com/dev/games/doc/en/sdk/sdk-about
- Loading / Gameplay events: https://yandex.com/dev/games/doc/en/sdk/sdk-game-events
- Ads API: https://yandex.com/dev/games/doc/en/sdk/sdk-adv
- Criteria: https://yandex.com/dev/games/doc/en/concepts/criteria
- Requirements overview: https://yandex.com/dev/games/doc/en/concepts/requirements
- Moderation: https://yandex.com/dev/games/doc/en/concepts/moderation
- Quick start: https://yandex.com/dev/games/doc/en/concepts/quick-start
- Draft materials: https://yandex.com/dev/games/doc/en/console/add-new-game/draft
- 3.6 Game duplicates: https://yandex.com/dev/games/doc/en/requirements/3/6
- 5.1.3 Same name in all materials: https://yandex.com/dev/games/doc/en/requirements/5/1/3
- 1.10 Correct display: https://yandex.com/dev/games/doc/en/requirements/1/10
- 1.12 YAN monetization: https://yandex.com/dev/games/doc/en/requirements/1/12
- 1.14 Technical messages: https://yandex.com/dev/games/doc/en/requirements/1/14
- 1.15 Basic violations: https://yandex.com/dev/games/doc/en/requirements/1/15
- 1.19 SDK methods: https://yandex.com/dev/games/doc/en/requirements/1/19
- 4.4 Ad placement: https://yandex.com/dev/games/doc/en/requirements/4/4

## Как проект им соответствует

### SDK и загрузка

- SDK обязателен и в production подключается только через `/sdk.js`.
- Инициализация происходит только после загрузки скрипта.
- `LoadingAPI.ready()` вызывается после первого полноценного интерактивного рендера, когда loading screen уже снят.
- Если используются `GameplayAPI.start()/stop()`, они вызываются только при реальном входе в геймплей, паузе, меню, результате и рекламе.

### Отсутствие логина и сервера

- Игра не требует авторизации и работает как гость.
- Прогресс хранится локально.
- Сервер, backend и внешние сервисы отсутствуют.

### Звук и сворачивание

- При скрытии вкладки и при pause/resume событиях SDK звук и музыка останавливаются.
- После возврата музыка возобновляется только в безопасном состоянии.

### Монетизация

- Используются только полноэкранные объявления через SDK.
- Нет покупок.
- Нет rewarded video.
- Нет кнопок или обещаний награды за просмотр рекламы.
- Нет сторонней рекламы и нет имитации собственных ad units.

### Правильное размещение рекламы

- Показ рекламы разрешён только в логических паузах.
- В проекте это переход к следующему уровню и возврат в меню после завершения.
- Во время рисования, принятия решения и активного управления реклама не вызывается.
- Перед показом реклама не ломает состояние: прогресс заранее сохранён.

### Корректный display

- UI не использует системный скролл.
- Кнопки и тексты не должны выходить за границы экрана.
- Для desktop-resize добавлены автопроверки layout.
- Игровое поле сделано доминирующим по площади.

### Техническая стабильность

- Есть глобальные перехваты ошибок.
- Есть скрытый debug-режим.
- Есть mock SDK и тесты на lifecycle рекламы и ready.
- Нет технических надписей для игрока.

### Завершённость

- Игра не маркируется как бета, тест или незавершённая версия.
- Есть меню, справка, настройки, результат, путь и endless.
- Есть собственные promo-материалы и публикационные тексты.

### Уникальность и запрет дублей

- Механика не про захват процента поля.
- Нет персонажа, следа, аркадного врага и возврата на базу.
- Отличия от territory-capture описаны отдельно в [uniqueness-ru.md](./uniqueness-ru.md).

### Единое название во всех материалах

- Во всех публичных материалах используется одно и то же имя:
  `Замкни контур: Вырежи лишнее`

## Что проверялось особенно тщательно

- момент вызова `LoadingAPI.ready()`;
- отсутствие показа рекламы в активном рисовании;
- сохранение состояния перед рекламой;
- восстановление после возврата из рекламы;
- отсутствие английских слов в пользовательском интерфейсе;
- отсутствие наложений и обрезаний на desktop-resize;
- идентичность названия игры в UI и promo.

## Что нужно сделать вручную в консоли разработчика

1. Создать draft и указать только desktop platform.
2. Загрузить архив из `dist/` в zip.
3. В Draft заполнить точное имя игры на русском без вариантов и сокращений.
4. Загрузить `promo/icon-512x512.png`, `promo/cover-800x470.png` и `promo/screenshots/*.png`.
5. Включить внутреннюю монетизацию YAN.
6. Проверить, что purchases не настроены и не публикуются.
7. Проверить, что rewarded-механики нигде не включены.
8. Прогнать draft в режиме тестирования и отдельно проверить рекламу, паузу и возврат.
9. При отправке на модерацию оставить комментарий, что игра использует только полноэкранные объявления в логических паузах.
