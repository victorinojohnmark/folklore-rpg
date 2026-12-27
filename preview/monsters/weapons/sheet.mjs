// Reads one picture out of weapons.png, without the pink.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { KIND } from './places.mjs';
import { MAPS } from './weapons.mjs';
let all = null;
function open() {
  const f = readFileSync(new URL('./weapons.png', import.meta.url)), w = f.readUInt32BE(16), h = f.readUInt32BE(20), n = { 2: 3, 6: 4 }[f[25]], parts = []; if (f[24] !== 8 || !n || f[28]) throw new Error('weapons.png must be a plain 8-bit color PNG');
  for (let at = 8; at < f.length; at += f.readUInt32BE(at) + 12) if (f.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(f.subarray(at + 8, at + 8 + f.readUInt32BE(at)));
  const data = inflateSync(Buffer.concat(parts)), line = w * n, out = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) { const kind = data[y * (line + 1)]; for (let x = 0; x < line; x++) { const a = x >= n ? out[y * line + x - n] : 0, b = y ? out[(y - 1) * line + x] : 0, c = x >= n && y ? out[(y - 1) * line + x - n] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); out[y * line + x] = data[y * (line + 1) + 1 + x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][kind]; } }
  return { w, n, out };
}
/** The weapon as { w, h, mid, px }, with a dark line around it like the hero has. */
export function weapon(index) {
  all ??= open(); const [hw, up, down] = KIND.arms.box, w = hw * 2, h = up + down, [x0, y0] = MAPS.weapons.slots[`arms|${index}`], px = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = ((y0 + y) * all.w + x0 + x) * all.n, [r, g, b] = all.out.subarray(k, k + 3); if (!(r > 236 && g < 24 && b > 236)) px.set([r, g, b, 1], (y * w + x) * 4); }
  const from = px.slice(); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const k = (y * w + x) * 4; if (from[k + 3]) continue; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (u * u + v * v < 5 && from[k + (v * w + u) * 4 + 3]) px.set([24, 14, 30, 1], k); }
  return { w, h, mid: [hw, up], px };
}
