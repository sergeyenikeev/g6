import { describe, expect, it } from 'vitest';

import { validateContour } from '../../src/core/contour';
import { PATH_LEVELS } from '../../src/levels/pathLevels';
import { STRINGS } from '../../src/localization/strings';

describe('levels and strings', () => {
  it('contains the full handcrafted path', () => {
    expect(PATH_LEVELS).toHaveLength(36);
  });

  it('has valid ideal contours for every path level', () => {
    for (const level of PATH_LEVELS) {
      expect(validateContour(level.idealContour, level).valid).toBe(true);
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
