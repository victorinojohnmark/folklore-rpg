// Baryo Ulap, the weaving village above the clouds: the same map as in the game, with new pictures.
import { KIND } from './places.mjs';
import { GROUND, OBJECTS, SOLID } from './map.mjs';
import { DAY, NIGHT, USED as BASE, finish, near } from './style.mjs';
export const WORLD = { w: 704, h: 576 };
Object.assign(KIND, {
  skyhouse: { box: [76, 138, 12], shade: 66, light: [[-31, -52, 26, 'fire'], [31, -52, 26, 'fire'], [0, -44, 34, 'fire']] }, loom: { box: [44, 68, 12], shade: 36, light: [[0, -28, 40, 'moon']] }, weavings: { box: [50, 70, 6], shade: 30, sway: 2 }, pennant: { box: [24, 112, 8], shade: 9, sway: 1.8 }, skeins: { box: [32, 44, 6], shade: 22 },
  omentree: { box: [92, 116, 16], shade: 44 }, echostone: { box: [30, 68, 8], shade: 20, light: [[0, -28, 30, 'moon']] }, boulders: { box: [20, 32, 8], shade: 18 }, cloudlet: { box: [104, 46, 18], shade: 0 }, cloudbank: { box: [104, 46, 18], shade: 0 }, goat: { box: [20, 32, 6], shade: 0 },
  pine: { box: [40, 132, 8], shade: 26, sway: 1.2 }, campfire: { box: [20, 34, 10], shade: 0, light: [[0, -8, 62, 'fire', 1]] }, box: { box: [18, 26, 6], shade: 15 }, mound: { box: [24, 28, 8], shade: 20 }, sheaf: { box: [14, 22, 6], shade: 7 }, herbs: { box: [18, 22, 6], shade: 8, sway: 0.6 }, abaca: { box: [20, 32, 6], shade: 10, sway: 0.6 },
});
NIGHT.CLOUD = [0x141c3c, 0x34446c, 0x6c80a8, 0xc0d0e8]; DAY.CLOUD = [0x3c74b0, 0x74acdc, 0xb0d4f8, 0xe4f2ff];
export const USED = [...BASE, 'CLOUD'];
/** The stone wall between the village and the rice: its height on the map, and where the stairs are. */
export const WALLS = [[368, 336]];
/** Water from the fields falls over the edge: place and size. */
export const FALLS = [[164, 510, 10, 40], [536, 510, 12, 42]];
/** The clouds under the village: place, picture, speed. */
export const CLOUDS = [[60, 470, 3, 5], [420, 500, 3, 4], [650, 90, 3, 5], [240, 530, 1, 7], [560, 548, 1, 6], [690, 330, 1, 7], [30, 560, 0, 9], [380, 566, 2, 10], [640, 470, 0, 9], [700, 200, 2, 8]];
const land = GROUND.map((row, y) => (y > 31 ? row.map(() => 95) : row));
export const inside = near(land), SET = { cloud: new Set([95]), water: new Set([10]), rice: new Set([10]), path: new Set([3, 52, 80]) };
const things = [], count = {}, r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, add = (kind, x, y, v = 0) => things.push([kind, Math.round(x), Math.round(y), v]);
const NAMED = { 'sky-house': ['skyhouse', 0, 3], 'old-loom': ['loom', 0, 1], 'cloth-line': ['weavings', 5, 3], 'leaf-pot': ['potplant', 0, 3], 'stone-well': ['well', -6, 1], 'omen-tree': ['omentree', -3, 1], 'wood-fence': ['rail', 5, 3], 'echo-stone': ['echostone', 0, 1], 'echo-rocks': ['boulders', 3, 1], 'echo-chest': ['box', 4, 1], campfire: ['campfire', 4, 1], abaca: ['abaca', 4, 1], rice: ['sheaf', 4, 1], herbs: ['herbs', 4, 1], 'mound-ulap': ['mound', 6, 1] };
for (const [name, type, x, y] of OBJECTS) if (NAMED[name] && !(type === 'look' && name !== 'campfire')) { const [kind, low, many] = NAMED[name], n = (count[kind] = (count[kind] ?? -1) + 1); add(kind, x + (name === 'echo-rocks' ? 8 : 0), y + low + (name === 'echo-rocks' ? 12 : 0), n % many); }
// Pines all around, and the bushes that hide the chest.
SOLID.forEach((row, y) => row.forEach((t, x) => { const X = x * 16 + 8, Y = y * 16 + 16, k = r(x * 7 + y * 13); if (t === 23) add('shrub', X, Y, (x + y) % 3); if (t !== 5) return;
  if (y === 0) { if (x % 3 === 1 && x < 41) add('pine', X, Y + 4 + k * 6, (x * 5) % 11); return; } if (x === 0) { if (y % 4 === 1) add('pine', X - 2 - k * 6, Y, (y * 5) % 11); else if (y % 2) add('shrub', X, Y, y % 3); return; } add('pine', X, Y, (x * 3 + y) % 11); }));
for (const t of [['cloudbank', 690, 176, 1], ['cloudbank', 700, 410, 0], ['cloudbank', 60, 574, 2], ['cloudbank', 262, 580, 1], ['cloudbank', 420, 584, 0], ['cloudbank', 610, 576, 2],
  ['pennant', 640, 236, 0], ['pennant', 566, 500, 1], ['pennant', 306, 500, 2], ['skeins', 420, 226, 0], ['skeins', 210, 238, 1], ['jars', 286, 238, 0], ['jars', 620, 216, 1], ['lamp', 262, 316, 0], ['lamp', 462, 262, 1], ['lamp', 60, 262, 0], ['lamp', 318, 402, 1], ['coop', 60, 330, 0], ['haystack', 652, 440, 0], ['rail', 398, 510, 0], ['rail', 340, 512, 1], ['rail', 60, 508, 2], ['rail', 604, 506, 0]]) things.push(t);
for (const [k] of things) if (!KIND[k]) throw new Error('no kind ' + k);
const busy = (x, y) => things.some(([k, a, b]) => Math.abs(a - x) < KIND[k].box[0] * 0.84 + 9 && y > b - 16 && y < b + 20) || OBJECTS.some(([, t, a, b]) => ['npc', 'point', 'exit', 'gate', 'chest', 'look', 'gather', 'mound'].includes(t) && Math.hypot(a - x, b - y) < 28);
for (let i = 0, n = 0; i < 2000 && n < 100; i++) { const x = 20 + r(i + 0.3) * 640, y = 34 + r(i + 0.7) * 470; if (inside(SET.path, x, y) > -5 || inside(SET.path, x, y - 14) > -3 || inside(SET.rice, x, y) > -5 || inside(SET.cloud, x, y) > -8 || (y > 356 && y < 410) || busy(x, y)) continue; const k = r(i + 0.1); add(k < 0.4 ? 'blooms' : k < 0.78 ? 'fern' : k < 0.95 ? 'shrub' : 'rock', x, y, Math.floor(r(i + 0.9) * (k < 0.4 ? 4 : 3))); n++; }
const ANIMALS = [...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => ['hen', 0, 0, n]), ...[0, 1, 2, 3].map((n) => ['goat', 0, 0, n]), ...[0, 1, 2, 3].map((n) => ['cloudlet', 0, 0, n])];
export const { MAPS, PASSES, LAMPS } = finish({ title: 'Baryo Ulap', world: WORLD, things, pets: ANIMALS, sheet: [640, 300], lit: { campfire: (x, y) => [x, y + 6, 120, 0.32], skyhouse: (x, y) => [x, y + 12, 110, 0.2], loom: (x, y) => [x, y + 4, 90, 0.26, 'moon'], echostone: (x, y) => [x, y + 4, 70, 0.22, 'moon'] } });
