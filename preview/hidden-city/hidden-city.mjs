// The Hidden City of the engkanto: the same map as in the game, with new pictures. It is always evening here.
import { KIND } from './places.mjs';
import { GROUND, OBJECTS, SOLID } from './map.mjs';
import { NIGHT, USED as BASE, finish, near } from './style.mjs';
export const WORLD = { w: 576, h: 448 }, USED = [...BASE, 'MUSH', 'SHELL', 'CLOUD'], STAR = [288, 244];
Object.assign(NIGHT, { GRASS: [0x0e1630, 0x1a3048, 0x2e5864, 0x74a8a0], SHELL: [0x26244c, 0x5c5a8c, 0xa4a0cc, 0xf4eefc], CLOUD: [0x201c48, 0x4c4c8c, 0x9098c8, 0xe8ecfc], GOLD: [0x3c1c20, 0x8c5424, 0xdc9c38, 0xffeca0], BLUE: [0x0c2434, 0x18505c, 0x34888c, 0x90dcd0] });
Object.assign(KIND, {
  palace: { box: [118, 158, 16], shade: 0, light: [[0, -28, 60, 'fire'], [-74, -34, 30, 'fire'], [74, -34, 30, 'fire'], [0, -90, 40, 'fire']] }, silvertree: { box: [46, 104, 6], shade: 26, sway: 0.9, light: [[0, -56, 34, 'moon']] }, rootpillar: { box: [46, 160, 8], shade: 34, light: [[0, -34, 30, 'moon']] }, rootgate: { box: [50, 78, 8], shade: 0, light: [[0, -20, 60, 'moon']] },
  shelllamp: { box: [14, 66, 6], shade: 9, light: [[0, -50, 46, 'fire']] }, feast: { box: [34, 44, 6], shade: 30, light: [[0, -26, 36, 'fire']] }, stallcharm: { box: [52, 84, 6], shade: 42, light: [[-36, -38, 34, 'fire'], [36, -38, 34, 'fire'], [0, -30, 26, 'moon']] }, stallweaver: { box: [52, 84, 6], shade: 42, light: [[-36, -38, 34, 'fire'], [36, -38, 34, 'fire']] },
  glowcap: { box: [14, 20, 4], shade: 6, light: [[0, -7, 14, 'moon']] }, glowbush: { box: [30, 30, 8], shade: 18, sway: 0.6 }, moonflower: { box: [16, 24, 6], shade: 7, sway: 0.7, light: [[0, -10, 16, 'moon']] }, deer: { box: [26, 48, 6], shade: 0 },
});
export const inside = near(GROUND), SET = { water: new Set([4]), path: new Set([65, 66]) };
const things = [], r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, add = (kind, x, y, v = 0) => things.push([kind, Math.round(x), Math.round(y), v]);
add('palace', 288, 160); add('feast', 360, 256); add('stallcharm', 120, 206); add('stallweaver', 456, 206); add('rootgate', 288, 446);
SOLID.forEach((row, y) => row.forEach((t, x) => { const X = x * 16 + 8, Y = y * 16 + 16, edge = x === 0 || x === 35; if (t === 71) add('shelllamp', X, Y - 2); if (y === 27) { if (x % 2 === 0 && t) add('glowbush', X, Y, x % 5); return; } if (edge) { if (y % 8 === 5) add('rootpillar', X, Y, y % 3); else if (y % 4 === 1 && y > 2) add('silvertree', X, Y, y % 6); else if (y % 2 === 0 && y > 2) add('glowbush', X, Y, y % 5); return; } if (t !== 68) return; if (y === 1) { if (x % 4 === 0) add('silvertree', X, Y, x % 6); else add(x % 8 === 2 ? 'rootpillar' : 'glowbush', X, Y, x % 5); return; } add('silvertree', X, Y, y < 8 ? (x + y) % 6 : 6 + ((x + y) % 6)); }));
for (const t of [['jars', 184, 186, 0], ['crystal', 142, 142, 0], ['crystal', 434, 138, 1], ['crystal', 190, 396, 2], ['barrel', 398, 170, 0]]) things.push(t);
for (const [k] of things) if (!KIND[k]) throw new Error('no kind ' + k);
const busy = (x, y) => things.some(([k, a, b]) => Math.abs(a - x) < Math.min(60, KIND[k].box[0]) * 0.7 + 9 && y > b - 16 && y < b + 20) || OBJECTS.some(([, t, a, b]) => ['npc', 'point', 'exit', 'look'].includes(t) && Math.hypot(a - x, b - y) < 28);
for (let i = 0, n = 0; i < 2000 && n < 96; i++) { const x = 24 + r(i + 0.3) * 528, y = 40 + r(i + 0.7) * 392; if (inside(SET.path, x, y) > -7 || busy(x, y)) continue; const k = r(i + 0.1); add(k < 0.42 ? 'moonflower' : k < 0.62 ? 'glowcap' : k < 0.86 ? 'fern' : 'glowbush', x, y, Math.floor(r(i + 0.9) * 3)); n++; }
export const { MAPS, PASSES, LAMPS } = finish({ title: 'Hidden City', world: WORLD, things, pets: [0, 1, 2, 3].map((n) => ['deer', 0, 0, n]), lit: { palace: (x, y) => [x, y + 20, 150, 0.34], shelllamp: (x, y) => [x, y + 2, 84, 0.24], feast: (x, y) => [x, y + 4, 60, 0.2], stallcharm: (x, y) => [x, y + 14, 90, 0.26], stallweaver: (x, y) => [x, y + 14, 90, 0.26], crystal: (x, y) => [x, y, 70, 0.24, 'moon'], rootgate: (x, y) => [x, y - 10, 110, 0.34, 'moon'] } });
Object.assign(MAPS.night, { ambient: [0.4, 0.4, 0.63] });
