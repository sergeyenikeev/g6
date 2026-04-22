export interface FullscreenAdResult {
  shown: boolean;
  error?: unknown;
}

export interface PlatformSdk {
  mode: 'mock' | 'yandex';
  init(): Promise<void>;
  loadingReady(): void;
  startGameplay(): void;
  stopGameplay(): void;
  showFullscreenAdv(): Promise<FullscreenAdResult>;
  subscribePauseResume(onPause: () => void, onResume: () => void): () => void;
  diagnostics(): Record<string, unknown>;
}

export interface YandexGamesInstance {
  features?: {
    LoadingAPI?: {
      ready?: () => void;
    };
    GameplayAPI?: {
      start?: () => void;
      stop?: () => void;
    };
  };
  adv: {
    showFullscreenAdv: (config?: {
      callbacks?: {
        onOpen?: () => void;
        onClose?: (wasShown: boolean) => void;
        onError?: (error: object) => void;
      };
    }) => void;
  };
  on: (eventName: 'game_api_pause' | 'game_api_resume', handler: () => void) => void;
  off: (eventName: 'game_api_pause' | 'game_api_resume', handler: () => void) => void;
}

declare global {
  interface Window {
    YaGames?: {
      init: () => Promise<YandexGamesInstance>;
    };
  }
}
