import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

import { chromium } from '@playwright/test';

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
          radial-gradient(circle at top right, rgba(121, 211, 255, 0.35), transparent 28%),
          linear-gradient(135deg, #f6fbff 0%, #d6e2ed 100%);
      }
      .board {
        position: absolute;
        left: 36px;
        top: 88px;
        width: 448px;
        height: 320px;
        border-radius: 30px;
        background: linear-gradient(180deg, #17385a, #10253f);
        box-shadow: 0 18px 42px rgba(13, 28, 44, 0.18);
      }
      .grid {
        position: absolute;
        inset: 20px;
        border-radius: 24px;
        background:
          linear-gradient(rgba(216, 241, 255, 0.08) 1px, transparent 1px) 0 0 / 54px 54px,
          linear-gradient(90deg, rgba(216, 241, 255, 0.08) 1px, transparent 1px) 0 0 / 54px 54px;
      }
      .loop {
        position: absolute;
        left: 118px;
        top: 108px;
        width: 162px;
        height: 162px;
        border: 10px solid #79d3ff;
        border-radius: 8px;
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
        left: 312px;
        top: 210px;
        background: #ff8e6b;
        transform: rotate(45deg);
        border-radius: 6px;
      }
      .title {
        position: absolute;
        right: 42px;
        top: 82px;
        width: 286px;
        color: #10253f;
      }
      h1 {
        margin: 0 0 18px;
        font-size: 52px;
        line-height: 0.95;
      }
      p {
        margin: 0 0 24px;
        color: #4f6277;
        font-size: 22px;
        line-height: 1.35;
      }
      .chip {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 12px 18px;
        border-radius: 999px;
        background: rgba(16, 37, 63, 0.08);
        color: #10253f;
        font-weight: 700;
      }
      .icon-wrap {
        width: 512px;
        height: 512px;
        display: grid;
        place-items: center;
        background:
          radial-gradient(circle at top right, rgba(121, 211, 255, 0.35), transparent 28%),
          linear-gradient(135deg, #f6fbff 0%, #d6e2ed 100%);
      }
      .icon-panel {
        width: 376px;
        height: 376px;
        border-radius: 72px;
        position: relative;
        background: linear-gradient(180deg, #17385a, #10253f);
        box-shadow: 0 22px 54px rgba(13, 28, 44, 0.2);
      }
      .icon-panel .loop { left: 80px; top: 78px; width: 136px; height: 136px; border-width: 14px; }
      .icon-panel .dot.a { left: 121px; top: 124px; }
      .icon-panel .dot.b { left: 169px; top: 124px; }
      .icon-panel .hazard { left: 258px; top: 202px; width: 42px; height: 42px; }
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
        <h1>Замкни контур:<br>Вырежи лишнее</h1>
        <p>Логическая отсечка по узлам сетки. Чисто, быстро, без лишнего шума.</p>
        <div class="chip">Синие внутри • Красные снаружи</div>
      </div>
    </div>
    <div class="icon-wrap" id="icon" style="display:none">
      <div class="icon-panel">
        <div class="loop"></div>
        <div class="dot a"></div>
        <div class="dot b"></div>
        <div class="hazard"></div>
      </div>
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
