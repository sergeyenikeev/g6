export type Direction = 'in' | 'out' | 'clockwise' | 'counterclockwise';

export type RouteColor = 'gold' | 'blue';

export type Sector = {
  connections: Direction[];
  color?: RouteColor;
};

export type Ring = {
  index: number;
  rotation: number;
  locked: boolean;
  sectors: Sector[];
};

export type Exit = {
  id: string;
  sectorIndex: number;
  ringIndex: number;
  color?: RouteColor;
  required: boolean;
};

export type Source = {
  sectorIndex: number;
  color?: RouteColor;
};

export type ParMoves = {
  ideal: number;
  excellent: number;
  good: number;
};

export type Level = {
  id: string;
  title: string;
  sectorCount: number;
  rings: Ring[];
  exits: Exit[];
  source: Source;
  parMoves: ParMoves;
};

export type Rank = 'ideal' | 'excellent' | 'good' | 'complete';

export type RouteResult = {
  solved: boolean;
  reachedExitIds: string[];
  activeCells: Set<string>;
  activeEdges: Array<{ from: string; to: string }>;
};
