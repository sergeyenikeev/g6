import { describe, expect, it, vi } from 'vitest';
import { AdsService } from '../../src/ads/adsService';
import type { SdkAdapter } from '../../src/sdk/yandexSdk';
import { StorageService } from '../../src/storage/storage';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('ads service', () => {
  it('pauses and resumes around fullscreen ads', async () => {
    const sdk: SdkAdapter = {
      init: vi.fn(async () => undefined),
      getLanguage: vi.fn(() => 'ru'),
      ready: vi.fn(),
      gameplayStart: vi.fn(),
      gameplayStop: vi.fn(),
      showFullscreenAd: vi.fn((callbacks) => {
        callbacks.onOpen();
        callbacks.onClose(true);
      }),
    };
    const storage = new StorageService(new MemoryStorage());
    storage.update((data) => {
      data.completedLevels = 6;
      data.lastAdTime = 0;
    });
    const pause = vi.fn();
    const resume = vi.fn();
    const service = new AdsService(sdk, storage, undefined, pause, resume);
    await service.maybeShow('level-complete');
    expect(sdk.gameplayStop).toHaveBeenCalled();
    expect(pause).toHaveBeenCalled();
    expect(resume).toHaveBeenCalled();
  });

  it('recovers after fullscreen ad errors', async () => {
    const sdk: SdkAdapter = {
      init: vi.fn(async () => undefined),
      getLanguage: vi.fn(() => 'ru'),
      ready: vi.fn(),
      gameplayStart: vi.fn(),
      gameplayStop: vi.fn(),
      showFullscreenAd: vi.fn((callbacks) => {
        callbacks.onOpen();
        callbacks.onError(new Error('blocked'));
      }),
    };
    const storage = new StorageService(new MemoryStorage());
    storage.update((data) => {
      data.completedLevels = 6;
      data.lastAdTime = 0;
    });
    const pause = vi.fn();
    const resume = vi.fn();
    const service = new AdsService(sdk, storage, undefined, pause, resume);
    await expect(service.maybeShow('level-complete')).resolves.toBe(false);
    expect(resume).toHaveBeenCalled();
  });
});
