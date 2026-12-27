// Builds index.html: the hero with a salakot, next to the one before. node preview/monsters/hero6/build.mjs (after bake.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { CLIPS } from './moves.mjs';
const here = (p) => new URL(p, import.meta.url).pathname, data = (p, type = 'image/png') => `data:${type};base64,${readFileSync(here(p)).toString('base64')}`;
const font = `@font-face{font-family:PressStart2P;src:url(${data('../../../node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2', 'font/woff2')})}`, art = { now: data('hero.png'), before: data('../hero5/hero.png'), ground: data('../arenas/aswang-ground.png') };
writeFileSync(here('index.html'), readFileSync(here('page.html'), 'utf8').replace('/*FONT*/', () => font).replace('/*CODE*/', () => `const ART=${JSON.stringify(art)},CLIPS=${JSON.stringify(CLIPS)};\n${readFileSync(here('page.js'), 'utf8')}`)); console.log('preview/monsters/hero6/index.html');
