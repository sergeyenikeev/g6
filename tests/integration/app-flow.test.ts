import { beforeEach, describe, expect, it } from 'vitest';

import { AppController } from '../../src/app/controller';
import { loadSave } from '../../src/storage/saveStore';

async function mountApp(): Promise<HTMLElement> {
  document.body.innerHTML = '<div id="app"></div>';
  const root = document.querySelector<HTMLElement>('#app');
  if (!root) {
    throw new Error('Нет корневого узла.');
  }
  await AppController.bootstrap(root);
  await flush();
  return root;
}

async function flush(): Promise<void> {
  await new Promise((resolve) => window.setTimeout(resolve, 20));
}

function setViewport(width: number, height: number): void {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
}

describe('integration flow', () => {
  beforeEach(() => {
    localStorage.clear();
    setViewport(1280, 720);
  });

  it('boots and calls ready in mock sdk', async () => {
    const root = await mountApp();
    expect(root.textContent).toContain('Замкни контур');
    expect(window.__konturTestApi?.sdkDiagnostics?.().readyCalled).toBe(true);
  });

  it('starts path mode, solves a level and saves progress', async () => {
    const root = await mountApp();

    root.querySelector<HTMLElement>('[data-action="play"]')?.click();
    await flush();
    root.querySelector<HTMLElement>('[data-action="path"]')?.click();
    await flush();
    window.__konturTestApi?.solveCurrentLevel?.();
    await flush();

    expect(root.textContent).toContain('Контур принят');
    expect(loadSave().pathUnlocked).toBe(2);
  });

  it('persists settings through local storage', async () => {
    const root = await mountApp();

    root.querySelector<HTMLElement>('[data-action="settings"]')?.click();
    root.querySelector<HTMLElement>('[data-toggle="soundEnabled"]')?.click();
    await flush();

    expect(loadSave().preferences.soundEnabled).toBe(false);
  });

  it('shows fullscreen ad only after several clears', async () => {
    const root = await mountApp();

    root.querySelector<HTMLElement>('[data-action="play"]')?.click();
    await flush();
    root.querySelector<HTMLElement>('[data-action="path"]')?.click();
    await flush();
    window.__konturTestApi?.setMockAdScenario?.(1, true);

    for (let index = 0; index < 3; index += 1) {
      window.__konturTestApi?.solveCurrentLevel?.();
      await flush();
      root.querySelector<HTMLElement>('[data-action="next"]')?.click();
      await new Promise((resolve) => window.setTimeout(resolve, 5));
    }

    expect(window.__konturTestApi?.sdkDiagnostics?.().fullscreenCalls).toBe(1);
    expect(window.__konturTestApi?.state?.().screen).toBe('game');
  });

  it('shows the desktop compatibility overlay on a narrow viewport', async () => {
    setViewport(1000, 560);
    const root = await mountApp();

    expect(root.textContent).toContain('Нужен широкий экран');
    expect(window.__konturTestApi?.state?.().desktopSupported).toBe(false);
  });
});
