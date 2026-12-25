// Minimalist Muji-style house frame + 6-year depreciation curve icon for jp-taikyo-check.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.055;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      // House outline (roof + walls + floor) + descending depreciation line inside
      const dRoofL = distToSegment(u, v, 0.20, 0.45, 0.50, 0.21);
      const dRoofR = distToSegment(u, v, 0.50, 0.21, 0.80, 0.45);
      const dWallL = distToSegment(u, v, 0.26, 0.41, 0.26, 0.78);
      const dWallR = distToSegment(u, v, 0.74, 0.41, 0.74, 0.78);
      const dFloor = distToSegment(u, v, 0.24, 0.78, 0.76, 0.78);
      // Depreciation slope inside the house
      const dSlope = distToSegment(u, v, 0.35, 0.48, 0.65, 0.69);
      const dDot = Math.hypot(u - 0.65, v - 0.69);
      const isInk = Math.min(dRoofL, dRoofR, dWallL, dWallR, dFloor) < 0.032 ||
        dSlope < 0.026 || dDot < 0.046;
      data.writeUIntBE(isInk ? 0xf5f3ec : 0x345747, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
