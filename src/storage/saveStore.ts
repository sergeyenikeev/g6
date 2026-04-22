import type { SaveData, SavePreferences } from '../core/types';

const STORAGE_KEY = 'zamkni-kontur-save-v1';

export const defaultPreferences: SavePreferences = {
  soundEnabled: true,
  musicEnabled: true,
  adsEnabled: true,
};

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    preferences: { ...defaultPreferences },
    pathUnlocked: 1,
    pathBestScores: {},
    pathMedals: {},
    endlessBestScore: 0,
    endlessBestSeed: null,
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultSave();
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (parsed.version !== 1) {
      return createDefaultSave();
    }
    return {
      ...createDefaultSave(),
      ...parsed,
      preferences: {
        ...defaultPreferences,
        ...parsed.preferences,
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function saveSave(data: SaveData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetSave(): SaveData {
  const fresh = createDefaultSave();
  saveSave(fresh);
  return fresh;
}
