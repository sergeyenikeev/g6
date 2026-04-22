import type { Logger } from '../debug/logger';
import { MockYandexSdk } from './mockYandex';
import type { FullscreenAdResult, PlatformSdk, YandexGamesInstance } from './sdkTypes';

export async function createPlatformSdk(logger: Logger): Promise<PlatformSdk> {
  const params = new URLSearchParams(window.location.search);
  const forceMock = params.get('sdk') === 'mock' || !import.meta.env.PROD;
  if (forceMock) {
    return new MockYandexSdk(logger);
  }

  const instance = await initYandexInstance(logger);
  return new YandexSdkAdapter(instance, logger);
}

async function initYandexInstance(logger: Logger): Promise<YandexGamesInstance> {
  await ensureSdkScript(logger);
  if (!window.YaGames) {
    throw new Error('SDK не найден после загрузки /sdk.js.');
  }
  logger.info('sdk', 'Инициализация YaGames.init().');
  return window.YaGames.init();
}

let scriptPromise: Promise<void> | null = null;

function ensureSdkScript(logger: Logger): Promise<void> {
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-yandex-sdk="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Повторная загрузка /sdk.js завершилась ошибкой.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = '/sdk.js';
    script.dataset.yandexSdk = '1';
    script.addEventListener('load', () => {
      logger.info('sdk', 'Загружен /sdk.js.');
      resolve();
    });
    script.addEventListener('error', () => {
      reject(new Error('Не удалось загрузить /sdk.js.'));
    });
    document.head.append(script);
  });

  return scriptPromise;
}

class YandexSdkAdapter implements PlatformSdk {
  readonly mode = 'yandex' as const;

  private instance: YandexGamesInstance;
  private logger: Logger;

  constructor(instance: YandexGamesInstance, logger: Logger) {
    this.instance = instance;
    this.logger = logger;
  }

  async init(): Promise<void> {
    this.logger.info('sdk', 'SDK Yandex готов к работе.');
  }

  loadingReady(): void {
    this.instance.features?.LoadingAPI?.ready?.();
    this.logger.info('sdk', 'Вызван LoadingAPI.ready().');
  }

  startGameplay(): void {
    this.instance.features?.GameplayAPI?.start?.();
    this.logger.info('sdk', 'Вызван GameplayAPI.start().');
  }

  stopGameplay(): void {
    this.instance.features?.GameplayAPI?.stop?.();
    this.logger.info('sdk', 'Вызван GameplayAPI.stop().');
  }

  subscribePauseResume(onPause: () => void, onResume: () => void): () => void {
    this.instance.on('game_api_pause', onPause);
    this.instance.on('game_api_resume', onResume);
    return () => {
      this.instance.off('game_api_pause', onPause);
      this.instance.off('game_api_resume', onResume);
    };
  }

  showFullscreenAdv(): Promise<FullscreenAdResult> {
    return new Promise((resolve) => {
      this.instance.adv.showFullscreenAdv({
        callbacks: {
          onOpen: () => {
            this.logger.info('ads', 'Полноэкранное объявление открыто.');
          },
          onClose: (wasShown) => {
            this.logger.info('ads', 'Полноэкранное объявление закрыто.', { wasShown });
            resolve({ shown: wasShown });
          },
          onError: (error) => {
            this.logger.error('ads', 'Ошибка полноэкранного объявления.', error);
            resolve({ shown: false, error });
          },
        },
      });
    });
  }

  diagnostics(): Record<string, unknown> {
    return {
      mode: this.mode,
    };
  }
}
