// Builds index.html, one file with everything inside. Run: node preview/ui/build.mjs (after bake.mjs and bake-scene.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { rolldown } from 'rolldown';
import { CLIPS } from '../monsters/hero6/moves.mjs';
import { PEOPLE } from '../village/folk/people.mjs';
import { KIND } from '../village/places.mjs';
import { MAPS } from '../village/village.mjs';
const here = (p) => new URL(p, import.meta.url).pathname, read = (p) => `data:image/png;base64,${readFileSync(here(p)).toString('base64')}`, [X, Y] = [128, 196];
const art = { pieces: read('art/pieces.png'), faces: read('art/faces.png'), 'back-day': read('art/back-day.png'), 'back-night': read('art/back-night.png'), hero: read('../monsters/hero6/hero.png'), 'aling-rosa': read('../village/folk/aling-rosa.png'), totoy: read('../village/folk/totoy.png'), arena: read('../monsters/arenas/aswang-ground.png'), 'sea-back': read('../story/art/sea-back.png'), 'sea-front': read('../story/art/sea-front.png'), logo: read('../../public/assets/sprites/logo.png') };
const lights = MAPS.day.things.flatMap((t) => (KIND[t.kind].light ?? []).filter((l) => l[3] === 'fire').map(([a, b, r, , fire]) => [t.x + a - X, t.y + b - Y, r, fire ?? 0])).filter(([x, y, r]) => x > -r && y > -r && x < 480 + r && y < 272 + r);
const font = `@font-face{font-family:PressStart2P;src:url(data:font/woff2;base64,${readFileSync(here('../../node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2')).toString('base64')})}`;
const { output } = await (await rolldown({ input: here('page.ts') })).generate({ format: 'iife', minify: true });
const code = `const ART=${JSON.stringify(art)},SWAMP=${readFileSync(here('../../public/assets/maps/swamp.tmj'), 'utf8')},LIGHTS=${JSON.stringify(lights)},FACES=${JSON.stringify(['hero', ...Object.keys(PEOPLE)])},HERO={ready:${CLIPS.ready}};\n${output[0].code}`.replaceAll('</script', '<\\/script');
writeFileSync(here('index.html'), readFileSync(here('page.html'), 'utf8').replace('/*FONT*/', () => font).replace('/*CODE*/', () => code)); console.log('preview/ui/index.html', Math.round(code.length / 1024), 'KB');
