// Reads painted pictures, cuts them into pieces, and packs the pieces close together into sheets that every phone can load.
import { readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

/** Phones can always use pictures up to this size. */
export const MAX = 2048;

/** Opens a PNG as { w, h, px } with four bytes per pixel. `pink` takes out the pink that means "nothing here". */
export function open(path, { pink = false } = {}) {
  const f = readFileSync(path), w = f.readUInt32BE(16), h = f.readUInt32BE(20), n = { 2: 3, 6: 4 }[f[25]], parts = [];
  if (f[24] !== 8 || !n || f[28]) throw new Error(`${path}: only plain 8-bit color pictures`);
  for (let at = 8; at < f.length; at += f.readUInt32BE(at) + 12) if (f.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(f.subarray(at + 8, at + 8 + f.readUInt32BE(at)));
  const data = inflateSync(Buffer.concat(parts)), line = w * n, raw = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) {
    const kind = data[y * (line + 1)];
    for (let x = 0; x < line; x++) {
      const a = x >= n ? raw[y * line + x - n] : 0, b = y ? raw[(y - 1) * line + x] : 0, c = x >= n && y ? raw[(y - 1) * line + x - n] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      raw[y * line + x] = data[y * (line + 1) + 1 + x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][kind];
    }
  }
  const px = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const [r, g, b] = [raw[i * n], raw[i * n + 1], raw[i * n + 2]], a = n === 4 ? raw[i * n + 3] : 255;
    if (a && !(pink && r > 235 && b > 235 && g < 40)) px.set([r, g, b, a], i * 4);
  }
  return { w, h, px };
}

/** Saves a PNG. Pictures with at most 256 colors get a color list, which is much smaller. */
export function save(path, { w, h, px }) {
  const colors = new Map();
  for (let i = 0; i < px.length && colors.size <= 256; i += 4) { const key = px.readUInt32BE(i); if (!colors.has(key)) colors.set(key, colors.size); }
  const few = colors.size <= 256, n = few ? 1 : 4, line = w * n;
  // Try every way to describe a row from its neighbors and keep the one that looks simplest.
  const raw = Buffer.alloc((line + 1) * h), src = few ? Buffer.alloc(w * h) : px;
  if (few) for (let i = 0; i < w * h; i++) src[i] = colors.get(px.readUInt32BE(i * 4));
  for (let y = 0; y < h; y++) {
    let best = null, least = Infinity;
    for (const kind of few ? [0] : [0, 1, 2, 3, 4]) {
      const row = Buffer.alloc(line); let sum = 0;
      for (let x = 0; x < line; x++) {
        const at = y * line + x, a = x >= n ? src[at - n] : 0, b = y ? src[at - line] : 0, c = x >= n && y ? src[at - line - n] : 0;
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        const v = (src[at] - [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][kind]) & 255; row[x] = v; sum += v < 128 ? v : 256 - v;
      }
      if (sum < least) { least = sum; best = [kind, row]; }
    }
    raw[y * (line + 1)] = best[0]; best[1].copy(raw, y * (line + 1) + 1);
  }
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, few ? 3 : 6, 0, 0, 0], 8);
  const lists = few ? [chunk('PLTE', Buffer.from([...colors.keys()].flatMap((k) => [k >>> 24, (k >>> 16) & 255, (k >>> 8) & 255]))), chunk('tRNS', Buffer.from([...colors.keys()].map((k) => k & 255)))] : [];
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), ...lists, chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

/** The part of a picture, as a picture. Outside of the source is empty. */
export function cut({ w, h, px }, x, y, cw, ch) {
  x = Math.round(x); y = Math.round(y); // half a dot would mix up the colors
  const out = Buffer.alloc(cw * ch * 4);
  for (let j = Math.max(0, -y); j < ch && y + j < h; j++) {
    const from = Math.max(0, -x), to = Math.min(cw, w - x);
    if (to > from) px.copy(out, (j * cw + from) * 4, ((y + j) * w + x + from) * 4, ((y + j) * w + x + to) * 4);
  }
  return { w: cw, h: ch, px: out };
}

/** The smallest box around everything painted, over all pictures together. */
function boxOf(pictures) {
  const { w, h } = pictures[0]; let [l, t, r, b] = [w, h, -1, -1];
  for (const { px } of pictures) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3]) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  return r < 0 ? [0, 0, 1, 1] : [l, t, r - l + 1, b - t + 1];
}

/**
 * `pieces` is [name, [picture, ...]]. Every piece has the same number of pictures, such as day and night: each goes into a sheet of its own, at the same place.
 * Writes `${path}${suffix}.png` for each, and one `${path}.json` in the form that Phaser reads.
 */
export function pack(path, pieces, suffixes = ['']) {
  const seen = new Map(), blocks = [], frames = {};
  for (const [name, pictures] of pieces) {
    const [x, y, w, h] = boxOf(pictures), cuts = pictures.map((p) => cut(p, x, y, w, h)), key = `${w},${h},` + cuts.map((c) => c.px.toString('latin1')).join('|');
    let block = seen.get(key);
    if (!block) { block = { w, h, cuts }; seen.set(key, block); blocks.push(block); }
    frames[name] = { block, x, y, full: pictures[0] };
  }
  blocks.sort((a, b) => b.h - a.h || b.w - a.w);
  const area = blocks.reduce((n, b) => n + (b.w + 2) * (b.h + 2), 0), W = Math.min(MAX, Math.max(...blocks.map((b) => b.w + 2), Math.ceil(Math.sqrt(area) * 1.08)));
  let [x, y, row] = [0, 0, 0];
  for (const b of blocks) { if (x + b.w + 2 > W) { x = 0; y += row; row = 0; } b.x = x + 1; b.y = y + 1; x += b.w + 2; row = Math.max(row, b.h + 2); }
  const H = y + row; if (H > MAX) throw new Error(`${path}: ${W} x ${H} is too big`);
  suffixes.forEach((suffix, i) => {
    const px = Buffer.alloc(W * H * 4);
    for (const b of blocks) for (let j = 0; j < b.h; j++) b.cuts[i].px.copy(px, ((b.y + j) * W + b.x) * 4, j * b.w * 4, (j + 1) * b.w * 4);
    save(`${path}${suffix}.png`, { w: W, h: H, px });
  });
  writeFileSync(`${path}.json`, JSON.stringify({ frames: Object.fromEntries(Object.entries(frames).map(([name, { block: b, x, y, full }]) => [name, { frame: { x: b.x, y: b.y, w: b.w, h: b.h }, rotated: false, trimmed: true, spriteSourceSize: { x, y, w: b.w, h: b.h }, sourceSize: { w: full.w, h: full.h } }])), meta: { size: { w: W, h: H }, scale: 1 } }));
  return [W, H, blocks.length];
}
