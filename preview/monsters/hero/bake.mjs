// Paints the hero with pixelcore and saves hero.png or pinoy.png here. Run: node preview/monsters/hero/bake.mjs [hero|pinoy] [file]
import { execFile } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { inflateSync } from 'node:zlib';
import { canvas } from '../../../tools/canvas.mjs';
const painter = process.argv[2] ?? 'hero', out = process.argv[3], build = 'grown'; // `hero` (scarf and vest) or `pinoy`
const here = new URL('.', import.meta.url).pathname, kit = join(here, '../../../tools/pixelcore'), work = mkdtempSync(join(tmpdir(), 'hero-'));
symlinkSync(join(kit, 'assets/engine'), join(work, 'engine')); writeFileSync(join(work, 'package.json'), '{"type":"module"}');
copyFileSync(join(here, `${painter}.js`), join(work, 'hero.js'));
writeFileSync(join(work, 'moves.mjs'), readFileSync(join(here, 'moves.mjs'), 'utf8').replace('../hero.mjs', new URL('../hero.mjs', import.meta.url).href));
const { FRAMES, PER, SIZE, STRIPS } = await import(new URL(`file://${work}/moves.mjs`)), jobs = [...Array(STRIPS).keys()];
await Promise.all([1, 2, 3].map(async () => { for (let i = jobs.shift(); i !== undefined; i = jobs.shift()) await promisify(execFile)('node', [join(kit, 'scripts/preview.mjs'), 'hero.js', '--params', `pass=${i}&build=${build}`, '--out', join(work, `${i}.png`), '--timeout', '60'], { cwd: work }); }));

/** Reads any 8-bit PNG without interlace. Returns [r, g, b] for a pixel. */
function read(path) {
  const f = readFileSync(path), w = f.readUInt32BE(16), h = f.readUInt32BE(20), type = f[25], parts = []; let pal;
  for (let at = 8; at < f.length; at += f.readUInt32BE(at) + 12) { const name = f.toString('latin1', at + 4, at + 8), data = f.subarray(at + 8, at + 8 + f.readUInt32BE(at)); if (name === 'IDAT') parts.push(data); if (name === 'PLTE') pal = data; }
  const n = { 2: 3, 3: 1, 6: 4 }[type], raw = inflateSync(Buffer.concat(parts)), row = w * n, px = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < row; x++) { const v = raw[y * (row + 1) + 1 + x], a = x >= n ? px[y * row + x - n] : 0, b = y ? px[(y - 1) * row + x] : 0, c = x >= n && y ? px[(y - 1) * row + x - n] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); px[y * row + x] = v + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][raw[y * (row + 1)]]; }
  return (x, y) => { const k = y * row + x * n; return type === 3 ? [...pal.subarray(px[k] * 3, px[k] * 3 + 3)] : [px[k], px[k + 1], px[k + 2]]; };
}
const sheet = canvas(SIZE * FRAMES.length, SIZE * 4), strips = [...Array(STRIPS).keys()].map((i) => read(join(work, `${i}.png`)));
FRAMES.forEach((_, i) => { for (let row = 0; row < 4; row++) { const c = sheet.cell(i * SIZE, row * SIZE, SIZE, SIZE), get = strips[Math.floor(i / PER)]; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const [r, g, b] = get((i % PER) * SIZE + x, row * SIZE + y); if (!(r > 170 && b > 170 && g < 90)) c.dot(x, y, Buffer.from([r, g, b]).toString('hex')); } c.outline('100819'); } });
sheet.save(out ?? join(here, `${painter}.png`)); rmSync(work, { recursive: true }); console.log('painted', FRAMES.length * 4, 'pictures of the hero');
