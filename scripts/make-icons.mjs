// Draws the app icon (a dial with one orange hand) and writes it as PNGs.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

const segment = (px, py, ax, ay, bx, by) => {
  const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay));
};

/** Colour at a point in a 1024-unit square; null is transparent. */
function sample(x, y) {
  // Rounded square inside the margin macOS icons use.
  const qx = Math.max(Math.abs(x - 512) - 227, 0);
  const qy = Math.max(Math.abs(y - 512) - 227, 0);
  if (Math.hypot(qx, qy) > 185) return null;
  if (segment(x, y, 512, 512, 690, 384) < 24 || Math.hypot(x - 512, y - 512) < 46) return [255, 90, 31];
  if (segment(x, y, 512, 512, 512, 274) < 24) return [244, 242, 237];
  const r = Math.hypot(x - 512, y - 512);
  if (r < 310) return [28, 28, 32];
  if (r < 330) return [62, 62, 70];
  return [13, 13, 15];
}

/** Menu bar icon: black shapes on nothing; macOS colours it to match the bar. */
function glyph(x, y) {
  const r = Math.hypot(x - 512, y - 512);
  const on = (r > 330 && r < 450) || segment(x, y, 512, 512, 512, 300) < 55 || segment(x, y, 512, 512, 660, 600) < 55;
  return on ? [0, 0, 0] : null;
}

function png(size, paint = sample) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      let hits = 0;
      for (let i = 0; i < 9; i++) {
        const c = paint(((x + ((i % 3) + 0.5) / 3) * 1024) / size, ((y + (Math.floor(i / 3) + 0.5) / 3) * 1024) / size);
        if (c) {
          hits++;
          c.forEach((v, k) => (sum[k] += v));
        }
      }
      const at = y * (size * 4 + 1) + 1 + x * 4;
      if (hits) sum.forEach((v, k) => (raw[at + k] = Math.round(v / hits)));
      raw[at + 3] = Math.round((hits / 9) * 255);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const [name, size] of [['icon-1024', 1024], ['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180]]) {
  writeFileSync(`public/${name}.png`, png(size));
}
writeFileSync('public/trayTemplate.png', png(18, glyph));
writeFileSync('public/trayTemplate@2x.png', png(36, glyph));
