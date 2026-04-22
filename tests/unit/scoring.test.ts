import { describe, expect, it } from 'vitest';

import { applyScoring, medalForWaste } from '../../src/core/scoring';
import { prepareLevel } from '../../src/levels/levelDsl';
import { validateContour } from '../../src/core/contour';

const level = prepareLevel({
  id: 'score',
  title: 'Счёт',
  difficulty: 4,
  mask: [
    '......',
    '.bb...',
    '.##...',
    '...r..',
    '......',
  ],
});

describe('scoring', () => {
  it('assigns medals by waste thresholds', () => {
    expect(medalForWaste(0, 1)).toBe('золото');
    expect(medalForWaste(3, 4)).toBe('серебро');
    expect(medalForWaste(8, 10)).toBe('бронза');
  });

  it('scores a valid contour', () => {
    const scored = applyScoring(level, validateContour(level.idealContour, level));
    expect(scored.valid).toBe(true);
    expect(scored.score).toBeGreaterThan(0);
    expect(scored.medal).toBe('золото');
  });

  it('passes invalid results through untouched', () => {
    const invalid = validateContour([], level);
    expect(applyScoring(level, invalid)).toEqual(invalid);
  });
});
