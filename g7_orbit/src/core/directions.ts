import type { Direction } from './types';

export const DIRECTIONS: Direction[] = ['in', 'out', 'clockwise', 'counterclockwise'];

export function opposite(direction: Direction): Direction {
  switch (direction) {
    case 'in':
      return 'out';
    case 'out':
      return 'in';
    case 'clockwise':
      return 'counterclockwise';
    case 'counterclockwise':
      return 'clockwise';
  }
}

export function normalizeIndex(index: number, count: number): number {
  return ((index % count) + count) % count;
}

export function cellKey(ringIndex: number, sectorIndex: number): string {
  return `${ringIndex}:${sectorIndex}`;
}

export function parseCellKey(key: string): { ringIndex: number; sectorIndex: number } {
  const [ringIndex, sectorIndex] = key.split(':').map(Number);
  return { ringIndex, sectorIndex };
}
