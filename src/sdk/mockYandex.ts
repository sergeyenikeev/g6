import type { Logger } from '../debug/logger';
import { DEFAULT_LANGUAGE } from '../localization/i18n';
import type { FullscreenAdResult, PlatformSdk } from './sdkTypes';

export class MockYandexSdk implements PlatformSdk {
  readonly mode = 'mock' as const;

  private readyCalled = false;
  private gameplayActive = false;
  private pauseListeners = new Set<() => void>();
  private resumeListeners = new Set<() => void>();
  private nextAdDelay = 900;
  private nextAdShown = true;
  private fullscreenCalls = 0;
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  async init(): Promise<void> {
    this.logger.info('sdk', 'Запущен макет SDK.');
  }

  loadingReady(): void {
    this.readyCalled = true;
    this.logger.info('sdk', 'Вызван ready в макете.');
  }

  getLanguage(): typeof DEFAULT_LANGUAGE {
    return DEFAULT_LANGUAGE;
  }

  getPlatformLanguage(): typeof DEFAULT_LANGUAGE {
    return DEFAULT_LANGUAGE;
  }

  startGameplay(): void {
    this.gameplayActive = true;
    this.logger.info('sdk', 'Gameplay.start в макете.');
  }

  stopGameplay(): void {
    this.gameplayActive = false;
    this.logger.info('sdk', 'Gameplay.stop в макете.');
  }

  subscribePauseResume(onPause: () => void, onResume: () => void): () => void {
    this.pauseListeners.add(onPause);
    this.resumeListeners.add(onResume);
    return () => {
      this.pauseListeners.delete(onPause);
      this.resumeListeners.delete(onResume);
    };
  }

  async showFullscreenAdv(): Promise<FullscreenAdResult> {
    this.fullscreenCalls += 1;
    this.logger.info('ads', 'Запрошено полноэкранное объявление в макете.');
    this.pauseListeners.forEach((listener) => listener());
    await wait(this.nextAdDelay);
    this.resumeListeners.forEach((listener) => listener());
    return {
      shown: this.nextAdShown,
    };
  }

  diagnostics(): Record<string, unknown> {
    return {
      readyCalled: this.readyCalled,
      gameplayActive: this.gameplayActive,
      nextAdDelay: this.nextAdDelay,
      nextAdShown: this.nextAdShown,
      fullscreenCalls: this.fullscreenCalls,
      language: DEFAULT_LANGUAGE,
      platformLanguage: DEFAULT_LANGUAGE,
    };
  }

  setNextAdScenario(delayMs: number, shown: boolean): void {
    this.nextAdDelay = delayMs;
    this.nextAdShown = shown;
  }
}

function wait(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, delayMs);
  });
}
