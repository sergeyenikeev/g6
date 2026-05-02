import type { SaveData } from '../storage/storage';

export type AdEvent = 'level-complete' | 'timed-finished' | 'menu-after-result';

export class AdPolicy {
  constructor(
    private readonly minCompletedLevels = 3,
    private readonly intervalLevels = 3,
    private readonly cooldownMs = 100_000,
  ) {}

  canShow(event: AdEvent, save: SaveData, now = Date.now()): boolean {
    if (event !== 'level-complete' && event !== 'timed-finished' && event !== 'menu-after-result') return false;
    if (save.completedLevels < this.minCompletedLevels) return false;
    if (now - save.lastAdTime < this.cooldownMs) return false;
    if (event === 'level-complete' && save.completedLevels % this.intervalLevels !== 0) return false;
    return true;
  }
}
