import { describe, expect, it, vi } from 'vitest';
import { MockSdkAdapter, YandexSdkAdapter } from '../../src/sdk/yandexSdk';

describe('sdk adapters', () => {
  it('mock adapter tracks ready, gameplay and ads', async () => {
    const sdk = new MockSdkAdapter();
    await sdk.init();
    sdk.ready();
    sdk.gameplayStart();
    sdk.gameplayStop();
    await new Promise<void>((resolve) => {
      sdk.showFullscreenAd({
        onOpen: () => undefined,
        onClose: () => resolve(),
        onError: () => undefined,
      });
    });
    expect(window.__orbitTest?.readyCalls).toBe(1);
    expect(window.__orbitTest?.adCalls).toBe(1);
    expect(window.__orbitTest?.gameplayStarts).toBe(1);
    expect(window.__orbitTest?.gameplayStops).toBe(1);
  });

  it('production adapter guards ready and forwards callbacks', async () => {
    const ready = vi.fn();
    const start = vi.fn();
    const stop = vi.fn();
    const showFullscreenAdv = vi.fn((options: any) => {
      options.callbacks.onOpen();
      options.callbacks.onClose(true);
    });
    window.YaGames = {
      init: vi.fn(async () => ({
        features: {
          LoadingAPI: { ready },
          GameplayAPI: { start, stop },
        },
        environment: {
          app: { id: 'app-id' },
          i18n: { lang: 'ru', tld: 'ru' },
        },
        adv: { showFullscreenAdv },
      })),
    };
    const sdk = new YandexSdkAdapter();
    await sdk.init();
    expect(sdk.getLanguage()).toBe('ru');
    sdk.ready();
    sdk.ready();
    sdk.gameplayStart();
    sdk.gameplayStop();
    await new Promise<void>((resolve) => {
      sdk.showFullscreenAd({
        onOpen: () => undefined,
        onClose: () => resolve(),
        onError: () => undefined,
      });
    });
    expect(ready).toHaveBeenCalledTimes(1);
    expect(start).toHaveBeenCalledTimes(1);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(showFullscreenAdv).toHaveBeenCalledTimes(1);
    delete window.YaGames;
  });
});
