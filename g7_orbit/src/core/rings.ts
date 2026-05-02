import { normalizeIndex } from './directions';
import type { Level, Ring, Sector } from './types';

export function cloneLevel(level: Level): Level {
  return {
    ...level,
    rings: level.rings.map((ring) => ({
      ...ring,
      sectors: ring.sectors.map((sector) => ({
        ...sector,
        connections: [...sector.connections],
      })),
    })),
    exits: level.exits.map((exit) => ({ ...exit })),
    source: { ...level.source },
    parMoves: { ...level.parMoves },
  };
}

export function getVisibleSector(ring: Ring, worldSectorIndex: number, sectorCount: number): Sector {
  const localIndex = normalizeIndex(worldSectorIndex - ring.rotation, sectorCount);
  return ring.sectors[localIndex];
}

export function rotateRing(level: Level, ringIndex: number, direction: 1 | -1): Level {
  const next = cloneLevel(level);
  const ring = next.rings[ringIndex];
  if (!ring || ring.locked) return next;
  ring.rotation = normalizeIndex(ring.rotation + direction, level.sectorCount);
  return next;
}

export function setRingRotations(level: Level, rotations: number[]): Level {
  const next = cloneLevel(level);
  next.rings.forEach((ring, index) => {
    ring.rotation = normalizeIndex(rotations[index] ?? ring.rotation, level.sectorCount);
  });
  return next;
}

export function getRingRotations(level: Level): number[] {
  return level.rings.map((ring) => ring.rotation);
}

export function minRotationDistance(rotation: number, sectorCount: number): number {
  const normalized = normalizeIndex(rotation, sectorCount);
  return Math.min(normalized, sectorCount - normalized);
}
