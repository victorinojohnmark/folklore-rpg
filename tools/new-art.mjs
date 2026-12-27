// Turns the approved pictures in preview/ into sheets for the game: node tools/new-art.mjs [hero] [people] [maps] [forest] [common] [rooms] ...
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { CLIPS } from '../preview/monsters/hero6/moves.mjs';
import { PEOPLE } from '../preview/village/folk/people.mjs';
import { KIND } from '../preview/monsters/weapons/places.mjs';
import { MAPS } from '../preview/monsters/weapons/weapons.mjs';
import { cut, open, pack, save } from './pack.mjs';

const from = (p) => new URL(`../preview/${p}`, import.meta.url).pathname, out = (p) => { const path = new URL(`../public/assets/art/${p}`, import.meta.url).pathname; mkdirSync(path.replace(/[^/]+$/, ''), { recursive: true }); return path; };
const WEAPONS = ['sword', 'bamboo-spear', 'iron-bolo', 'kampilan'];
const JOBS = {
  /** The hero with each weapon. He looks left in a mirror, so only three ways are kept. */
  hero() {
    for (const weapon of WEAPONS) {
      const all = open(from(`monsters/hero6/hero${weapon === 'sword' ? '' : `-${weapon}`}.png`)), pieces = [];
      [['down', 0], ['side', 2], ['up', 3]].forEach(([way, row]) => { let col = 0; for (const [clip, n] of Object.entries(CLIPS)) for (let i = 0; i < n; i++) pieces.push([`${way}-${clip}-${i}`, [cut(all, col++ * 176, row * 176, 176, 176)]]); });
      console.log('hero', weapon, ...pack(out(`people/hero-${weapon}`), pieces));
    }
    const sheet = open(from('monsters/weapons/weapons.png'), { pink: true }), pieces = [];
    for (const [key, [x, y]] of Object.entries(MAPS.weapons.slots)) { const [kind, n] = key.split('|'), [w, u, d] = KIND[kind].box; if (kind === 'trail') pieces.push([`${WEAPONS[n >> 2]}-${n & 3}`, [cut(sheet, x, y, w * 2, u + d)]]); if (kind === 'arms') pieces.push([WEAPONS[+n + 1], [cut(sheet, x, y, w * 2, u + d)]]); }
    console.log('weapons', ...pack(out('people/weapons'), pieces));
  },
  people() {
    for (const id of Object.keys(PEOPLE)) { const all = open(from(`village/folk/${id}.png`)), pieces = []; ['front', 'back'].forEach((way, row) => { for (let i = 0; i < 24; i++) pieces.push([`${way}-${['idle', 'walk', 'act'][i >> 3]}-${i & 7}`, [cut(all, i * 160, row * 160, 160, 160)]]); }); console.log(id, ...pack(out(`people/${id}`), pieces)); }
  },
};
/** What is painted for each kind of thing that the game can change. Without one, the game keeps its own small picture. */
const LINKS = { herbs: ['herb', 'herbs'], capiz: ['capiz'], coconut: ['coconut'], rice: ['sheaf'], tamarind: ['pods'], bamboo: ['shoots'], abaca: ['abaca'], chest: ['box'], tidestone: ['tideshell'], mound: ['mound'], post: ['hookpost'], 'echo-rocks': ['boulders'], 'road-lamp': ['lamp'], 'garden-bed': ['garden'], kalesa: ['kalesa'], banderitas: ['flags'], high: ['raft'] };
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, round = (v) => Math.round(v * 100) / 100;
/** One outdoor map: the floor by day and night, every thing that stands on it, and the places of its small effects. */
JOBS.maps = async () => {
  for (const area of ['village', 'coast', 'swamp', 'mountain', 'ruins', 'sea', 'ulap', 'hidden-city']) {
    const { MAPS, PASSES } = await import(`../preview/${area}/${area}.mjs`), { KIND } = await import(`../preview/${area}/places.mjs`), place = await import(`../preview/${area}/place.ts`);
    const whens = place.DARK ? ['night'] : ['day', 'night'], picture = (when, what, pink = true) => open(from(`${area}/art/${when}-${what}.png`), { pink }), { things, slots } = MAPS.day, tmj = JSON.parse(readFileSync(new URL(`../public/assets/maps/${area}.tmj`, import.meta.url)));
    // The floor, with the shadow of everything already on it.
    const shaded = (when, what) => {
      const g = picture(when, what, area === 'ulap' && what === 'ground'), dark = new Uint8Array(g.w * g.h), a = when === 'day' ? 0.36 : 0.42;
      for (const t of things) { const r = KIND[t.kind].shade; if (!r) continue; const cx = t.x + r * 0.16, cy = t.y + r * 0.05, co = Math.cos(0.06), si = Math.sin(0.06); for (let y = Math.max(0, Math.floor(cy - r * 0.45)); y < Math.min(g.h, cy + r * 0.45); y++) for (let x = Math.max(0, Math.floor(cx - r - 1)); x < Math.min(g.w, cx + r + 1); x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (((dx * co + dy * si) / r) ** 2 + ((dy * co - dx * si) / (r * 0.32)) ** 2 <= 1) dark[y * g.w + x] = 1; } }
      dark.forEach((d, i) => { if (d && g.px[i * 4 + 3]) [6, 10, 28].forEach((v, k) => (g.px[i * 4 + k] = Math.round(g.px[i * 4 + k] * (1 - a) + v * a))); }); return g;
    };
    const floors = area === 'coast' ? ['ground', 'flood'] : area === 'ulap' ? ['ground', 'sky'] : ['ground'];
    for (const when of whens) for (const what of floors) save(out(`maps/${area}-${what}-${when}.png`), what === 'sky' ? picture(when, what, false) : shaded(when, what));
    const passes = whens.map((when) => Array.from({ length: PASSES }, (_, i) => picture(when, i))), pets = whens.map((when) => picture(when, 'things')), pieces = [];
    const piece = (sheets, kind, x, y) => { const [w, u, d] = KIND[kind].box; return sheets.map((s) => cut(s, x, y, w * 2, u + d)); };
    things.forEach((t, i) => { const [w, u] = KIND[t.kind].box; pieces.push([`t${i}`, piece(passes.map((p) => p[t.pass]), t.kind, t.x - w, t.y - u)]); });
    for (const [key, [x, y]] of Object.entries(slots)) pieces.push([key.replace('|', ''), piece(pets, key.split('|')[0], x, y)]);
    if (area === 'sea') { // the sailor is the hero, a little smaller, always with the same breath
      const all = open(from('monsters/hero6/hero.png')), N = 99, K = 176 / N;
      for (const [row, look] of ['down', 'left', 'right', 'up'].entries()) for (let col = 0; col < 12; col++) {
        const cell = cut(all, col * 176, row * 176, 176, 176), px = Buffer.alloc(N * N * 4);
        // Each new dot is the middle color of the dots under it.
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const sum = [0, 0, 0, 0]; let n = 0; for (let j = Math.floor(y * K); j < Math.min(176, (y + 1) * K); j++) for (let i = Math.floor(x * K); i < Math.min(176, (x + 1) * K); i++) { const k = (j * 176 + i) * 4, a = cell.px[k + 3]; for (let c = 0; c < 3; c++) sum[c] += cell.px[k + c] * a; sum[3] += a; n++; } if (sum[3] / n > 120) px.set([...sum.slice(0, 3).map((v) => Math.round(v / sum[3])), 255], (y * N + x) * 4); }
        pieces.push([`sailor-${look}-${col}`, whens.map(() => ({ w: N, h: N, px }))]);
      }
    }
    const used = new Set(), objects = tmj.layers.find((l) => l.name === 'things').objects, stands = things.map(({ kind, x, y, seed }) => ({ kind, x: Math.round(x), y: Math.round(y), seed }));
    // Things that the game can change know their object on the map.
    for (const o of objects) {
      const kinds = LINKS[o.name] ?? LINKS[o.type]; if (!kinds || ['look', 'prop', 'place', 'point'].includes(o.type)) continue;
      const [ox, oy] = o.type === 'tide' ? [o.x + o.width / 2, o.y + o.height / 2] : [o.x + (o.width ?? 0) / 2, o.y];
      const best = stands.map((s, i) => [Math.hypot(s.x - ox, s.y - oy), i]).filter(([far, i]) => kinds.includes(stands[i].kind) && !used.has(i) && far < 34).sort((a, b) => a[0] - b[0])[0];
      if (best) { used.add(best[1]); stands[best[1]].link = `${o.type}:${o.name}@${Math.round(o.x)},${Math.round(o.y)}`; } else if (o.type !== 'gate') console.log(`  ${area}: nothing painted for ${o.type} ${o.name} at ${o.x},${o.y}`);
    }
    const water = place.SET.water, wetAt = (x, y, room = 0) => place.inside(water, x, y) > 3 && !place.DRY.some(([a, b, w, h]) => x > a - room && x < a + w + room && y > b - (room ? 2 : 0) && y < b + h);
    const { w, h } = place.WORLD, glints = []; for (let i = 0; i < 4000 && glints.length < place.GLINTS[1]; i++) { const x = hash(i + 0.3) * place.GLINTS[0], y = hash(i + 0.7) * h; if (place.inside(water, x, y) > 9 && wetAt(Math.round(x), Math.round(y), 14)) glints.push([round(x), round(y), round(hash(i + 0.9) * 9), 5 + Math.floor(hash(i + 0.1) * 11)]); }
    // Where the water is, one bit for every 2 x 2 dots. Only for places with rings or waves on it.
    let wet = null; if (place.BOAT || place.RIPPLES.length) { const bits = Buffer.alloc(Math.ceil((w / 2) * (h / 2) / 8)); for (let y = 0; y < h / 2; y++) for (let x = 0; x < w / 2; x++) if (wetAt(x * 2, y * 2)) { const i = y * (w / 2) + x; bits[i >> 3] |= 1 << (i & 7); } wet = bits.toString('base64'); }
    const kinds = Object.fromEntries([...new Set([...things.map((t) => t.kind), ...Object.keys(slots).map((k) => k.split('|')[0])])].map((k) => { const { box, sway, light, shade } = KIND[k]; return [k, { box, sway, light, shade }]; }));
    const { SMOKE, SPARKS, AIR, GULLS, GHOSTS, FALLS, FOG, ROAD, CLOUDS, PETS, RIPPLES, SHORE } = place;
    writeFileSync(out(`maps/${area}.data.json`), JSON.stringify({ world: { w, h }, dark: place.DARK, floors, kinds, stands, pets: PETS, smoke: SMOKE, sparks: SPARKS, air: AIR, gulls: GULLS, ghosts: GHOSTS, falls: FALLS, fog: FOG, road: ROAD, clouds: CLOUDS, ripples: RIPPLES, shore: SHORE.map((p) => p.map(round)), glints, wet }));
    console.log(area, ...pack(out(`maps/${area}`), pieces, whens.map((when) => `-${when}`)), 'things', stands.length, 'linked', used.size);
  }
};
/** The forest is new on every trip, so only its pieces and the colors of its floor are kept. src/systems/paintedForest.ts puts them together. */
JOBS.forest = async () => {
  const { MANY, MAPS, CHIP, CHIPS } = await import('../preview/forest/forest.mjs'), { KIND } = await import('../preview/forest/places.mjs'), sheets = ['day', 'night'].map((when) => open(from(`forest/art/${when}-things.png`), { pink: true })), pieces = [];
  for (const [kind, n] of Object.entries(MANY)) for (let i = 0; i < n; i++) { const [x, y] = MAPS.day.slots[`${kind}|${i}`], [w, u, d] = KIND[kind].box; pieces.push([`${kind}${i}`, sheets.map((s) => cut(s, x, y, w * 2, u + d))]); }
  const colors = ['day', 'night'].map((when) => { const c = open(from(`forest/art/${when}-ground.png`)); return Array.from({ length: CHIPS.length * 8 }, (_, i) => { const k = ((Math.floor(i / 8) * CHIP + CHIP / 2) * c.w + (i % 8) * CHIP + CHIP / 2) * 4; return [c.px[k], c.px[k + 1], c.px[k + 2]]; }); });
  const kinds = Object.fromEntries(Object.keys(MANY).map((k) => { const { box, sway, light, shade } = KIND[k]; return [k, { box, sway, light, shade }]; }));
  writeFileSync(out('maps/forest.data.json'), JSON.stringify({ many: MANY, kinds, colors })); console.log('forest', ...pack(out('maps/forest'), pieces, ['-day', '-night']));
};
/** The dungeons: the floor of each room (one for each height of the water), the pieces they share, and what stands where. src/systems/room.ts puts them together. */
const DUNGEONS = { cave: 'cave', tree: 'tree', coral: 'coral', roots: 'roots', temple: 'temple', lungga: 'burrows' };
JOBS.rooms = async () => {
  for (const [name, folder] of Object.entries(DUNGEONS)) {
    const { KIND } = await import(`../preview/${folder}/places.mjs`), { MAPS, MANY, LOOK, TIDAL = [], furnish } = await import(`../preview/${folder}/${folder}.mjs`), { ROOMS } = await import(`../preview/${folder}/rooms.mjs`);
    const sheet = open(from(`${folder}/art/pieces.png`), { pink: true }), pieces = [], rooms = {};
    for (const [kind, n] of Object.entries(MANY)) for (let i = 0; i < n; i++) { const [x, y] = MAPS.pieces.slots[`${kind}|${i}`], [w, u, d] = KIND[kind].box; pieces.push([`${kind}${i}`, [cut(sheet, x, y, w * 2, u + d)]]); }
    const used = new Set(['gather', 'post', 'tidestone']), PICKS = new Set(['ore', 'pick', 'capiz', 'crab', 'herb', 'honey', 'hook', 'tideshell']);
    for (const [id, room] of Object.entries(ROOMS)) {
      const heights = !TIDAL.includes(id) ? [''] : name === 'roots' ? ['-low', '-mid', ''] : ['-low', ''], stands = [], items = {}, wet = [], { sky } = LOOK[id];
      for (const h of heights) save(out(`rooms/${id}${h}.png`), open(from(`${folder}/art/${id}${h}.png`), { pink: !!sky && name === 'tree' }));
      if (id === 'lungga-deep') save(out(`rooms/${id}-open.png`), open(from(`${folder}/art/${id}-open.png`)));
      for (const [kind, x, y, n] of furnish(id)) {
        const o = PICKS.has(kind) && room.objects.find((q) => used.has(q.type) && Math.abs(q.x - x) < 4 && Math.abs(q.y - y) < 12);
        if (o) items[`${o.type}:${o.name}@${Math.round(o.x)},${Math.round(o.y)}`] = [kind, n, round(x), round(y)]; else stands.push([kind, n, round(x), round(y)]);
      }
      for (const o of room.objects) { const key = `${o.type}:${o.name}@${Math.round(o.x)},${Math.round(o.y)}`; if (o.type === 'post') items[key] ??= ['hook', 0, o.x, o.y + 6]; if (used.has(o.type) && !items[key]) console.log(`  ${id}: nothing painted for ${key}`); }
      // Every wet tile, and how high the water must be to reach it.
      const SEA = { coral: [4, 81, 82, 83], roots: [59, 60, 61], temple: [4] }[name], inside = (o, x, y) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h;
      if (SEA) for (let y = 2; y < room.h - 1; y++) for (let x = 1; x < room.w - 1; x++) {
        const at = [x * 16 + 8, y * 16 + 8], sea = SEA.includes(room.ground[y][x]), o = room.objects.find((q) => (name === 'roots' ? q.type === 'water' : q.type === 'tide' && q.name === 'low') && inside(q, ...at));
        if (o || sea) wet.push([...at, !o ? 0 : name === 'roots' ? (o.name.startsWith('pool') ? +o.name.split('-')[1] : 0) : name === 'temple' && sea ? 0 : 1]);
      }
      const { sap, pearl, crest, spiral, swirl, croc, well, clear, seal, quiet, silver, lush, shaft, pools } = LOOK[id];
      rooms[id] = { heights, stands, items, wet, look: { sap, pearl, crest, spiral, swirl, croc, well, clear, seal, quiet, silver, sky, lush, shaft, pools } };
    }
    const kinds = Object.fromEntries(Object.keys(MANY).map((k) => { const { box, light, shade } = KIND[k]; return [k, { box, light, shade }]; }));
    writeFileSync(out(`rooms/${name}.data.json`), JSON.stringify({ kinds, rooms })); console.log(name, ...pack(out(`rooms/room-${name}`), pieces), 'rooms', Object.keys(rooms).length);
  }
};
/** Pictures that more than one place needs: things that look different after the player used them. */
JOBS.common = async () => {
  const pieces = [], add = async (name, folder, kind, seed = 0) => { const { MAPS } = await import(`../preview/${folder}/${folder}.mjs`), { KIND } = await import(`../preview/${folder}/places.mjs`), [x, y] = MAPS.pieces.slots[`${kind}|${seed}`], [w, u, d] = KIND[kind].box; pieces.push([name, [cut(open(from(`${folder}/art/pieces.png`), { pink: true }), x, y, w * 2, u + d)]]); };
  await add('boxopen', 'cave', 'boxopen'); await add('box', 'cave', 'box');
  // Things to pick up, for places where the painter did not put them.
  { const { MAPS } = await import('../preview/forest/forest.mjs'), { KIND } = await import('../preview/forest/places.mjs'), all = open(from('forest/art/day-things.png'), { pink: true }); for (const kind of ['herbs', 'pods', 'shoots', 'sheaf', 'coco', 'capiz', 'crab']) { const [x, y] = MAPS.day.slots[`${kind}|0`], [w, u, d] = KIND[kind].box; pieces.push([kind, [cut(all, x, y, w * 2, u + d)]]); } }
  { const { MAPS } = await import('../preview/coast/coast.mjs'), { KIND } = await import('../preview/coast/places.mjs'), { x, y, pass } = MAPS.day.things.find((t) => t.kind === 'tideshell'), [w, u, d] = KIND.tideshell.box; console.log('shell', w, u, d); pieces.push(['tideshell', [cut(open(from(`coast/art/day-${pass}.png`), { pink: true }), x - w, y - u, w * 2, u + d)]]); }
  // Wet sand for the village shore at low tide, with an uneven edge.
  const sand = cut(open(from('coast/art/day-ground.png')), 604, 484, 56, 56); for (let y = 0; y < 56; y++) for (let x = 0; x < 56; x++) { const edge = Math.min(x, y, 55 - x, 55 - y), rough = 5 + Math.sin(x * 0.7) * 2 + Math.sin(y * 0.5 + x * 0.2) * 2 + hash(x * 3 + y * 71) * 2; if (edge < rough) sand.px[(y * 56 + x) * 4 + 3] = 0; } pieces.push(['lowsand', [sand]]); console.log('common', ...pack(out('maps/common'), pieces));
};
/** The new screens: frames, items and signs, the faces for the talk box, and the head of the hero for the corner. */
JOBS.ui = async () => {
  const { MAPS, PIECES } = await import('../preview/ui/ui.mjs'), { KIND } = await import('../preview/ui/places.mjs'), { PEOPLE } = await import('../preview/village/folk/people.mjs'), names = Object.keys(PEOPLE), { CREATURES, FACE, COLUMNS } = { CREATURES: ['nuno', 'kapre', 'tikbalang', 'siyokoy', 'buwaya', 'bakunawa'], FACE: 116, COLUMNS: 6 };
  mkdirSync(out('ui'), { recursive: true });
  const spots = Object.fromEntries(Object.entries(PIECES).map(([kind, n]) => { const [w, u, d] = KIND[kind].box; return [kind, { w: w * 2, h: u + d, at: Array.from({ length: n }, (_, i) => MAPS.pieces.slots[`${kind}|${i}`]) }]; }));
  const people = open(from('ui/art/faces.png')), others = open(from('ui/art/creatures.png')), all = [...names, ...CREATURES], rows = Math.ceil(all.length / COLUMNS), w = COLUMNS * 2 * FACE, px = Buffer.alloc(w * rows * FACE * 4);
  all.forEach((_, i) => { const own = i < names.length ? cut(people, 0, (i + 1) * FACE, FACE * 2, FACE) : cut(others, 0, (i - names.length) * FACE, FACE * 2, FACE); for (let y = 0; y < FACE; y++) own.px.copy(px, ((Math.floor(i / COLUMNS) * FACE + y) * w + (i % COLUMNS) * FACE * 2) * 4, y * FACE * 8, (y + 1) * FACE * 8); });
  const hero = open(from('monsters/hero6/hero.png')), heads = Buffer.alloc(12 * 64 * 64 * 4); for (let i = 0; i < 12; i++) { const c = cut(hero, i * 176 + 56, 24, 64, 64); for (let y = 0; y < 64; y++) c.px.copy(heads, (y * 768 + i * 64) * 4, y * 256, (y + 1) * 256); }
  save(out('ui/pieces.png'), open(from('ui/art/pieces.png'), { pink: true })); save(out('ui/faces.png'), { w, h: rows * FACE, px }); save(out('ui/head.png'), { w: 768, h: 64, px: heads });
  writeFileSync(out('ui/pieces.json'), JSON.stringify({ pieces: spots, faces: all })); console.log('ui', all.length, 'faces');
};
/** The opening and the ending: a far and a near layer for each picture, and the things that move by themselves. The title uses the sea. */
JOBS.story = async () => {
  const { MAPS, PIECES } = await import('../preview/story/story.mjs'), { KIND } = await import('../preview/story/places.mjs'), pieces = [], boxes = {};
  for (const name of Object.keys(MAPS).filter((id) => !id.endsWith('pieces'))) save(out(`story/${name}.png`), open(from(`story/art/${name}.png`), { pink: name.endsWith('front') }));
  for (const [kind, n] of Object.entries(PIECES)) boxes[kind] = { box: KIND[kind].box, n };
  // The storm needs only its clouds and the coils, in red.
  for (const [sheet, start, kinds] of [['pieces', '', Object.keys(PIECES)], ['redpieces', 'red-', ['puff', 'coil']]]) { const all = open(from(`story/art/${sheet}.png`), { pink: true }); for (const kind of kinds) for (let i = 0; i < PIECES[kind]; i++) { const [x, y] = MAPS[sheet].slots[`${kind}|${i}`], [w, u, d] = KIND[kind].box; pieces.push([`${start}${kind}${i}`, [cut(all, x, y, w * 2, u + d)]]); } }
  pieces.push(['temple', [cut(open(from('ruins/art/night-0.png'), { pink: true }), 200, 8, 240, 178)]]);
  writeFileSync(out('story/story.data.json'), JSON.stringify(boxes)); console.log('story', ...pack(out('story/story-pieces'), pieces));
};
/** The 12 battle places: the floor with its shadows, everything that stands on it, and what the game must know about them. */
JOBS.places = async () => {
  const { KIND, PLACES, WORLD } = await import('../preview/monsters/arenas/places.mjs'), { wet } = await import('../preview/monsters/arenas/terrain.mjs'), old = await import('../preview/monsters/arenas/aswang.layout.mjs'), arena = (n) => from(`monsters/arenas/${n}.png`);
  const shaded = (g, things, sizes, a) => {
    const dark = new Uint8Array(g.w * g.h);
    for (const [i, t] of things.entries()) { const r = sizes[i]; if (!r) continue; const cx = t.x + r * 0.16, cy = t.y + r * 0.05, co = Math.cos(0.06), si = Math.sin(0.06); for (let y = Math.max(0, Math.floor(cy - r * 0.45)); y < Math.min(g.h, cy + r * 0.45); y++) for (let x = Math.max(0, Math.floor(cx - r - 1)); x < Math.min(g.w, cx + r + 1); x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (((dx * co + dy * si) / r) ** 2 + ((dy * co - dx * si) / (r * 0.34)) ** 2 <= 1) dark[y * g.w + x] = 1; } }
    dark.forEach((d, i) => { if (d) [6, 10, 28].forEach((v, k) => (g.px[i * 4 + k] = Math.round(g.px[i * 4 + k] * (1 - a) + v * a))); }); return g;
  };
  const write = (name, floor, pieces, data) => { save(out(`fights/${name}-ground.png`), floor); writeFileSync(out(`fights/${name}.data.json`), JSON.stringify(data)); console.log(name, ...pack(out(`fights/${name}`), pieces), 'things', data.stands.length); };
  { // The empty barrio was the first one, with its own way to keep its pictures.
    const { BOUNDS, SIZE, THINGS, PASSES } = old, SWAY = { tree: 1.6, bush: 1.3, banana: 3, bamboo: 4.5, balete: 1.5 }, SHADE = { tree: 40, balete: 104, kubo: 74, bamboo: 34, banana: 26 };
    const passes = Array.from({ length: PASSES }, (_, i) => { const p = open(arena(`aswang-${i}`)); for (let k = 0; k < p.px.length; k += 4) if (p.px[k] > 170 && p.px[k + 2] > 170 && p.px[k + 1] < 90) p.px.fill(0, k, k + 4); return p; }), solid = {};
    for (const t of THINGS) if (t.solid) solid[t.kind] = t.solid;
    const kinds = Object.fromEntries(Object.entries(SIZE).map(([k, box]) => [k, { box, sway: SWAY[k], solid: solid[k] }]));
    write('barrio', shaded(open(arena('aswang-ground')), THINGS, THINGS.map((t) => SHADE[t.kind] ?? SIZE[t.kind][0] * 0.62), 0.42), THINGS.map((t, i) => { const [w, u, d] = SIZE[t.kind]; return [`t${i}`, [cut(passes[t.pass], t.x - w, t.y - u, w * 2, u + d)]]; }), {
      bounds: BOUNDS, start: [470, 400], kinds, stands: THINGS.map(({ kind, x, y, seed }, i) => ({ kind, x, y, seed, frames: [`t${i}`] })), fog: [150, 178, 200, 11], corners: 22, motes: ['fly', ['#f0ffb0', '#b8f070']], fall: ['#8a6a38', '#5c7c44'],
      eyes: [[78, 118], [196, 122], [372, 118], [640, 120], [906, 132], [50, 262], [920, 246], [916, 470], [44, 420]],
      lights: [...THINGS.filter((t) => t.kind === 'grave').map((t) => [t.x + (t.seed % 2 ? 15 : -13), t.y - 8, 20, '#ffa046', 1]), ...THINGS.filter((t) => t.kind === 'lamp').map((t) => [t.x + 12, t.y - 37, 50, '#ffa046', 0]), [262, 146, 44, '#ffa046', 0], [230, 140, 32, '#ffa046', 0]],
    });
  }
  const GLOW = { balete: '#ff7850', shrine: '#a08cff', marsh: '#6ec8ff' }, SEA = { coast: ['#4c98c8', '#b8f0f4'], beach: ['#58b0c8', '#e0fff8'], marsh: ['#3c7c80', '#8cccc0'], river: ['#6cc0e0', '#d8fcff'], roots: ['#58b898', '#c0f4d0'] };
  for (const [name, map] of Object.entries(PLACES)) {
    const sheet = open(arena(`${name}-things`), { pink: true }), { things } = map, used = new Map(), W = WORLD.w, H = WORLD.h;
    const frame = (kind, n) => { const key = `${kind}|${n}`; if (!used.has(key)) { const [x, y] = map.slots[key], [w, u, d] = KIND[kind].box; used.set(key, [cut(sheet, x, y, w * 2, u + d)]); } return key; };
    const stands = things.map((t) => ({ kind: t.kind, x: t.x, y: t.y, seed: t.seed, frames: KIND[t.kind].frames ? Array.from({ length: KIND[t.kind].frames }, (_, i) => frame(t.kind, i)) : [frame(t.kind, t.seed)] }));
    const lights = things.flatMap((t) => (t.kind === 'gate' && t.seed ? [] : KIND[t.kind].light ?? []).map(([dx, dy, r, color, flame]) => [t.x + dx, t.y + dy, r, color === 'fire' ? (name === 'sky' ? '#82aaff' : '#ffa046') : color === 'moon' ? '#becdff' : GLOW[name] ?? '#78e1eb', flame ?? 0]));
    const glints = [], shore = []; let bits = null;
    if (SEA[name]) {
      for (let i = 0; i < 1500 && glints.length < 230; i++) { const x = hash(i + 0.3) * 960, y = hash(i + 0.7) * 576; if (wet(map, x, y) > 10) glints.push([round(x), round(y), round(hash(i + 0.9) * 9), 5 + Math.floor(hash(i + 0.1) * 12)]); }
      if (map.sea) for (let x = 0; x < 960; x += 3) { let y = map.sea + 60; while (y > 60 && wet(map, x, y) <= 0) y -= 2; shore.push(y); }
      const b = Buffer.alloc(Math.ceil((W / 2) * (H / 2) / 8)); for (let y = 0; y < H / 2; y++) for (let x = 0; x < W / 2; x++) if (wet(map, x * 2, y * 2) > 1 && !(name === 'river' && Math.abs(x * 2 - 250) < 27 && y * 2 < 272)) { const i = y * (W / 2) + x; b[i >> 3] |= 1 << (i & 7); } bits = b.toString('base64');
    }
    const kinds = Object.fromEntries([...new Set(things.map((t) => t.kind))].map((k) => { const { box, sway, solid, feet, drift } = KIND[k]; return [k, { box, sway, solid, feet, drift }]; }));
    write(name, shaded(open(arena(`${name}-ground`)), things, things.map((t) => KIND[t.kind].shade), 0.4), [...used], {
      bounds: map.bounds, start: map.start, kinds, stands, lights, eyes: map.eyes, fog: map.fog, corners: map.high || name === 'beach' ? 12 : name === 'palace' ? 14 : map.under ? 26 : 21, motes: map.motes, fall: map.fall, shafts: map.shafts,
      sea: SEA[name], flow: name === 'river', rain: name === 'roots', glints, shore, wet: bits, breath: name === 'sky' ? [480, 330] : name === 'shrine' ? [480, 372] : undefined,
    });
  }
};
/** All monsters with every movement. Bakunawa is painted by the game itself, except where he only waits. */
JOBS.foes = async () => {
  const { facts, COLUMNS } = await import('../preview/monsters/monsters.mjs'), { execFile } = await import('node:child_process'), { mkdtempSync, rmSync } = await import('node:fs'), { tmpdir } = await import('node:os'), all = facts(), folder = mkdtempSync(`${tmpdir()}/foes-`), names = Object.keys(all), queue = ['kapre', 'siyokoy', ...names].filter((n, i, l) => l.indexOf(n) === i && n !== 'bakunawa');
  await Promise.all([1, 2, 3, 4].map(async () => { for (let n = queue.shift(); n; n = queue.shift()) await new Promise((done, fail) => execFile('node', [from('monsters/draw.mjs'), n, folder], (e) => (e ? fail(e) : done()))); }));
  for (const name of names) {
    if (name === 'bakunawa') continue;
    const { size, clips } = all[name], sheet = open(`${folder}/${name}.png`), n = Object.values(clips).reduce((a, b) => a + b, 0);
    console.log(name, ...pack(out(`fights/${name}-foe`), Array.from({ length: n }, (_, i) => [String(i), [cut(sheet, (i % COLUMNS) * size, Math.floor(i / COLUMNS) * size, size, size)]])));
  }
  rmSync(folder, { recursive: true });
  writeFileSync(new URL('../src/data/foeArt.json', import.meta.url), `${JSON.stringify(all, null, 1)}\n`);
};
// The previews share one list of things and change it when they load, so every job runs alone.
const wanted = process.argv.slice(2), jobs = wanted.length ? wanted : Object.keys(JOBS);
if (jobs.length === 1) await JOBS[jobs[0]](); else for (const name of jobs) { const { status } = spawnSync(process.execPath, [process.argv[1], name], { stdio: 'inherit' }); if (status) process.exit(status); }
const size = (dir) => readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(`${dir}/${e.name}`) : statSync(`${dir}/${e.name}`).size), 0); console.log('all new art:', (size(out('')) / 1e6).toFixed(1), 'MB');
