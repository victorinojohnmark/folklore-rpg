// Paints the old-school art with pixelcore and builds index.html. Run: node preview/oldschool/build.mjs
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { canvas } from '../../tools/canvas.mjs';
const here = new URL('.', import.meta.url).pathname, kit = join(here, '../../tools/pixelcore'), work = mkdtempSync(join(tmpdir(), 'old-'));
symlinkSync(join(kit, 'assets/engine'), join(work, 'engine')); writeFileSync(join(work, 'package.json'), '{"type":"module"}'); copyFileSync(join(here, 'art.js'), join(work, 'art.js'));
execFileSync('node', [join(kit, 'scripts/preview.mjs'), 'art.js', '--out', 'art.png', '--timeout', '60'], { cwd: work });
const f = readFileSync(join(work, 'art.png')), w = f.readUInt32BE(16), h = f.readUInt32BE(20), type = f[25], parts = []; let pal;
for (let at = 8; at < f.length; at += f.readUInt32BE(at) + 12) { const name = f.toString('latin1', at + 4, at + 8), data = f.subarray(at + 8, at + 8 + f.readUInt32BE(at)); if (name === 'IDAT') parts.push(data); if (name === 'PLTE') pal = data; }
const n = { 2: 3, 3: 1, 6: 4 }[type], raw = inflateSync(Buffer.concat(parts)), row = w * n, px = Buffer.alloc(row * h), sheet = canvas(w, h), c = sheet.cell(0, 0, w, h), colors = new Set();
for (let y = 0; y < h; y++) for (let x = 0; x < row; x++) { const v = raw[y * (row + 1) + 1 + x], a = x >= n ? px[y * row + x - n] : 0, b = y ? px[(y - 1) * row + x] : 0, d = x >= n && y ? px[(y - 1) * row + x - n] : 0, p = a + b - d, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - d); px[y * row + x] = v + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : d][raw[y * (row + 1)]]; }
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * row + x * n, q = type === 3 ? pal.subarray(px[k] * 3, px[k] * 3 + 3) : px.subarray(k, k + 3); if (q[0] > 200 && q[2] > 200 && q[1] < 60) continue; const hex = Buffer.from(q).toString('hex'); colors.add(hex); c.dot(x, y, hex); }
sheet.save(join(here, 'art.png')); rmSync(work, { recursive: true });
writeFileSync(join(here, 'index.html'), readFileSync(join(here, 'page.html'), 'utf8').replace('/*ART*/', `data:image/png;base64,${readFileSync(join(here, 'art.png')).toString('base64')}`)); console.log('built, colors:', colors.size);
