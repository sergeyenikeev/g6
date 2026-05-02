import type { Rank } from '../core/types';
import { logger } from '../logging/logger';

export type LevelProgress = {
  completed: boolean;
  bestMoves: number;
  bestRank: Rank;
};

export type SaveData = {
  version: 1;
  unlockedLevel: number;
  levels: Record<string, LevelProgress>;
  timedBest: number;
  daily: Record<string, { moves: number; rank: Rank }>;
  settings: {
    sound: boolean;
    music: boolean;
  };
  completedLevels: number;
  lastAdTime: number;
};

const KEY = 'orbital-rings-save-v1';

export function defaultSave(): SaveData {
  return {
    version: 1,
    unlockedLevel: 1,
    levels: {},
    timedBest: 0,
    daily: {},
    settings: { sound: true, music: true },
    completedLevels: 0,
    lastAdTime: 0,
  };
}

export class StorageService {
  private data: SaveData;

  constructor(private readonly storage: Storage = localStorage) {
    this.data = this.load();
  }

  get snapshot(): SaveData {
    return structuredClone(this.data);
  }

  update(mutator: (data: SaveData) => void): SaveData {
    mutator(this.data);
    this.save();
    return this.snapshot;
  }

  reset(): void {
    this.data = defaultSave();
    this.save();
  }

  private load(): SaveData {
    try {
      const raw = this.storage.getItem(KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (parsed.version !== 1 || typeof parsed.unlockedLevel !== 'number') return defaultSave();
      return {
        ...defaultSave(),
        ...parsed,
        settings: { ...defaultSave().settings, ...parsed.settings },
        levels: parsed.levels ?? {},
        daily: parsed.daily ?? {},
      };
    } catch (error) {
      logger.warn('save', 'corrupted save ignored', error);
      return defaultSave();
    }
  }

  private save(): void {
    try {
      this.storage.setItem(KEY, JSON.stringify(this.data));
      logger.info('save', 'progress saved');
    } catch (error) {
      logger.warn('save', 'save failed', error);
    }
  }
}
