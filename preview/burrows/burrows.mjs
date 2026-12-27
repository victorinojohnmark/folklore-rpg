// The four lungga: small burrows in the forest, one room each, the same as in the game, with new pictures. Each has its own earth and its own story.
import { MANY as CAVE } from './cave.mjs';
import { KIND, make } from './places.mjs';
import { ROOMS } from './rooms.mjs';
import { NIGHT, USED as BASE } from './style.mjs';
Object.assign(KIND, {
  honey: { box: [16, 24, 6], shade: 12, light: [[0, -8, 26, 'fire']] }, cane: { box: [26, 98, 6], shade: 16 }, shoot: { box: [12, 26, 5], shade: 8 }, chime: { box: [24, 48, 4], shade: 0 }, straw: { box: [34, 24, 9], shade: 24 }, shiny: { box: [18, 18, 7], shade: 12, light: [[0, -5, 18, 'fire']] }, bones: { box: [18, 14, 7], shade: 9 },
  husks: { box: [28, 30, 8], shade: 22 }, palmroot: { box: [26, 70, 7], shade: 17 }, ash: { box: [28, 22, 10], shade: 0, light: [[0, -5, 44, 'fire', 1]] }, cup: { box: [10, 12, 5], shade: 6 }, shroom: { box: [18, 40, 6], shade: 12, light: [[0, -20, 34, 'moon']] }, mat: { box: [36, 20, 13], shade: 0 }, candle: { box: [10, 20, 5], shade: 6, light: [[0, -13, 36, 'fire', 1]] },
  comb: { box: [30, 56, 6], shade: 0, light: [[0, -28, 50, 'fire']] }, jar: { box: [13, 30, 5], shade: 11 }, crack: { box: [30, 38, 6], shade: 0 },
});
if (new URLSearchParams(globalThis.location?.search ?? '').get('village') === 'pieces') for (const kind of Object.values(KIND)) delete kind.light;
const RAMPS = { ...NIGHT, STONE: [0x221c34, 0x4a4460, 0x807a94, 0xc8c4d4], CANE: [0x1c2c24, 0x48683a, 0x90a84c, 0xe0ec98], LEAF: [0x12261f, 0x2a5240, 0x588a50, 0xb4d078], GOLD: [0x4c2410, 0xac5e14, 0xf2aa2c, 0xffec98], MUSH: [0x1c4070, 0x3080b0, 0x7cd8e8, 0xecffff], CLOTH: [0x54486c, 0xa498ac, 0xe0d4c8, 0xfffaea], CLAY: [0x341820, 0x7c3c2c, 0xc07044, 0xf4b880], THATCH: [0x2c1c18, 0x6c4c28, 0xb48c44, 0xf4dc90], SHELL: [0x4c4460, 0x9c94a8, 0xdcd4d4, 0xfffcf0] };
/** The earth of each burrow. */
const EARTH = {
  'lungga-bamboo': { DIRT: [0x1e1c1e, 0x443c30, 0x766848, 0xb8a874], BARK: [0x1c1a1c, 0x4a4030, 0x82704c, 0xc8b484], GRASS: [0x1a2820, 0x2e4c34, 0x54764a, 0x98b068], DEEP: [0x0c1014, 0x1a2424, 0x30443a, 0x5c7858], ambient: [0.44, 0.46, 0.44], sun: [0xf0ecc0, 0.62] },
  'lungga-cogon': { DIRT: [0x241620, 0x50303a, 0x8a5848, 0xcc9870], BARK: [0x221620, 0x54343a, 0x8c5e4c, 0xccA07c], GRASS: [0x2c1c20, 0x584028, 0x8c7038, 0xccac60], DEEP: [0x100a16, 0x241628, 0x46283c, 0x7c4c58], ambient: [0.44, 0.38, 0.48], sun: [0xffd8b0, 0.6] },
  'lungga-palms': { DIRT: [0x1c181e, 0x40363a, 0x74645a, 0xb4a08c], BARK: [0x1e1618, 0x523830, 0x8c6448, 0xccA078], GRASS: [0x1c2020, 0x38443c, 0x606c50, 0x9ca478], DEEP: [0x0c0a10, 0x1c1a22, 0x342e38, 0x5c5460], ambient: [0.42, 0.41, 0.46], sun: [0xffe0b8, 0.6] },
  'lungga-deep': { DIRT: [0x181830, 0x343454, 0x5c5c84, 0x9c9cc0], BARK: [0x1a1630, 0x3c3450, 0x6c5c7c, 0xacA0b8], GRASS: [0x142434, 0x244454, 0x447478, 0x84b4a4], DEEP: [0x0a0a1c, 0x161a34, 0x283454, 0x4c6488], ambient: [0.4, 0.42, 0.56], sun: [0xccd8ff, 0.6] },
};
export const USED = [...new Set([...BASE, 'MUSH', 'CLOTH', 'GOLD', 'SHELL', 'CANE'])];
const TAKE = ['rock', 'gems', 'bars', 'sidebars', 'box', 'boxopen', 'plate', 'pushstone', 'cradle'];
export const MANY = { ...Object.fromEntries(TAKE.map((k) => [k, CAVE[k]])), crack: 1, honey: 1, cane: 3, shoot: 2, chime: 2, straw: 2, shiny: 3, bones: 2, husks: 2, palmroot: 3, ash: 1, cup: 2, shroom: 3, mat: 1, candle: 1, comb: 1, jar: 2 };
/** What makes each burrow its own place. `trails`: worn earth. */
export const LOOK = {
  'lungga-bamboo': { title: 'Burrow of Whispers', trails: [[[240, 272], [240, 170], [120, 118]], [[240, 170], [390, 110]], [[240, 180], [366, 226]]], canes: [[[16, 92], [90, 86], [150, 104], [236, 92], [330, 112], [464, 84]], [[16, 214], [90, 226], [150, 208], [206, 226]], [[290, 40], [300, 80], [280, 120], [296, 160]], [[420, 36], [432, 76], [464, 122]]], add: [['cane', 46, 44, 0], ['cane', 150, 42, 1], ['cane', 296, 42, 2], ['cane', 452, 46, 0], ['chime', 100, 40, 0], ['chime', 244, 40, 1], ['chime', 372, 40, 0], ['shoot', 40, 150, 0], ['shoot', 60, 240, 1], ['shoot', 440, 150, 1], ['shoot', 180, 236, 0], ['shoot', 384, 44, 1]] },
  'lungga-cogon': { title: 'Hungry Burrow', trails: [[[240, 272], [240, 60]], [[60, 170], [420, 160]]], straw: [[240, 62, 92, 30], [66, 104, 44, 22], [414, 108, 46, 22], [80, 230, 40, 18], [404, 234, 44, 18]], claws: 1, add: [['cradle', 72, 116, 0], ['cradle', 410, 118, 0], ['straw', 178, 62, 0], ['straw', 318, 64, 1], ['shiny', 200, 74, 0], ['shiny', 262, 80, 1], ['shiny', 304, 82, 2], ['bones', 150, 100, 0], ['bones', 336, 140, 1], ['bones', 130, 176, 1], ['bones', 300, 206, 0], ['bones', 60, 206, 0], ['jar', 370, 60, 0], ['jar', 116, 62, 1]] },
  'lungga-palms': { title: 'Smoky Burrow', trails: [[[240, 272], [240, 180], [80, 120]], [[240, 180], [360, 228]], [[240, 180], [240, 70]]], soot: [[300, 118, 60, 34], [372, 226, 70, 40]], threads: 1, add: [['palmroot', 60, 50, 0], ['palmroot', 180, 48, 1], ['palmroot', 352, 50, 2], ['palmroot', 450, 46, 0], ['ash', 300, 122, 0], ['husks', 130, 82, 0], ['husks', 60, 178, 1], ['cup', 264, 134, 0], ['cup', 338, 134, 1], ['cup', 156, 92, 1], ['jar', 336, 200, 1]] },
  'lungga-deep': { title: 'Empty Burrow', trails: [[[240, 272], [240, 170], [300, 128]], [[240, 170], [144, 128], [144, 60]], [[144, 60], [380, 60]]], circle: [240, 186, 62, 28], hive: 1, add: [['mat', 380, 150, 0], ['candle', 336, 146, 0], ['jar', 424, 142, 1], ['shroom', 40, 130, 0], ['shroom', 60, 240, 1], ['shroom', 440, 236, 2]], secret: [['comb', 96, 48, 0], ['comb', 280, 46, 0], ['comb', 420, 48, 0], ['shroom', 180, 44, 1], ['jar', 354, 44, 0]] },
};
export const ROCKS = new Set([42, 43, 46]);
/** In the Empty Burrow, everything above this line is behind a false wall. */
export const HIDDEN = 96;
/** Everything that never changes in a burrow: [kind, x, y, number]. The page adds the gates, stones and chests. */
export const furnish = (id) => {
  const room = ROOMS[id], out = [...LOOK[id].add, ...(LOOK[id].secret ?? [])]; room.solid.forEach((row, y) => row.forEach((t, x) => { if (t === 48) out.push(['rock', x * 16 + 8, y * 16 + 13, (x + y) % CAVE.rock]); if (t === 45) out.push(['gems', x * 16 + 8, y * 16 + 13, x % 3]); }));
  for (const o of room.objects) if (o.type === 'gather') out.push(['honey', o.x, o.y + 5, 0]); return out;
};
const { ambient: _a, sun: _s, ...plain } = EARTH['lungga-bamboo'], base = { sheet: [1100, 520], things: Object.entries(MANY).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [kind, 0, 0, i])), day: false }, size = (id) => (ROOMS[id] ? { w: ROOMS[id].w * 16, h: ROOMS[id].h * 16 } : { w: 16, h: 16 });
export const MAPS = Object.fromEntries([...Object.keys(ROOMS), 'lungga-deep-open', 'pieces'].map((name) => { const id = name.replace(/-open$/, ''), { ambient, sun, ...earth } = EARTH[id] ?? { ...plain, ambient: [0.46, 0.45, 0.52], sun: [0xf0e8e0, 0.64] }; return [name, make({ ...base, id, open: name.endsWith('-open'), ramps: { ...RAMPS, ...earth }, ambient, sun, title: LOOK[id]?.title ?? 'Pieces', world: size(id) })]; }));
export const lampsOf = (id, open = true) => (ROOMS[id] ? [[240, 262, 110, 0.3], ...furnish(id).filter(([, , y]) => open || id !== 'lungga-deep' || y > HIDDEN).flatMap(([k, x, y]) => ({ gems: [[x, y, 64, 0.24, 'moon']], shroom: [[x, y, 64, 0.26, 'moon']], honey: [[x, y, 58, 0.3]], comb: [[x, y + 8, 110, 0.34]], ash: [[x, y, 100, 0.34]], candle: [[x, y, 84, 0.34]], shiny: [[x, y, 44, 0.24]] })[k] ?? []), ...(id === 'lungga-cogon' ? [[232, 60, 110, 0.24]] : [])] : []);
{ const name = new URLSearchParams(globalThis.location?.search ?? '').get('village') ?? ''; globalThis.burrowOpen = name.endsWith('-open'); }
export const LAMPS = lampsOf((new URLSearchParams(globalThis.location?.search ?? '').get('village') ?? '').replace(/-open$/, ''), globalThis.burrowOpen), SET = {}, inside = () => 0;
