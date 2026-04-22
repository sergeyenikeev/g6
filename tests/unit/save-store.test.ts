import { describe, expect, it } from 'vitest';

import { createDefaultSave, loadSave, resetSave, saveSave } from '../../src/storage/saveStore';

describe('save store', () => {
  it('loads default save when storage is empty', () => {
    expect(loadSave()).toEqual(createDefaultSave());
  });

  it('persists and restores save data', () => {
    const save = createDefaultSave();
    save.pathUnlocked = 4;
    save.endlessBestScore = 77;

    saveSave(save);

    expect(loadSave()).toEqual(save);
  });

  it('resets save data', () => {
    const save = createDefaultSave();
    save.pathUnlocked = 8;
    saveSave(save);

    const reset = resetSave();
    expect(reset.pathUnlocked).toBe(1);
    expect(loadSave().pathUnlocked).toBe(1);
  });
});
