import { describe, expect, it } from 'vitest';

import { checkStep, validateContour } from '../../src/core/contour';
import { prepareLevel } from '../../src/levels/levelDsl';

const level = prepareLevel({
  id: 'spec',
  title: 'Проверка',
  difficulty: 1,
  mask: [
    '.....',
    '.bb..',
    '.##r.',
    '.....',
    '.....',
  ],
  walls: ['4,0>4,1'],
});

describe('contour validation', () => {
  it('accepts ideal contour', () => {
    const result = validateContour(level.idealContour, level);

    expect(result.valid).toBe(true);
    expect(result.area).toBe(level.idealArea);
    expect(result.perimeter).toBe(level.idealPerimeter);
  });

  it('rejects missed targets', () => {
    const contour = [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 2, y: 2 },
      { x: 1, y: 2 },
      { x: 1, y: 1 },
    ];

    expect(validateContour(contour, level).reason).toBe('missed-target');
  });

  it('rejects hazards inside contour', () => {
    const contour = [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
      { x: 4, y: 1 },
      { x: 4, y: 2 },
      { x: 4, y: 3 },
      { x: 3, y: 3 },
      { x: 2, y: 3 },
      { x: 1, y: 3 },
      { x: 1, y: 2 },
      { x: 1, y: 1 },
    ];

    expect(validateContour(contour, level).reason).toBe('contains-hazard');
  });

  it('rejects blocked edges while drawing', () => {
    const step = checkStep([{ x: 4, y: 0 }], { x: 4, y: 1 }, level);
    expect(step.allowed).toBe(false);
    expect(step.reason).toBe('blocked-edge');
  });

  it('rejects open or self-touching contours', () => {
    expect(
      validateContour(
        [
          { x: 1, y: 1 },
          { x: 2, y: 1 },
          { x: 2, y: 2 },
        ],
        level,
      ).reason,
    ).toBe('open');

    expect(
      validateContour(
        [
          { x: 1, y: 1 },
          { x: 2, y: 1 },
          { x: 2, y: 2 },
          { x: 1, y: 2 },
          { x: 1, y: 1 },
          { x: 2, y: 1 },
        ],
        level,
      ).reason,
    ).toBe('open');
  });

  it('blocks non-adjacent steps and mid-run self-touch', () => {
    expect(checkStep([{ x: 1, y: 1 }], { x: 3, y: 1 }, level).reason).toBe('invalid-step');
    expect(
      checkStep(
        [
          { x: 1, y: 1 },
          { x: 2, y: 1 },
          { x: 2, y: 2 },
          { x: 1, y: 2 },
        ],
        { x: 1, y: 1 },
        level,
      ).closesLoop,
    ).toBe(true);
    expect(
      checkStep(
        [
          { x: 1, y: 1 },
          { x: 2, y: 1 },
          { x: 2, y: 2 },
          { x: 1, y: 2 },
        ],
        { x: 2, y: 2 },
        level,
      ).reason,
    ).toBe('self-touch');
  });
});
