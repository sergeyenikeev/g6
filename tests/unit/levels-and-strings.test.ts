import { describe, expect, it } from 'vitest';

import { validateContour } from '../../src/core/contour';
import { PATH_LEVELS } from '../../src/levels/pathLevels';
import { STRINGS } from '../../src/localization/strings';

describe('levels and strings', () => {
  it('contains the full handcrafted path', () => {
    expect(PATH_LEVELS).toHaveLength(36);
  });

  it('keeps the first five levels gentle and then tightens precision', () => {
    expect(PATH_LEVELS.slice(0, 5).every((level) => !level.precisionGoal)).toBe(true);
    expect(PATH_LEVELS.slice(5).every((level) => level.precisionGoal)).toBe(true);
    expect(PATH_LEVELS[5]?.precisionGoal?.extraArea).toBeGreaterThan(
      PATH_LEVELS[PATH_LEVELS.length - 1]?.precisionGoal?.extraArea ?? 0,
    );
    expect(PATH_LEVELS.slice(5, 12).some((level) => level.walls.length > 0)).toBe(true);
  });

  it('has valid ideal contours for every path level', () => {
    for (const level of PATH_LEVELS) {
      const result = validateContour(level.idealContour, level);
      expect(result.valid, `${level.id}: ${result.reason ?? 'unknown'}`).toBe(true);
    }
  });

  it('keeps public strings in Russian without Latin words', () => {
    const values: string[] = [];
    const visit = (value: unknown): void => {
      if (typeof value === 'string') {
        values.push(value);
        return;
      }
      if (value && typeof value === 'object') {
        Object.values(value).forEach(visit);
      }
    };

    visit(STRINGS);
    expect(values.join(' ')).not.toMatch(/[A-Za-z]{2,}/);
  });
});
