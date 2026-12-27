// Builds index.html: try every weapon on straw dummies. node preview/monsters/weapons/build.mjs (after bake.mjs here, and ../hero6/bake.mjs for each weapon)
import { readFileSync, writeFileSync } from 'node:fs';
import { rolldown } from 'rolldown';
import { CLIPS } from '../hero6/moves.mjs';
const here = (p) => new URL(p, import.meta.url).pathname, data = (p, type = 'image/png') => `data:${type};base64,${readFileSync(here(p)).toString('base64')}`;
const art = { ground: data('../arenas/aswang-ground.png'), pieces: data('weapons.png'), sword: data('../hero6/hero.png') }; for (const id of ['bamboo-spear', 'iron-bolo', 'kampilan']) art[id] = data(`../hero6/hero-${id}.png`);
const font = `@font-face{font-family:PressStart2P;src:url(${data('../../../node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2', 'font/woff2')})}`, { output } = await (await rolldown({ input: here('page.ts') })).generate({ format: 'iife', minify: true });
const code = `const ART=${JSON.stringify(art)},CLIPS=${JSON.stringify(CLIPS)};\n${output[0].code}`.replaceAll('</script', '<\\/script'); writeFileSync(here('index.html'), readFileSync(here('page.html'), 'utf8').replace('/*FONT*/', () => font).replace('/*CODE*/', () => code)); console.log('preview/monsters/weapons/index.html', Math.round(code.length / 1024), 'KB');
