// Builds index.html, one file with everything inside. Run: node preview/monsters/build.mjs
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { rolldown } from 'rolldown';
import { PASSES } from './arenas/aswang.layout.mjs';
import { PLACES } from './arenas/places.mjs';
import { CLIPS as HERO_CLIPS } from './hero3/moves.mjs';
import { COLUMNS, facts, MONSTERS } from './monsters.mjs';

const here = (p) => new URL(p, import.meta.url).pathname, data = (file) => `data:image/png;base64,${readFileSync(file).toString('base64')}`;
const folder = mkdtempSync(join(tmpdir(), 'monsters-')), names = Object.keys(MONSTERS), assets = here('../../public/assets/');
const queue = ['bakunawa', 'siyokoy', ...names.filter((name) => name !== 'bakunawa' && name !== 'siyokoy')];
// Four at a time, so the computer stays usable.
await Promise.all([1, 2, 3, 4].map(async () => { for (let name = queue.shift(); name; name = queue.shift()) await promisify(execFile)('node', [here('draw.mjs'), name, folder]); }));
const art = { ground: data(`${assets}tiles/ground.png`), hero: data(`${assets}sprites/hero-sword.png`), slash: data(`${assets}sprites/slash.png`), spark: data(`${assets}sprites/spark.png`), ember: data(`${assets}sprites/ember.png`), drop: data(`${assets}sprites/drop.png`), moon: data(`${assets}sprites/props/moon-stone.png`), 'new-hero': data(here('hero6/hero.png')), 'back-hero': data(here('hero4/hero.png')), 'hat-hero': data(here('hero4/hat-on-head.png')), 'chibi-hero': data(here('hero3/hero.png')), 'tall-hero': data(here('hero2/hero.png')), 'pinoy-hero': data(here('hero/pinoy.png')), 'scarf-hero': data(here('hero/hero.png')) };
for (const n of [1, 2, 3]) art[`tree${n}`] = data(`${assets}sprites/props/tree${n}.png`);
for (const prop of ['mangrove1', 'mangrove2', 'crystal', 'mushrooms', 'pillar', 'coral-red', 'coral-gold', 'coral-violet']) art[prop] = data(`${assets}sprites/props/${prop}.png`);
for (const name of names) { art[`old-${name}`] = data(`${assets}sprites/${name}.png`); art[`new-${name}`] = data(join(folder, `${name}.png`)); }
for (const pass of ['ground', ...Array(PASSES).keys()]) art[`arena-${pass}`] = data(here(`arenas/aswang-${pass}.png`)); // painted by arenas/bake.mjs
for (const name of Object.keys(PLACES)) for (const what of ['ground', 'things']) art[`${name}-${what}`] = data(here(`arenas/${name}-${what}.png`));
rmSync(folder, { recursive: true });
// The page needs only the numbers from monsters.mjs, not the drawing code, which uses Node.
const bundle = await rolldown({ input: here('page.ts'), plugins: [{ name: 'numbers', load: (id) => (id.endsWith('/monsters.mjs') ? `export const FACTS = ${JSON.stringify(facts())}; export const HERO_CLIPS = ${JSON.stringify(HERO_CLIPS)}; export const COLUMNS = ${COLUMNS};` : null) }] });
const { output } = await bundle.generate({ format: 'iife', minify: true });
const code = `const ART=${JSON.stringify(art)};\n${output[0].code}`.replaceAll('</script', '<\\/script');
writeFileSync(here('index.html'), readFileSync(here('page.html'), 'utf8').replace('/*CODE*/', () => code));
console.log('preview/monsters/index.html', Math.round(code.length / 1024), 'KB');
