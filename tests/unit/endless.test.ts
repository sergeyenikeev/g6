import { describe, expect, it } from 'vitest';

import { createEndlessLevel } from '../../src/core/endless';
import { validateContour } from '../../src/core/contour';

describe('endless generator', () => {
  it('is deterministic for the same seed and stage', () => {
    const left = createEndlessLevel(12345, 3);
    const right = createEndlessLevel(12345, 3);

    expect(left.idealCells).toEqual(right.idealCells);
    expect(left.targets).toEqual(right.targets);
    expect(left.hazards).toEqual(right.hazards);
  });

  it('always produces a solvable ideal contour', () => {
    const level = createEndlessLevel(6789, 5);
    const result = validateContour(level.idealContour, level);

    expect(result.valid).toBe(true);
  });
});
