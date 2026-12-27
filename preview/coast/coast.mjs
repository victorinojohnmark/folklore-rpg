// Shell Island: the same map as in the game, with new pictures.
import { KIND } from './places.mjs';
import { GROUND, OBJECTS, SOLID } from './map.mjs';
import { DAY, NIGHT, USED as BASE, finish, near } from './style.mjs';
export const WORLD = { w: 864, h: 800 };
Object.assign(KIND, {
  crag: { box: [48, 88, 12], shade: 0 }, seacave: { box: [54, 82, 16], shade: 0 }, longhut: { box: [84, 146, 16], shade: 74, light: [[-34, -52, 40, 'fire'], [34, -52, 40, 'fire'], [0, -44, 32, 'fire']] }, campfire: { box: [20, 34, 10], shade: 0, light: [[0, -8, 62, 'fire', 1]] },
  reef: { box: [20, 32, 8], shade: 14 }, tideshell: { box: [26, 38, 10], shade: 22, light: [] }, box: { box: [18, 26, 6], shade: 15 }, mound: { box: [24, 24, 8], shade: 20 }, capiz: { box: [12, 14, 6], shade: 6 }, coconut: { box: [14, 16, 6], shade: 9 }, herb: { box: [14, 20, 6], shade: 7, sway: 0.8 }, raft: { box: [30, 6, 38], shade: 0, bob: 1 }, seat: { box: [32, 26, 16], shade: 0 },
  log: { box: [62, 40, 12], shade: 38 }, net: { box: [54, 62, 6], shade: 0, sway: 0.8 }, crab: { box: [14, 16, 6], shade: 0 },
});
/** Corals and shells, softer than in the sea palace, so they fit the barrio's colors. */
const SEA = { CORAL: [0x2c1024, 0x702c3c, 0xb45848, 0xe8a078], CORAL2: [0x34201c, 0x74502c, 0xb48c3c, 0xe8cc7c], CORAL3: [0x1c1838, 0x443868, 0x7c6ca4, 0xbcacd0], SHELL: [0x2c2c48, 0x605c7c, 0xa49cac, 0xe4dcd4], CLOTH: [0x2c2c3c, 0x5c5a64, 0x98948c, 0xd0c8b0] };
const lighter = (c) => { const k = (v, m, a) => Math.min(255, Math.round(v * m + a)); return (k(c >> 16, 1.2, 10) << 16) | (k((c >> 8) & 255, 1.2, 10) << 8) | k(c & 255, 1.12, 8); };
Object.assign(NIGHT, SEA); Object.assign(DAY, Object.fromEntries(Object.entries(SEA).map(([k, r]) => [k, r.map(lighter)])));
export const USED = [...BASE, ...Object.keys(SEA)];
/** The floor without the dock: that is built over it. When it floods, the tide pools fill up too. */
const land = (flood) => GROUND.map((row, y) => row.map((t, x) => (t === 22 ? (x > 46 ? 4 : 16) : t === 81 ? 4 : t === 84 && (flood || y < 6) ? (y < 6 ? 16 : 4) : t)));
export const inside = near(land(false)), flooded = near(land(true)), LAND = land;
export const SET = { water: new Set([4]), sand: new Set([4, 16, 84]), wet: new Set([4, 84]), path: new Set([3, 52]) };
const NAMED = { 'coral-mouth': ['seacave', 0, -24], kubo: ['house', 1], 'long-hut': ['longhut', 0], 'garden-bush': ['hedge', 1], 'leaf-pot': ['potplant', 0], 'wood-fence': ['rail', 0], 'boat-red': ['bangka', 0, -11], 'boat-brown': ['bangka', 1], 'coral-red': ['reef', 0], 'coral-violet': ['reef', 1], 'coral-gold': ['reef', 2], 'beach-chest': ['box', 0], 'tide-chest': ['box', 0], shell: ['tideshell', 0], 'mound-coast': ['mound', 0], capiz: ['capiz', 0], coconut: ['coconut', 0], herbs: ['herb', 0], campfire: ['campfire', 0], 'coast-sign': ['signpost', 0, 6], 'tide-sign': ['signpost', 0, 6] };
const things = [], count = {}, r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, add = (kind, x, y, v = 0) => things.push([kind, Math.round(x), Math.round(y), v]);
for (const [name, type, x, y] of OBJECTS) { if (!NAMED[name] || type === 'place') continue; const [kind, v, down = 0] = NAMED[name], n = (count[kind] = (count[kind] ?? -1) + 1); add(kind, x, y + down, ['potplant', 'rail'].includes(kind) ? n % 3 : v); }
SOLID.forEach((row, y) => row.forEach((t, x) => { const X = x * 16 + 8, Y = y * 16 + 14, k = Math.floor(r(x * 7 + y * 13) * 4); if (t === 17) add(k < 3 ? 'bigpalm' : 'lowpalm', X, Y, k % 3 ? 1 : 0); if (t === 24) add('banana', X, Y, x % 3); if (t === 48) add('rock', X, Y + 2, x % 4); }));
// The cliff in the north, with the forest on top of it.
for (let i = 0; i < 21; i++) { const x = i * 46 - 24; if (Math.abs(x - 256) > 56) add('crag', x, 98, i % 5); add(i % 4 === 2 ? 'bamboo' : i % 4 === 1 ? 'shrub' : 'tree', x + 14, 34 + (i % 3) * 5, i % 4 === 1 ? i % 3 : (i * 5) % 11); }
// The seat of the Sirena, the raft, and daily life on the beach.
for (const t of [['seat', 176, 494, 0], ['raft', 472, 688, 0], ['net', 664, 436, 0], ['dryfish', 662, 336, 0], ['jars', 462, 330, 1], ['barrel', 716, 346, 0], ['crate', 742, 350, 0], ['lamp', 690, 346, 0], ['lamp', 836, 390, 1], ['lamp', 300, 412, 2], ['log', 632, 590, 0], ['log', 236, 584, 1], ['shrub', 700, 256, 1], ['shrub', 130, 304, 0]]) things.push(t);
// Small plants on the grass, but never on a road, on a beach or in front of a door.
const busy = (x, y) => things.some(([k, a, b]) => Math.abs(a - x) < KIND[k].box[0] * 0.84 + 9 && y > b - 16 && y < b + 20) || OBJECTS.some(([, t, a, b]) => ['npc', 'point', 'exit', 'chest', 'look', 'gather', 'mound'].includes(t) && Math.hypot(a - x, b - y) < 30);
for (let i = 0, n = 0; i < 1600 && n < 90; i++) { const x = 60 + r(i + 0.3) * 720, y = 110 + r(i + 0.7) * 380; if (inside(SET.path, x, y) > -5 || inside(SET.path, x, y - 14) > -3 || inside(SET.sand, x, y) > -6 || busy(x, y)) continue; const k = r(i + 0.1); add(k < 0.36 ? 'blooms' : k < 0.74 ? 'fern' : k < 0.92 ? 'shrub' : 'rock', x, y, Math.floor(r(i + 0.9) * (k < 0.36 ? 4 : 3))); n++; }
for (const [k] of things) if (!KIND[k]) throw new Error('no kind ' + k);
export const { MAPS, PASSES, LAMPS } = finish({ title: 'Shell Island', world: WORLD, things, pets: [0, 1, 2, 3].map((n) => ['crab', 0, 0, n]), lit: { longhut: (x, y) => [x, y + 10, 110, 0.2], campfire: (x, y) => [x, y + 6, 120, 0.32] } });
