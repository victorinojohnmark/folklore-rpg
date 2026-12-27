// The mountain, Smoky Terraces: the same map as in the game, with new pictures.
import { KIND } from './places.mjs';
import { GROUND, OBJECTS, SOLID } from './map.mjs';
import { USED, finish, near } from './style.mjs';
export { USED };
export const WORLD = { w: 768, h: 1024 };
Object.assign(KIND, {
  kapretree: { box: [150, 152, 20], shade: 0, light: [[54, -58, 20, 'fire', 1], [0, -16, 34, 'fire']] }, pine: { box: [40, 132, 8], shade: 26, sway: 1.2 }, bale: { box: [78, 150, 14], shade: 66, light: [[0, -42, 40, 'fire'], [-28, -42, 20, 'fire'], [28, -42, 20, 'fire']] }, scare: { box: [24, 56, 6], shade: 14, sway: 0.7 },
  campfire: { box: [20, 34, 10], shade: 0, light: [[0, -8, 62, 'fire', 1]] }, box: { box: [18, 26, 6], shade: 15 }, mound: { box: [24, 28, 8], shade: 20 }, sheaf: { box: [14, 22, 6], shade: 7 }, herbs: { box: [18, 22, 6], shade: 8, sway: 0.6 }, pods: { box: [14, 12, 6], shade: 6 }, shoots: { box: [12, 24, 6], shade: 7 }, abaca: { box: [20, 32, 6], shade: 10, sway: 0.6 }, carabao: { box: [34, 38, 6], shade: 0 },
});
/** The stone walls, from the top: their height on the map, and where the stairs are. */
export const WALLS = [[256, 368], [544, 576], [672, 160], [832, 368]];
/** Water that runs from one field to the next: place and size. */
export const FALLS = [[640, 674, 12, 28], [560, 834, 12, 28], [84, 834, 10, 28], [286, 674, 10, 28]];
export const inside = near(GROUND), SET = { water: new Set([10]), rice: new Set([10]), path: new Set([3, 52, 80]) };
const things = [], count = {}, r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, add = (kind, x, y, v = 0) => things.push([kind, Math.round(x), Math.round(y), v]);
const NAMED = { 'long-hut': ['bale', 0], kubo: ['home', 0], 'garden-bush': ['hedge', 0], 'leaf-pot': ['potplant', 0], 'giant-tree': ['kapretree', 0], 'tree-sign': ['jars', 8], 'mountain-sign': ['signpost', 8], 'ulap-sign': ['signpost', 8], campfire: ['campfire', 4], 'terrace-chest': ['box', 4], rice: ['sheaf', 4], herbs: ['herbs', 4], tamarind: ['pods', 4], bamboo: ['shoots', 4], abaca: ['abaca', 4], 'mound-mountain': ['mound', 6] };
for (const [name, type, x, y] of OBJECTS) if (NAMED[name] && type !== 'place') { const [kind, low] = NAMED[name], n = (count[kind] = (count[kind] ?? -1) + 1); add(kind, x, y + low, ['bale', 'hedge', 'potplant'].includes(kind) ? n % 3 : 0); }
SOLID.forEach((row, y) => row.forEach((t, x) => { const X = x * 16 + 8, Y = y * 16 + 16, k = r(x * 7 + y * 13); if (t === 23) add('shrub', X, Y, (x + y) % 3); if (t === 17) add('lowpalm', X, Y, x % 2);
  if (t !== 5) return; const high = y < 34;
  if (y === 1) { if (Math.abs(X - 384) > 150) add(x % 8 === 4 ? 'tree' : 'pine', X, Y + k * 8, (x * 5) % 11); return; }
  if (y === 63) { add(x % 8 === 2 ? 'banana' : x % 16 === 6 ? 'lowpalm' : 'shrub', X, Y + (x % 8 === 2 ? 10 : 2 + k * 6), x % 3 ? 1 : 0); return; }
  if (x === 0 || x === 47) { if (y % 4 === 2 && !(x === 47 && y > 20 && y < 29)) add(high ? 'pine' : y % 8 === 2 ? 'bamboo' : 'tree', X + (x ? 6 - k * 6 : k * 6 - 6), Y, (y * 5) % 11); else add('shrub', X, Y, y % 3); return; }
  add((x + y) % 3 ? 'pine' : 'tree', X, Y, (x * 3 + y) % 11); }));
// Daily life on the mountain.
for (const t of [['laundry', 640, 398, 0], ['haystack', 744, 660, 0], ['haystack', 58, 700, 1], ['coop', 428, 360, 0], ['scare', 206, 926, 0], ['scare', 592, 768, 1], ['lamp', 356, 312, 0], ['lamp', 424, 424, 1], ['lamp', 562, 524, 0], ['lamp', 214, 726, 1], ['lamp', 418, 890, 0], ['lamp', 344, 236, 1], ['log', 286, 488, 0], ['jars', 98, 392, 0], ['bamboo', 734, 530, 0], ['banana', 588, 512, 1], ['pine', 96, 446, 2], ['bamboo', 40, 536, 1], ['rock', 452, 224, 0], ['rock', 300, 232, 2]]) things.push(t);
for (const [k] of things) if (!KIND[k]) throw new Error('no kind ' + k);
const busy = (x, y) => things.some(([k, a, b]) => Math.abs(a - x) < KIND[k].box[0] * 0.84 + 9 && y > b - 16 && y < b + 20) || OBJECTS.some(([, t, a, b]) => ['npc', 'point', 'exit', 'gate', 'chest', 'look', 'gather', 'mound'].includes(t) && Math.hypot(a - x, b - y) < 28);
for (let i = 0, n = 0; i < 2400 && n < 170; i++) { const x = 20 + r(i + 0.3) * 728, y = 40 + r(i + 0.7) * 960; if (inside(SET.path, x, y) > -5 || inside(SET.path, x, y - 14) > -3 || inside(SET.rice, x, y) > -5 || WALLS.some(([v]) => y > v - 8 && y < v + 40) || busy(x, y)) continue; const k = r(i + 0.1); add(k < 0.34 ? 'blooms' : k < 0.74 ? 'fern' : k < 0.965 ? 'shrub' : 'rock', x, y, Math.floor(r(i + 0.9) * (k < 0.34 ? 4 : 3))); n++; }
const ANIMALS = [...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => ['hen', 0, 0, n]), ...[0, 1, 2, 3].map((n) => ['carabao', 0, 0, n])];
export const { MAPS, PASSES, LAMPS } = finish({ title: 'Smoky Terraces', world: WORLD, things, pets: ANIMALS, lit: { campfire: (x, y) => [x, y + 6, 120, 0.32], bale: (x, y) => [x, y + 12, 110, 0.2], kapretree: (x, y) => [x, y + 14, 130, 0.24] } });
