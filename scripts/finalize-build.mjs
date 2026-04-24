import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  throw new Error(`Файл не найден: ${indexPath}`);
}

let html = fs.readFileSync(indexPath, 'utf8');

html = html.replace(
  /<script\s+type="module"\s+crossorigin\s+src="(\.\/game\.js)"><\/script>/,
  '<script defer src="$1"></script>',
);

fs.writeFileSync(indexPath, html, 'utf8');
