import { describe, expect, it } from 'vitest';

import {
  clamp,
  collectBoundaryContour,
  isConnectedCellSet,
  parsePoint,
  pointInPolygon,
  polygonArea,
  polygonPerimeter,
  rectOverlaps,
} from '../../src/core/geometry';

describe('geometry', () => {
  it('calculates area and perimeter for an orthogonal square contour', () => {
    const contour = [
      { x: 1, y: 1 },
      { x: 3, y: 1 },
      { x: 3, y: 3 },
      { x: 1, y: 3 },
      { x: 1, y: 1 },
    ];

    expect(polygonArea(contour)).toBe(4);
    expect(polygonPerimeter(contour)).toBe(8);
  });

  it('checks points inside contour', () => {
    const contour = [
      { x: 1, y: 1 },
      { x: 4, y: 1 },
      { x: 4, y: 4 },
      { x: 1, y: 4 },
      { x: 1, y: 1 },
    ];

    expect(pointInPolygon({ x: 2.5, y: 2.5 }, contour)).toBe(true);
    expect(pointInPolygon({ x: 4.5, y: 2.5 }, contour)).toBe(false);
  });

  it('builds a closed contour around connected cells', () => {
    const contour = collectBoundaryContour([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ]);

    expect(contour[0]).toEqual(contour.at(-1));
    expect(polygonArea(contour)).toBe(4);
  });

  it('handles helper utilities and edge cases', () => {
    expect(polygonArea([])).toBe(0);
    expect(polygonPerimeter([{ x: 0, y: 0 }])).toBe(0);
    expect(pointInPolygon({ x: 1, y: 1 }, [])).toBe(false);
    expect(isConnectedCellSet([])).toBe(false);
    expect(
      isConnectedCellSet([
        { x: 0, y: 0 },
        { x: 2, y: 0 },
      ]),
    ).toBe(false);
    expect(clamp(12, 0, 10)).toBe(10);
    expect(parsePoint('3,4')).toEqual({ x: 3, y: 4 });
    expect(
      rectOverlaps(
        { x: 0, y: 0, width: 10, height: 10 },
        { x: 9, y: 9, width: 4, height: 4 },
      ),
    ).toBe(true);
  });
});
