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

  it('adds required contour nodes after the early path', () => {
    expect(PATH_LEVELS.slice(0, 8).every((level) => level.requiredNodes.length === 0)).toBe(true);
    expect(PATH_LEVELS.slice(8, 12).every((level) => level.requiredNodes.length === 1)).toBe(true);
    expect(PATH_LEVELS.slice(12, 18).every((level) => level.requiredNodes.length === 2)).toBe(true);
    expect(PATH_LEVELS.slice(18, 26).every((level) => level.requiredNodes.length === 3)).toBe(true);
    expect(PATH_LEVELS.slice(26).every((level) => level.requiredNodes.length === 4)).toBe(true);
  });

  it('adds pressure hazards and required contour edges before the late path', () => {
    expect(PATH_LEVELS.slice(0, 10).every((level) => level.blockedNodes.length === 0)).toBe(true);
    expect(PATH_LEVELS.slice(10, 16).every((level) => level.blockedNodes.length === 1)).toBe(true);
    expect(PATH_LEVELS.slice(16, 24).every((level) => level.blockedNodes.length === 2)).toBe(true);
    expect(PATH_LEVELS.slice(24).every((level) => level.blockedNodes.length === 3)).toBe(true);
    expect(PATH_LEVELS.slice(0, 4).every((level) => level.requiredEdges.length === 0)).toBe(true);
    expect(PATH_LEVELS.slice(8, 16).every((level) => level.requiredEdges.length === 1)).toBe(true);
    expect(PATH_LEVELS.slice(16, 24).every((level) => level.requiredEdges.length === 2)).toBe(true);
    expect(PATH_LEVELS.slice(24).every((level) => level.requiredEdges.length === 3)).toBe(true);
    expect(PATH_LEVELS[4]?.hazards.length).toBeGreaterThan(1);
    expect(PATH_LEVELS[26]?.hazards.length).toBeGreaterThan(4);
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
