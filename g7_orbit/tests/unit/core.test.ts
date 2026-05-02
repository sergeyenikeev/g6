import { describe, expect, it } from 'vitest';
import { cellKey, parseCellKey } from '../../src/core/directions';
import { evaluateRoutes } from '../../src/core/routes';
import { getRingRotations, rotateRing, setRingRotations } from '../../src/core/rings';
import { getRank, rankValue } from '../../src/core/scoring';
import { manualLevels } from '../../src/levels/manualLevels';

describe('rings and routes', () => {
  it('rotates only unlocked rings', () => {
    const locked = manualLevels.find((level) => level.rings.some((ring) => ring.locked))!;
    const lockedIndex = locked.rings.findIndex((ring) => ring.locked);
    const before = getRingRotations(locked);
    const after = getRingRotations(rotateRing(locked, lockedIndex, 1));
    expect(after).toEqual(before);
  });

  it('solves every manual level when rotations are aligned', () => {
    for (const level of manualLevels) {
      const solved = setRingRotations(level, new Array(level.rings.length).fill(0));
      expect(evaluateRoutes(solved).solved, level.id).toBe(true);
    }
  });

  it('manual levels do not start solved', () => {
    for (const level of manualLevels) {
      expect(evaluateRoutes(level).solved, level.id).toBe(false);
    }
  });

  it('uses Russian rank thresholds', () => {
    expect(getRank(2, { ideal: 2, excellent: 4, good: 6 })).toBe('ideal');
    expect(getRank(4, { ideal: 2, excellent: 4, good: 6 })).toBe('excellent');
    expect(getRank(6, { ideal: 2, excellent: 4, good: 6 })).toBe('good');
    expect(getRank(7, { ideal: 2, excellent: 4, good: 6 })).toBe('complete');
    expect(rankValue('ideal')).toBeGreaterThan(rankValue('complete'));
  });

  it('uses stable cell keys for graph nodes', () => {
    const key = cellKey(2, 5);
    expect(parseCellKey(key)).toEqual({ ringIndex: 2, sectorIndex: 5 });
  });
});
