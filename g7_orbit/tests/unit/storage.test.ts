import { describe, expect, it } from 'vitest';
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

describe('storage', () => {
  it('persists progress locally', () => {
    const storage = new MemoryStorage();
    const service = new StorageService(storage);
    service.update((data) => {
      data.unlockedLevel = 4;
      data.settings.sound = false;
    });
    const restored = new StorageService(storage);
    expect(restored.snapshot.unlockedLevel).toBe(4);
    expect(restored.snapshot.settings.sound).toBe(false);
  });

  it('recovers from corrupted data', () => {
    const storage = new MemoryStorage();
    storage.setItem('orbital-rings-save-v1', '{bad');
    const service = new StorageService(storage);
    expect(service.snapshot.unlockedLevel).toBe(1);
  });
});
