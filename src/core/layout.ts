import { clamp } from './geometry';

export interface BoardLayout {
  cellSize: number;
  originX: number;
  originY: number;
  boardWidth: number;
  boardHeight: number;
  nodeRadius: number;
}

export function computeBoardLayout(
  viewportWidth: number,
  viewportHeight: number,
  cols: number,
  rows: number,
): BoardLayout {
  const padding = clamp(Math.min(viewportWidth, viewportHeight) * 0.05, 24, 48);
  const usableWidth = Math.max(240, viewportWidth - padding * 2);
  const usableHeight = Math.max(240, viewportHeight - padding * 2);
  const cellSize = Math.floor(Math.min(usableWidth / cols, usableHeight / rows));
  const boardWidth = cellSize * cols;
  const boardHeight = cellSize * rows;
  const originX = Math.floor((viewportWidth - boardWidth) / 2);
  const originY = Math.floor((viewportHeight - boardHeight) / 2);

  return {
    cellSize,
    originX,
    originY,
    boardWidth,
    boardHeight,
    nodeRadius: clamp(cellSize * 0.12, 5, 10),
  };
}
