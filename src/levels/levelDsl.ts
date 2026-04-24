import { collectBoundaryContour, isConnectedCellSet } from '../core/geometry';
import type { GridCell, PrecisionGoal, PreparedLevel, Segment } from '../core/types';

export interface LevelSource {
  id: string;
  title: string;
  hint?: string;
  difficulty: number;
  mask: string[];
  walls?: string[];
  precisionGoal?: PrecisionGoal;
}

export function prepareLevel(source: LevelSource): PreparedLevel {
  const width = source.mask[0]?.length ?? 0;
  const height = source.mask.length;
  const idealCells: GridCell[] = [];
  const targets: GridCell[] = [];
  const hazards: GridCell[] = [];

  source.mask.forEach((row, y) => {
    [...row].forEach((symbol, x) => {
      if (symbol === '#' || symbol === 'b') {
        idealCells.push({ x, y });
      }
      if (symbol === 'b') {
        targets.push({ x, y });
      }
      if (symbol === 'r') {
        hazards.push({ x, y });
      }
    });
  });

  if (idealCells.length === 0 || !isConnectedCellSet(idealCells)) {
    throw new Error(`Уровень ${source.id} содержит пустую или разорванную эталонную форму.`);
  }

  const idealContour = collectBoundaryContour(idealCells);
  const idealArea = idealCells.length;
  const idealPerimeter = countPerimeter(idealCells);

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
    idealCells,
    ...(source.precisionGoal ? { precisionGoal: source.precisionGoal } : {}),
    idealContour,
    idealArea,
    idealPerimeter,
  };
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
