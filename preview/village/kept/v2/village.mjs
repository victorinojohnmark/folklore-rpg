// The village: the same map as in the game, with new pictures. MAPS.day and MAPS.night are the same place in two lights.
import { KIND, make } from './places.mjs';
import { GROUND, OBJECTS, SOLID } from './map.mjs';
export const TILE = 16, WORLD = { w: 768, h: 576 };
/** Pictures have two dots for each game pixel. Boxes and lights are in dots. */
export const FINE = 2;
Object.assign(KIND, {
  home: { box: [150, 262, 26], shade: 118, light: [[-54, -62, 74, 'fire'], [54, -62, 74, 'fire'], [24, -78, 60, 'fire']] }, house: { box: [160, 280, 32], shade: 126, light: [[-36, -66, 80, 'fire'], [50, -50, 70, 'fire']] }, shop: { box: [162, 318, 14], shade: 130, light: [[-98, -104, 90, 'fire'], [98, -104, 90, 'fire'], [0, -40, 110, 'fire']] },
  counter: { box: [98, 96, 12], shade: 88 }, forge: { box: [128, 236, 16], shade: 108, light: [[-47, -26, 140, 'fire', 1]] }, stonewell: { box: [64, 90, 18], shade: 56 }, notice: { box: [52, 118, 12], shade: 34 }, kalesa: { box: [130, 134, 22], shade: 96, light: [[4, -78, 60, 'fire']] }, garden: { box: [120, 92, 18], shade: 0 }, flags: { box: [130, 166, 16], shade: 0, sway: 1.4 },
  roadlamp: { box: [28, 122, 14], shade: 20, light: [[0, -82, 150, 'fire']] }, rail: { box: [46, 60, 14], shade: 36 }, panel: { box: [74, 102, 14], shade: 60 }, hedge: { box: [92, 90, 12], shade: 76, sway: 0.7 }, shrub: { box: [68, 80, 14], shade: 44, sway: 0.6 }, fern: { box: [52, 54, 20], shade: 22, sway: 0.8 }, blooms: { box: [36, 42, 16], shade: 16, sway: 0.8 }, steprock: { box: [36, 32, 10], shade: 22 },
  potplant: { box: [44, 76, 12], shade: 20, sway: 0.7 }, bigpalm: { box: [140, 270, 24], shade: 60, sway: 3 }, lowpalm: { box: [100, 150, 28], shade: 44, sway: 2 }, plantain: { box: [92, 140, 24], shade: 44, sway: 1.6 }, stalks: { box: [96, 262, 26], shade: 60, sway: 2.6 }, tree: { box: [130, 236, 22], shade: 92, sway: 1 },
  bangka: { box: [118, 68, 34], shade: 0, bob: 1 }, laundry: { box: [108, 118, 12], shade: 56, sway: 2.4 }, coop: { box: [66, 118, 20], shade: 48 }, dryfish: { box: [72, 78, 12], shade: 36 }, haystack: { box: [66, 112, 20], shade: 52 }, signpost: { box: [48, 90, 18], shade: 20 }, jarset: { box: [50, 50, 20], shade: 38 }, hen: { box: [28, 46, 10], shade: 0 }, dog: { box: [44, 66, 12], shade: 0 },
});
const NAMED = { kubo: ['home', 0], store: ['shop', 0], 'store-counter': ['counter', 0], forge: ['forge', 0], 'stone-well': ['stonewell', 0], notice: ['notice', 0], kalesa: ['kalesa', 0], 'garden-bed': ['garden', 0], banderitas: ['flags', 0], 'road-lamp': ['roadlamp', 0], 'wood-fence': ['rail', 0], 'garden-bush': ['hedge', 0], 'leaf-pot': ['potplant', 0], 'big-palm': ['bigpalm', 0], 'small-palm': ['lowpalm', 0], 'boat-red': ['bangka', 0], 'boat-brown': ['bangka', 1] };
const count = {}, things = [];
for (const [name, type, x, y] of OBJECTS) {
  if (name === 'long-hut') { things.push(['house', x, y, x > 660 ? 2 : x < 300 ? 1 : 0]); continue; }
  if (name === 'village-sign') { things.push(['signpost', x, y + 10]); continue; }
  if (!NAMED[name] || !['prop', 'repair'].includes(type)) continue;
  const [kind, v] = NAMED[name], n = (count[kind] = (count[kind] ?? -1) + 1); things.push([kind, x, kind === 'shop' ? y - 20 : y, ['potplant', 'hedge', 'bigpalm', 'rail'].includes(kind) ? n % 3 : ['lowpalm'].includes(kind) ? n % 2 : v]);
}
// Thick green at the edges, where the game has trunks and banana leaves.
const add = (kind, x, y, v = 0) => things.push([kind, x, y, v]), r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
SOLID.forEach((row, y) => row.forEach((t, x) => { const X = x * 16 + 8, Y = y * 16 + 16, k = r(x * 7 + y * 13); if (t === 24) add('plantain', X, Y, x % 2);
  if (t !== 5) return;
  if (y === 1) { if (x % 5 === 1) add(['tree', 'bigpalm', 'stalks', 'tree', 'plantain'][(x * 3) % 5], X, Y - 4 + k * 6, x % 2); else if (x % 2) add('shrub', X, Y + 2 + k * 3, x % 3); else add('fern', X, Y + 8, x % 3); }
  if (x === 47 && y > 1 && y < 35) { if (y % 5 === 2) add(['tree', 'bigpalm', 'plantain', 'stalks'][(y * 3) % 4], X + 4, Y, y % 2); else if (y % 2) add('shrub', X - 2, Y, y % 3); }
  if (y === 35) { if (x % 6 === 2) add(['plantain', 'lowpalm'][x % 4 ? 1 : 0], X, Y + 4, x % 2); else if (x % 2) add('shrub', X, Y + 4, x % 3); } }));
// Daily life, and bamboo walls behind and beside the houses.
for (const t of [['laundry', 700, 132, 0], ['coop', 336, 552, 0], ['dryfish', 168, 238, 0], ['jarset', 708, 296, 0], ['haystack', 736, 478, 1], ['tree', 316, 84, 1], ['tree', 626, 100, 0], ['laundry', 206, 546, 1], ['panel', 176, 262, 0], ['panel', 326, 288, 1], ['panel', 584, 252, 0], ['panel', 344, 452, 1], ['panel', 236, 452, 0], ['panel', 184, 140, 1], ['steprock', 346, 176, 0], ['steprock', 150, 470, 2]]) things.push(t);
/** How close a place is to one kind of tile, in pixels: above 0 is inside. */
export const inside = (set, x, y) => { let sum = 0, all = 0; const tx = Math.floor(x / 16), ty = Math.floor(y / 16); for (let j = ty - 2; j <= ty + 2; j++) for (let i = tx - 2; i <= tx + 2; i++) { const d = Math.hypot(x - i * 16 - 8, y - j * 16 - 8), w = Math.max(0, 1 - d / 21) ** 1.5; if (!w) continue; all += w; if (set.has(GROUND[Math.max(0, Math.min(35, j))][Math.max(0, Math.min(47, i))])) sum += w; } return (sum / all - 0.5) * 26; };
export const SET = { water: new Set([4]), sand: new Set([4, 16, 84, 22]), wet: new Set([4, 84, 22]), path: new Set([3, 52]), rice: new Set([10]) };
const DAY = { INK: [0x1c1216, 0x0a2a24], GRASS: [0x2c7434, 0x4a9a38, 0x74b844, 0x94d050, 0xbce468, 0xe8f490], PATH: [0x9c6c38, 0xc89450, 0xe4b870, 0xf0cc8c, 0xfce4b4], SAND: [0xa87848, 0xd8a868, 0xf0cc90, 0xfce8bc], WATER: [0x1048a0, 0x1870d0, 0x2094ec, 0x4cbcf8, 0xb0ecff], THATCH: [0x4c2a1c, 0x865228, 0xb47c38, 0xd8a454, 0xecc070, 0xfce098], WOOD: [0x2a1818, 0x4c2c22, 0x74462c, 0x9c663c, 0xc48c54, 0xe8bc7c], BARK: [0x281818, 0x503428, 0x805438, 0xb07c4c, 0xd8ac74], LEAF: [0x0a2c2c, 0x0e4c38, 0x1c7840, 0x3ca044, 0x74c44c, 0xc0e868], PALM: [0x08302c, 0x0c5444, 0x108048, 0x2ca848, 0x70cc48, 0xd0ec6c], STONE: [0x2c2c3c, 0x54586c, 0x888c98, 0xbcbcb8, 0xece8d8], CLAY: [0x481818, 0x8c3824, 0xc8602c, 0xec9048, 0xfcc880], RED: [0x58101c, 0x9c2028, 0xd83c3c, 0xf46c54, 0xfcd08c], CLOTH: [0x6c5c5c, 0xb09c88, 0xe0ccac, 0xf8ecd0, 0xffffff], GOLD: [0x6c3810, 0xb87418, 0xf0ac28, 0xfcd458, 0xfff4b0], BLUE: [0x142850, 0x1c4c88, 0x2c80c0, 0x5cb4e0, 0xc0ecf8], PINKS: [0x6c1844, 0xb83868, 0xec6c90, 0xfca8b4, 0xffe8e0], WINDOW: [0x101c3c, 0x184474, 0x2888c8, 0x58c0f0, 0xd0f4ff], DARK: [0x140e18, 0x2c1c20, 0x4c3028, 0x6c4834], FIRE: [0xa8300c, 0xe8641c, 0xfca030, 0xfcd858, 0xfffce0], IRON: [0x20202c, 0x44485c, 0x7c8498, 0xb8c0cc, 0xf4f8fc] };
/** Night like the concept: everything turns deep blue and purple. The lamps bring the day colors back (page.ts). */
const night = (c) => { const r = c >> 16, g = (c >> 8) & 255, b = c & 255, l = r * 0.3 + g * 0.55 + b * 0.15, k = (v, m, a) => Math.max(0, Math.min(255, Math.round((v * 0.8 + l * 0.2) * m + a))); return (k(r, 0.27, 2) << 16) | (k(g, 0.31, 6) << 8) | k(b, 0.56, 32); };
const NIGHT = Object.fromEntries(Object.entries(DAY).map(([k, v]) => [k, v.map(night)])); Object.assign(NIGHT, { INK: [0x0c0a1c, 0x081428], WINDOW: [0x8c3410, 0xd87020, 0xfcb03c, 0xfcdc70, 0xfff8d0], FIRE: DAY.FIRE });
// Small plants on every free piece of grass, but never on a road, in a field or in front of a door.
const near = (x, y) => things.some(([k, a, b]) => { const [w] = KIND[k].box; return Math.abs(a - x) < w * 0.42 + 9 && y > b - 16 && y < b + 20; }) || OBJECTS.some(([, t, a, b]) => ['npc', 'point', 'exit', 'crop', 'find', 'gate', 'chest', 'tidestone', 'look'].includes(t) && Math.hypot(a - x, b - y) < 30);
for (let i = 0, n = 0; i < 1400 && n < 130; i++) { const x = 100 + r(i + 0.3) * 640, y = 44 + r(i + 0.7) * 512; if (inside(SET.path, x, y) > -5 || inside(SET.path, x, y - 14) > -3 || inside(SET.sand, x, y) > -5 || (x > 436 && x < 604 && y > 436 && y < 544) || near(x, y)) continue; const k = r(i + 0.1); add(k < 0.36 ? 'blooms' : k < 0.72 ? 'fern' : k < 0.9 ? 'shrub' : 'steprock', Math.round(x), Math.round(y), Math.floor(r(i + 0.9) * (k < 0.36 ? 4 : 3))); n++; }
const base = { title: 'Baryo', world: { w: WORLD.w * FINE, h: WORLD.h * FINE }, sheet: [2048, 1240] };
// Animals. Each number is one picture: they are not on the map, the page moves them.
const ANIMALS = [...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => ['hen', 0, 0, n]), ...[0, 1, 2, 3, 4].map((n) => ['dog', 0, 0, n])]; 
base.things = [...things.map(([k, x, y, v]) => [k, x * FINE, y * FINE, v]), ...ANIMALS];
export const MAPS = { day: make({ ...base, day: true, ramps: DAY, ambient: [0.5, 0.52, 0.58], sun: [0xfff0d0, 0.72] }), night: make({ ...base, day: false, glow: 0.42, ramps: NIGHT, ambient: [0.44, 0.48, 0.6], sun: [0xb8ccff, 0.7] }) };
for (const map of Object.values(MAPS)) map.things = map.things.filter((t) => t.kind !== 'hen' && t.kind !== 'dog');
