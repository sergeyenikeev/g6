import { describe, expect, it } from 'vitest';
import { AdPolicy } from '../../src/ads/adPolicy';
import { defaultSave } from '../../src/storage/storage';

describe('ad policy', () => {
  it('blocks ads during early levels', () => {
    const policy = new AdPolicy();
    const save = defaultSave();
    save.completedLevels = 2;
    expect(policy.canShow('level-complete', save, 200_000)).toBe(false);
  });

  it('allows only logical cooldown-safe pauses', () => {
    const policy = new AdPolicy(3, 3, 100_000);
    const save = defaultSave();
    save.completedLevels = 6;
    save.lastAdTime = 0;
    expect(policy.canShow('level-complete', save, 120_000)).toBe(true);
    save.lastAdTime = 80_000;
    expect(policy.canShow('level-complete', save, 120_000)).toBe(false);
  });
});
