// The village: the same map as in the game, with new pictures. MAPS.day and MAPS.night are the same place in two lights.
import { KIND, make } from './places.mjs';
import { GROUND, OBJECTS, SOLID } from './map.mjs';
export const TILE = 16, WORLD = { w: 768, h: 576 };
Object.assign(KIND, {
  well: { box: [30, 64, 6], shade: 24 }, home: { box: [82, 142, 14], shade: 74, light: [[-39, -56, 38, 'fire'], [38, -56, 38, 'fire'], [16, -52, 34, 'fire']] }, house: { box: [84, 142, 16], shade: 74, light: [[-24, -52, 42, 'fire'], [24, -44, 36, 'fire']] }, shop: { box: [80, 160, 8], shade: 68, light: [[-50, -48, 44, 'fire'], [50, -48, 44, 'fire']] },
  counter: { box: [50, 44, 8], shade: 40 }, forge: { box: [66, 120, 10], shade: 54, light: [[-24, -18, 56, 'fire', 1]] }, notice: { box: [28, 62, 6], shade: 16 }, kalesa: { box: [66, 68, 12], shade: 46, light: [[2, -38, 26, 'fire']] }, garden: { box: [60, 46, 10], shade: 0 }, flags: { box: [66, 84, 8], shade: 0, sway: 1.4 },
  rail: { box: [24, 30, 6], shade: 16 }, panel: { box: [36, 50, 6], shade: 28 }, hedge: { box: [44, 36, 6], shade: 34, sway: 0.7 }, shrub: { box: [30, 28, 8], shade: 18, sway: 0.6 }, fern: { box: [26, 24, 6], shade: 10, sway: 0.8 }, blooms: { box: [18, 20, 6], shade: 8, sway: 0.8 }, potplant: { box: [24, 40, 6], shade: 10, sway: 0.7 }, bigpalm: { box: [74, 142, 8], shade: 28, sway: 3 }, lowpalm: { box: [54, 80, 8], shade: 22, sway: 2 },
  bangka: { box: [58, 34, 18], shade: 0, bob: 1 }, laundry: { box: [54, 58, 6], shade: 26, sway: 2.4 }, coop: { box: [34, 58, 10], shade: 24 }, dryfish: { box: [34, 40, 6], shade: 18 }, haystack: { box: [30, 54, 6], shade: 26 }, signpost: { box: [24, 46, 8], shade: 10 }, hen: { box: [15, 24, 5], shade: 0 }, dog: { box: [23, 34, 6], shade: 0 },
});
const NAMED = { kubo: ['home', 0], store: ['shop', 0], 'store-counter': ['counter', 0], forge: ['forge', 0], 'stone-well': ['well', 0], notice: ['notice', 0], kalesa: ['kalesa', 0], 'garden-bed': ['garden', 0], banderitas: ['flags', 0], 'road-lamp': ['lamp', 0], 'wood-fence': ['rail', 0], 'garden-bush': ['hedge', 0], 'leaf-pot': ['potplant', 0], 'big-palm': ['bigpalm', 0], 'small-palm': ['lowpalm', 0], 'boat-red': ['bangka', 0], 'boat-brown': ['bangka', 1] };
const count = {}, things = [];
for (const [name, type, x, y] of OBJECTS) {
  if (name === 'long-hut') { things.push(['house', x, y, x > 660 ? 2 : x < 300 ? 1 : 0]); continue; }
  if (name === 'village-sign') { things.push(['signpost', x, y + 10]); continue; }
  if (!NAMED[name] || !['prop', 'repair'].includes(type)) continue;
  const [kind, v] = NAMED[name], n = (count[kind] = (count[kind] ?? -1) + 1); things.push([kind, x, kind === 'shop' ? y - 20 : y, ['potplant', 'hedge', 'bigpalm', 'rail'].includes(kind) ? n % 3 : ['lowpalm'].includes(kind) ? n % 2 : v]);
}
// Thick green at the edges, where the game has trunks and banana leaves.
const add = (kind, x, y, v = 0) => things.push([kind, x, y, v]), r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
SOLID.forEach((row, y) => row.forEach((t, x) => { const X = x * 16 + 8, Y = y * 16 + 16, k = r(x * 7 + y * 13); if (t === 24) add('banana', X, Y, x % 2);
  if (t !== 5) return;
  if (y === 1) { if (x % 3 !== 2) add(x % 9 === 4 ? 'bamboo' : x % 9 === 7 ? 'banana' : 'tree', X, Y - 2 + k * 10, (x * 5) % 11); else add('shrub', X, Y + 6 + k * 4, x % 3); }
  if (x === 47 && y > 1 && y < 35) { if (y % 3 === 0) add(y % 4 === 0 ? 'bamboo' : y % 4 === 1 ? 'banana' : 'tree', X + 6 - k * 9, Y, (y * 5) % 11); else add('shrub', X - 4 - k * 5, Y, y % 3); }
  if (y === 35) { if (x % 5 === 2) add(X > 420 && X < 620 ? 'shrub' : ['banana', 'lowpalm', X > 640 ? 'tree' : 'lowpalm'][x % 3], X, Y + 14, x % 2); else if (x % 2) add('shrub', X, Y + 5, x % 3); } }));
// Daily life, and bamboo walls behind and beside the houses.
for (const t of [['laundry', 700, 132, 0], ['coop', 336, 552, 0], ['dryfish', 168, 238, 0], ['jars', 708, 296, 0], ['haystack', 736, 478, 1], ['tree', 316, 84, 1], ['tree', 626, 100, 0], ['laundry', 206, 546, 1], ['panel', 176, 262, 0], ['panel', 326, 288, 1], ['panel', 584, 252, 0], ['panel', 344, 452, 1], ['panel', 236, 452, 0], ['panel', 184, 140, 1], ['rock', 346, 176, 0], ['rock', 150, 470, 2]]) things.push(t);
/** How close a place is to one kind of tile, in pixels: above 0 is inside. */
export const inside = (set, x, y) => { let sum = 0, all = 0; const tx = Math.floor(x / 16), ty = Math.floor(y / 16); for (let j = ty - 2; j <= ty + 2; j++) for (let i = tx - 2; i <= tx + 2; i++) { const d = Math.hypot(x - i * 16 - 8, y - j * 16 - 8), w = Math.max(0, 1 - d / 21) ** 1.5; if (!w) continue; all += w; if (set.has(GROUND[Math.max(0, Math.min(35, j))][Math.max(0, Math.min(47, i))])) sum += w; } return (sum / all - 0.5) * 26; };
export const SET = { water: new Set([4]), sand: new Set([4, 16, 84, 22]), wet: new Set([4, 84, 22]), path: new Set([3, 52]), rice: new Set([10]) };
/** Night has the barrio arena's own colors (BASE in paint.js). These are only the ones it does not have. */
const NIGHT = { SAND: [0x2a2028, 0x50403c, 0x867056, 0xc0a87c], WATER: [0x0a1428, 0x14304c, 0x28587c, 0x78b0b8], RED: [0x240c18, 0x5c2028, 0x9c4038, 0xd08460], GOLD: [0x2c1a18, 0x684420, 0xa87c34, 0xdcbc6c], BLUE: [0x10182c, 0x243c58, 0x40688c, 0x84acb8] };
/** The color families this painter may use. */
export const USED = ['GRASS', 'DIRT', 'BARK', 'LEAF', 'DEEP', 'THATCH', 'WOOD', 'STONE', 'CLAY', 'BANANA', 'WAX', 'FIRE', 'SAND', 'WATER', 'RED', 'GOLD', 'BLUE'];
const ARENA = { GRASS: [0x0f1c20, 0x1f3a34, 0x3a5c42, 0x6b8a58], DIRT: [0x1c1620, 0x3e3034, 0x6a5348, 0x9c8264], BARK: [0x120e18, 0x2f2630, 0x5a4a4a, 0x94806c], LEAF: [0x08161c, 0x143430, 0x2a5a44, 0x5c8c58], DEEP: [0x060e18, 0x0e2228, 0x1c3c38, 0x3a6450], THATCH: [0x1e1618, 0x4c3a2c, 0x86693f, 0xc4a266], WOOD: [0x18121a, 0x40302e, 0x74543e, 0xb08a5c], STONE: [0x1c1e2c, 0x444a58, 0x747c84, 0xb4bab4], CLAY: [0x24101a, 0x5a2c28, 0x9a5038, 0xd48c58], BANANA: [0x0a2020, 0x1c4a34, 0x4a7c3c, 0xa0b854], WAX: [0x6a5a50, 0xb4a488, 0xe8dcb8, 0xfff8e0] };
/** Day is the same paint in a warm morning light. */
const morning = (c) => { const k = (v, m, a) => Math.min(255, Math.round(v * m + a)); return (k(c >> 16, 1.3, 12) << 16) | (k((c >> 8) & 255, 1.27, 10) << 8) | k(c & 255, 1.12, 6); };
const DAY = Object.fromEntries(Object.entries({ ...ARENA, ...NIGHT }).map(([k, r]) => [k, r.map(morning)])); Object.assign(DAY, { BANANA: [0x12302c, 0x245838, 0x467a3e, 0x86a450], GRASS: [0x16302c, 0x2c5240, 0x52804c, 0x98b468], WATER: [0x16324c, 0x285c78, 0x4c94a0, 0xb0dccc] });
// Small plants on every free piece of grass, but never on a road, in a field or in front of a door.
for (const [k] of things) if (!KIND[k]) throw new Error('no kind ' + k);
const near = (x, y) => things.some(([k, a, b]) => { const w = KIND[k].box[0]; return Math.abs(a - x) < w * 0.84 + 9 && y > b - 16 && y < b + 20; }) || OBJECTS.some(([, t, a, b]) => ['npc', 'point', 'exit', 'crop', 'find', 'gate', 'chest', 'tidestone', 'look'].includes(t) && Math.hypot(a - x, b - y) < 30);
for (let i = 0, n = 0; i < 1400 && n < 130; i++) { const x = 100 + r(i + 0.3) * 640, y = 44 + r(i + 0.7) * 512; if (inside(SET.path, x, y) > -5 || inside(SET.path, x, y - 14) > -3 || inside(SET.sand, x, y) > -5 || (x > 436 && x < 604 && y > 436 && y < 544) || near(x, y)) continue; const k = r(i + 0.1); add(k < 0.36 ? 'blooms' : k < 0.72 ? 'fern' : k < 0.9 ? 'shrub' : 'rock', Math.round(x), Math.round(y), Math.floor(r(i + 0.9) * (k < 0.36 ? 4 : 3))); n++; }
const base = { title: 'Baryo', world: WORLD, sheet: [400, 200] };
// Animals. Each number is one picture: they are not on the map, the page moves them.
const ANIMALS = [...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => ['hen', 0, 0, n]), ...[0, 1, 2, 3, 4].map((n) => ['dog', 0, 0, n])]; 
base.things = ANIMALS;
export const MAPS = { day: make({ ...base, day: true, ramps: DAY, ambient: [0.54, 0.56, 0.58], sun: [0xffe2b0, 0.8] }), night: make({ ...base, day: false, ramps: NIGHT, ambient: [0.34, 0.42, 0.6], sun: [0xb8ccff, 0.75] }) };
/** The animals have one sheet (slots). Everything else is painted in its place; pictures that would touch go into different passes, like in aswang.layout.mjs. */
const boxed = (t) => { const [w, u, d] = KIND[t.kind].box; return [t.x - w, t.y - u, t.x + w, t.y + d]; }, touch = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const placed = things.map(([kind, x, y, seed = 0]) => ({ kind, x, y, seed })); for (const t of placed) { let n = 0; while (placed.some((o) => o !== t && o.pass === n && touch(boxed(o), boxed(t)))) n++; t.pass = n; }
export const PASSES = 1 + Math.max(...placed.map((t) => t.pass)); for (const map of Object.values(MAPS)) map.things = placed;
/** Lamps for the painter: place, size, power. Softer than the barrio's, because many lamps stand close together here. */
export const LAMPS = placed.flatMap(({ kind, x, y }) => ({ lamp: [[x + 14, y - 10, 110, 0.24]], home: [[x, y + 10, 110, 0.2]], house: [[x + 14, y + 10, 110, 0.2]], shop: [[x, y - 10, 120, 0.22]], forge: [[x - 24, y + 4, 74, 0.3]] })[kind] ?? []);
