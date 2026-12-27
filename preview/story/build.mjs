// Builds index.html, one file with everything inside. Run: node preview/story/build.mjs (after: node preview/story/bake.mjs)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rolldown } from 'rolldown';
import { CLIPS } from '../monsters/hero6/moves.mjs';
import { MAPS } from './story.mjs';
const here = (p) => new URL(p, import.meta.url).pathname, read = (file) => `data:image/png;base64,${readFileSync(file).toString('base64')}`, art = { hero: read(here('../monsters/hero6/hero.png')) }, folder = mkdtempSync(join(tmpdir(), 'story-'));
for (const id of Object.keys(MAPS)) art[id] = read(here(`art/${id}.png`)); for (const name of ['totoy', 'maya', 'dalisay', 'aling-nena', 'mang-tomas', 'apo-ines', 'aling-rosa', 'mang-berting', 'lolo-isko', 'white-lady', 'lola-sinag']) art[name] = read(here(`../village/folk/${name}.png`)); art.ruins = read(here('../ruins/art/night-0.png')); for (const name of ['kapre', 'tikbalang']) { execFileSync('node', [here('../monsters/draw.mjs'), name, folder]); art[name] = read(join(folder, `${name}.png`)); } rmSync(folder, { recursive: true });
const names = Object.keys(CLIPS), start = (name) => names.slice(0, names.indexOf(name)).reduce((n, k) => n + CLIPS[k], 0), hero = { ready: CLIPS.ready, hurt: start('hurt'), fall: CLIPS.hurt };
const font = `@font-face{font-family:PressStart2P;src:url(data:font/woff2;base64,${readFileSync(here('../../node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2')).toString('base64')})}`;
const { output } = await (await rolldown({ input: here('page.ts') })).generate({ format: 'iife', minify: true });
const code = `const ART=${JSON.stringify(art)},HERO=${JSON.stringify(hero)};\n${output[0].code}`.replaceAll('</script', '<\\/script');
writeFileSync(here('index.html'), readFileSync(here('page.html'), 'utf8').replace('/*FONT*/', () => font).replace('/*CODE*/', () => code)); console.log('preview/story/index.html', Math.round(code.length / 1024), 'KB');
