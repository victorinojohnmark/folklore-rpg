// The village: the same map as in the game, with new pictures. MAPS.day and MAPS.night are the same place in two lights.
import { KIND } from './places.mjs';
import { USED, finish, near } from './style.mjs';
export { USED };
import { GROUND, OBJECTS, SOLID } from './map.mjs';
export const TILE = 16, WORLD = { w: 768, h: 576 };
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
export const inside = near(GROUND);
export const SET = { water: new Set([4]), sand: new Set([4, 16, 84, 22]), wet: new Set([4, 84, 22]), path: new Set([3, 52]), rice: new Set([10]) };
// Small plants on every free piece of grass, but never on a road, in a field or in front of a door.
for (const [k] of things) if (!KIND[k]) throw new Error('no kind ' + k);
const busy = (x, y) => things.some(([k, a, b]) => { const w = KIND[k].box[0]; return Math.abs(a - x) < w * 0.84 + 9 && y > b - 16 && y < b + 20; }) || OBJECTS.some(([, t, a, b]) => ['npc', 'point', 'exit', 'crop', 'find', 'gate', 'chest', 'tidestone', 'look'].includes(t) && Math.hypot(a - x, b - y) < 30);
for (let i = 0, n = 0; i < 1400 && n < 130; i++) { const x = 100 + r(i + 0.3) * 640, y = 44 + r(i + 0.7) * 512; if (inside(SET.path, x, y) > -5 || inside(SET.path, x, y - 14) > -3 || inside(SET.sand, x, y) > -5 || (x > 436 && x < 604 && y > 436 && y < 544) || busy(x, y)) continue; const k = r(i + 0.1); add(k < 0.36 ? 'blooms' : k < 0.72 ? 'fern' : k < 0.9 ? 'shrub' : 'rock', Math.round(x), Math.round(y), Math.floor(r(i + 0.9) * (k < 0.36 ? 4 : 3))); n++; }
// Animals. Each number is one picture: they are not on the map, the page moves them.
const ANIMALS = [...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => ['hen', 0, 0, n]), ...[0, 1, 2, 3, 4].map((n) => ['dog', 0, 0, n])];
export const { MAPS, PASSES, LAMPS } = finish({ title: 'Baryo', world: WORLD, things, pets: ANIMALS });
