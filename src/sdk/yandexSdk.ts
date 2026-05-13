import type { Logger } from '../debug/logger';
import { loadLocalization, type SupportedLanguage } from '../localization/i18n';
import { MockYandexSdk } from './mockYandex';
import type { FullscreenAdResult, PlatformSdk, YandexGamesInstance } from './sdkTypes';

const SDK_SRC = '/sdk.js';
const SDK_SCRIPT_TIMEOUT_MS = 20_000;
const SDK_INIT_TIMEOUT_MS = 20_000;

export async function createPlatformSdk(logger: Logger): Promise<PlatformSdk> {
  const params = new URLSearchParams(window.location.search);
  const requestedMode = params.get('sdk');
  const forceYandex = requestedMode === 'yandex';
  const forceMock = requestedMode === 'mock' || (!forceYandex && !import.meta.env.PROD);

  if (forceMock) {
    return new MockYandexSdk(logger);
  }

  try {
    const instance = await initYandexInstance(logger);
    const rawLanguage = readPlatformLanguage(instance);
    const localization = loadLocalization(rawLanguage);
    logger.info('sdk', 'Получен язык платформы.', {
      platformLanguage: rawLanguage ?? 'ru',
      gameLanguage: localization.language,
    });
    return new YandexSdkAdapter(instance, logger, localization.language, rawLanguage);
  } catch (error) {
    logger.error('sdk', 'Не удалось подготовить SDK платформы. Включён безопасный локальный режим.', error);
    return new MockYandexSdk(logger);
  }
}

async function initYandexInstance(logger: Logger): Promise<YandexGamesInstance> {
  await ensureSdkScript(logger);
  if (!window.YaGames) {
    throw new Error('SDK не найден после загрузки /sdk.js.');
  }

  logger.info('sdk', 'Инициализация YaGames.init().');
  return withTimeout(window.YaGames.init(), SDK_INIT_TIMEOUT_MS, 'Превышено ожидание YaGames.init().');
}

function readPlatformLanguage(ysdk: YandexGamesInstance): string {
  return ysdk.environment.i18n.lang;
}

let scriptPromise: Promise<void> | null = null;

function ensureSdkScript(logger: Logger): Promise<void> {
  if (window.YaGames) {
    return Promise.resolve();
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise((resolve, reject) => {
    const existing = findSdkScriptElement();
    const script = existing ?? document.createElement('script');
    let settled = false;

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(pollId);
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };

    const finishResolve = () => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      resolve();
    };

    const finishReject = (error: Error) => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();
      scriptPromise = null;
      reject(error);
    };

    const onLoad = () => {
      logger.info('sdk', 'Загружен /sdk.js.');
      if (window.YaGames) {
        finishResolve();
      }
    };

    const onError = () => {
      finishReject(new Error('Не удалось загрузить /sdk.js.'));
    };

    const timeoutId = window.setTimeout(() => {
      if (window.YaGames) {
        finishResolve();
        return;
      }
      finishReject(new Error('Превышено ожидание загрузки /sdk.js.'));
    }, SDK_SCRIPT_TIMEOUT_MS);

    const pollId = window.setInterval(() => {
      if (window.YaGames) {
        finishResolve();
      }
    }, 50);

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);

    if (!existing) {
      script.async = true;
      script.src = SDK_SRC;
      script.dataset.yandexSdk = '1';
      document.body.append(script);
    }
  });

  return scriptPromise;
}

function findSdkScriptElement(): HTMLScriptElement | null {
  return (
    [...document.querySelectorAll<HTMLScriptElement>('script')].find(
      (script) => script.src.endsWith(SDK_SRC) || script.src.includes(`${SDK_SRC}?`),
    ) ?? null
  );
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);

    promise.then(
      (value) => {
        window.clearTimeout(timeoutId);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timeoutId);
        reject(error);
      },
    );
  });
}

class YandexSdkAdapter implements PlatformSdk {
  readonly mode = 'yandex' as const;

  private instance: YandexGamesInstance;
  private logger: Logger;
  private language: SupportedLanguage;
  private rawLanguage: string | undefined;

  constructor(instance: YandexGamesInstance, logger: Logger, language: SupportedLanguage, rawLanguage: string | undefined) {
    this.instance = instance;
    this.logger = logger;
    this.language = language;
    this.rawLanguage = rawLanguage;
  }

  async init(): Promise<void> {
    this.logger.info('sdk', 'SDK Yandex готов к работе.');
  }

  loadingReady(): void {
    this.instance.features?.LoadingAPI?.ready?.();
    this.logger.info('sdk', 'Вызван LoadingAPI.ready().');
  }

  getLanguage(): SupportedLanguage {
    return this.language;
  }

  getPlatformLanguage(): string | undefined {
    return this.rawLanguage;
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
      language: this.language,
      platformLanguage: this.rawLanguage ?? null,
    };
  }
}
