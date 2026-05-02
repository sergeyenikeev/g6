import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

export class Bitmap {
  constructor(width, height, color = [7, 19, 31, 255]) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) this.setPixel(x, y, color);
    }
  }

  setPixel(x, y, color) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const offset = (Math.floor(y) * this.width + Math.floor(x)) * 4;
    const alpha = color[3] / 255;
    const inv = 1 - alpha;
    this.data[offset] = Math.round(color[0] * alpha + this.data[offset] * inv);
    this.data[offset + 1] = Math.round(color[1] * alpha + this.data[offset + 1] * inv);
    this.data[offset + 2] = Math.round(color[2] * alpha + this.data[offset + 2] * inv);
    this.data[offset + 3] = 255;
  }

  circle(cx, cy, radius, color) {
    const minX = Math.floor(cx - radius);
    const maxX = Math.ceil(cx + radius);
    const minY = Math.floor(cy - radius);
    const maxY = Math.ceil(cy + radius);
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const distance = Math.hypot(x - cx, y - cy);
        if (distance <= radius) this.setPixel(x, y, color);
      }
    }
  }

  ring(cx, cy, radius, width, color) {
    const minX = Math.floor(cx - radius - width);
    const maxX = Math.ceil(cx + radius + width);
    const minY = Math.floor(cy - radius - width);
    const maxY = Math.ceil(cy + radius + width);
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const distance = Math.hypot(x - cx, y - cy);
        if (Math.abs(distance - radius) <= width / 2) this.setPixel(x, y, color);
      }
    }
  }

  line(x1, y1, x2, y2, width, color) {
    const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 1.4);
    for (let i = 0; i <= steps; i += 1) {
      const t = i / Math.max(1, steps);
      this.circle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, width / 2, color);
    }
  }

  textBlock(x, y, w, h, color) {
    this.line(x, y, x + w, y, h, color);
  }

  save(path) {
    mkdirSync(dirname(path), { recursive: true });
    const raw = Buffer.alloc((this.width * 4 + 1) * this.height);
    for (let y = 0; y < this.height; y += 1) {
      raw[y * (this.width * 4 + 1)] = 0;
      this.data.copy(raw, y * (this.width * 4 + 1) + 1, y * this.width * 4, (y + 1) * this.width * 4);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.width, 0);
    ihdr.writeUInt32BE(this.height, 4);
    ihdr[8] = 8;
    ihdr[9] = 6;
    const png = Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(raw)),
      chunk('IEND', Buffer.alloc(0)),
    ]);
    writeFileSync(path, png);
  }
}
