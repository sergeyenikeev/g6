import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

mkdirSync('promo', { recursive: true });

async function renderPng(width, height, drawScript, file) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<canvas id="canvas" width="${width}" height="${height}"></canvas>`);
  const dataUrl = await page.evaluate((script) => {
    const canvas = document.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const fn = new Function('ctx', 'canvas', script);
    fn(ctx, canvas);
    return canvas.toDataURL('image/png');
  }, drawScript);
  await browser.close();
  writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
}

const common = `
const bg = '#07131f';
const bg2 = '#102434';
const ring = '#2a5d76';
const ringSoft = 'rgba(42,93,118,0.42)';
const light = '#ffe48a';
const exit = '#67d4ff';
function clear() {
  const gradient = ctx.createRadialGradient(canvas.width * 0.52, canvas.height * 0.45, 40, canvas.width * 0.52, canvas.height * 0.45, canvas.width * 0.75);
  gradient.addColorStop(0, '#183e52');
  gradient.addColorStop(0.55, bg2);
  gradient.addColorStop(1, bg);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}
function circle(x, y, r, color, blur = 0) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function ringStroke(x, y, r, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}
function line(x1, y1, x2, y2, w, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = color === light ? 16 : 0;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}
function orbit(cx, cy, scale) {
  circle(cx, cy, 18 * scale, light, 22);
  [44, 72, 100, 128].forEach((r, i) => ringStroke(cx, cy, r * scale, (10 - i * 0.9) * scale, ringSoft));
  line(cx, cy, cx, cy - 72 * scale, 10 * scale, light);
  line(cx, cy - 72 * scale, cx + 72 * scale, cy - 72 * scale, 10 * scale, light);
  line(cx + 72 * scale, cy - 72 * scale, cx + 126 * scale, cy, 10 * scale, light);
  line(cx, cy, cx - 62 * scale, cy + 62 * scale, 8 * scale, light);
  line(cx - 62 * scale, cy + 62 * scale, cx - 112 * scale, cy + 52 * scale, 8 * scale, light);
  circle(cx + 134 * scale, cy, 13 * scale, exit, 16);
  circle(cx - 118 * scale, cy + 52 * scale, 10 * scale, exit, 13);
}
function label(text, x, y, size, color = '#eff8ff', weight = 800) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(text, x, y);
}
function pill(text, x, y, w) {
  ctx.fillStyle = 'rgba(14,37,53,0.92)';
  ctx.strokeStyle = 'rgba(157,214,235,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 54, 8);
  ctx.fill();
  ctx.stroke();
  label(text, x + 18, y + 14, 22, '#eff8ff', 700);
}
`;

await renderPng(
  512,
  512,
  `${common}
clear();
orbit(246, 264, 1.38);
`,
  'promo/icon-512.png',
);

await renderPng(
  800,
  470,
  `${common}
clear();
orbit(262, 248, 1.08);
label('Орбитальные', 430, 112, 42, '#ffffff', 900);
label('кольца', 430, 164, 50, light, 900);
label('Поверни орбиты —', 430, 244, 25, '#bfe4f2', 700);
label('открой путь свету', 430, 276, 25, '#bfe4f2', 700);
`,
  'promo/cover-800x470.png',
);

for (const [index, exits] of [
  [1, 2],
  [2, 3],
  [3, 4],
]) {
  await renderPng(
    1600,
    900,
    `${common}
clear();
label('Орбитальные кольца', 72, 48, 34, '#ffffff', 850);
label('Ходы', 700, 54, 25, '#bfe4f2', 700);
label('${index * 3}', 790, 50, 34, light, 850);
label('Лучший результат', 900, 54, 24, '#bfe4f2', 700);
pill('Отменить', 1210, 42, 132);
pill('Заново', 1356, 42, 122);
pill('Пауза', 1492, 42, 96);
orbit(800, 514, 1.72);
${Array.from({ length: exits }, (_, i) => `circle(${590 + i * 140}, ${720 - (i % 2) * 120}, 22, exit, 18);`).join('\n')}
`,
    `promo/screenshot-${index}.png`,
  );
}

console.log('Promo assets generated');
