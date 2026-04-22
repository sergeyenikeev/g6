import type { GridCell, GridPoint, LayoutRect, Segment } from './types';

export function pointKey(point: GridPoint): string {
  return `${point.x},${point.y}`;
}

export function cellKey(cell: GridCell): string {
  return `${cell.x},${cell.y}`;
}

export function canonicalSegmentKey(segment: Segment): string {
  const a = pointKey(segment.from);
  const b = pointKey(segment.to);
  return a < b ? `${a}>${b}` : `${b}>${a}`;
}

export function samePoint(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

export function manhattanDistance(a: GridPoint, b: GridPoint): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function polygonArea(points: GridPoint[]): number {
  if (points.length < 4) {
    return 0;
  }

  let sum = 0;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    if (!current || !next) {
      continue;
    }
    sum += current.x * next.y - next.x * current.y;
  }
  return Math.abs(sum) / 2;
}

export function polygonPerimeter(points: GridPoint[]): number {
  if (points.length < 2) {
    return 0;
  }

  let perimeter = 0;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    if (!current || !next) {
      continue;
    }
    perimeter += manhattanDistance(current, next);
  }
  return perimeter;
}

export function pointInPolygon(point: { x: number; y: number }, polygon: GridPoint[]): boolean {
  if (polygon.length < 4) {
    return false;
  }

  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[index];
    const b = polygon[previous];
    if (!a || !b) {
      continue;
    }
    const intersects =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y || Number.EPSILON) + a.x;
    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

export function collectBoundaryContour(cells: GridCell[]): GridPoint[] {
  const occupied = new Set(cells.map(cellKey));
  const outgoing = new Map<string, GridPoint>();

  for (const cell of cells) {
    const { x, y } = cell;
    if (!occupied.has(cellKey({ x, y: y - 1 }))) {
      outgoing.set(pointKey({ x, y }), { x: x + 1, y });
    }
    if (!occupied.has(cellKey({ x: x + 1, y }))) {
      outgoing.set(pointKey({ x: x + 1, y }), { x: x + 1, y: y + 1 });
    }
    if (!occupied.has(cellKey({ x, y: y + 1 }))) {
      outgoing.set(pointKey({ x: x + 1, y: y + 1 }), { x, y: y + 1 });
    }
    if (!occupied.has(cellKey({ x: x - 1, y }))) {
      outgoing.set(pointKey({ x, y: y + 1 }), { x, y });
    }
  }

  const starts = [...outgoing.keys()].map((value) => parsePoint(value));
  if (starts.length === 0) {
    return [];
  }

  starts.sort((left, right) => left.y - right.y || left.x - right.x);
  const start = starts[0];
  if (!start) {
    return [];
  }
  const contour: GridPoint[] = [start];
  let current = start;

  for (let guard = 0; guard < outgoing.size + 4; guard += 1) {
    const key = pointKey(current);
    const next = outgoing.get(key);
    if (!next) {
      break;
    }
    contour.push(next);
    current = next;
    if (samePoint(current, start)) {
      return contour;
    }
  }

  throw new Error('Не удалось собрать замкнутый эталонный контур.');
}

export function isConnectedCellSet(cells: GridCell[]): boolean {
  if (cells.length === 0) {
    return false;
  }

  const occupied = new Set(cells.map(cellKey));
  const queue = [cells[0]];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) {
      break;
    }
    const key = cellKey(current);
    if (visited.has(key)) {
      continue;
    }
    visited.add(key);
    const neighbors = [
      { x: current.x + 1, y: current.y },
      { x: current.x - 1, y: current.y },
      { x: current.x, y: current.y + 1 },
      { x: current.x, y: current.y - 1 },
    ];
    for (const neighbor of neighbors) {
      if (occupied.has(cellKey(neighbor)) && !visited.has(cellKey(neighbor))) {
        queue.push(neighbor);
      }
    }
  }

  return visited.size === occupied.size;
}

export function cellCenter(cell: GridCell): { x: number; y: number } {
  return {
    x: cell.x + 0.5,
    y: cell.y + 0.5,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function rectOverlaps(a: LayoutRect, b: LayoutRect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function parsePoint(serialized: string): GridPoint {
  const [rawX = '0', rawY = '0'] = serialized.split(',');
  const x = Number(rawX);
  const y = Number(rawY);
  return { x, y };
}
