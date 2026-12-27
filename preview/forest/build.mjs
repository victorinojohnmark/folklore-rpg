// Builds index.html, one file with everything inside. Run: node preview/forest/build.mjs (after: node preview/village/bake.mjs forest)
import { readFileSync, writeFileSync } from 'node:fs';
import { rolldown } from 'rolldown';
import { CLIPS } from '../monsters/hero6/moves.mjs';
import { PASSES } from '../swamp/swamp.mjs';
const here = (p) => new URL(p, import.meta.url).pathname, data = (file) => `data:image/png;base64,${readFileSync(here(file)).toString('base64')}`, art = { hero: data('../monsters/hero6/hero.png') };
for (const when of ['day', 'night']) { for (const what of ['ground', 'things']) art[`${when}-${what}`] = data(`art/${when}-${what}.png`); for (const what of ['ground', ...Array(PASSES).keys()]) art[`swamp-${when}-${what}`] = data(`../swamp/art/${when}-${what}.png`); }
for (const n of [1, 2]) art[`keep-${n}`] = data(`../../public/assets/sprites/props/mangrove${n}.png`); // the mangroves the owner wants to keep
const names = Object.keys(CLIPS), hero = { ready: CLIPS.ready, run: CLIPS.run, start: names.slice(0, names.indexOf('run')).reduce((n, k) => n + CLIPS[k], 0) }, swamp = readFileSync(here('../../public/assets/maps/swamp.tmj'), 'utf8');
const font = `@font-face{font-family:PressStart2P;src:url(data:font/woff2;base64,${readFileSync(here('../../node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2')).toString('base64')})}`;
const { output } = await (await rolldown({ input: here('page.ts') })).generate({ format: 'iife', minify: true });
const code = `const ART=${JSON.stringify(art)},HERO=${JSON.stringify(hero)},SWAMP_MAP=${JSON.stringify(JSON.parse(swamp))};\n${output[0].code}`.replaceAll('</script', '<\\/script');
writeFileSync(here('index.html'), readFileSync(here('page.html'), 'utf8').replace('/*FONT*/', () => font).replace('/*CODE*/', () => code)); console.log('preview/forest/index.html', Math.round(code.length / 1024), 'KB');
