// The village: the same map as in the game, with new pictures. MAPS.day and MAPS.night are the same place in two lights.
import { KIND, make } from './places.mjs';
import { GROUND, OBJECTS, SOLID } from './map.mjs';
export const TILE = 16, WORLD = { w: 768, h: 576 };
Object.assign(KIND, {
  home: { box: [66, 122, 12], shade: 50, light: [[-26, -46, 30, 'fire'], [26, -46, 30, 'fire']] }, house: { box: [76, 132, 14], shade: 62, light: [[-32, -44, 32, 'fire'], [4, -44, 28, 'fire']] }, shop: { box: [82, 152, 10], shade: 66, light: [[-6, -48, 62, 'fire']] },
  counter: { box: [50, 44, 8], shade: 40 }, forge: { box: [60, 104, 12], shade: 44, light: [[-24, -24, 56, 'fire', 1]] }, stonewell: { box: [32, 62, 10], shade: 24 }, notice: { box: [24, 54, 6], shade: 14 }, kalesa: { box: [62, 66, 10], shade: 46 }, garden: { box: [58, 44, 10], shade: 0 }, flags: { box: [64, 82, 8], shade: 0, sway: 1.4 },
  roadlamp: { box: [14, 56, 6], shade: 9, light: [[0, -41, 54, 'fire']] }, rail: { box: [22, 28, 6], shade: 14 }, hedge: { box: [40, 36, 8], shade: 32, sway: 0.7 }, potplant: { box: [17, 34, 6], shade: 10, sway: 0.8 }, bigpalm: { box: [66, 150, 6], shade: 26, sway: 3.4 }, lowpalm: { box: [48, 78, 6], shade: 20, sway: 2.6 },
  bangka: { box: [56, 34, 18], shade: 0, bob: 1 }, mango: { box: [58, 122, 8], shade: 40, sway: 1.4 }, laundry: { box: [54, 58, 6], shade: 26, sway: 2.4 }, coop: { box: [30, 50, 8], shade: 22 }, dryfish: { box: [32, 40, 8], shade: 18 }, sacks: { box: [28, 34, 8], shade: 18 }, haystack: { box: [30, 50, 8], shade: 24 }, signpost: { box: [22, 44, 6], shade: 10 }, jarset: { box: [28, 30, 10], shade: 16 },
});
const NAMED = { kubo: ['home', 0], store: ['shop', 0], 'store-counter': ['counter', 0], forge: ['forge', 0], 'stone-well': ['stonewell', 0], notice: ['notice', 0], kalesa: ['kalesa', 0], 'garden-bed': ['garden', 0], banderitas: ['flags', 0], 'road-lamp': ['roadlamp', 0], 'wood-fence': ['rail', 0], 'garden-bush': ['hedge', 0], 'leaf-pot': ['potplant', 0], 'big-palm': ['bigpalm', 0], 'small-palm': ['lowpalm', 0], 'boat-red': ['bangka', 0], 'boat-brown': ['bangka', 1] };
const count = {}, things = [];
for (const [name, type, x, y] of OBJECTS) {
  if (name === 'long-hut') { things.push(['house', x, y, x > 660 ? 2 : x < 300 ? 1 : 0]); continue; }
  if (name === 'village-sign') { things.push(['signpost', x, y + 10]); continue; }
  if (!NAMED[name] || !['prop', 'repair'].includes(type)) continue;
  const [kind, v] = NAMED[name], n = (count[kind] = (count[kind] ?? -1) + 1); things.push([kind, x, kind === 'shop' ? y - 20 : y, ['potplant', 'hedge', 'bigpalm', 'rail'].includes(kind) ? n % 3 : ['lowpalm'].includes(kind) ? n % 2 : v]);
}
// Trees at the edges, like the game's trunks and banana tiles.
const EDGE = ['mango', 'bamboo', 'mango', 'banana', 'bigpalm', 'mango', 'bamboo'];
SOLID.forEach((row, y) => row.forEach((t, x) => { const X = x * 16 + 8, Y = y * 16 + 16; if (t === 24) things.push(['banana', X, Y, x % 2]); if (t !== 5) return; if (y === 1 && x % 3 === 0) things.push([EDGE[(x * 5) % 7], X, Y + ((x * 7) % 9), x % 3 ? 1 : (x >> 1) % 2]); if (x === 47 && y > 1 && y < 35 && y % 3 === 0) things.push([EDGE[(y * 3) % 7], X + 6, Y, y % 2]); if (y === 35 && x % 2) things.push([x % 7 === 0 ? 'lowpalm' : x % 5 === 0 ? 'banana' : 'bush', X, Y + 8, x % 2]); }));
// Small things of daily life. They stand on free grass and do not block a road.
things.push(['laundry', 700, 132, 0], ['coop', 336, 552, 0], ['dryfish', 170, 236, 0], ['jarset', 700, 262, 0], ['haystack', 736, 478, 1], ['mango', 316, 80, 1], ['mango', 620, 100, 0], ['banana', 150, 80, 1], ['laundry', 214, 540, 1]);
/** How close a place is to one kind of tile, in pixels: above 0 is inside. */
export const inside = (set, x, y) => { let sum = 0, all = 0; const tx = Math.floor(x / 16), ty = Math.floor(y / 16); for (let j = ty - 2; j <= ty + 2; j++) for (let i = tx - 2; i <= tx + 2; i++) { const d = Math.hypot(x - i * 16 - 8, y - j * 16 - 8), w = Math.max(0, 1 - d / 21) ** 1.5; if (!w) continue; all += w; if (set.has(GROUND[Math.max(0, Math.min(35, j))][Math.max(0, Math.min(47, i))])) sum += w; } return (sum / all - 0.5) * 26; };
export const SET = { water: new Set([4]), sand: new Set([4, 16, 84, 22]), wet: new Set([4, 84, 22]), path: new Set([3, 52]), rice: new Set([10]) };
const DAY = { GRASS: [0x2c5440, 0x4a8044, 0x7cac4c, 0xbcd86c], DIRT: [0x644434, 0x9c7048, 0xcca068, 0xf0d09c], SAND: [0x8c6c54, 0xc49c6c, 0xecd098, 0xfcf0c8], BARK: [0x34242c, 0x64443c, 0x946c4c, 0xc8a06c], LEAF: [0x18403c, 0x2c6c40, 0x5ca044, 0xb4d45c], DEEP: [0x143434, 0x24583c, 0x448444, 0x84b450], THATCH: [0x5c3828, 0x9c6c38, 0xd4a450, 0xf8dc8c], WOOD: [0x3c2424, 0x74482f, 0xac7844, 0xe0b06c], STONE: [0x3c4054, 0x6c7484, 0xa0a8ac, 0xe0e4d8], CLAY: [0x54201c, 0x943c28, 0xd06c3c, 0xf4a868], BANANA: [0x1c4c38, 0x3c843c, 0x7cbc48, 0xd4ec74], WATER: [0x144474, 0x2478a4, 0x44b0c8, 0xc8f8f0], WAX: [0x9c8878, 0xd8c8a8, 0xf8ecc8, 0xfffcf0], RED: [0x5c1828, 0xa42c34, 0xe05840, 0xfca878], CLOTH: [0x7c7488, 0xb8b0b4, 0xe8dcd0, 0xfffcf0], GOLD: [0x7c401c, 0xc4802c, 0xf4bc44, 0xfff0a0], BLUE: [0x1c3868, 0x30689c, 0x5ca4d0, 0xb4e4f4], WINDOW: [0x24304c, 0x486484, 0x88b0c0, 0xdcf0e8] };
const night = (c) => { const r = c >> 16, g = (c >> 8) & 255, b = c & 255, l = r * 0.3 + g * 0.55 + b * 0.15, k = (v, m, a) => Math.min(255, Math.round((v * 0.9 + l * 0.1) * m + a)); return (k(r, 0.5, 6) << 16) | (k(g, 0.54, 8) << 8) | k(b, 0.66, 18); };
const NIGHT = Object.fromEntries(Object.entries(DAY).map(([k, v]) => [k, v.map(night)])); NIGHT.WINDOW = [0xb4541c, 0xf09c38, 0xffd070, 0xfff4c0];
const base = { title: 'Baryo', world: WORLD, sheet: [1024, 1100], things };
// Animals. Each number is one picture: they are not on the map, the page moves them.
const ANIMALS = [...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => ['hen', 0, 0, n]), ...[0, 1, 2, 3, 4].map((n) => ['dog', 0, 0, n])]; Object.assign(KIND, { hen: { box: [12, 20, 4], shade: 0 }, dog: { box: [20, 30, 5], shade: 0 } });
base.things = [...things, ...ANIMALS];
export const MAPS = { day: make({ ...base, day: true, ramps: DAY, ambient: [0.5, 0.52, 0.58], sun: [0xfff0d0, 0.72] }), night: make({ ...base, day: false, glow: 0.42, ramps: NIGHT, ambient: [0.44, 0.48, 0.6], sun: [0xb8ccff, 0.7] }) };
for (const map of Object.values(MAPS)) map.things = map.things.filter((t) => t.kind !== 'hen' && t.kind !== 'dog');
