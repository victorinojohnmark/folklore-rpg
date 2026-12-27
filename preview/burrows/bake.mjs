// Paints the burrows' rooms and pieces with pixelcore. node preview/burrows/bake.mjs [room or pieces ...]
import { execFile } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { MAPS } from './burrows.mjs';
const here = new URL('.', import.meta.url).pathname, kit = join(here, '../../tools/pixelcore'), work = mkdtempSync(join(tmpdir(), 'burrows-')), copy = (from, as) => copyFileSync(join(here, from), join(work, as));
symlinkSync(join(kit, 'assets/engine'), join(work, 'engine')); writeFileSync(join(work, 'package.json'), '{"type":"module"}'); for (const file of ['paint.js', 'places.mjs', 'terrain.mjs']) copy(`../monsters/arenas/${file}`, file); for (const file of ['style.mjs', 'rooms.mjs']) copy(file, file); copy('../village/village-art.js', 'base-art.js'); copy('../cave/rooms.mjs', 'cave-rooms.mjs'); writeFileSync(join(work, 'cave.mjs'), readFileSync(join(here, '../cave/cave.mjs'), 'utf8').replace('./rooms.mjs', './cave-rooms.mjs')); copy('../cave/cave-art.js', 'cave-art.js'); copy('burrows.mjs', 'village.mjs'); copy('burrows-art.js', 'village-art.js');
const jobs = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(MAPS), total = jobs.length, failed = [];
await Promise.all(Array.from({ length: 6 }, async () => { for (let id; (id = jobs.shift()); ) await promisify(execFile)('node', [join(kit, 'scripts/preview.mjs'), 'paint.js', '--params', `village=${id}&what=${id === 'pieces' ? 'things' : 'ground'}`, '--out', join(here, 'art', `${id}.png`), '--timeout', '60'], { cwd: work }).catch((e) => failed.push(`${id}: ${(e.stderr || e.message).slice(0, 900)}`)); }));
rmSync(work, { recursive: true }); console.log('painted', total - failed.length, 'of', total); if (failed.length) { console.error(failed.join('\n')); process.exitCode = 1; }
