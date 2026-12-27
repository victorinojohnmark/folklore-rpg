// Paints the weapons and their trails with pixelcore. node preview/monsters/weapons/bake.mjs
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const here = new URL('.', import.meta.url).pathname, kit = join(here, '../../../tools/pixelcore'), work = mkdtempSync(join(tmpdir(), 'arms-')), copy = (from, as) => copyFileSync(join(here, from), join(work, as));
symlinkSync(join(kit, 'assets/engine'), join(work, 'engine')); writeFileSync(join(work, 'package.json'), '{"type":"module"}'); for (const file of ['paint.js', 'places.mjs', 'terrain.mjs']) copy(`../arenas/${file}`, file); copy('weapons.mjs', 'village.mjs'); copy('weapons-art.js', 'village-art.js');
try { execFileSync('node', [join(kit, 'scripts/preview.mjs'), 'paint.js', '--params', 'village=weapons&what=things', '--out', join(here, 'weapons.png'), '--timeout', '60'], { cwd: work, stdio: 'pipe' }); console.log('painted'); } catch (e) { console.error(String(e.stderr || e.message).slice(0, 1500)); process.exitCode = 1; } finally { rmSync(work, { recursive: true }); }
