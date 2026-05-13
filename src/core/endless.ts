import { canonicalSegmentKey, cellKey, clamp, collectBoundaryContour, isConnectedCellSet, pointKey } from './geometry';
import type { GridCell, GridPoint, PrecisionGoal, PreparedLevel, Segment } from './types';
import { t } from '../localization/i18n';

interface RandomGenerator {
  (): number;
}

export function createEndlessLevel(seed: number, stage: number): PreparedLevel {
  const random = mulberry32(seed);
  const width = clamp(8 + Math.floor(stage / 4), 8, 11);
  const height = clamp(6 + Math.floor(stage / 5), 6, 9);
  const idealCells = buildMask(width, height, stage, random);
  const targets = pickCells(idealCells, Math.min(2 + Math.floor(stage / 4), 5), random);
  const hazards = buildHazards(width, height, idealCells, 3 + Math.floor(stage / 2), random);
  const walls = buildWalls(width, height, idealCells, wallCountForStage(stage), random);
  const idealContour = collectBoundaryContour(idealCells);
  const idealArea = idealCells.length;
  const idealPerimeter = countPerimeter(idealCells);
  const precisionGoal = precisionGoalForStage(stage);
  const blockedNodes = pickBlockedNodes(width, height, idealCells, idealContour, blockedNodeCountForStage(stage), random);
  const requiredNodes = pickRequiredNodes(idealContour, requiredNodeCountForStage(stage), random);
  const requiredEdges = pickRequiredEdges(idealContour, requiredEdgeCountForStage(stage), random);

  return {
    id: `endless-${seed}`,
    title: t('levels.endlessTitle', { 0: stage + 1 }),
    width,
    height,
    difficulty: 8 + stage,
    targets,
    hazards,
    walls,
    blockedNodes,
    requiredNodes,
    requiredEdges,
    idealCells,
    precisionGoal,
    idealContour,
    idealArea,
    idealPerimeter,
  };
}

function requiredNodeCountForStage(stage: number): number {
  if (stage < 3) {
    return 0;
  }
  return clamp(1 + Math.floor((stage - 3) / 4), 1, 4);
}

function blockedNodeCountForStage(stage: number): number {
  if (stage < 4) {
    return 0;
  }
  return clamp(1 + Math.floor((stage - 4) / 4), 1, 3);
}

function requiredEdgeCountForStage(stage: number): number {
  if (stage < 5) {
    return 0;
  }
  return clamp(1 + Math.floor((stage - 5) / 4), 1, 3);
}

function pickRequiredNodes(contour: GridPoint[], count: number, random: RandomGenerator): GridPoint[] {
  const candidates = contour.slice(0, -1);
  const picked: GridPoint[] = [];
  const pickedKeys = new Set<string>();

  for (const point of shuffle([...candidates], random)) {
    if (picked.length >= count) {
      break;
    }
    const key = pointKey(point);
    if (!pickedKeys.has(key)) {
      picked.push(point);
      pickedKeys.add(key);
    }
  }

  return picked;
}

function pickBlockedNodes(
  width: number,
  height: number,
  idealCells: GridCell[],
  contour: GridPoint[],
  count: number,
  random: RandomGenerator,
): GridPoint[] {
  if (count <= 0) {
    return [];
  }

  const contourNodes = new Set(contour.map(pointKey));
  const occupiedCells = new Set(idealCells.map(cellKey));
  const candidates: GridPoint[] = [];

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

      const distance = Math.min(
        ...contour.slice(0, -1).map((contourPoint) => Math.abs(contourPoint.x - point.x) + Math.abs(contourPoint.y - point.y)),
      );
      if (distance > 0 && distance <= 2) {
        candidates.push(point);
      }
    }
  }

  return shuffle(candidates, random).slice(0, Math.min(count, candidates.length));
}


function pickRequiredEdges(contour: GridPoint[], count: number, random: RandomGenerator): Segment[] {
  const candidates = contour.slice(0, -1).flatMap((from, index) => {
    const to = contour[index + 1];
    return to ? [{ from, to }] : [];
  });
  const picked: Segment[] = [];
  const pickedKeys = new Set<string>();

  for (const segment of shuffle([...candidates], random)) {
    if (picked.length >= count) {
      break;
    }
    const key = canonicalSegmentKey(segment);
    if (!pickedKeys.has(key)) {
      picked.push(segment);
      pickedKeys.add(key);
    }
  }

  return picked;
}

function precisionGoalForStage(stage: number): PrecisionGoal {
  return {
    extraArea: clamp(7 - Math.floor(stage / 2), 1, 7),
    extraPerimeter: clamp(10 - Math.floor(stage / 3) * 2, 2, 10),
  };
}

function wallCountForStage(stage: number): number {
  return stage < 2 ? 0 : 1 + Math.floor((stage - 2) / 3);
}

function buildMask(width: number, height: number, stage: number, random: RandomGenerator): GridCell[] {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const desired = clamp(4 + stage + Math.floor(random() * 3), 4, Math.floor((width * height) / 2));
    const cells: GridCell[] = [];
    const cellSet = new Set<string>();
    const start = {
      x: 1 + Math.floor(random() * Math.max(2, width - 3)),
      y: 1 + Math.floor(random() * Math.max(2, height - 3)),
    };
    cells.push(start);
    cellSet.add(`${start.x},${start.y}`);

    while (cells.length < desired) {
      const source = cells[Math.floor(random() * cells.length)];
      if (!source) {
        break;
      }
      const directions = shuffle(
        [
          { x: 1, y: 0 },
          { x: -1, y: 0 },
          { x: 0, y: 1 },
          { x: 0, y: -1 },
        ],
        random,
      );
      let added = false;
      for (const direction of directions) {
        const candidate = { x: source.x + direction.x, y: source.y + direction.y };
        if (candidate.x < 1 || candidate.y < 1 || candidate.x >= width - 1 || candidate.y >= height - 1) {
          continue;
        }
        const key = `${candidate.x},${candidate.y}`;
        if (cellSet.has(key)) {
          continue;
        }
        cells.push(candidate);
        cellSet.add(key);
        added = true;
        break;
      }
      if (!added) {
        break;
      }
    }

    const smoothed = fillSingleGaps(cells);
    if (isConnectedCellSet(smoothed) && countPerimeter(smoothed) >= 10) {
      return smoothed;
    }
  }

  return [
    { x: 2, y: 2 },
    { x: 3, y: 2 },
    { x: 2, y: 3 },
    { x: 3, y: 3 },
  ];
}

function fillSingleGaps(cells: GridCell[]): GridCell[] {
  const set = new Set(cells.map((cell) => `${cell.x},${cell.y}`));
  const expanded = [...cells];

  for (const cell of cells) {
    const right = `${cell.x + 1},${cell.y}`;
    const down = `${cell.x},${cell.y + 1}`;
    const diag = `${cell.x + 1},${cell.y + 1}`;
    if (set.has(right) && set.has(down) && !set.has(diag)) {
      expanded.push({ x: cell.x + 1, y: cell.y + 1 });
      set.add(diag);
    }
  }

  return dedupeCells(expanded);
}

function buildHazards(
  width: number,
  height: number,
  cells: GridCell[],
  count: number,
  random: RandomGenerator,
): GridCell[] {
  const inside = new Set(cells.map((cell) => `${cell.x},${cell.y}`));
  const candidates: GridCell[] = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const key = `${x},${y}`;
      if (inside.has(key)) {
        continue;
      }
      const nearInside =
        inside.has(`${x + 1},${y}`) ||
        inside.has(`${x - 1},${y}`) ||
        inside.has(`${x},${y + 1}`) ||
        inside.has(`${x},${y - 1}`);
      if (nearInside) {
        candidates.push({ x, y });
      }
    }
  }

  return pickCells(candidates, Math.min(count, candidates.length), random);
}

function buildWalls(
  width: number,
  height: number,
  cells: GridCell[],
  count: number,
  random: RandomGenerator,
): Segment[] {
  const inside = new Set(cells.map((cell) => `${cell.x},${cell.y}`));
  const boundarySegments = new Set(
    collectBoundaryContour(cells).slice(0, -1).map((point, index, contour) => {
      const next = contour[index + 1];
      return next ? `${point.x},${point.y}>${next.x},${next.y}` : '';
    }),
  );

  const candidates: Segment[] = [];
  for (let y = 0; y <= height; y += 1) {
    for (let x = 0; x <= width; x += 1) {
      const horizontal =
        x < width
          ? {
              from: { x, y },
              to: { x: x + 1, y },
            }
          : null;
      const vertical =
        y < height
          ? {
              from: { x, y },
              to: { x, y: y + 1 },
            }
          : null;

      for (const segment of [horizontal, vertical]) {
        if (!segment) {
          continue;
        }
        const key = `${segment.from.x},${segment.from.y}>${segment.to.x},${segment.to.y}`;
        const reverseKey = `${segment.to.x},${segment.to.y}>${segment.from.x},${segment.from.y}`;
        if (boundarySegments.has(key) || boundarySegments.has(reverseKey)) {
          continue;
        }
        const adjacentCells = cellsTouchingSegment(segment);
        if (adjacentCells.some((cell) => inside.has(`${cell.x},${cell.y}`))) {
          continue;
        }
        candidates.push(segment);
      }
    }
  }

  return pickSegments(candidates, Math.min(count, candidates.length), random);
}

function cellsTouchingSegment(segment: Segment): GridCell[] {
  if (segment.from.y === segment.to.y) {
    const y = segment.from.y;
    const x = Math.min(segment.from.x, segment.to.x);
    return [
      { x, y: y - 1 },
      { x, y },
    ];
  }

  const x = segment.from.x;
  const y = Math.min(segment.from.y, segment.to.y);
  return [
    { x: x - 1, y },
    { x, y },
  ];
}

function pickCells(cells: GridCell[], count: number, random: RandomGenerator): GridCell[] {
  return shuffle([...cells], random).slice(0, count);
}

function pickSegments(segments: Segment[], count: number, random: RandomGenerator): Segment[] {
  return shuffle([...segments], random).slice(0, count);
}

function shuffle<T>(items: T[], random: RandomGenerator): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = items[index];
    const swap = items[swapIndex];
    if (current === undefined || swap === undefined) {
      continue;
    }
    items[index] = swap;
    items[swapIndex] = current;
  }
  return items;
}

function dedupeCells(cells: GridCell[]): GridCell[] {
  const seen = new Set<string>();
  return cells.filter((cell) => {
    const key = `${cell.x},${cell.y}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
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

export function mulberry32(seed: number): RandomGenerator {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
