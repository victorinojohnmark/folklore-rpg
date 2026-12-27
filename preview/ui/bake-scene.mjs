// Makes the place behind the screens (the painted village plaza) and the faces for the talk boxes. node preview/ui/bake-scene.mjs
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { canvas } from '../../tools/canvas.mjs';
import { MAPS, WORLD } from '../village/village.mjs';
import { KIND } from '../village/places.mjs';
import { PEOPLE, draw as person } from '../village/folk/people.mjs';
import { pose } from '../monsters/hero6/moves.mjs';
import { draw as hero } from '../monsters/hero6/puppet.mjs';
const here = (p) => new URL(p, import.meta.url).pathname;
function decode(path) {
  const f = readFileSync(path), w = f.readUInt32BE(16), h = f.readUInt32BE(20), n = { 2: 3, 6: 4 }[f[25]], parts = []; if (f[24] !== 8 || !n || f[28]) throw new Error(`${path} must be a plain 8-bit color PNG`);
  for (let at = 8; at < f.length; at += f.readUInt32BE(at) + 12) if (f.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(f.subarray(at + 8, at + 8 + f.readUInt32BE(at)));
  const raw = inflateSync(Buffer.concat(parts)), line = w * n, out = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) { const kind = raw[y * (line + 1)]; for (let x = 0; x < line; x++) { const a = x >= n ? out[y * line + x - n] : 0, b = y ? out[(y - 1) * line + x] : 0, c = x >= n && y ? out[(y - 1) * line + x - n] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); out[y * line + x] = raw[y * (line + 1) + 1 + x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][kind]; } }
  return { w, h, at: (x, y) => { const k = (y * w + x) * n; return [out[k], out[k + 1], out[k + 2]]; } };
}
export const VIEW = [128, 196, 480, 272]; // the plaza
const [X, Y, W, H] = VIEW;
for (const when of ['day', 'night']) {
  const out = canvas(W, H), ground = decode(here(`../village/art/${when}-ground.png`)), put = (x, y, c) => { const u = x - X, v = y - Y; if (u >= 0 && v >= 0 && u < W && v < H) out.px.set([...c, 255], (v * W + u) * 4); };
  for (let y = Y; y < Y + H; y++) for (let x = X; x < X + W; x++) put(x, y, ground.at(x, y));
  const passes = {}, things = MAPS.day.things.slice().sort((a, b) => a.y - b.y), dim = (x, y) => { const k = ((y - Y) * W + x - X) * 4; if (x >= X && y >= Y && x < X + W && y < Y + H) for (let i = 0; i < 3; i++) out.px[k + i] *= 0.68; };
  for (const t of things) { const r = KIND[t.kind].shade; for (let y = -r * 0.32; y < r * 0.32; y++) for (let x = -r; x < r; x++) if ((x / r) ** 2 + (y / (r * 0.32)) ** 2 < 1) dim(Math.round(t.x + r * 0.16 + x), Math.round(t.y + y)); }
  for (const t of things) { const [w, up, down] = KIND[t.kind].box, pic = (passes[t.pass] ??= decode(here(`../village/art/${when}-${t.pass}.png`))); for (let y = Math.max(0, t.y - up); y < Math.min(WORLD.h, t.y + down); y++) for (let x = Math.max(0, t.x - w); x < Math.min(WORLD.w, t.x + w); x++) { const c = pic.at(Math.round(x), Math.round(y)); if (!(c[0] > 236 && c[1] < 24 && c[2] > 236)) put(Math.round(x), Math.round(y), c); } }
  out.save(here(`art/back-${when}.png`));
}
/** Faces: 116 x 116 dots, eyes open and eyes closed. The first one is the hero. */
export const FACE = 116; const names = ['hero', ...Object.keys(PEOPLE)], sheet = canvas(FACE * 2, FACE * names.length);
names.forEach((id, row) => [0, 0.85].forEach((t, col) => {
  const px = id === 'hero' ? hero({ ...pose('front', 'ready', 0), shut: col }, 'front') : person(id, 'idle', t, 'front'), WORK = 320; let top = 0; for (let k = 3; k < px.length; k += 4) if (px[k] > 0.5) { top = Math.floor((k >> 2) / WORK); break; }
  const s = id === 'hero' ? 1 : PEOPLE[id].size ?? 1, zoom = 1.18 / Math.min(1.05, Math.max(0.8, s)), y0 = Math.min(218 - 176 * s + (id === 'hero' ? 6 : 0), Math.max(top - 3, 218 - 176 * s - 5)), x0 = 160 - FACE / zoom / 2 + 1;
  for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) { let r = 0, g = 0, b = 0, a = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const U = Math.floor(x0 + (x + (i + 0.5) / 3) / zoom), V = Math.floor(y0 + (y + (j + 0.5) / 3) / zoom), k = (V * WORK + U) * 4; if (V < 0 || V >= WORK) continue; const q = px[k + 3]; r += px[k] * q; g += px[k + 1] * q; b += px[k + 2] * q; a += q; } if (a < 4.5) continue; const even = (v) => Math.max(0, Math.min(255, Math.round((v / a) / 6) * 6)); sheet.px.set([even(r), even(g), even(b), 255], ((row * FACE + y) * FACE * 2 + col * FACE + x) * 4); }
}));
sheet.save(here('art/faces.png')); console.log('faces:', names.join(' '));
