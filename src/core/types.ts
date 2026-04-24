export type Mode = 'path' | 'endless';
export type Screen = 'loading' | 'menu' | 'mode' | 'game' | 'result';
export type Overlay = 'none' | 'howto' | 'settings';
export type Medal = 'золото' | 'серебро' | 'бронза' | 'нет';

export type ValidationReason =
  | 'open'
  | 'too-short'
  | 'empty'
  | 'blocked-edge'
  | 'blocked-node'
  | 'invalid-step'
  | 'self-touch'
  | 'missed-target'
  | 'contains-hazard'
  | 'too-loose'
  | 'missed-required-node'
  | 'missed-required-edge';

export interface GridPoint {
  x: number;
  y: number;
}

export interface GridCell {
  x: number;
  y: number;
}

export interface Segment {
  from: GridPoint;
  to: GridPoint;
}

export interface PrecisionGoal {
  extraArea: number;
  extraPerimeter: number;
}

export interface LevelDefinition {
  id: string;
  title: string;
  hint?: string;
  width: number;
  height: number;
  difficulty: number;
  targets: GridCell[];
  hazards: GridCell[];
  walls: Segment[];
  blockedNodes: GridPoint[];
  requiredNodes: GridPoint[];
  requiredEdges: Segment[];
  idealCells: GridCell[];
  precisionGoal?: PrecisionGoal;
}

export interface PreparedLevel extends LevelDefinition {
  idealContour: GridPoint[];
  idealArea: number;
  idealPerimeter: number;
}

export interface ValidationResult {
  valid: boolean;
  reason?: ValidationReason;
  containedTargets: number;
  missedTargets: number;
  containedHazards: number;
  touchedBlockedNodes: number;
  missedRequiredNodes: number;
  missedRequiredEdges: number;
  area: number;
  perimeter: number;
  extraArea: number;
  extraPerimeter: number;
  medal: Medal;
  score: number;
}

export interface EndlessDescriptor {
  seed: number;
  stage: number;
}

export interface SavePreferences {
  soundEnabled: boolean;
  musicEnabled: boolean;
  adsEnabled: boolean;
}

export interface SaveData {
  version: 1;
  preferences: SavePreferences;
  pathUnlocked: number;
  pathBestScores: Record<string, number>;
  pathMedals: Record<string, Medal>;
  endlessBestScore: number;
  endlessBestSeed: number | null;
}

export interface LevelResultSnapshot {
  levelId: string;
  mode: Mode;
  title: string;
  score: number;
  stageScore: number;
  medal: Medal;
  area: number;
  perimeter: number;
  extraArea: number;
  extraPerimeter: number;
  requiredNodesCompleted: number;
  requiredNodesTotal: number;
  requiredEdgesCompleted: number;
  requiredEdgesTotal: number;
  nextUnlocked: number;
}

export interface LayoutRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
