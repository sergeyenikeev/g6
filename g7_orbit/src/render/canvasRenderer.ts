import { cellKey, parseCellKey } from '../core/directions';
import { getVisibleSector } from '../core/rings';
import { evaluateRoutes } from '../core/routes';
import type { Direction, Level } from '../core/types';

export type RenderState = {
  level: Level;
  hoverRing: number | null;
  solvedPulse: number;
};

type Geometry = {
  centerX: number;
  centerY: number;
  innerRadius: number;
  ringWidth: number;
  gap: number;
  outerRadius: number;
};

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private geometry?: Geometry;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas context unavailable');
    this.ctx = context;
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const width = Math.max(320, Math.floor(rect.width * dpr));
    const height = Math.max(280, Math.floor(rect.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  getRingAt(clientX: number, clientY: number, level: Level): number | null {
    if (!this.geometry) return null;
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    const dx = x - this.geometry.centerX;
    const dy = y - this.geometry.centerY;
    const radius = Math.hypot(dx, dy);
    for (let ringIndex = 0; ringIndex < level.rings.length; ringIndex += 1) {
      const inner = this.geometry.innerRadius + ringIndex * (this.geometry.ringWidth + this.geometry.gap);
      const outer = inner + this.geometry.ringWidth;
      if (radius >= inner && radius <= outer) return ringIndex;
    }
    return null;
  }

  render(state: RenderState): void {
    this.resize();
    const { level } = state;
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#07131f';
    ctx.fillRect(0, 0, width, height);

    const size = Math.min(width, height) * 0.86;
    const ringCount = level.rings.length;
    const gap = Math.max(5, size * 0.012);
    const innerRadius = size * 0.07;
    const ringWidth = (size * 0.5 - innerRadius - gap * (ringCount - 1)) / ringCount;
    const geometry: Geometry = {
      centerX: width / 2,
      centerY: height / 2,
      innerRadius,
      ringWidth,
      gap,
      outerRadius: innerRadius + ringCount * ringWidth + (ringCount - 1) * gap,
    };
    this.geometry = geometry;

    this.drawBackgroundRings(ctx, level, geometry, state.hoverRing);
    this.drawChannels(ctx, level, geometry, false);
    this.drawChannels(ctx, level, geometry, true);
    this.drawSource(ctx, geometry, state.solvedPulse);
    this.drawExits(ctx, level, geometry);
  }

  private drawBackgroundRings(ctx: CanvasRenderingContext2D, level: Level, geometry: Geometry, hoverRing: number | null): void {
    for (let ringIndex = level.rings.length - 1; ringIndex >= 0; ringIndex -= 1) {
      const inner = geometry.innerRadius + ringIndex * (geometry.ringWidth + geometry.gap);
      const outer = inner + geometry.ringWidth;
      const radius = (inner + outer) / 2;
      ctx.beginPath();
      ctx.arc(geometry.centerX, geometry.centerY, radius, 0, Math.PI * 2);
      ctx.lineWidth = geometry.ringWidth;
      ctx.strokeStyle = hoverRing === ringIndex ? 'rgba(88, 205, 255, 0.22)' : 'rgba(110, 156, 180, 0.10)';
      ctx.stroke();
      if (level.rings[ringIndex].locked) {
        ctx.beginPath();
        ctx.arc(geometry.centerX, geometry.centerY, radius, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(2, geometry.ringWidth * 0.08);
        ctx.setLineDash([8, 10]);
        ctx.strokeStyle = 'rgba(255, 208, 112, 0.55)';
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    for (let sector = 0; sector < level.sectorCount; sector += 1) {
      const angle = (sector / level.sectorCount) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(geometry.centerX + Math.cos(angle) * geometry.innerRadius * 0.75, geometry.centerY + Math.sin(angle) * geometry.innerRadius * 0.75);
      ctx.lineTo(geometry.centerX + Math.cos(angle) * geometry.outerRadius, geometry.centerY + Math.sin(angle) * geometry.outerRadius);
      ctx.strokeStyle = 'rgba(160, 190, 210, 0.06)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  private drawChannels(ctx: CanvasRenderingContext2D, level: Level, geometry: Geometry, activeOnly: boolean): void {
    const route = evaluateRoutes(level);
    for (let ringIndex = 0; ringIndex < level.rings.length; ringIndex += 1) {
      for (let sectorIndex = 0; sectorIndex < level.sectorCount; sectorIndex += 1) {
        const key = cellKey(ringIndex, sectorIndex);
        const active = route.activeCells.has(key);
        if (activeOnly !== active) continue;
        const sector = getVisibleSector(level.rings[ringIndex], sectorIndex, level.sectorCount);
        if (sector.connections.length === 0) continue;
        this.drawSectorChannel(ctx, geometry, level.sectorCount, ringIndex, sectorIndex, sector.connections, active);
      }
    }
    if (activeOnly) {
      for (const edge of route.activeEdges) {
        const from = parseCellKey(edge.from);
        const to = parseCellKey(edge.to);
        this.drawBridge(ctx, geometry, level.sectorCount, from.ringIndex, from.sectorIndex, to.ringIndex, to.sectorIndex);
      }
    }
  }

  private drawSectorChannel(
    ctx: CanvasRenderingContext2D,
    geometry: Geometry,
    sectorCount: number,
    ringIndex: number,
    sectorIndex: number,
    directions: Direction[],
    active: boolean,
  ): void {
    const inner = geometry.innerRadius + ringIndex * (geometry.ringWidth + geometry.gap);
    const outer = inner + geometry.ringWidth;
    const radius = (inner + outer) / 2;
    const angle = ((sectorIndex + 0.5) / sectorCount) * Math.PI * 2 - Math.PI / 2;
    const span = (Math.PI * 2) / sectorCount;
    const cx = geometry.centerX + Math.cos(angle) * radius;
    const cy = geometry.centerY + Math.sin(angle) * radius;
    const endpoints: Record<Direction, [number, number]> = {
      in: [geometry.centerX + Math.cos(angle) * (inner + 3), geometry.centerY + Math.sin(angle) * (inner + 3)],
      out: [geometry.centerX + Math.cos(angle) * (outer - 3), geometry.centerY + Math.sin(angle) * (outer - 3)],
      clockwise: [geometry.centerX + Math.cos(angle + span * 0.42) * radius, geometry.centerY + Math.sin(angle + span * 0.42) * radius],
      counterclockwise: [geometry.centerX + Math.cos(angle - span * 0.42) * radius, geometry.centerY + Math.sin(angle - span * 0.42) * radius],
    };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = active ? '#ffe48a' : 'rgba(136, 176, 196, 0.32)';
    ctx.shadowBlur = active ? 18 : 0;
    ctx.shadowColor = '#ffe48a';
    ctx.lineWidth = active ? Math.max(6, geometry.ringWidth * 0.16) : Math.max(4, geometry.ringWidth * 0.11);
    for (const direction of directions) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(endpoints[direction][0], endpoints[direction][1]);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, active ? ctx.lineWidth * 0.62 : ctx.lineWidth * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#fff3b8' : 'rgba(136, 176, 196, 0.42)';
    ctx.fill();
    ctx.restore();
  }

  private drawBridge(
    ctx: CanvasRenderingContext2D,
    geometry: Geometry,
    sectorCount: number,
    fromRing: number,
    fromSector: number,
    toRing: number,
    toSector: number,
  ): void {
    if (fromRing === toRing) return;
    const ring = Math.min(fromRing, toRing);
    const radius = geometry.innerRadius + (ring + 1) * geometry.ringWidth + ring * geometry.gap + geometry.gap / 2;
    const angle = ((fromSector + 0.5) / sectorCount) * Math.PI * 2 - Math.PI / 2;
    if (fromSector !== toSector) return;
    ctx.beginPath();
    ctx.arc(geometry.centerX + Math.cos(angle) * radius, geometry.centerY + Math.sin(angle) * radius, Math.max(3, geometry.gap * 0.5), 0, Math.PI * 2);
    ctx.fillStyle = '#fff3b8';
    ctx.fill();
  }

  private drawSource(ctx: CanvasRenderingContext2D, geometry: Geometry, pulse: number): void {
    const radius = geometry.innerRadius * (0.48 + pulse * 0.1);
    ctx.save();
    ctx.shadowColor = '#ffe48a';
    ctx.shadowBlur = 28 + pulse * 28;
    ctx.beginPath();
    ctx.arc(geometry.centerX, geometry.centerY, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe48a';
    ctx.fill();
    ctx.restore();
  }

  private drawExits(ctx: CanvasRenderingContext2D, level: Level, geometry: Geometry): void {
    const route = evaluateRoutes(level);
    for (const exit of level.exits) {
      const reached = route.reachedExitIds.includes(exit.id);
      const angle = ((exit.sectorIndex + 0.5) / level.sectorCount) * Math.PI * 2 - Math.PI / 2;
      const radius = geometry.outerRadius + geometry.ringWidth * 0.16;
      const x = geometry.centerX + Math.cos(angle) * radius;
      const y = geometry.centerY + Math.sin(angle) * radius;
      ctx.save();
      ctx.shadowColor = reached ? '#ffe48a' : '#67d4ff';
      ctx.shadowBlur = reached ? 22 : 10;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(8, geometry.ringWidth * 0.17), 0, Math.PI * 2);
      ctx.fillStyle = reached ? '#fff2a6' : '#67d4ff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#07131f';
      ctx.stroke();
      ctx.restore();
    }
  }
}
