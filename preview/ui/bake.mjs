// Paints the pieces of the screens with pixelcore. node preview/ui/bake.mjs
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const here = new URL('.', import.meta.url).pathname, kit = join(here, '../../tools/pixelcore'), work = mkdtempSync(join(tmpdir(), 'ui-')), copy = (from, as) => copyFileSync(join(here, from), join(work, as));
symlinkSync(join(kit, 'assets/engine'), join(work, 'engine')); writeFileSync(join(work, 'package.json'), '{"type":"module"}'); for (const file of ['paint.js', 'places.mjs', 'terrain.mjs']) copy(`../monsters/arenas/${file}`, file); copy('ui.mjs', 'village.mjs'); copy('ui-art.js', 'village-art.js');
try { execFileSync('node', [join(kit, 'scripts/preview.mjs'), 'paint.js', '--params', 'village=pieces&what=things', '--out', join(here, 'art/pieces.png'), '--timeout', '60'], { cwd: work, stdio: 'pipe' }); console.log('painted'); } catch (e) { console.error(String(e.stderr || e.message).slice(0, 1500)); process.exitCode = 1; } finally { rmSync(work, { recursive: true }); }
