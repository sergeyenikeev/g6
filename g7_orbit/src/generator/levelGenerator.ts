import { evaluateRoutes } from '../core/routes';
import type { Level } from '../core/types';
import { createLevelFromSpec } from '../levels/createLevel';
import { Prng } from './prng';

export function generateLevel(seed: number, index = 1): Level {
  const prng = new Prng(seed + index * 7919);
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const sectorCount = index < 4 ? 8 : prng.pick([8, 10, 12]);
    const ringCount = index < 5 ? 3 : prng.pick([4, 5]);
    const exitCount = index < 4 ? 2 : prng.pick([2, 3, 4]);
    const exits = new Set<number>();
    while (exits.size < exitCount) exits.add(prng.int(0, sectorCount - 1));
    const rotations = Array.from({ length: ringCount }, (_, ringIndex) => {
      if (index > 7 && ringIndex === 1 && attempt % 3 === 0) return 0;
      const value = prng.int(0, sectorCount - 1);
      return value === 0 ? 1 : value;
    });
    const locked = index > 7 && attempt % 3 === 0 ? [1] : [];
    const level = createLevelFromSpec({
      id: `generated-${seed}-${index}-${attempt}`,
      title: `Схема ${index}`,
      sectorCount,
      ringCount,
      exits: [...exits],
      rotations,
      locked,
      bendShift: prng.int(0, 5),
    });
    if (!evaluateRoutes(level).solved && level.parMoves.ideal >= 3 && level.parMoves.ideal <= 12) return level;
  }
  return createLevelFromSpec({
    id: `generated-${seed}-${index}-fallback`,
    title: `Схема ${index}`,
    sectorCount: 8,
    ringCount: 4,
    exits: [1, 5],
    rotations: [1, 7, 2, 0],
  });
}
