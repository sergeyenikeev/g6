import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createLogger } from '../../src/debug/logger';
import { MockYandexSdk } from '../../src/sdk/mockYandex';
import { createPlatformSdk } from '../../src/sdk/yandexSdk';

describe('platform sdk fallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    history.replaceState({}, '', '/?sdk=yandex');
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    delete window.YaGames;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    history.replaceState({}, '', '/');
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    delete window.YaGames;
  });

  it('falls back to mock when YaGames.init never resolves', async () => {
    window.YaGames = {
      init: () => new Promise(() => {}),
    };

    const sdkPromise = createPlatformSdk(createLogger(false));
    await vi.advanceTimersByTimeAsync(20_100);
    const sdk = await sdkPromise;

    expect(sdk).toBeInstanceOf(MockYandexSdk);
    expect(sdk.mode).toBe('mock');
  });

  it('creates the yandex adapter when init resolves in time', async () => {
    const instance = {
      environment: {
        i18n: {
          lang: 'en',
        },
      },
      features: {},
      adv: {
        showFullscreenAdv: vi.fn(),
      },
      on: vi.fn(),
      off: vi.fn(),
    };

    window.YaGames = {
      init: vi.fn().mockResolvedValue(instance),
    };

    const sdk = await createPlatformSdk(createLogger(false));

    expect(sdk.mode).toBe('yandex');
    expect(sdk.getLanguage()).toBe('ru');
    expect(sdk.getPlatformLanguage()).toBe('en');
    expect(sdk.diagnostics()).toMatchObject({
      language: 'ru',
      platformLanguage: 'en',
    });
  });

  it('loads /sdk.js dynamically before YaGames.init', async () => {
    const instance = {
      environment: {
        i18n: {
          lang: 'ru',
        },
      },
      features: {},
      adv: {
        showFullscreenAdv: vi.fn(),
      },
      on: vi.fn(),
      off: vi.fn(),
    };

    const sdkPromise = createPlatformSdk(createLogger(false));
    const script = document.body.querySelector<HTMLScriptElement>('script[src="/sdk.js"]');
    expect(script).not.toBeNull();
    expect(script?.async).toBe(true);

    window.YaGames = {
      init: vi.fn().mockResolvedValue(instance),
    };
    script?.dispatchEvent(new Event('load'));

    const sdk = await sdkPromise;
    expect(window.YaGames.init).toHaveBeenCalledTimes(1);
    expect(sdk.mode).toBe('yandex');
  });
});
