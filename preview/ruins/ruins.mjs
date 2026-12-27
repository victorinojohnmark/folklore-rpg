// The Ruins of the Moon: the same map as in the game, with new pictures. It is always night here.
import { KIND } from './places.mjs';
import { GROUND, OBJECTS, SOLID } from './map.mjs';
import { USED as BASE, finish, near } from './style.mjs';
export const USED = [...BASE, 'MUSH'], WORLD = { w: 640, h: 704 };
Object.assign(KIND, {
  moontemple: { box: [120, 164, 18], shade: 0, light: [[0, -126, 70, 'moon'], [0, -30, 44, 'moon'], [0, -87, 18, 'moon']] }, horseshrine: { box: [48, 90, 8], shade: 36, light: [[-31, -20, 18, 'fire', 1], [31, -20, 18, 'fire', 1], [-7, -59, 12, 'moon']] }, carved: { box: [26, 54, 8], shade: 15, light: [[0, -28, 24, 'moon']] }, broken: { box: [34, 48, 8], shade: 26 }, moonflower: { box: [16, 24, 6], shade: 7, sway: 0.7, light: [[0, -10, 16, 'moon']] },
  campfire: { box: [20, 34, 10], shade: 0, light: [[0, -8, 62, 'fire', 1]] }, box: { box: [18, 26, 6], shade: 15 }, hookpost: { box: [12, 40, 8], shade: 8 }, herbs: { box: [18, 22, 6], shade: 8, sway: 0.6 }, pods: { box: [14, 12, 6], shade: 6 },
});
export const inside = near(GROUND), SET = { water: new Set([4]), path: new Set([91, 92]) }, PLAZA = [320, 226];
/** The road of light: small lights in the stones, from the forest to the temple. The third number is 1 for a big one. */
export const LIGHTROAD = []; { const line = [[320, 692], [320, 512], [480, 512], [480, 352], [320, 352], [320, 272]]; let n = 0; for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [c, d] = line[i], far = Math.hypot(c - a, d - b), many = Math.round(far / 20); for (let k = i > 1 ? 1 : 0; k <= many; k++) LIGHTROAD.push([Math.round(a + ((c - a) * k) / many), Math.round(b + ((d - b) * k) / many), k === many || n++ % 4 === 0 ? 1 : 0]); } }
const things = [], count = {}, r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, add = (kind, x, y, v = 0) => things.push([kind, Math.round(x), Math.round(y), v]);
const NAMED = { 'moon-temple': ['moontemple', -2], pillar: ['pillar', -2], 'broken-pillar': ['broken', -2], 'horse-shrine': ['horseshrine', -2], pond: ['hookpost', 4], 'ruins-chest': ['box', 4], campfire: ['campfire', 4], 'ruins-stone': ['carved', 6], herbs: ['herbs', 4], tamarind: ['pods', 4] };
for (const [name, type, x, y] of OBJECTS) if (NAMED[name] && type !== 'place') { const [kind, low] = NAMED[name], n = (count[kind] = (count[kind] ?? -1) + 1); add(kind, x, y + low, kind === 'pillar' ? [0, 3, 0, 1, 3, 0, 0, 3][n] : kind === 'broken' ? n : 0); }
SOLID.forEach((row, y) => row.forEach((t, x) => { if (t !== 5) return; const X = x * 16 + 8, Y = y * 16 + 16, k = r(x * 7 + y * 13), edge = x < 2 || x > 37 || y > 42; if (y === 43) { add(x % 6 ? 'shrub' : 'bush', X, Y, x % 3); return; } if (edge && y % 4 === 1 && y > 2) { add('shrub', X + (x < 2 ? 4 : -4), Y, y % 3); return; } add((x * 3 + y) % 13 === 0 ? 'dead' : 'tree', X + (k - 0.5) * 8, Y, (x * 5 + y) % 11 % 4); }));
for (const t of [['ruin', 118, 214, 0], ['ruin', 536, 206, 1], ['crystal', 180, 196, 0], ['crystal', 470, 186, 1], ['crystal', 560, 404, 2], ['crystal', 232, 456, 1], ['crystal', 508, 626, 0], ['crystal', 64, 420, 2], ['cairn', 292, 396, 0], ['cairn', 438, 556, 1], ['log', 446, 590, 0], ['reeds', 72, 470, 1], ['reeds', 214, 462, 2], ['reeds', 100, 580, 3]]) things.push(t);
for (const [k] of things) if (!KIND[k]) throw new Error('no kind ' + k);
const busy = (x, y) => things.some(([k, a, b]) => Math.abs(a - x) < Math.min(60, KIND[k].box[0]) * 0.7 + 9 && y > b - 16 && y < b + 20) || OBJECTS.some(([, t, a, b]) => ['point', 'exit', 'chest', 'look', 'gather', 'post'].includes(t) && Math.hypot(a - x, b - y) < 28);
for (let i = 0, n = 0; i < 2000 && n < 120; i++) { const x = 24 + r(i + 0.3) * 592, y = 40 + r(i + 0.7) * 640; if (inside(SET.path, x, y) > -7 || inside(SET.water, x, y) > -7 || busy(x, y)) continue; const k = r(i + 0.1); add(k < 0.34 ? 'moonflower' : k < 0.78 ? 'fern' : k < 0.95 ? 'shrub' : 'rock', x, y, Math.floor(r(i + 0.9) * 3)); n++; }
export const { MAPS, PASSES, LAMPS } = finish({ title: 'Ruins of the Moon', world: WORLD, things, pets: [['shrub', 0, 0, 0]], lit: { campfire: (x, y) => [x, y + 6, 120, 0.32], moontemple: (x, y) => [x, y + 30, 170, 0.3, 'moon'], crystal: (x, y) => [x, y, 80, 0.26, 'moon'], carved: (x, y) => [x, y + 8, 60, 0.2, 'moon'] } });
Object.assign(MAPS.night, { ambient: [0.36, 0.38, 0.62] });
