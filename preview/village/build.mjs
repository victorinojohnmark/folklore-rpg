// Builds index.html, one file with everything inside. Run: node preview/village/build.mjs [village|coast|swamp|mountain|ruins|sea|ulap|hidden-city]
import { readFileSync, writeFileSync } from 'node:fs';
import { rolldown } from 'rolldown';
import { CLIPS } from '../monsters/hero6/moves.mjs';
import { PEOPLE } from './folk/people.mjs';
const name = process.argv[2] ?? 'village', home = new URL(`../${name}/`, import.meta.url).pathname, { PASSES, MAPS } = await import(`${home}${name}.mjs`), floors = name === 'coast' ? ['ground', 'flood'] : name === 'ulap' ? ['ground', 'sky'] : ['ground'];
const here = (p) => new URL(p, import.meta.url).pathname, data = (file) => `data:image/png;base64,${readFileSync(file.startsWith('/') ? file : here(file)).toString('base64')}`, art = { hero: data('../monsters/hero6/hero.png') };
for (const when of ['ruins', 'hidden-city'].includes(name) ? ['night'] : ['day', 'night']) for (const what of [...floors, 'things', ...Array(PASSES).keys()]) art[`${when}-${what}`] = data(`${home}art/${when}-${what}.png`);
for (const id of Object.keys(PEOPLE)) { if ((PEOPLE[id].at ?? 'village') !== name) continue; art[id] = data(`folk/${id}.png`); art[`old-${id}`] = data(`../../preview/old-game/sprites/${id}.png`); }
// Two of the three boys in the Hidden City are only dreams, so all of them look the same.
if (name === 'hidden-city') for (const side of ['west', 'south', 'east']) { art[`totoy-${side}`] = data('folk/totoy.png'); art[`old-totoy-${side}`] = data('../../preview/old-game/sprites/totoy.png'); }
// The game's own font.
const font = `@font-face{font-family:PressStart2P;src:url(data:font/woff2;base64,${readFileSync(here('../../node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2')).toString('base64')})}`;
// Pictures of the game that the owner wants to keep: they can be compared with the new ones.
if (name === 'swamp') for (const n of [1, 2]) art[`keep-${n}`] = data(`../../public/assets/sprites/props/mangrove${n}.png`);
const names = Object.keys(CLIPS), hero = { ready: CLIPS.ready, run: CLIPS.run, start: names.slice(0, names.indexOf('run')).reduce((n, k) => n + CLIPS[k], 0) };
const bundle = await rolldown({ input: here('walk.ts'), resolve: { alias: { place: `${home}place.ts` } } }), { output } = await bundle.generate({ format: 'iife', minify: true });
const code = `const ART=${JSON.stringify(art)},HERO=${JSON.stringify(hero)};\n${output[0].code}`.replaceAll('</script', '<\\/script');
const title = MAPS.day.title === 'Baryo' ? 'The new village' : `The new ${MAPS.day.title}`;
writeFileSync(`${home}index.html`, readFileSync(here('page.html'), 'utf8').replaceAll('/*TITLE*/', title).replace('/*FONT*/', () => font).replace('/*CODE*/', () => code)); console.log(`preview/${name}/index.html`, Math.round(code.length / 1024), 'KB');
