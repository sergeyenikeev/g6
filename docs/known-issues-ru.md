# Известные ограничения

- Реальный production-путь `/sdk.js` и живые ad units нужно финально перепроверить уже внутри draft на платформе.
- Процедурный аудио runtime не использует заранее сгенерированные WAV-файлы, хотя воспроизводимые WAV-версии лежат в `assets/generated/audio/`.
- Coverage-отчёт ориентирован на логику. Canvas renderer и production SDK проверяются в основном через integration/e2e и ручной draft smoke-test.
