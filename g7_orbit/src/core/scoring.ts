import type { ParMoves, Rank } from './types';

export function getRank(moves: number, par: ParMoves): Rank {
  if (moves <= par.ideal) return 'ideal';
  if (moves <= par.excellent) return 'excellent';
  if (moves <= par.good) return 'good';
  return 'complete';
}

export function rankValue(rank: Rank): number {
  switch (rank) {
    case 'ideal':
      return 4;
    case 'excellent':
      return 3;
    case 'good':
      return 2;
    case 'complete':
      return 1;
  }
}
