import { canonicalSegmentKey, cellKey, collectBoundaryContour, isConnectedCellSet, pointKey } from '../core/geometry';
import type { GridCell, GridPoint, PrecisionGoal, PreparedLevel, Segment } from '../core/types';

export interface LevelSource {
  id: string;
  title: string;
  hint?: string;
  difficulty: number;
  mask: string[];
  walls?: string[];
  blockedNodes?: string[];
  blockedNodeCount?: number;
  precisionGoal?: PrecisionGoal;
  requiredNodes?: string[];
  requiredNodeCount?: number;
  requiredEdges?: string[];
  requiredEdgeCount?: number;
  pressureHazardCount?: number;
}

export function prepareLevel(source: LevelSource): PreparedLevel {
  const width = source.mask[0]?.length ?? 0;
  const height = source.mask.length;
  const idealCells: GridCell[] = [];
  const targets: GridCell[] = [];
  const maskHazards: GridCell[] = [];

  source.mask.forEach((row, y) => {
    [...row].forEach((symbol, x) => {
      if (symbol === '#' || symbol === 'b') {
        idealCells.push({ x, y });
      }
      if (symbol === 'b') {
        targets.push({ x, y });
      }
      if (symbol === 'r') {
        maskHazards.push({ x, y });
      }
    });
  });

  if (idealCells.length === 0 || !isConnectedCellSet(idealCells)) {
    throw new Error(`Уровень ${source.id} содержит пустую или разорванную эталонную форму.`);
  }

  const idealContour = collectBoundaryContour(idealCells);
  const idealArea = idealCells.length;
  const idealPerimeter = countPerimeter(idealCells);
  const hazards = [
    ...maskHazards,
    ...pickPressureHazards(width, height, idealCells, maskHazards, source.pressureHazardCount ?? 0),
  ];
  const blockedNodes = source.blockedNodes
    ? source.blockedNodes.map(parsePoint)
    : pickBlockedNodes(width, height, idealCells, idealContour, source.blockedNodeCount ?? 0);
  const requiredNodes = source.requiredNodes
    ? source.requiredNodes.map(parsePoint)
    : pickRequiredNodes(idealContour, source.requiredNodeCount ?? 0);
  const requiredEdges = source.requiredEdges
    ? source.requiredEdges.map(parseWall)
    : pickRequiredEdges(idealContour, source.requiredEdgeCount ?? 0);

  return {
    id: source.id,
    title: source.title,
    ...(source.hint ? { hint: source.hint } : {}),
    width,
    height,
    difficulty: source.difficulty,
    targets,
    hazards,
    walls: (source.walls ?? []).map(parseWall),
    blockedNodes,
    requiredNodes,
    requiredEdges,
    idealCells,
    ...(source.precisionGoal ? { precisionGoal: source.precisionGoal } : {}),
    idealContour,
    idealArea,
    idealPerimeter,
  };
}

function pickBlockedNodes(
  width: number,
  height: number,
  idealCells: GridCell[],
  idealContour: GridPoint[],
  count: number,
): GridPoint[] {
  if (count <= 0) {
    return [];
  }

  const contourNodes = new Set(idealContour.map(pointKey));
  const occupiedCells = new Set(idealCells.map(cellKey));
  const candidates: Array<{ point: GridPoint; distance: number }> = [];

  for (let y = 0; y <= height; y += 1) {
    for (let x = 0; x <= width; x += 1) {
      const point = { x, y };
      if (contourNodes.has(pointKey(point))) {
        continue;
      }

      const adjacentIdealCells = [
        { x: x - 1, y: y - 1 },
        { x, y: y - 1 },
        { x: x - 1, y },
        { x, y },
      ].filter((cell) => occupiedCells.has(cellKey(cell))).length;
      if (adjacentIdealCells > 1) {
        continue;
      }

      const distance = minDistanceToContour(point, idealContour);
      if (distance > 0 && distance <= 2) {
        candidates.push({ point, distance });
      }
    }
  }

  const ranked = candidates
    .sort((left, right) => left.distance - right.distance || left.point.y - right.point.y || left.point.x - right.point.x)
    .map((candidate) => candidate.point);

  return pickSpreadPoints(ranked, Math.min(count, ranked.length));
}

function pickPressureHazards(
  width: number,
  height: number,
  idealCells: GridCell[],
  existingHazards: GridCell[],
  count: number,
): GridCell[] {
  if (count <= 0) {
    return [];
  }

  const inside = new Set(idealCells.map(cellKey));
  const occupied = new Set([...idealCells, ...existingHazards].map(cellKey));
  const candidates: Array<{ cell: GridCell; contacts: number }> = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const cell = { x, y };
      if (occupied.has(cellKey(cell))) {
        continue;
      }
      const contacts = [
        { x: x + 1, y },
        { x: x - 1, y },
        { x, y: y + 1 },
        { x, y: y - 1 },
      ].filter((neighbor) => inside.has(cellKey(neighbor))).length;
      if (contacts > 0) {
        candidates.push({ cell, contacts });
      }
    }
  }

  const ranked = candidates
    .sort((left, right) => right.contacts - left.contacts || left.cell.y - right.cell.y || left.cell.x - right.cell.x)
    .map((candidate) => candidate.cell);

  return pickSpreadCells(ranked, Math.min(count, ranked.length));
}

function pickRequiredNodes(contour: GridPoint[], count: number): GridPoint[] {
  if (count <= 0 || contour.length <= 1) {
    return [];
  }

  const uniqueContour = contour.slice(0, -1);
  const picked: GridPoint[] = [];
  const pickedKeys = new Set<string>();

  for (let index = 1; index <= count; index += 1) {
    const point = uniqueContour[Math.floor((uniqueContour.length * index) / (count + 1))];
    if (!point) {
      continue;
    }
    const key = pointKey(point);
    if (!pickedKeys.has(key)) {
      picked.push(point);
      pickedKeys.add(key);
    }
  }

  return picked;
}

function pickRequiredEdges(contour: GridPoint[], count: number): Segment[] {
  if (count <= 0 || contour.length <= 2) {
    return [];
  }

  const segments = contour.slice(0, -1).flatMap((from, index) => {
    const to = contour[index + 1];
    return to ? [{ from, to }] : [];
  });
  const picked: Segment[] = [];
  const pickedKeys = new Set<string>();

  for (let index = 1; index <= count; index += 1) {
    const segment = segments[Math.floor((segments.length * index) / (count + 1))];
    if (!segment) {
      continue;
    }
    const key = canonicalSegmentKey(segment);
    if (!pickedKeys.has(key)) {
      picked.push(segment);
      pickedKeys.add(key);
    }
  }

  return picked;
}

function pickSpreadCells(cells: GridCell[], count: number): GridCell[] {
  if (count <= 0) {
    return [];
  }
  if (count >= cells.length) {
    return cells;
  }

  const picked: GridCell[] = [];
  const pickedKeys = new Set<string>();
  for (let index = 1; index <= count; index += 1) {
    const cell = cells[Math.floor((cells.length * index) / (count + 1))];
    if (!cell) {
      continue;
    }
    const key = cellKey(cell);
    if (!pickedKeys.has(key)) {
      picked.push(cell);
      pickedKeys.add(key);
    }
  }
  return picked;
}

function pickSpreadPoints(points: GridPoint[], count: number): GridPoint[] {
  if (count <= 0) {
    return [];
  }
  if (count >= points.length) {
    return points;
  }

  const picked: GridPoint[] = [];
  const pickedKeys = new Set<string>();
  for (let index = 1; index <= count; index += 1) {
    const point = points[Math.floor((points.length * index) / (count + 1))];
    if (!point) {
      continue;
    }
    const key = pointKey(point);
    if (!pickedKeys.has(key)) {
      picked.push(point);
      pickedKeys.add(key);
    }
  }
  return picked;
}

function minDistanceToContour(point: GridPoint, contour: GridPoint[]): number {
  return Math.min(
    ...contour.slice(0, -1).map((contourPoint) => Math.abs(contourPoint.x - point.x) + Math.abs(contourPoint.y - point.y)),
  );
}

function countPerimeter(cells: GridCell[]): number {
  const occupied = new Set(cells.map((cell) => `${cell.x},${cell.y}`));
  let perimeter = 0;
  for (const cell of cells) {
    perimeter += occupied.has(`${cell.x - 1},${cell.y}`) ? 0 : 1;
    perimeter += occupied.has(`${cell.x + 1},${cell.y}`) ? 0 : 1;
    perimeter += occupied.has(`${cell.x},${cell.y - 1}`) ? 0 : 1;
    perimeter += occupied.has(`${cell.x},${cell.y + 1}`) ? 0 : 1;
  }
  return perimeter;
}

function parseWall(serialized: string): Segment {
  const [from = '0,0', to = '0,0'] = serialized.split('>');
  const [fromX = 0, fromY = 0] = from.split(',').map(Number);
  const [toX = 0, toY = 0] = to.split(',').map(Number);
  return {
    from: { x: fromX, y: fromY },
    to: { x: toX, y: toY },
  };
}

function parsePoint(serialized: string): GridPoint {
  const [rawX = '0', rawY = '0'] = serialized.split(',');
  return {
    x: Number(rawX),
    y: Number(rawY),
  };
}
