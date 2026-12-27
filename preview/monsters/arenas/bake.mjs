// Paints the arenas with pixelcore and saves their pictures here. Run: node preview/monsters/arenas/bake.mjs [names]
// `aswang` is the barrio. The others are in places.mjs. Without a name it paints all of them.
// It uses tools/pixelcore (MIT, github.com/xikhar/pixelcore, reviewed at commit d136d716). The preview itself needs only the finished pictures.
import { execFile } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { PASSES } from './aswang.layout.mjs';
import { PLACES } from './places.mjs';

const kit = new URL('../../../tools/pixelcore', import.meta.url).pathname, here = new URL('.', import.meta.url).pathname, work = mkdtempSync(join(tmpdir(), 'arena-'));
symlinkSync(join(kit, 'assets/engine'), join(work, 'engine')); writeFileSync(join(work, 'package.json'), '{"type":"module"}');
for (const file of ['aswang.js', 'aswang.layout.mjs', 'paint.js', 'places.mjs', 'terrain.mjs']) copyFileSync(join(here, file), join(work, file));
const names = process.argv.length > 2 ? process.argv.slice(2) : ['aswang', ...Object.keys(PLACES)];
const jobs = names.flatMap((name) => (name === 'aswang' ? ['ground', ...Array(PASSES).keys()].map((pass) => ['aswang.js', ['--params', `pass=${pass}`], `aswang-${pass}.png`]) : ['ground', 'things'].map((what) => ['paint.js', ['--params', `place=${name}&what=${what}`], `${name}-${what}.png`])));
const count = jobs.length, failed = [];
// Four at a time, so the computer stays usable.
await Promise.all([1, 2, 3, 4].map(async () => { for (let job = jobs.shift(); job; job = jobs.shift()) { const [file, params, out] = job; await promisify(execFile)('node', [join(kit, 'scripts/preview.mjs'), file, ...params, '--out', join(here, out), '--timeout', '60'], { cwd: work }).catch((e) => failed.push(`${out}: ${(e.stderr || e.message).slice(0, 600)}`)); } }));
rmSync(work, { recursive: true });
console.log('painted', count - failed.length, 'of', count, 'pictures'); if (failed.length) { console.error(failed.join('\n')); process.exitCode = 1; }
