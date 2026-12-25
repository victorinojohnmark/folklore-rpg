// A tiny pixel canvas that saves PNG files. No libraries needed.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

/**
 * Everything is saved at game size: one art pixel is one game pixel.
 * Use `hd: true` for art drawn at twice the size. It is made small and gets few colors when saved, for the 16-bit look.
 */
export function canvas(w, h, { hd = false, px = Buffer.alloc(w * h * 4) } = {}) {
  const cells = [];
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const set = (x, y, hex) => {
    if (inside(x, y)) px.writeUInt32BE(((parseInt(hex, 16) << 8) | 255) >>> 0, (y * w + x) * 4);
  };
  const filled = (x, y) => inside(x, y) && px[(y * w + x) * 4 + 3] > 0;
  return {
    /** Drawing tools limited to one cell of the sheet, so frames never overlap. */
    cell(cx, cy, cw, ch) {
      cells.push([cx, cy, cw, ch]);
      const dot = (px, py, c) => {
        const x = Math.round(px), y = Math.round(py);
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
      /** A filled shape from a list of corners. */
      const poly = (points, c) => {
        for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
          let hit = false;
          for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            const [xi, yi] = points[i], [xj, yj] = points[j];
            if (yi > y + 0.5 !== yj > y + 0.5 && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) hit = !hit;
          }
          if (hit) dot(x, y, c);
        }
      };
      /** A round shape lit from the top left. Colors: dark, middle, light. */
      const ball = (x, y, rx, ry, [dark, middle, light]) => {
        oval(x, y, rx, ry, dark);
        oval(x - rx * 0.1, y - ry * 0.12, rx * 0.86, ry * 0.84, middle);
        oval(x - rx * 0.28, y - ry * 0.36, rx * 0.45, ry * 0.38, light);
      };
      /** An arm, leg or neck that can get thinner along its length. */
      const limb = (x0, y0, x1, y1, r0, r1, [dark, middle, light]) => {
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
        for (const [c, size, off] of [[dark, 1, 0], [middle, 0.75, -0.2], [light, 0.3, -0.5]]) {
          for (let k = 0; k <= n; k++) {
            const t = k / n, r = r0 + (r1 - r0) * t;
            oval(x0 + (x1 - x0) * t + r * off, y0 + (y1 - y0) * t + r * off * 0.4, r * size, r * size, c);
          }
        }
      };
      const get = (x, y) => (x >= 0 && y >= 0 && x < cw && y < ch && filled(cx + x, cy + y)
        ? px.readUInt32BE(((cy + y) * w + cx + x) * 4) >>> 8 : null);
      const tone = (rgb, k) => [16, 8, 0]
        .map((s) => Math.max(0, Math.min(255, Math.round(((rgb >> s) & 255) * k))).toString(16).padStart(2, '0')).join('');
      /** Lights the top-left edges and darkens the bottom-right ones. */
      const shade = (light = 1.18, dark = 0.76) => {
        const edits = [];
        for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
          const rgb = get(i, j);
          if (rgb === null) continue;
          if (get(i, j + 1) === null || get(i + 1, j) === null) edits.push([i, j, tone(rgb, dark)]);
          else if (get(i, j - 1) === null || get(i - 1, j) === null) edits.push([i, j, tone(rgb, light)]);
        }
        for (const [i, j, c] of edits) dot(i, j, c);
      };
      /** A round clump of leaves. Colors go from dark to light. */
      const leaves = (x, y, rx, ry, colors, rand, size = 3) => {
        oval(x, y, rx, ry, colors[0]);
        const count = Math.round((rx * ry) / (size * 1.1));
        const spots = Array.from({ length: count }, () => {
          const a = rand() * Math.PI * 2, d = Math.sqrt(rand());
          return [x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d];
        }).sort((a, b) => b[1] - a[1]);
        for (const [sx, sy] of spots) {
          const lit = 0.5 - (sy - y) / ry / 2 - (sx - x) / rx / 5 + (rand() - 0.5) * 0.35;
          const level = Math.max(1, Math.min(colors.length - 1, Math.floor(lit * colors.length)));
          oval(sx, sy + 1, size, size * 0.7, colors[level - 1]);
          oval(sx, sy, size * 0.8, size * 0.55, colors[level]);
        }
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
      const clear = () => { for (let y = 0; y < ch; y++) px.fill(0, ((cy + y) * w + cx) * 4, ((cy + y) * w + cx + cw) * 4); };
      return { clear, dot, rect, oval, line, outline, shade, leaves, poly, ball, limb };
    },
    px, w, h,
    /** Returns a full-size copy. */
    doubled() {
      const big = Buffer.alloc(w * h * 16);
      const seen = new Set();
      for (const [cx, cy, cw, ch] of cells) {
        if (seen.has(`${cx},${cy}`)) continue;
        seen.add(`${cx},${cy}`);
        const at = (x, y) => px.readUInt32BE(((cy + Math.max(0, Math.min(ch - 1, y))) * w + cx + Math.max(0, Math.min(cw - 1, x))) * 4);
        for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
          const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1);
          const out = [
            c === a && c !== d && a !== b ? a : p, a === b && a !== c && b !== d ? b : p,
            d === c && d !== b && c !== a ? c : p, b === d && b !== a && d !== c ? d : p,
          ];
          out.forEach((v, i) => big.writeUInt32BE(v, (((cy + y) * 2 + (i >> 1)) * w * 2 + (cx + x) * 2 + (i & 1)) * 4));
        }
      }
      return canvas(w * 2, h * 2, { hd: true, px: big });
    },
    /** Halves the size and limits the colors of each frame. */
    retro(colors) {
      const W = Math.ceil(w / 2), H = Math.ceil(h / 2), small = Buffer.alloc(W * H * 4);
      const at = (x, y) => (inside(x, y) && px[(y * w + x) * 4 + 3] ? [...px.subarray((y * w + x) * 4, (y * w + x) * 4 + 3)] : null);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const four = [at(x * 2, y * 2), at(x * 2 + 1, y * 2), at(x * 2, y * 2 + 1), at(x * 2 + 1, y * 2 + 1)].filter(Boolean);
        if (four.length < 2) continue;
        // Take the real color nearest to the average, not the average itself, so nothing gets blurry.
        const mean = [0, 1, 2].map((c) => four.reduce((sum, p) => sum + p[c], 0) / four.length);
        const best = four.reduce((a, b) => (gap(b, mean) < gap(a, mean) ? b : a));
        small.set([...best, 255], (y * W + x) * 4);
      }
      limitColors(small, colors);
      return canvas(W, H, { px: small });
    },
    /** `colors` limits a picture that is already at game size. */
    save(path, colors) {
      if (hd) return this.retro(colors ?? 28).save(path);
      if (colors) limitColors(px, colors);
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

export const gap = (a, b) => (a[0] - b[0]) ** 2 * 0.3 + (a[1] - b[1]) ** 2 * 0.59 + (a[2] - b[2]) ** 2 * 0.11;

/** Repaints a picture with only a few colors, chosen from the picture itself. */
function limitColors(px, count) {
  const seen = new Map();
  for (let i = 0; i < px.length; i += 4) if (px[i + 3]) { const key = px.readUInt32BE(i); seen.set(key, (seen.get(key) ?? 0) + 1); }
  const all = [...seen].map(([key, n]) => ({ key, n, c: [key >>> 24, (key >>> 16) & 255, (key >>> 8) & 255] }));
  if (all.length <= count) return;
  // Start with the most used color, then add colors that are far from the ones already chosen.
  const picked = [all.reduce((a, b) => (b.n > a.n ? b : a)).c];
  const far = all.map((p) => gap(p.c, picked[0]));
  while (picked.length < count) {
    const i = all.reduce((best, p, k) => (far[k] * Math.sqrt(p.n) > far[best] * Math.sqrt(all[best].n) ? k : best), 0);
    picked.push(all[i].c);
    all.forEach((p, k) => (far[k] = Math.min(far[k], gap(p.c, all[i].c))));
  }
  const nearest = (c) => picked.reduce((best, p, k) => (gap(c, p) < gap(c, picked[best]) ? k : best), 0);
  for (let round = 0; round < 4; round++) {
    const sums = picked.map(() => [0, 0, 0, 0]);
    for (const { c, n } of all) { const s = sums[nearest(c)]; c.forEach((v, k) => (s[k] += v * n)); s[3] += n; }
    sums.forEach((s, k) => { if (s[3]) picked[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  // 16-bit consoles had 32 steps for red, green and blue.
  const final = picked.map((c) => c.map((v) => Math.min(255, Math.round(v / 8.226) * 8.226)));
  const lookup = new Map(all.map(({ key, c }) => [key, final[nearest(c)]]));
  for (let i = 0; i < px.length; i += 4) if (px[i + 3]) px.set(lookup.get(px.readUInt32BE(i)).map(Math.round), i);
}

/** Random numbers that are the same every run, so the art does not change by itself. */
export function seeded(seed) {
  let n = seed;
  return () => {
    n = (n * 1664525 + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
