// Builds index.html, one file with everything inside. Run: node preview/village/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { rolldown } from 'rolldown';
import { CLIPS } from '../monsters/hero5/moves.mjs';
import { PEOPLE } from './folk/people.mjs';
const here = (p) => new URL(p, import.meta.url).pathname, data = (file) => `data:image/png;base64,${readFileSync(here(file)).toString('base64')}`, art = { hero: data('../monsters/hero5/hero.png') };
for (const when of ['day', 'night']) for (const what of ['ground', 'things']) art[`${when}-${what}`] = data(`art/${when}-${what}.png`);
for (const id of Object.keys(PEOPLE)) { art[id] = data(`folk/${id}.png`); art[`old-${id}`] = data(`../../preview/old-game/sprites/${id}.png`); }
const names = Object.keys(CLIPS), hero = { ready: CLIPS.ready, run: CLIPS.run, start: names.slice(0, names.indexOf('run')).reduce((n, k) => n + CLIPS[k], 0) };
const bundle = await rolldown({ input: here('page.ts') }), { output } = await bundle.generate({ format: 'iife', minify: true });
const code = `const ART=${JSON.stringify(art)},HERO=${JSON.stringify(hero)};\n${output[0].code}`.replaceAll('</script', '<\\/script');
writeFileSync(here('index.html'), readFileSync(here('page.html'), 'utf8').replace('/*CODE*/', () => code)); console.log('preview/village/index.html', Math.round(code.length / 1024), 'KB');
