// The swamp, Sleeping Bakawan: the same map as in the game, with new pictures.
import { KIND } from './places.mjs';
import { GROUND, OBJECTS, SOLID } from './map.mjs';
import { DAY, NIGHT, USED as BASE, finish, near } from './style.mjs';
export const WORLD = { w: 768, h: 576 };
Object.assign(KIND, {
  bakawan: { box: [48, 86, 10], shade: 0, sway: 1.2 }, rootdoor: { box: [72, 112, 14], shade: 60 }, campfire: { box: [20, 34, 10], shade: 0, light: [[0, -8, 62, 'fire', 1]] }, hookpost: { box: [12, 40, 8], shade: 8 }, box: { box: [18, 26, 6], shade: 15 }, capiz: { box: [12, 14, 6], shade: 6 }, stool: { box: [12, 22, 6], shade: 8 }, frog: { box: [12, 16, 6], shade: 0 },
  reeds: { box: [26, 58, 6], shade: 0, sway: 2.4 }, boat: { box: [84, 46, 16], shade: 0 }, log: { box: [62, 40, 12], shade: 0 }, dead: { box: [64, 136, 8], shade: 0 },
});
Object.assign(NIGHT, { WATER: [0x060c18, 0x0c2028, 0x1c4048, 0x5c9890], SHELL: [0x2c2c48, 0x605c7c, 0xa49cac, 0xe4dcd4], CORAL: [0x2c1024, 0x702c3c, 0xb45848, 0xe8a078] });
Object.assign(DAY, { WATER: [0x0e2030, 0x1c3e50, 0x38686e, 0x90bcaa], SHELL: [0x3e3c58, 0x7c7890, 0xc0b8c0, 0xf8f0e4], CORAL: [0x3c1c30, 0x8c4050, 0xd4745c, 0xfcc090] });
export const USED = [...BASE, 'SHELL', 'CORAL'];
export const inside = near(GROUND.map((row) => row.map((t) => (t === 22 ? 59 : t))));
export const SET = { water: new Set([59]), sand: new Set(), path: new Set() };
/** The walkways, in pixels: place and size. The game has them as tiles. */
export const WALKS = [[368, 0, 32, 48], [368, 128, 32, 112], [144, 272, 144, 32], [480, 272, 128, 32], [368, 320, 32, 112], [640, 352, 32, 128], [496, 464, 176, 32]];
/** Worn earth on the islands, from one walkway to the next. */
export const TRAILS = [[[384, 36], [380, 84], [386, 136]], [[384, 230], [380, 280], [386, 330]], [[278, 288], [380, 282], [490, 288]], [[154, 288], [92, 292], [66, 270]], [[598, 288], [650, 284], [656, 360]], [[384, 422], [380, 478], [306, 484]], [[380, 478], [450, 484], [508, 480]], [[384, 84], [440, 80]], [[384, 80], [330, 66]]];
const things = [], r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, add = (kind, x, y, v = 0) => things.push([kind, Math.round(x), Math.round(y), v]);
const NAMED = { 'root-door': ['rootdoor', 0, 0], 'swamp-campfire': ['campfire', 0, 0], 'swamp-post': ['signpost', 0, 6], islet: ['hookpost', 0, 4], 'islet-chest': ['box', 0, 4], capiz: ['capiz', 0, 0] };
for (const [name, type, x, y] of OBJECTS) if (NAMED[name] && type !== 'place') add(NAMED[name][0], x, y + NAMED[name][2], NAMED[name][1]);
SOLID.forEach((row, y) => row.forEach((t, x) => { const X = x * 16 + 8, Y = y * 16 + 14; if (t === 64) add('bakawan', X, Y, (x * 3 + y) % 4); if (t === 63) add('reeds', X, Y, (x + y) % 4); if (t === 48) add('rock', X, Y, x % 4); }));
// Around the edges the swamp goes on. All of these stand in deep water.
const free = (x, y, w) => GROUND[Math.max(0, Math.min(35, Math.floor(y / 16)))][Math.max(0, Math.min(47, Math.floor(x / 16)))] === 59 && !WALKS.some(([a, b, c, d]) => x > a - w && x < a + c + w && y > b - 12 && y < b + d + 40) && !things.some(([k, a, b]) => k !== 'reeds' && Math.hypot(a - x, (b - y) * 1.6) < w);
for (let i = 0; i < 40; i++) for (const [x, y] of [[i * 40 + r(i) * 20, 22 + r(i + 5) * 16], [i * 40 + r(i + 9) * 20, 560 + r(i + 7) * 18], [10 + r(i + 3) * 22, 40 + i * 44], [742 + r(i + 4) * 20, 40 + i * 44]]) if (x < 768 && y < 584 && free(x, y, 34)) add(i % 5 === 3 ? 'dead' : 'bakawan', x, y, i % 4);
// The boat that never came home, old trees, and lamps of the fishermen.
for (const t of [['boat', 566, 440, 1], ['dead', 478, 196, 1], ['dead', 246, 214, 2], ['dead', 560, 190, 0], ['log', 188, 356, 0], ['log', 548, 236, 1], ['lamp', 358, 178, 0], ['lamp', 214, 268, 1], ['lamp', 544, 268, 2], ['lamp', 684, 420, 0], ['lamp', 512, 460, 1], ['lamp', 358, 350, 0], ['stool', 462, 92, 0], ['jars', 416, 60, 0], ['rock', 428, 482, 2]]) if (!['dead', 'log'].includes(t[0]) || free(t[1], t[2], 30)) things.push(t);
const busy = (x, y) => things.some(([k, a, b]) => Math.abs(a - x) < Math.min(40, KIND[k].box[0]) * 0.8 + 6 && y > b - 14 && y < b + 18) || OBJECTS.some(([, t, a, b]) => ['npc', 'point', 'exit', 'chest', 'look', 'gather', 'post', 'gate'].includes(t) && Math.hypot(a - x, b - y) < 26);
export const trail = (x, y) => { let best = 999; for (const line of TRAILS) for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [c, d] = line[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v))); best = Math.min(best, Math.hypot(x - a - u * t, y - b - v * t)); } return best; };
for (let i = 0, n = 0; i < 1600 && n < 70; i++) { const x = r(i + 0.3) * 768, y = 20 + r(i + 0.7) * 540; if (inside(SET.water, x, y) > -7 || trail(x, y) < 20 || busy(x, y)) continue; const k = r(i + 0.1); add(k < 0.5 ? 'fern' : k < 0.75 ? 'blooms' : k < 0.92 ? 'shrub' : 'rock', x, y, k < 0.5 ? n % 3 : k < 0.75 ? (n % 2) * 4 : n % 3); n++; }
for (const [k] of things) if (!KIND[k]) throw new Error('no kind ' + k);
export const { MAPS, PASSES, LAMPS } = finish({ title: 'Sleeping Bakawan', world: WORLD, things, pets: [0, 1, 2, 3].map((n) => ['frog', 0, 0, n]), lit: { campfire: (x, y) => [x, y + 6, 120, 0.32] } });
