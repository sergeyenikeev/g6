import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

import { chromium } from '@playwright/test';

/** Должно совпадать с `<title>` в index.html (требование Яндекс Игр 5.1.3). */
const GAME_TITLE = 'Замкни контур: Вырежи лишнее';

const distDir = path.resolve('dist');
const promoDir = path.resolve('promo');
const shotsDir = path.join(promoDir, 'screenshots');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  throw new Error('Сначала выполните сборку: dist/index.html не найден.');
}

fs.mkdirSync(shotsDir, { recursive: true });

const server = http.createServer((request, response) => {
  const rawPath = request.url?.split('?')[0] ?? '/';
  const safePath = rawPath === '/' ? '/index.html' : rawPath;
  const filePath = path.join(distDir, safePath);
  if (!filePath.startsWith(distDir) || !fs.existsSync(filePath)) {
    response.statusCode = 404;
    response.end('not found');
    return;
  }

  const type = mimeFor(filePath);
  response.setHeader('Content-Type', type);
  response.end(fs.readFileSync(filePath));
});

await new Promise((resolve) => server.listen(4322, '127.0.0.1', resolve));

const browser = await chromium.launch({ headless: true });

try {
  await renderPoster(browser);
  await renderGameScreens(browser);
} finally {
  await browser.close();
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
}

console.log('Промоматериалы готовы в папке promo/.');

async function renderPoster(browserInstance) {
  const page = await browserInstance.newPage({ viewport: { width: 800, height: 470 } });
  await page.setContent(`
    <style>
      html, body { margin: 0; font-family: 'Segoe UI', 'Trebuchet MS', sans-serif; background: #e7eef5; }
      .cover {
        width: 800px;
        height: 470px;
        position: relative;
        overflow: hidden;
        background:
          linear-gradient(90deg, rgba(16, 37, 63, 0.08), transparent 44%),
          linear-gradient(135deg, #f6fbff 0%, #d6e2ed 100%);
      }
      .board {
        position: absolute;
        left: 0;
        top: 70px;
        width: 462px;
        height: 330px;
        background: linear-gradient(180deg, #17385a, #10253f);
      }
      .grid {
        position: absolute;
        inset: 24px;
        background:
          linear-gradient(rgba(216, 241, 255, 0.08) 1px, transparent 1px) 0 0 / 50px 50px,
          linear-gradient(90deg, rgba(216, 241, 255, 0.08) 1px, transparent 1px) 0 0 / 50px 50px;
      }
      .loop {
        position: absolute;
        left: 108px;
        top: 92px;
        width: 150px;
        height: 150px;
        border: 10px solid #79d3ff;
        box-shadow: 0 0 0 10px rgba(121, 211, 255, 0.18) inset;
      }
      .dot {
        position: absolute;
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: #79d3ff;
        border: 3px solid #d8f1ff;
      }
      .dot.a { left: 160px; top: 156px; }
      .dot.b { left: 210px; top: 156px; }
      .hazard {
        position: absolute;
        width: 34px;
        height: 34px;
        left: 300px;
        top: 190px;
        background: #ff8e6b;
        transform: rotate(45deg);
      }
      .title {
        position: absolute;
        right: 30px;
        top: 74px;
        width: 288px;
        color: #10253f;
      }
      h1 {
        margin: 0 0 18px;
        font-size: 48px;
        line-height: 0.95;
      }
      .icon-wrap {
        width: 512px;
        height: 512px;
        position: relative;
        overflow: hidden;
        background: linear-gradient(180deg, #17385a, #10253f);
      }
      .icon-panel {
        position: absolute;
        inset: 0;
        background:
          linear-gradient(rgba(216, 241, 255, 0.1) 1px, transparent 1px) 0 0 / 64px 64px,
          linear-gradient(90deg, rgba(216, 241, 255, 0.1) 1px, transparent 1px) 0 0 / 64px 64px;
      }
      .icon-panel .loop { left: 116px; top: 118px; width: 172px; height: 172px; border-width: 16px; }
      .icon-panel .dot.a { left: 170px; top: 178px; width: 34px; height: 34px; }
      .icon-panel .dot.b { left: 230px; top: 178px; width: 34px; height: 34px; }
      .icon-panel .hazard { left: 352px; top: 298px; width: 52px; height: 52px; }
      .icon-title {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        padding: 20px 16px 22px;
        background: linear-gradient(180deg, transparent, rgba(16, 37, 63, 0.88));
        color: #e8f4ff;
        font-size: 34px;
        font-weight: 700;
        line-height: 1.12;
        text-align: center;
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
      }
    </style>
    <div class="cover" id="cover">
      <div class="board">
        <div class="grid"></div>
        <div class="loop"></div>
        <div class="dot a"></div>
        <div class="dot b"></div>
        <div class="hazard"></div>
      </div>
      <div class="title">
        <h1>${GAME_TITLE.replace(': ', ':<br>')}</h1>
      </div>
    </div>
    <div class="icon-wrap" id="icon" style="display:none">
      <div class="icon-panel">
        <div class="loop"></div>
        <div class="dot a"></div>
        <div class="dot b"></div>
        <div class="hazard"></div>
      </div>
      <div class="icon-title">${GAME_TITLE.replace(': ', ':<br>')}</div>
    </div>
  `);

  await page.locator('#cover').screenshot({ path: path.join(promoDir, 'cover-800x470.png') });
  await page.setViewportSize({ width: 512, height: 512 });
  await page.locator('#cover').evaluate((element) => {
    element.setAttribute('style', 'display:none');
  });
  await page.locator('#icon').evaluate((element) => {
    element.setAttribute('style', 'display:grid');
  });
  await page.locator('#icon').screenshot({ path: path.join(promoDir, 'icon-512x512.png') });
  await page.close();
}

async function renderGameScreens(browserInstance) {
  const page = await browserInstance.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto('http://127.0.0.1:4322/?sdk=mock', { waitUntil: 'networkidle' });
  await page.locator('[data-action="play"]').click();
  await page.locator('[data-action="path"]').click();
  await page.screenshot({ path: path.join(shotsDir, 'desktop-gameplay-1.png') });

  await page.evaluate(() => globalThis.window.__konturTestApi?.solveCurrentLevel?.());
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(shotsDir, 'desktop-result-1.png') });

  await page.goto('http://127.0.0.1:4322/?sdk=mock', { waitUntil: 'networkidle' });
  await page.locator('[data-action="play"]').click();
  await page.locator('[data-action="endless"]').click();
  await page.screenshot({ path: path.join(shotsDir, 'desktop-endless-1.png') });

  await page.close();
}

function mimeFor(filePath) {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.js')) return 'application/javascript; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.svg')) return 'image/svg+xml';
  if (filePath.endsWith('.png')) return 'image/png';
  return 'application/octet-stream';
}
