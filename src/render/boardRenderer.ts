import { canonicalSegmentKey, pointKey } from '../core/geometry';
import { computeBoardLayout, type BoardLayout } from '../core/layout';
import type { GridPoint, PreparedLevel } from '../core/types';

export interface BoardRenderModel {
  level: PreparedLevel;
  contour: GridPoint[];
  hoverNode: GridPoint | null;
  paused: boolean;
  flash: 'idle' | 'success' | 'error';
  showIdeal?: boolean;
}

export class BoardRenderer {
  private canvas: HTMLCanvasElement | null = null;
  private layout: BoardLayout | null = null;
  private level: PreparedLevel | null = null;

  attach(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
  }

  draw(model: BoardRenderModel): void {
    if (!this.canvas) {
      return;
    }
    this.level = model.level;

    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    const context = this.canvas.getContext('2d');
    if (!context) {
      return;
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, rect.width, rect.height);

    const layout = computeBoardLayout(rect.width, rect.height, model.level.width, model.level.height);
    this.layout = layout;

    drawBackdrop(context, rect.width, rect.height, model.flash);
    drawGrid(context, model.level, layout);
    drawWalls(context, model.level, layout);
    drawPoints(context, model.level, layout);
    if (model.showIdeal) {
      drawIdealContour(context, model.level, layout);
    }
    drawNodes(context, model.level, layout);
    drawBlockedNodes(context, model.level, layout);
    drawContour(context, model.contour, model.hoverNode, layout);
    drawRequiredEdges(context, model.level, model.contour, layout);
    drawRequiredNodes(context, model.level, model.contour, layout);

    if (model.paused) {
      drawPauseScrim(context, rect.width, rect.height);
    }
  }

  pickNode(clientX: number, clientY: number): GridPoint | null {
    if (!this.canvas || !this.layout || !this.level) {
      return null;
    }
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    let best: GridPoint | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let y = 0; y <= this.level.height; y += 1) {
      for (let x = 0; x <= this.level.width; x += 1) {
        const pixel = this.pointToPixel({ x, y });
        const distance = Math.hypot(localX - pixel.x, localY - pixel.y);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { x, y };
        }
      }
    }

    return bestDistance <= this.layout.cellSize * 0.38 ? best : null;
  }

  pointToPixel(point: GridPoint): { x: number; y: number } {
    if (!this.layout) {
      return { x: 0, y: 0 };
    }
    return {
      x: this.layout.originX + point.x * this.layout.cellSize,
      y: this.layout.originY + point.y * this.layout.cellSize,
    };
  }

  getLayoutSnapshot(): BoardLayout | null {
    return this.layout;
  }
}

function drawBlockedNodes(context: CanvasRenderingContext2D, level: PreparedLevel, layout: BoardLayout): void {
  context.save();
  for (const node of level.blockedNodes) {
    const x = layout.originX + node.x * layout.cellSize;
    const y = layout.originY + node.y * layout.cellSize;
    const radius = Math.max(8, layout.cellSize * 0.15);
    context.fillStyle = '#152033';
    context.strokeStyle = '#f3f6fa';
    context.lineWidth = Math.max(2, layout.cellSize * 0.04);
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();

    context.strokeStyle = '#ff8e6b';
    context.lineWidth = Math.max(3, layout.cellSize * 0.06);
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x - radius * 0.42, y - radius * 0.42);
    context.lineTo(x + radius * 0.42, y + radius * 0.42);
    context.moveTo(x + radius * 0.42, y - radius * 0.42);
    context.lineTo(x - radius * 0.42, y + radius * 0.42);
    context.stroke();
  }
  context.restore();
}

function drawRequiredEdges(
  context: CanvasRenderingContext2D,
  level: PreparedLevel,
  contour: GridPoint[],
  layout: BoardLayout,
): void {
  const visitedSegments = new Set<string>();
  for (let index = 0; index < contour.length - 1; index += 1) {
    const from = contour[index];
    const to = contour[index + 1];
    if (from && to) {
      visitedSegments.add(canonicalSegmentKey({ from, to }));
    }
  }

  context.save();
  context.lineCap = 'round';
  for (const edge of level.requiredEdges) {
    const completed = visitedSegments.has(canonicalSegmentKey(edge));
    const from = {
      x: layout.originX + edge.from.x * layout.cellSize,
      y: layout.originY + edge.from.y * layout.cellSize,
    };
    const to = {
      x: layout.originX + edge.to.x * layout.cellSize,
      y: layout.originY + edge.to.y * layout.cellSize,
    };
    context.strokeStyle = completed ? '#7ef3c0' : '#ffb85c';
    context.lineWidth = Math.max(5, layout.cellSize * 0.14);
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();

    context.strokeStyle = completed ? '#dcfff2' : '#fff0d6';
    context.lineWidth = Math.max(2, layout.cellSize * 0.04);
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
  }
  context.restore();
}

function drawBackdrop(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  flash: BoardRenderModel['flash'],
): void {
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#10253f');
  gradient.addColorStop(1, '#17385a');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  context.save();
  context.globalAlpha = flash === 'error' ? 0.16 : flash === 'success' ? 0.12 : 0.06;
  context.fillStyle = flash === 'error' ? '#ff8e6b' : flash === 'success' ? '#7ef3c0' : '#f0f7ff';
  context.fillRect(0, 0, width, height);
  context.restore();

  context.save();
  context.strokeStyle = 'rgba(255,255,255,0.04)';
  context.lineWidth = 1;
  for (let x = -height; x < width + height; x += 28) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x + height, height);
    context.stroke();
  }
  context.restore();
}

function drawGrid(context: CanvasRenderingContext2D, level: PreparedLevel, layout: BoardLayout): void {
  context.save();
  context.strokeStyle = 'rgba(216, 241, 255, 0.16)';
  context.lineWidth = 1;

  for (let x = 0; x <= level.width; x += 1) {
    const px = layout.originX + x * layout.cellSize;
    context.beginPath();
    context.moveTo(px, layout.originY);
    context.lineTo(px, layout.originY + layout.boardHeight);
    context.stroke();
  }

  for (let y = 0; y <= level.height; y += 1) {
    const py = layout.originY + y * layout.cellSize;
    context.beginPath();
    context.moveTo(layout.originX, py);
    context.lineTo(layout.originX + layout.boardWidth, py);
    context.stroke();
  }

  context.strokeStyle = 'rgba(216, 241, 255, 0.42)';
  context.lineWidth = 2;
  context.strokeRect(layout.originX, layout.originY, layout.boardWidth, layout.boardHeight);
  context.restore();
}

function drawPoints(context: CanvasRenderingContext2D, level: PreparedLevel, layout: BoardLayout): void {
  for (const target of level.targets) {
    const x = layout.originX + (target.x + 0.5) * layout.cellSize;
    const y = layout.originY + (target.y + 0.5) * layout.cellSize;
    context.save();
    context.fillStyle = '#79d3ff';
    context.beginPath();
    context.arc(x, y, layout.cellSize * 0.16, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#d8f1ff';
    context.lineWidth = 2;
    context.stroke();
    context.restore();
  }

  for (const hazard of level.hazards) {
    const x = layout.originX + (hazard.x + 0.5) * layout.cellSize;
    const y = layout.originY + (hazard.y + 0.5) * layout.cellSize;
    const radius = layout.cellSize * 0.18;
    context.save();
    context.fillStyle = '#ff8e6b';
    context.translate(x, y);
    context.rotate(Math.PI / 4);
    context.fillRect(-radius, -radius, radius * 2, radius * 2);
    context.restore();
  }
}

function drawWalls(context: CanvasRenderingContext2D, level: PreparedLevel, layout: BoardLayout): void {
  context.save();
  context.strokeStyle = '#a8b7c8';
  context.lineWidth = Math.max(4, layout.cellSize * 0.15);
  context.lineCap = 'round';
  for (const wall of level.walls) {
    const from = {
      x: layout.originX + wall.from.x * layout.cellSize,
      y: layout.originY + wall.from.y * layout.cellSize,
    };
    const to = {
      x: layout.originX + wall.to.x * layout.cellSize,
      y: layout.originY + wall.to.y * layout.cellSize,
    };
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
  }
  context.restore();
}

function drawContour(
  context: CanvasRenderingContext2D,
  contour: GridPoint[],
  hoverNode: GridPoint | null,
  layout: BoardLayout,
): void {
  if (contour.length > 1) {
    const first = contour[0];
    if (!first) {
      return;
    }
    context.save();
    context.fillStyle = 'rgba(121, 211, 255, 0.18)';
    context.strokeStyle = '#79d3ff';
    context.lineWidth = Math.max(3, layout.cellSize * 0.1);
    context.lineJoin = 'round';
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(
      layout.originX + first.x * layout.cellSize,
      layout.originY + first.y * layout.cellSize,
    );
    for (let index = 1; index < contour.length; index += 1) {
      const point = contour[index];
      if (!point) {
        continue;
      }
      context.lineTo(
        layout.originX + point.x * layout.cellSize,
        layout.originY + point.y * layout.cellSize,
      );
    }
    const lastPoint = contour[contour.length - 1];
    if (lastPoint && contour[0] && contour[0].x === lastPoint.x && contour[0].y === lastPoint.y) {
      context.fill();
    }
    context.stroke();
    context.restore();
  }

  if (hoverNode && contour.length > 0) {
    const last = contour[contour.length - 1];
    if (!last) {
      return;
    }
    context.save();
    context.strokeStyle = 'rgba(216, 241, 255, 0.5)';
    context.lineWidth = Math.max(2, layout.cellSize * 0.06);
    context.setLineDash([8, 8]);
    context.beginPath();
    context.moveTo(layout.originX + last.x * layout.cellSize, layout.originY + last.y * layout.cellSize);
    context.lineTo(
      layout.originX + hoverNode.x * layout.cellSize,
      layout.originY + hoverNode.y * layout.cellSize,
    );
    context.stroke();
    context.restore();
  }
}

function drawNodes(context: CanvasRenderingContext2D, level: PreparedLevel, layout: BoardLayout): void {
  context.save();
  context.fillStyle = '#d8f1ff';
  for (let y = 0; y <= level.height; y += 1) {
    for (let x = 0; x <= level.width; x += 1) {
      context.beginPath();
      context.arc(
        layout.originX + x * layout.cellSize,
        layout.originY + y * layout.cellSize,
        layout.nodeRadius,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  }
  context.restore();
}

function drawRequiredNodes(
  context: CanvasRenderingContext2D,
  level: PreparedLevel,
  contour: GridPoint[],
  layout: BoardLayout,
): void {
  const visited = new Set(contour.map(pointKey));
  context.save();
  for (const node of level.requiredNodes) {
    const x = layout.originX + node.x * layout.cellSize;
    const y = layout.originY + node.y * layout.cellSize;
    const radius = Math.max(8, layout.cellSize * 0.16);
    const completed = visited.has(pointKey(node));
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = completed ? '#7ef3c0' : '#ffd766';
    context.fill();
    context.lineWidth = Math.max(2, layout.cellSize * 0.05);
    context.strokeStyle = completed ? '#dcfff2' : '#fff7c7';
    context.stroke();
    context.beginPath();
    context.arc(x, y, Math.max(3, radius * 0.36), 0, Math.PI * 2);
    context.fillStyle = completed ? '#0f6b4f' : '#7c5a08';
    context.fill();
  }
  context.restore();
}

function drawPauseScrim(context: CanvasRenderingContext2D, width: number, height: number): void {
  context.save();
  context.fillStyle = 'rgba(6, 12, 20, 0.42)';
  context.fillRect(0, 0, width, height);
  context.restore();
}

function drawIdealContour(context: CanvasRenderingContext2D, level: PreparedLevel, layout: BoardLayout): void {
  context.save();
  context.strokeStyle = 'rgba(255, 221, 99, 0.35)';
  context.lineWidth = 2;
  context.setLineDash([6, 6]);
  context.beginPath();
  level.idealContour.forEach((point, index) => {
    const x = layout.originX + point.x * layout.cellSize;
    const y = layout.originY + point.y * layout.cellSize;
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });
  context.stroke();
  context.restore();
}
