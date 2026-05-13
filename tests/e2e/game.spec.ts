import { expect, test } from '@playwright/test';

const resolutions = [
  { width: 1024, height: 576 },
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1600, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
];

test.beforeEach(async ({ page }) => {
  await page.goto('/?sdk=mock', { waitUntil: 'networkidle' });
});

test('blocks the browser context menu on right click', async ({ page }) => {
  const prevented = await page.evaluate(
    () =>
      new Promise<boolean>((resolve) => {
        document.addEventListener('contextmenu', (event) => resolve(event.defaultPrevented), {
          once: true,
        });
        document.body.dispatchEvent(
          new MouseEvent('contextmenu', {
            bubbles: true,
            cancelable: true,
            button: 2,
          }),
        );
      }),
  );

  expect(prevented).toBe(true);
});

test('blocks browser selection and dragging inside the game surface', async ({ page }) => {
  await page.locator('[data-action="play"]').click();
  await page.locator('[data-action="path"]').click();

  const blocked = await page.evaluate(() => {
    const app = document.querySelector('#app');
    const canvas = document.querySelector('[data-role="board-canvas"]');
    if (!app || !canvas) {
      throw new Error('Game surface was not rendered.');
    }

    const fire = (target: Element, eventName: string) => {
      const event = new Event(eventName, { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const contextMenu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
    canvas.dispatchEvent(contextMenu);

    const canvasStyle = window.getComputedStyle(canvas);

    return {
      appSelectStart: fire(app, 'selectstart'),
      canvasSelectStart: fire(canvas, 'selectstart'),
      canvasDragStart: fire(canvas, 'dragstart'),
      canvasContextMenu: contextMenu.defaultPrevented,
      canvasTouchAction: canvasStyle.touchAction,
      canvasUserSelect: canvasStyle.userSelect,
    };
  });

  expect(blocked).toMatchObject({
    appSelectStart: true,
    canvasSelectStart: true,
    canvasDragStart: true,
    canvasContextMenu: true,
    canvasTouchAction: 'none',
    canvasUserSelect: 'none',
  });
});

test('keeps gameplay readable across desktop resolutions', async ({ page }) => {
  for (const viewport of resolutions) {
    await page.setViewportSize(viewport);
    await page.goto('/?sdk=mock', { waitUntil: 'networkidle' });
    await page.locator('[data-action="play"]').click();
    await page.locator('[data-action="path"]').click();

    const metrics = await page.evaluate(() => window.__konturTestApi?.layout?.() ?? {});
    const board = metrics['board-panel'];
    const side = metrics['side-panel'];

    expect(board).toBeTruthy();
    expect(side).toBeTruthy();
    if (!board || !side) {
      throw new Error('Failed to collect layout metrics.');
    }

    expect(board.width * board.height).toBeGreaterThan(viewport.width * viewport.height * 0.48);
    expect(side.left).toBeGreaterThanOrEqual(board.right - 1);
    expect(side.top).toBeGreaterThanOrEqual(board.top - 1);
    expect(side.bottom).toBeLessThanOrEqual(board.bottom + 1);

    const pageMetrics = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      clientHeight: document.documentElement.clientHeight,
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      bodyScrollWidth: document.body.scrollWidth,
      bodyScrollHeight: document.body.scrollHeight,
    }));

    expect(pageMetrics.scrollWidth).toBeLessThanOrEqual(pageMetrics.clientWidth + 1);
    expect(pageMetrics.bodyScrollWidth).toBeLessThanOrEqual(pageMetrics.clientWidth + 1);
    expect(pageMetrics.scrollHeight).toBeLessThanOrEqual(pageMetrics.clientHeight + 1);
    expect(pageMetrics.bodyScrollHeight).toBeLessThanOrEqual(pageMetrics.clientHeight + 1);
  }
});

test('renders only Russian text in the visible UI', async ({ page }) => {
  const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  expect(text).not.toMatch(/[A-Za-z]{2,}/);
});

test('settings sound controls unlock audio and toggle music', async ({ page }) => {
  await page.locator('[data-action="settings"]').click();

  await expect
    .poll(() => page.evaluate(() => window.__konturTestApi?.audioDiagnostics?.().unlocked ?? false))
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__konturTestApi?.audioDiagnostics?.().musicActive ?? false))
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => Number(window.__konturTestApi?.audioDiagnostics?.().musicStep ?? 0)))
    .toBeGreaterThan(0);

  await page.locator('[data-toggle="musicEnabled"]').click();
  await expect
    .poll(() => page.evaluate(() => window.__konturTestApi?.audioDiagnostics?.().musicActive ?? true))
    .toBe(false);

  await page.locator('[data-toggle="musicEnabled"]').click();
  await expect
    .poll(() => page.evaluate(() => window.__konturTestApi?.audioDiagnostics?.().musicActive ?? false))
    .toBe(true);
});

test('shows a desktop-only guard below the minimum supported viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 560 });
  await page.goto('/?sdk=mock', { waitUntil: 'networkidle' });

  const guard = page.locator('[data-role="desktop-guard"]');
  await expect(guard).toBeVisible();
  await expect(guard).toContainText('Нужен широкий экран');

  await page.setViewportSize({ width: 1024, height: 576 });
  await page.waitForTimeout(50);
  await expect(guard).toBeHidden();
});

test('allows solving a level with real mouse input', async ({ page }) => {
  await page.locator('[data-action="play"]').click();
  await page.locator('[data-action="path"]').click();

  const canvas = page.locator('[data-role="board-canvas"]');
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();

  const localPoints = await page.evaluate(() => window.__konturTestApi?.idealPixels?.() ?? []);
  const points = localPoints.map((point: { x: number; y: number }) => ({
    x: (box?.x ?? 0) + point.x,
    y: (box?.y ?? 0) + point.y,
  }));

  const [first, ...rest] = points;
  expect(first).toBeTruthy();
  if (!first) {
    throw new Error('Level contour was not found.');
  }

  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  for (const point of rest) {
    await page.mouse.move(point.x, point.y, { steps: 3 });
  }
  await page.mouse.up();

  await expect(page.locator('.result-card')).toBeVisible();
});

test('shows required contour nodes after the midgame path', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem(
      'zamkni-kontur-save-v1',
      JSON.stringify({
        version: 1,
        preferences: { soundEnabled: true, musicEnabled: true, adsEnabled: false },
        pathUnlocked: 27,
        pathBestScores: {},
        pathMedals: {},
        endlessBestScore: 0,
        endlessBestSeed: null,
      }),
    );
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('[data-action="play"]').click();
  await page.locator('[data-action="path"]').click();

  const requiredNodes = await page.evaluate(() => window.__konturTestApi?.state?.().session?.level.requiredNodes ?? []);
  const requiredEdges = await page.evaluate(() => window.__konturTestApi?.state?.().session?.level.requiredEdges ?? []);
  const blockedNodes = await page.evaluate(() => window.__konturTestApi?.state?.().session?.level.blockedNodes ?? []);

  expect(blockedNodes).toHaveLength(3);
  expect(requiredNodes).toHaveLength(4);
  expect(requiredEdges).toHaveLength(3);
  await expect(page.locator('.legend-card')).toContainText('Чёрные узлы не трогать.');
  await expect(page.locator('.legend-card')).toContainText('Жёлтые узлы пройти линией.');
  await expect(page.locator('.legend-card')).toContainText('Оранжевые рёбра пройти линией.');
  await expect(page.locator('.metrics-card')).toContainText('Опоры');
  await expect(page.locator('.metrics-card')).toContainText('Рёбра');
  await expect(page.locator('.metrics-card')).toContainText('0/4');
  await expect(page.locator('.metrics-card')).toContainText('0/3');

  await page.evaluate(() => window.__konturTestApi?.solveCurrentLevel?.());
  const resultCard = page.locator('.result-card');
  await expect(resultCard).toBeVisible();
  await expect(resultCard).toContainText('Опоры');
  await expect(resultCard).toContainText('Рёбра');
  await expect(resultCard).toContainText('4/4');
  await expect(resultCard).toContainText('3/3');
});

test('keeps the result card inside the viewport on the smallest desktop target', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 576 });
  await page.goto('/?sdk=mock', { waitUntil: 'networkidle' });
  await page.locator('[data-action="play"]').click();
  await page.locator('[data-action="path"]').click();
  await page.evaluate(() => window.__konturTestApi?.solveCurrentLevel?.());

  const resultCard = page.locator('.result-card');
  await expect(resultCard).toBeVisible();

  const viewport = page.viewportSize();
  const box = await resultCard.boundingBox();
  expect(viewport).not.toBeNull();
  expect(box).not.toBeNull();
  if (!viewport || !box) {
    throw new Error('Failed to measure result card bounds.');
  }

  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
});

test('calls fullscreen ads only in logical pauses and restores state', async ({ page }) => {
  await page.locator('[data-action="play"]').click();
  await page.locator('[data-action="path"]').click();

  await page.evaluate(() => window.__konturTestApi?.setMockAdScenario?.(10, true));
  expect(await page.evaluate(() => window.__konturTestApi?.sdkDiagnostics?.().fullscreenCalls ?? 0)).toBe(0);

  for (let index = 0; index < 3; index += 1) {
    await page.evaluate(() => window.__konturTestApi?.solveCurrentLevel?.());
    await expect(page.locator('.result-card')).toBeVisible();
    await page.locator('[data-action="next"]').click();
    await page.waitForTimeout(30);
  }

  expect(await page.evaluate(() => window.__konturTestApi?.sdkDiagnostics?.().fullscreenCalls ?? 0)).toBe(1);
  expect(await page.evaluate(() => window.__konturTestApi?.state?.().screen)).toBe('game');
});

test('pauses and resumes when the document visibility changes', async ({ page }) => {
  await page.locator('[data-action="play"]').click();
  await page.locator('[data-action="path"]').click();

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await page.evaluate(() => window.__konturTestApi?.state?.().paused)).toBe(true);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await page.evaluate(() => window.__konturTestApi?.state?.().paused)).toBe(false);
});
