import type { Medal, PreparedLevel, ValidationResult } from './types';

export function applyScoring(level: PreparedLevel, validation: ValidationResult): ValidationResult {
  if (!validation.valid) {
    return validation;
  }

  const medal = medalForWaste(validation.extraArea, validation.extraPerimeter);
  const medalBonus: Record<Exclude<Medal, 'нет'>, number> = {
    золото: 450,
    серебро: 260,
    бронза: 120,
  };

  const compactness = Math.max(
    0,
    980 - validation.extraArea * 95 - validation.extraPerimeter * 30,
  );
  const precision = validation.extraArea === 0 ? 180 : 0;
  const score =
    300 +
    level.difficulty * 120 +
    compactness +
    precision +
    (medal === 'нет' ? 0 : medalBonus[medal]);

  return {
    ...validation,
    medal,
    score,
  };
}

export function medalForWaste(extraArea: number, extraPerimeter: number): Medal {
  if (extraArea <= 1 && extraPerimeter <= 2) {
    return 'золото';
  }
  if (extraArea <= 4 && extraPerimeter <= 6) {
    return 'серебро';
  }
  return 'бронза';
}
