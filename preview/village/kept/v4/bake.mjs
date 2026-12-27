// Paints the village with pixelcore, by day and by night. node preview/village/bake.mjs [day] [night]
import { execFile } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
const here = new URL('.', import.meta.url).pathname, kit = join(here, '../../tools/pixelcore'), arenas = join(here, '../monsters/arenas'), work = mkdtempSync(join(tmpdir(), 'village-'));
symlinkSync(join(kit, 'assets/engine'), join(work, 'engine')); writeFileSync(join(work, 'package.json'), '{"type":"module"}');
for (const file of ['paint.js', 'places.mjs', 'terrain.mjs']) copyFileSync(join(arenas, file), join(work, file)); for (const file of ['village.mjs', 'village-art.js', 'map.mjs']) copyFileSync(join(here, file), join(work, file));
const { PASSES } = await import('./village.mjs');
const times = process.argv.length > 2 ? process.argv.slice(2) : ['day', 'night'], failed = [];
// ground: the floor. things: the animals' sheet. A number: one pass of the map, with everything in its real place. Six at a time.
const jobs = times.flatMap((time) => ['ground', 'things', ...Array(PASSES).keys()].map((what) => [time, what])), total = jobs.length;
await Promise.all(Array.from({ length: 6 }, async () => { for (let job; (job = jobs.shift()); ) { const [time, what] = job; await promisify(execFile)('node', [join(kit, 'scripts/preview.mjs'), 'paint.js', '--params', `village=${time}&what=${what}`, '--out', join(here, 'art', `${time}-${what}.png`), '--timeout', '60'], { cwd: work }).catch((e) => failed.push(`${time}-${what}: ${(e.stderr || e.message).slice(0, 700)}`)); } }));
rmSync(work, { recursive: true }); console.log('painted', total - failed.length, 'of', total); if (failed.length) { console.error(failed.join('\n')); process.exitCode = 1; }
