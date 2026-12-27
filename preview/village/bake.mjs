// Paints a map with pixelcore, by day and by night. node preview/village/bake.mjs [village|coast|swamp|mountain|ruins|sea|ulap|hidden-city|forest] [day] [night]
import { execFile } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
const here = new URL('.', import.meta.url).pathname, kit = join(here, '../../tools/pixelcore'), arenas = join(here, '../monsters/arenas'), work = mkdtempSync(join(tmpdir(), 'village-'));
symlinkSync(join(kit, 'assets/engine'), join(work, 'engine')); writeFileSync(join(work, 'package.json'), '{"type":"module"}');
const args = process.argv.slice(2), name = args.find((a) => ['coast', 'swamp', 'mountain', 'ruins', 'sea', 'ulap', 'hidden-city', 'forest'].includes(a)) ?? 'village', home = join(here, '..', name), floors = name === 'coast' ? ['ground', 'flood'] : name === 'ulap' ? ['ground', 'sky'] : ['ground'];
const copy = (from, file, as = file) => copyFileSync(join(from, file), join(work, as)); for (const file of ['paint.js', 'places.mjs', 'terrain.mjs']) copy(arenas, file); copy(here, 'style.mjs'); if (name !== 'forest') copy(home, 'map.mjs'); copy(home, `${name}.mjs`, 'village.mjs');
if (name === 'village') copy(here, 'village-art.js'); else { copy(here, 'village-art.js', 'base-art.js'); copy(home, `${name}-art.js`, 'village-art.js'); }
const { PASSES } = await import(join(work, 'village.mjs'));
const times = args.some((a) => a !== name) ? args.filter((a) => a !== name) : ['ruins', 'hidden-city'].includes(name) ? ['night'] : ['day', 'night'], failed = [];
// ground: the floor. flood: the floor at high tide. things: the animals' sheet. A number: one pass of the map, with everything in its real place. Six at a time.
const jobs = times.flatMap((time) => [...floors, 'things', ...Array(PASSES).keys()].map((what) => [time, what])), total = jobs.length;
await Promise.all(Array.from({ length: 6 }, async () => { for (let job; (job = jobs.shift()); ) { const [time, what] = job; await promisify(execFile)('node', [join(kit, 'scripts/preview.mjs'), 'paint.js', '--params', `village=${time}&what=${what}`, '--out', join(home, 'art', `${time}-${what}.png`), '--timeout', '60'], { cwd: work }).catch((e) => failed.push(`${time}-${what}: ${(e.stderr || e.message).slice(0, 700)}`)); } }));
rmSync(work, { recursive: true }); console.log('painted', total - failed.length, 'of', total); if (failed.length) { console.error(failed.join('\n')); process.exitCode = 1; }
