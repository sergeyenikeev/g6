import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import JSZip from 'jszip';

const zip = new JSZip();
const root = 'dist';

function assertSafePath(path) {
  if (/\s/.test(path)) throw new Error(`Path contains spaces: ${path}`);
  if (/[А-Яа-яЁё]/.test(path)) throw new Error(`Path contains Cyrillic: ${path}`);
}

function addDir(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(root, full).replaceAll('\\', '/');
    assertSafePath(rel);
    const stat = statSync(full);
    if (stat.isDirectory()) addDir(full);
    else zip.file(rel, readFileSync(full));
  }
}

addDir(root);
if (!zip.file('index.html')) throw new Error('index.html missing in zip root');
mkdirSync('release', { recursive: true });
const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } });
writeFileSync('release/orbital-rings-yandex.zip', buffer);
writeFileSync(
  'release/checklist-ru.md',
  [
    '# Чеклист релиза',
    '',
    '- index.html находится в корне архива.',
    '- В путях архива нет пробелов и кириллицы.',
    '- Сервер и внешняя база данных не требуются.',
    '- Пользовательские тексты в игре на русском языке.',
    '- Покупки и реклама с вознаграждением отсутствуют.',
    '- Полноэкранная реклама вызывается только в логических паузах.',
    '- 40 уровней, режим на время и задача дня реализованы.',
    '- SDK подключается до инициализации на production-хосте.',
    '- Локальный запуск использует mock SDK без внешних запросов.',
    '- Layout проверен на целевых desktop-разрешениях.',
    '- Промоматериалы лежат в папке promo.',
    '- Перед отправкой нужно проверить черновик в Консоли разработчика.',
  ].join('\n'),
);
console.log(`Created release/orbital-rings-yandex.zip (${buffer.length} bytes)`);
