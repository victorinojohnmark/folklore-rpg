// A tiny pixel canvas that saves PNG files. No libraries needed.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

export function canvas(w, h) {
  const px = Buffer.alloc(w * h * 4);
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const set = (x, y, hex) => {
    if (inside(x, y)) px.writeUInt32BE(((parseInt(hex, 16) << 8) | 255) >>> 0, (y * w + x) * 4);
  };
  const filled = (x, y) => inside(x, y) && px[(y * w + x) * 4 + 3] > 0;
  return {
    /** Drawing tools limited to one cell of the sheet, so frames never overlap. */
    cell(cx, cy, cw, ch) {
      const dot = (x, y, c) => {
        if (x >= 0 && y >= 0 && x < cw && y < ch) set(cx + x, cy + y, c);
      };
      const rect = (x, y, rw, rh, c) => {
        for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) dot(i, j, c);
      };
      const oval = (x, y, rx, ry, c) => {
        for (let j = Math.floor(y - ry); j <= y + ry; j++)
          for (let i = Math.floor(x - rx); i <= x + rx; i++)
            if (((i - x) / rx) ** 2 + ((j - y) / ry) ** 2 <= 1) dot(i, j, c);
      };
      const line = (x0, y0, x1, y1, size, c) => {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let k = 0; k <= n; k++)
          rect(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), size, size, c);
      };
      const outline = (c) => {
        const edge = [];
        for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
          if (filled(cx + i, cy + j)) continue;
          const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) =>
            i + a >= 0 && i + a < cw && j + b >= 0 && j + b < ch && filled(cx + i + a, cy + j + b));
          if (near) edge.push([i, j]);
        }
        for (const [i, j] of edge) dot(i, j, c);
      };
      return { dot, rect, oval, line, outline };
    },
    save(path) {
      const raw = Buffer.alloc((w * 4 + 1) * h);
      for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
      const chunk = (type, data) => {
        const body = Buffer.concat([Buffer.from(type), data]);
        const len = Buffer.alloc(4), crc = Buffer.alloc(4);
        len.writeUInt32BE(data.length);
        crc.writeUInt32BE(crc32(body));
        return Buffer.concat([len, body, crc]);
      };
      const head = Buffer.alloc(13);
      head.writeUInt32BE(w, 0);
      head.writeUInt32BE(h, 4);
      head.set([8, 6, 0, 0, 0], 8);
      writeFileSync(path, Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
      ]));
    },
  };
}
