import { expect, test } from '@playwright/test';

const forbidden = /\b(pipe|puzzle|route|flow|perfect|great|level|score|start|play|menu|settings|sound|music|debug|test|beta|reward|ads)\b/i;
const resolutions = [
  [1024, 576],
  [1280, 720],
  [1280, 1024],
  [1366, 768],
  [1600, 900],
  [1680, 1050],
  [1920, 1080],
  [1920, 1200],
  [2560, 1080],
  [2560, 1440],
  [3840, 2160],
];

const eligibleAdSave = {
  version: 1,
  unlockedLevel: 4,
  levels: {
    'level-01': { completed: true, bestMoves: 1, bestRank: 'ideal' },
    'level-02': { completed: true, bestMoves: 1, bestRank: 'ideal' },
    'level-03': { completed: true, bestMoves: 1, bestRank: 'ideal' },
  },
  timedBest: 0,
  daily: {},
  settings: { sound: false, music: false },
  completedLevels: 3,
  lastAdTime: 0,
};

test.beforeEach(async ({ page }, testInfo) => {
  const seedAdSave = testInfo.title.includes('mock ad');
  await page.addInitScript((save) => {
    localStorage.clear();
    if (save) localStorage.setItem('orbital-rings-save-v1', JSON.stringify(save));
  }, seedAdSave ? eligibleAdSave : null);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?mock_sdk=1');
  await expect(page.getByRole('heading', { name: 'Орбитальные кольца' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('main menu is Russian and SDK ready is sent once', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Играть', exact: true })).toBeVisible();
  const bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toMatch(forbidden);
  await expect.poll(() => page.evaluate(() => window.__orbitTest?.readyCalls)).toBe(1);
});

test('right mouse menu is disabled for moderation', async ({ page }) => {
  const prevented = await page.evaluate(() => {
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
    return !document.dispatchEvent(event);
  });
  expect(prevented).toBe(true);
});

test('first level can be solved and result appears', async ({ page }) => {
  await page.getByRole('button', { name: 'Играть', exact: true }).click();
  await page.locator('[data-level="0"]').click();
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  await page.keyboard.down('Shift');
  await page.mouse.click(box!.x + box!.width / 2 + 75, box!.y + box!.height / 2);
  await page.keyboard.up('Shift');
  await expect(page.getByRole('heading', { name: 'Уровень пройден' })).toBeVisible();
  await expect(page.getByText('Идеально')).toBeVisible();
});

test('mock ad is only called after eligible logical pause', async ({ page }) => {
  await page.getByRole('button', { name: 'Играть', exact: true }).click();
  await page.locator('[data-level="0"]').click();
  const before = await page.evaluate(() => window.__orbitTest?.adCalls ?? 0);
  expect(before).toBe(0);
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  await page.keyboard.down('Shift');
  await page.mouse.click(box!.x + box!.width / 2 + 75, box!.y + box!.height / 2);
  await page.keyboard.up('Shift');
  await expect(page.getByRole('heading', { name: 'Уровень пройден' })).toBeVisible();
  await page.getByRole('button', { name: 'Далее' }).click();
  await expect.poll(() => page.evaluate(() => window.__orbitTest?.adCalls ?? 0)).toBeGreaterThan(0);
});

for (const [width, height] of resolutions) {
  test(`layout has no scroll or clipped controls at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?mock_sdk=1');
    await page.getByRole('button', { name: 'Играть', exact: true }).click();
    await page.locator('[data-level="0"]').click();
    const metrics = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('button')].map((button) => {
        const rect = button.getBoundingClientRect();
        return { width: rect.width, height: rect.height, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      });
      const canvas = document.querySelector('canvas')!.getBoundingClientRect();
      return {
        scrollX: document.documentElement.scrollWidth,
        scrollY: document.documentElement.scrollHeight,
        innerWidth,
        innerHeight,
        buttons,
        canvas: { width: canvas.width, height: canvas.height, top: canvas.top },
      };
    });
    expect(metrics.scrollX).toBeLessThanOrEqual(metrics.innerWidth);
    expect(metrics.scrollY).toBeLessThanOrEqual(metrics.innerHeight);
    expect(metrics.canvas.width).toBeGreaterThan(metrics.innerWidth * 0.45);
    expect(metrics.canvas.height).toBeGreaterThan(metrics.innerHeight * 0.48);
    for (const button of metrics.buttons) {
      expect(button.width).toBeGreaterThanOrEqual(96);
      expect(button.height).toBeGreaterThanOrEqual(44);
      expect(button.left).toBeGreaterThanOrEqual(0);
      expect(button.right).toBeLessThanOrEqual(metrics.innerWidth + 1);
      expect(button.top).toBeGreaterThanOrEqual(0);
      expect(button.bottom).toBeLessThanOrEqual(metrics.innerHeight + 1);
    }
  });
}
