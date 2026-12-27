// Paints the chibi hero with pixelcore and saves hero.png here. Run: node preview/monsters/hero3/bake.mjs [file]
import { execFile } from 'node:child_process';
import { copyFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { inflateSync } from 'node:zlib';
import { canvas } from '../../../tools/canvas.mjs';
import { FRAMES, PER, pose, ROWS, SIZE, STRIPS } from './moves.mjs';
const here = new URL('.', import.meta.url).pathname, kit = join(here, '../../../tools/pixelcore'), work = mkdtempSync(join(tmpdir(), 'hero2-'));
cpSync(join(kit, 'assets/engine'), join(work, 'engine'), { recursive: true }); writeFileSync(join(work, 'package.json'), '{"type":"module"}'); copyFileSync(join(here, 'hero.js'), join(work, 'hero.js'));
writeFileSync(join(work, 'moves.mjs'), readFileSync(join(here, 'moves.mjs'), 'utf8').replace('../rig.mjs', new URL('../rig.mjs', import.meta.url).href));
// pixelcore gives a face, hands and folded cloth only to bodies over 80 px. Ours is about 50, so this temporary copy starts at 30. tools/pixelcore itself stays as it was reviewed.
const solid = join(work, 'engine/anim/biped-solid.js'), code = readFileSync(solid, 'utf8'); if (!code.includes('const SMALL = 80;')) throw new Error('pixelcore changed: look for SMALL in biped-solid.js'); writeFileSync(solid, code.replace('const SMALL = 80;', 'const SMALL = 30;'));
// A chibi has thick arms and legs. pixelcore has no number for that, so the same temporary copy gets wider ones.
const large = join(work, 'engine/anim/biped-large.js'); let limbs = 0;
writeFileSync(large, readFileSync(large, 'utf8').replace(/^const ((?:BARE|WORN)_\w+) = (\[\[.*\]\]);/gm, (_all, name, rows) => { limbs++; return `const ${name} = ${JSON.stringify(JSON.parse(rows).map(([t, a, b, ...rest]) => [t, a * 1.4, b * 1.4, ...rest]))};`; })); if (!limbs) throw new Error('pixelcore changed: look for the limbs in biped-large.js');
const jobs = [...Array(STRIPS).keys()];
await Promise.all([1, 2, 3].map(async () => { for (let i = jobs.shift(); i !== undefined; i = jobs.shift()) await promisify(execFile)('node', [join(kit, 'scripts/preview.mjs'), 'hero.js', '--params', `pass=${i}`, '--out', join(work, `${i}.png`), '--timeout', '60'], { cwd: work }); }));

/** Reads any 8-bit PNG without interlace. Returns [r, g, b] for a pixel. */
function read(path) {
  const f = readFileSync(path), w = f.readUInt32BE(16), h = f.readUInt32BE(20), type = f[25], parts = []; let pal;
  for (let at = 8; at < f.length; at += f.readUInt32BE(at) + 12) { const name = f.toString('latin1', at + 4, at + 8), data = f.subarray(at + 8, at + 8 + f.readUInt32BE(at)); if (name === 'IDAT') parts.push(data); if (name === 'PLTE') pal = data; }
  const n = { 2: 3, 3: 1, 6: 4 }[type], raw = inflateSync(Buffer.concat(parts)), row = w * n, px = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < row; x++) { const v = raw[y * (row + 1) + 1 + x], a = x >= n ? px[y * row + x - n] : 0, b = y ? px[(y - 1) * row + x] : 0, c = x >= n && y ? px[(y - 1) * row + x - n] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); px[y * row + x] = v + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][raw[y * (row + 1)]]; }
  return (x, y) => { const k = y * row + x * n; return type === 3 ? [...pal.subarray(px[k] * 3, px[k] * 3 + 3)] : [px[k], px[k + 1], px[k + 2]]; };
}

const sheet = canvas(SIZE * FRAMES.length, SIZE * ROWS.length), strips = [...Array(STRIPS).keys()].map((i) => read(join(work, `${i}.png`)));
let cut = 0;
FRAMES.forEach(({ clip, t }, i) => ROWS.forEach((view, row) => {
  const c = sheet.cell(i * SIZE, row * SIZE, SIZE, SIZE), get = strips[Math.floor(i / PER)], { turn } = pose(clip, t), at = (x, y) => { if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return null; const q = get((i % PER) * SIZE + x, row * SIZE + y); return q[0] > 170 && q[2] > 170 && q[1] < 90 ? null : q; };
  let from = (x, y) => [x, y];
  if (turn) { // the ball turns around its middle, and hops a little
    let x0 = SIZE, x1 = 0, y0 = SIZE, y1 = 0; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (at(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, cy = 98 - 16 - Math.sin(turn / 2) * 5;
    if (view === 'left' || view === 'right') { const a = view === 'right' ? turn : -turn, co = Math.cos(a), si = Math.sin(a); from = (x, y) => { const dx = x - 64, dy = y - cy; return [Math.round(mx + dx * co + dy * si), Math.round(my - dx * si + dy * co)]; }; }
    else { const up = Math.cos(turn) < 0 ? -1 : 1, thin = Math.max(0.72, Math.abs(Math.cos(turn))); from = (x, y) => [x, Math.round(my + ((y - cy) / thin) * up)]; }
  }
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const q = at(...from(x, y)); if (!q) continue; if (!x || !y || x === SIZE - 1 || y === SIZE - 1) cut++; c.dot(x, y, Buffer.from(q).toString('hex')); }
}));
sheet.save(process.argv[2] ?? join(here, 'hero.png')); rmSync(work, { recursive: true }); console.log('painted', FRAMES.length * ROWS.length, 'pictures; pixels on an edge:', cut);
