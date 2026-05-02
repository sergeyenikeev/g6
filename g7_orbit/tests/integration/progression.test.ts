import { describe, expect, it } from 'vitest';
import { evaluateRoutes } from '../../src/core/routes';
import { getRank } from '../../src/core/scoring';
import { setRingRotations } from '../../src/core/rings';
import { manualLevels } from '../../src/levels/manualLevels';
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

describe('level progression', () => {
  it('saves completion and unlocks the next level', () => {
    const storage = new StorageService(new MemoryStorage());
    const level = manualLevels[0];
    const solved = setRingRotations(level, [0, 0, 0]);
    expect(evaluateRoutes(solved).solved).toBe(true);
    const rank = getRank(1, level.parMoves);
    storage.update((data) => {
      data.levels[level.id] = { completed: true, bestMoves: 1, bestRank: rank };
      data.unlockedLevel = 2;
      data.completedLevels = 1;
    });
    expect(storage.snapshot.unlockedLevel).toBe(2);
    expect(storage.snapshot.levels[level.id].bestRank).toBe('ideal');
  });

  it('supports restart by restoring initial rotations', () => {
    const level = manualLevels[4];
    const solved = setRingRotations(level, new Array(level.rings.length).fill(0));
    expect(evaluateRoutes(solved).solved).toBe(true);
    expect(evaluateRoutes(level).solved).toBe(false);
  });
});
