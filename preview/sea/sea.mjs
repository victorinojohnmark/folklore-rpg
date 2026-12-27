// The open sea: the same map as in the game, with new pictures. Here the hero sails a bangka.
import { KIND } from './places.mjs';
import { GROUND, OBJECTS, SOLID } from './map.mjs';
import { DAY, NIGHT, USED as BASE, finish, near } from './style.mjs';
export const WORLD = { w: 1024, h: 704 };
Object.assign(KIND, {
  searock: { box: [24, 40, 8], shade: 0 }, wreckage: { box: [88, 104, 16], shade: 0 }, reef: { box: [20, 32, 8], shade: 0 }, box: { box: [18, 26, 6], shade: 15 }, sailboat: { box: [62, 86, 40], shade: 0 }, dolphin: { box: [26, 32, 10], shade: 0 },
});
const SEA = { CORAL: [0x2c1024, 0x702c3c, 0xb45848, 0xe8a078], CORAL2: [0x34201c, 0x74502c, 0xb48c3c, 0xe8cc7c], CORAL3: [0x1c1838, 0x443868, 0x7c6ca4, 0xbcacd0], SHELL: [0x2c2c48, 0x605c7c, 0xa49cac, 0xe4dcd4], CLOTH: [0x3c3848, 0x7c7678, 0xc0b8a4, 0xf0e8d0] };
const lighter = (c) => { const k = (v, m, a) => Math.min(255, Math.round(v * m + a)); return (k(c >> 16, 1.2, 10) << 16) | (k((c >> 8) & 255, 1.2, 10) << 8) | k(c & 255, 1.12, 8); };
Object.assign(NIGHT, SEA); Object.assign(DAY, Object.fromEntries(Object.entries(SEA).map(([k, r]) => [k, r.map(lighter)])));
export const USED = [...BASE, ...Object.keys(SEA)];
export const DOCKS = [[912, 336, 112, 32], [0, 336, 160, 32]], SET = { water: new Set([81, 82]) };
const land = GROUND.map((row) => row.map((t, x) => (t === 22 ? (x < 6 || x > 60 ? 16 : 81) : t)));
export const inside = near(land);
/** How deep the water is, in tiles from a beach or a reef. */
export const DEPTH = land.map((row, y) => row.map((t, x) => (t === 16 ? 0 : SOLID[y][x] === 8 || SOLID[y][x] === 48 ? 0.6 : 99)));
for (let n = 0; n < 16; n++) for (let y = 0; y < 44; y++) for (let x = 0; x < 64; x++) for (const [a, b, d] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4], [-1, -1, 1.4], [1, -1, 1.4], [-1, 1, 1.4]]) DEPTH[y][x] = Math.min(DEPTH[y][x], (DEPTH[y + b]?.[x + a] ?? 99) + d);
const things = [], r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, add = (kind, x, y, v = 0) => things.push([kind, Math.round(x), Math.round(y), v]);
for (const [name, type, x, y] of OBJECTS) { if (name.startsWith('coral-')) add('reef', x, y - 2, { 'coral-red': 0, 'coral-violet': 1, 'coral-gold': 2 }[name]); if (name === 'isle-chest') add('box', x, y + 4); if (name === 'wreck' && type === 'prop') add('wreckage', x, y - 2); }
/** Rocks in the sea. The page draws rings around them. */
export const ROCKS = [];
SOLID.forEach((row, y) => row.forEach((t, x) => { const X = x * 16 + 8, Y = y * 16 + 15, sand = land[y][x] === 16, alone = t === 8 && !sand && !row.slice(x - 1, x + 2).includes(48) && !(y > 11 && y < 16 && x > 23 && x < 31) && !(x < 11 || x > 56); if ((t === 48 && !sand) || alone) { add('searock', X + (r(x + y * 7) - 0.5) * 6, Y, (x * 3 + y) % 4); ROCKS.push([X, Y - 1]); } if (t === 17) add(y % 3 ? 'bigpalm' : 'lowpalm', X, Y, x % 2); }));
for (const t of [['lamp', 926, 340, 0], ['lamp', 146, 340, 1], ['barrel', 974, 352, 0], ['crate', 1000, 354, 0], ['jars', 42, 354, 0], ['net', 60, 320, 0], ['bangka', 940, 396, 1], ['bangka', 116, 306, 0], ['shrub', 1010, 60, 0], ['shrub', 1006, 270, 1], ['shrub', 1012, 560, 2], ['shrub', 24, 150, 0], ['shrub', 30, 520, 1], ['shrub', 22, 420, 2], ['lowpalm', 1004, 180, 0], ['lowpalm', 20, 236, 1], ['bigpalm', 1002, 660, 0], ['bigpalm', 34, 590, 1], ['house', 28, 470, 0], ['dryfish', 76, 392, 0], ['fern', 662, 632, 0]]) things.push(t);
for (const [k] of things) if (!KIND[k]) throw new Error('no kind ' + k);
export const { MAPS, PASSES, LAMPS } = finish({ title: 'Open Sea', world: WORLD, things, pets: [...Array.from({ length: 32 }, (_, n) => n).map((n) => ['sailboat', 0, 0, n]), ...[0, 1, 2].map((n) => ['dolphin', 0, 0, n])], sheet: [1040, 700] });
