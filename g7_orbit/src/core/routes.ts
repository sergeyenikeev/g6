import { cellKey, normalizeIndex, opposite } from './directions';
import { getVisibleSector } from './rings';
import type { Direction, Level, RouteColor, RouteResult, Sector } from './types';

type Neighbor = {
  key: string;
  direction: Direction;
};

function hasConnection(sector: Sector, direction: Direction, color?: RouteColor): boolean {
  if (sector.color && color && sector.color !== color) return false;
  return sector.connections.includes(direction);
}

function neighbors(level: Level, ringIndex: number, sectorIndex: number): Neighbor[] {
  const result: Neighbor[] = [];
  const lastRing = level.rings.length - 1;
  if (ringIndex > 0) result.push({ key: cellKey(ringIndex - 1, sectorIndex), direction: 'in' });
  if (ringIndex < lastRing) result.push({ key: cellKey(ringIndex + 1, sectorIndex), direction: 'out' });
  result.push({ key: cellKey(ringIndex, normalizeIndex(sectorIndex + 1, level.sectorCount)), direction: 'clockwise' });
  result.push({ key: cellKey(ringIndex, normalizeIndex(sectorIndex - 1, level.sectorCount)), direction: 'counterclockwise' });
  return result;
}

export function evaluateRoutes(level: Level): RouteResult {
  const sourceColor = level.source.color;
  const activeCells = new Set<string>();
  const activeEdges: Array<{ from: string; to: string }> = [];
  const queue: string[] = [];

  for (let sectorIndex = 0; sectorIndex < level.sectorCount; sectorIndex += 1) {
    const firstSector = getVisibleSector(level.rings[0], sectorIndex, level.sectorCount);
    if (hasConnection(firstSector, 'in', sourceColor)) {
      const startKey = cellKey(0, sectorIndex);
      activeCells.add(startKey);
      queue.push(startKey);
    }
  }

  if (queue.length === 0) {
    return { solved: false, reachedExitIds: [], activeCells, activeEdges };
  }

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const key = queue[cursor];
    const [ringRaw, sectorRaw] = key.split(':');
    const ringIndex = Number(ringRaw);
    const sectorIndex = Number(sectorRaw);
    const currentSector = getVisibleSector(level.rings[ringIndex], sectorIndex, level.sectorCount);
    for (const neighbor of neighbors(level, ringIndex, sectorIndex)) {
      const [nextRingRaw, nextSectorRaw] = neighbor.key.split(':');
      const nextRingIndex = Number(nextRingRaw);
      const nextSectorIndex = Number(nextSectorRaw);
      const nextSector = getVisibleSector(level.rings[nextRingIndex], nextSectorIndex, level.sectorCount);
      if (
        hasConnection(currentSector, neighbor.direction, sourceColor) &&
        hasConnection(nextSector, opposite(neighbor.direction), sourceColor) &&
        !activeCells.has(neighbor.key)
      ) {
        activeCells.add(neighbor.key);
        activeEdges.push({ from: key, to: neighbor.key });
        queue.push(neighbor.key);
      }
    }
  }

  const reachedExitIds = level.exits
    .filter((exit) => {
      const key = cellKey(exit.ringIndex, exit.sectorIndex);
      const sector = getVisibleSector(level.rings[exit.ringIndex], exit.sectorIndex, level.sectorCount);
      return activeCells.has(key) && hasConnection(sector, 'out', exit.color ?? sourceColor);
    })
    .map((exit) => exit.id);

  const solved = level.exits.filter((exit) => exit.required).every((exit) => reachedExitIds.includes(exit.id));
  return { solved, reachedExitIds, activeCells, activeEdges };
}
