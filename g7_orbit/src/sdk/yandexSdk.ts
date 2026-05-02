import { logger } from '../logging/logger';

type YandexSdk = {
  environment?: {
    app?: { id: string };
    i18n?: { lang: string; tld: string };
    payload?: string;
  };
  features?: {
    LoadingAPI?: { ready: () => void };
    GameplayAPI?: { start: () => void; stop: () => void };
  };
  adv?: {
    showFullscreenAdv: (options: {
      callbacks?: {
        onOpen?: () => void;
        onClose?: (wasShown: boolean) => void;
        onError?: (error: unknown) => void;
      };
    }) => void;
  };
};

declare global {
  interface Window {
    YaGames?: { init: () => Promise<YandexSdk> };
    __orbitTest?: {
      readyCalls: number;
      adCalls: number;
      gameplayStarts: number;
      gameplayStops: number;
    };
  }
}

export interface SdkAdapter {
  init(): Promise<void>;
  getLanguage(): string;
  ready(): void;
  gameplayStart(): void;
  gameplayStop(): void;
  showFullscreenAd(callbacks: {
    onOpen: () => void;
    onClose: (wasShown: boolean) => void;
    onError: (error: unknown) => void;
  }): void;
}

export class YandexSdkAdapter implements SdkAdapter {
  private sdk?: YandexSdk;
  private readySent = false;

  async init(): Promise<void> {
    if (!window.YaGames) {
      logger.warn('sdk', 'sdk unavailable, mock mode');
      return;
    }
    this.sdk = await window.YaGames.init();
    logger.info('sdk', 'sdk initialized', { lang: this.getLanguage() });
  }

  getLanguage(): string {
    return this.sdk?.environment?.i18n?.lang ?? 'ru';
  }

  ready(): void {
    if (this.readySent) return;
    this.readySent = true;
    this.sdk?.features?.LoadingAPI?.ready();
    window.__orbitTest = window.__orbitTest ?? { readyCalls: 0, adCalls: 0, gameplayStarts: 0, gameplayStops: 0 };
    window.__orbitTest.readyCalls += 1;
    logger.info('sdk', 'loading ready');
  }

  gameplayStart(): void {
    this.sdk?.features?.GameplayAPI?.start();
    if (window.__orbitTest) window.__orbitTest.gameplayStarts += 1;
    logger.info('sdk', 'gameplay start');
  }

  gameplayStop(): void {
    this.sdk?.features?.GameplayAPI?.stop();
    if (window.__orbitTest) window.__orbitTest.gameplayStops += 1;
    logger.info('sdk', 'gameplay stop');
  }

  showFullscreenAd(callbacks: { onOpen: () => void; onClose: (wasShown: boolean) => void; onError: (error: unknown) => void }): void {
    window.__orbitTest = window.__orbitTest ?? { readyCalls: 0, adCalls: 0, gameplayStarts: 0, gameplayStops: 0 };
    window.__orbitTest.adCalls += 1;
    if (!this.sdk?.adv?.showFullscreenAdv) {
      callbacks.onOpen();
      window.setTimeout(() => callbacks.onClose(false), 120);
      return;
    }
    this.sdk.adv.showFullscreenAdv({ callbacks });
  }
}

export class MockSdkAdapter implements SdkAdapter {
  async init(): Promise<void> {
    window.__orbitTest = { readyCalls: 0, adCalls: 0, gameplayStarts: 0, gameplayStops: 0 };
    logger.info('sdk', 'mock initialized');
  }

  getLanguage(): string {
    return new URLSearchParams(window.location.search).get('lang') ?? 'ru';
  }

  ready(): void {
    window.__orbitTest = window.__orbitTest ?? { readyCalls: 0, adCalls: 0, gameplayStarts: 0, gameplayStops: 0 };
    window.__orbitTest.readyCalls += 1;
  }

  gameplayStart(): void {
    if (window.__orbitTest) window.__orbitTest.gameplayStarts += 1;
  }

  gameplayStop(): void {
    if (window.__orbitTest) window.__orbitTest.gameplayStops += 1;
  }

  showFullscreenAd(callbacks: { onOpen: () => void; onClose: (wasShown: boolean) => void; onError: (error: unknown) => void }): void {
    window.__orbitTest = window.__orbitTest ?? { readyCalls: 0, adCalls: 0, gameplayStarts: 0, gameplayStops: 0 };
    window.__orbitTest.adCalls += 1;
    callbacks.onOpen();
    window.setTimeout(() => callbacks.onClose(false), 80);
  }
}
