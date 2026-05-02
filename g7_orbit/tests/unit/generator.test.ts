import { describe, expect, it } from 'vitest';
import { setRingRotations } from '../../src/core/rings';
import { evaluateRoutes } from '../../src/core/routes';
import { dailySeed } from '../../src/generator/prng';
import { generateLevel } from '../../src/generator/levelGenerator';

describe('seed generator', () => {
  it('is deterministic', () => {
    const first = generateLevel(12345, 3);
    const second = generateLevel(12345, 3);
    expect(first).toEqual(second);
  });

  it('creates solvable levels that are not solved immediately', () => {
    for (let index = 1; index <= 12; index += 1) {
      const level = generateLevel(9876, index);
      expect(evaluateRoutes(level).solved).toBe(false);
      expect(evaluateRoutes(setRingRotations(level, new Array(level.rings.length).fill(0))).solved).toBe(true);
      expect(level.parMoves.ideal).toBeGreaterThanOrEqual(3);
    }
  });

  it('daily seed is stable for a date', () => {
    expect(dailySeed(new Date('2026-04-24T12:00:00'))).toBe(dailySeed(new Date('2026-04-24T20:00:00')));
  });
});
