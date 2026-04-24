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
    delete window.YaGames;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    history.replaceState({}, '', '/');
    document.head.innerHTML = '';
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

    window.YaGames = {
      init: vi.fn().mockResolvedValue(instance),
    };

    const sdk = await createPlatformSdk(createLogger(false));

    expect(sdk.mode).toBe('yandex');
    expect(sdk.getLanguage()).toBe('ru');
    expect(sdk.diagnostics()).toMatchObject({
      language: 'ru',
      platformLanguage: 'ru',
    });
  });
});
