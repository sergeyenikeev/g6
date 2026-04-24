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
    expect(left.blockedNodes).toEqual(right.blockedNodes);
    expect(left.requiredNodes).toEqual(right.requiredNodes);
    expect(left.requiredEdges).toEqual(right.requiredEdges);
  });

  it('always produces a solvable ideal contour', () => {
    const level = createEndlessLevel(6789, 5);
    const result = validateContour(level.idealContour, level);

    expect(result.valid).toBe(true);
  });

  it('tightens precision and adds walls across stages', () => {
    const early = createEndlessLevel(777, 0);
    const later = createEndlessLevel(777, 8);

    expect(early.precisionGoal?.extraArea).toBeGreaterThan(later.precisionGoal?.extraArea ?? 0);
    expect(early.walls).toHaveLength(0);
    expect(early.blockedNodes).toHaveLength(0);
    expect(early.requiredNodes).toHaveLength(0);
    expect(early.requiredEdges).toHaveLength(0);
    expect(later.walls.length).toBeGreaterThan(0);
    expect(later.blockedNodes.length).toBeGreaterThan(0);
    expect(later.requiredNodes.length).toBeGreaterThan(0);
    expect(later.requiredEdges.length).toBeGreaterThan(0);
  });
});
