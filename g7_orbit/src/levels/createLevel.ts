import { normalizeIndex } from '../core/directions';
import { minRotationDistance } from '../core/rings';
import type { Direction, Level, Ring, Sector } from '../core/types';

export type LevelSpec = {
  id: string;
  title: string;
  sectorCount: number;
  ringCount: number;
  exits: number[];
  rotations: number[];
  locked?: number[];
  sourceSector?: number;
  bendShift?: number;
};

function addConnection(sectors: Array<Set<Direction>>, sectorIndex: number, direction: Direction, sectorCount: number): void {
  sectors[normalizeIndex(sectorIndex, sectorCount)].add(direction);
}

function connectArc(sectors: Array<Set<Direction>>, from: number, to: number, sectorCount: number): void {
  if (from === to) return;
  const clockwiseSteps = normalizeIndex(to - from, sectorCount);
  const counterSteps = normalizeIndex(from - to, sectorCount);
  const clockwise = clockwiseSteps <= counterSteps;
  const steps = clockwise ? clockwiseSteps : counterSteps;
  let current = from;
  for (let step = 0; step < steps; step += 1) {
    const next = normalizeIndex(current + (clockwise ? 1 : -1), sectorCount);
    addConnection(sectors, current, clockwise ? 'clockwise' : 'counterclockwise', sectorCount);
    addConnection(sectors, next, clockwise ? 'counterclockwise' : 'clockwise', sectorCount);
    current = next;
  }
}

export function createLevelFromSpec(spec: LevelSpec): Level {
  const sourceSector = spec.sourceSector ?? 0;
  const ringSets = Array.from({ length: spec.ringCount }, () =>
    Array.from({ length: spec.sectorCount }, () => new Set<Direction>()),
  );

  spec.exits.forEach((exitSector, exitIndex) => {
    const bendRing = normalizeIndex(exitIndex + (spec.bendShift ?? Number(spec.id.replace(/\D/g, ''))), spec.ringCount);
    for (let ringIndex = 0; ringIndex < spec.ringCount; ringIndex += 1) {
      const isBeforeBend = ringIndex < bendRing;
      const isAfterBend = ringIndex > bendRing;
      const sector = isBeforeBend ? sourceSector : exitSector;
      if (isBeforeBend) {
        addConnection(ringSets[ringIndex], sourceSector, 'in', spec.sectorCount);
        addConnection(ringSets[ringIndex], sourceSector, 'out', spec.sectorCount);
      } else if (isAfterBend) {
        addConnection(ringSets[ringIndex], exitSector, 'in', spec.sectorCount);
        addConnection(ringSets[ringIndex], exitSector, 'out', spec.sectorCount);
      } else {
        addConnection(ringSets[ringIndex], sourceSector, 'in', spec.sectorCount);
        connectArc(ringSets[ringIndex], sourceSector, exitSector, spec.sectorCount);
        addConnection(ringSets[ringIndex], exitSector, 'out', spec.sectorCount);
      }
      if (ringIndex > 0) addConnection(ringSets[ringIndex], sector, 'in', spec.sectorCount);
      if (ringIndex < spec.ringCount - 1) addConnection(ringSets[ringIndex], sector, 'out', spec.sectorCount);
    }
  });

  for (let ringIndex = 0; ringIndex < spec.ringCount; ringIndex += 1) {
    for (let sectorIndex = 0; sectorIndex < spec.sectorCount; sectorIndex += 1) {
      if ((ringIndex + sectorIndex + spec.exits.length) % 5 === 0 && ringSets[ringIndex][sectorIndex].size === 0) {
        addConnection(ringSets[ringIndex], sectorIndex, ringIndex % 2 === 0 ? 'clockwise' : 'out', spec.sectorCount);
      }
    }
  }

  const rings: Ring[] = ringSets.map((sets, ringIndex) => ({
    index: ringIndex,
    rotation: normalizeIndex(spec.rotations[ringIndex] ?? 0, spec.sectorCount),
    locked: spec.locked?.includes(ringIndex) ?? false,
    sectors: sets.map<Sector>((connections) => ({ connections: [...connections] })),
  }));

  const minMoves = spec.rotations.reduce((sum, rotation, index) => {
    if (spec.locked?.includes(index)) return sum;
    return sum + minRotationDistance(rotation, spec.sectorCount);
  }, 0);

  return {
    id: spec.id,
    title: spec.title,
    sectorCount: spec.sectorCount,
    rings,
    exits: spec.exits.map((sectorIndex, index) => ({
      id: `${spec.id}-exit-${index + 1}`,
      sectorIndex,
      ringIndex: spec.ringCount - 1,
      required: true,
    })),
    source: { sectorIndex: sourceSector },
    parMoves: {
      ideal: Math.max(2, minMoves),
      excellent: Math.max(4, minMoves + 2),
      good: Math.max(6, minMoves + 5),
    },
  };
}
