// The Coral Cave, home of the Siyokoy: 10 rooms, the same as in the game, with new pictures. The colors come from the Siyokoy's battle place. Rooms with a tide are painted twice: high water and low water.
import { MANY as CAVE } from './cave.mjs';
import { KIND, make } from './places.mjs';
import { ROOMS } from './rooms.mjs';
import { NIGHT, USED as BASE } from './style.mjs';
Object.assign(KIND, {
  reef: { box: [26, 48, 7], shade: 14, sway: 0.5 }, sconce: { box: [12, 24, 5], shade: 0, light: [[0, -11, 40, 'moon']] }, tideshell: { box: [26, 38, 10], shade: 22, light: [[0, -11, 40, 'moon']] }, raft: { box: [34, 6, 40], shade: 0 }, capiz: { box: [12, 14, 6], shade: 6 }, crab: { box: [14, 18, 5], shade: 8 },
  jelly: { box: [10, 24, 4], shade: 0, light: [[0, -13, 24, 'moon']] }, netpost: { box: [44, 48, 6], shade: 0 }, floats: { box: [22, 20, 7], shade: 14 }, hull: { box: [50, 54, 12], shade: 40 }, barrels: { box: [24, 34, 7], shade: 20 }, pot: { box: [12, 24, 5], shade: 10 },
  riches: { box: [30, 28, 9], shade: 24, light: [[0, -10, 26, 'fire']] }, stump: { box: [18, 52, 7], shade: 16 }, weed: { box: [16, 40, 4], shade: 6, sway: 3 }, polyp: { box: [15, 22, 5], shade: 9, sway: 1 },
});
if (new URLSearchParams(globalThis.location?.search ?? '').get('village') === 'pieces') for (const kind of Object.values(KIND)) delete kind.light;
const RAMPS = { ...NIGHT, GRASS: [0x122048, 0x20426c, 0x3a728a, 0x86c4b4], DIRT: [0x202850, 0x46607e, 0x84a09c, 0xdce0b8], STONE: [0x1a2048, 0x40507c, 0x78889e, 0xd4d8cc], DEEP: [0x0a1230, 0x142850, 0x245070, 0x4c8c94], LEAF: [0x0c2440, 0x185858, 0x389068, 0xa0d46c], WATER: [0x0c1c50, 0x1a4888, 0x3488bc, 0xa0ecec], CORAL: [0x541848, 0xa83454, 0xf0705c, 0xffd0a0], CORAL2: [0x5c3024, 0xb06c2c, 0xf0b44c, 0xfff0a8], CORAL3: [0x2c2068, 0x6450a8, 0xa89cdc, 0xf0e0f4], SHELL: [0x54508c, 0xa8a0c0, 0xe8d8d0, 0xfffaf0], MUSH: [0x2050a0, 0x50a0e0, 0xa8e4ff, 0xffffff], WOOD: [0x1c1830, 0x48404c, 0x807060, 0xc0ac84], CLOTH: [0x4c4870, 0x8890ac, 0xd4d8d0, 0xfffcec] };
export const USED = [...new Set([...BASE, 'MUSH', 'CLOTH', 'GOLD', 'CORAL', 'CORAL2', 'CORAL3', 'SHELL'])];
const TAKE = ['bars', 'sidebars', 'crack', 'box', 'boxopen', 'lever', 'campfire'];
export const MANY = { ...Object.fromEntries(TAKE.map((k) => [k, CAVE[k]])), reef: 9, sconce: 1, tideshell: 1, raft: 2, capiz: 1, crab: 1, jelly: 2, netpost: 2, floats: 1, hull: 1, barrels: 1, pot: 1, riches: 1, stump: 2, weed: 3, polyp: 3 };
/** What makes each room its own place. `floor`: old paving. `trails`: pale sand. */
export const LOOK = {
  'coral-mouth': { title: 'Coral Cave', trails: [[[240, 272], [240, 20]], [[240, 150], [470, 144]], [[236, 160], [120, 150]]], floor: [], sand: 1, murals: { 10: 'tide', 19: 'crab' }, add: [['weed', 36, 200, 0], ['polyp', 200, 226, 1], ['weed', 444, 130, 1], ['polyp', 90, 60, 0]] },
  'coral-hall': { title: 'Hall of Two Tides', trails: [[[288, 384], [288, 20]], [[0, 208], [576, 208]]], floor: [[288, 250, 210, 70], [288, 52, 110, 24]], moonrow: [288, 250], add: [['polyp', 120, 250, 2], ['polyp', 456, 250, 1], ['weed', 40, 160, 0], ['weed', 540, 160, 2]] },
  'coral-nets': { title: 'Tangled Nets', trails: [[[470, 144], [60, 144]]], floor: [], add: [['netpost', 306, 66, 0], ['netpost', 236, 246, 1], ['floats', 420, 232, 0], ['hull', 76, 200, 0], ['floats', 104, 240, 0]] },
  'coral-shell': { title: 'Listening Room', trails: [[[0, 144], [210, 144]]], floor: [[392, 140, 74, 48]], spiral: [250, 144], add: [['polyp', 70, 60, 1], ['polyp', 90, 232, 0], ['weed', 446, 150, 0], ['weed', 230, 56, 1]] },
  'coral-cross': { title: 'Where Waters Meet', trails: [[[240, 272], [240, 20]], [[0, 144], [470, 144]]], floor: [[232, 144, 94, 70]], swirl: [232, 146], add: [['weed', 150, 60, 0], ['polyp', 156, 236, 2]] },
  'coral-wreck': { title: 'The Drowned Maze', trails: [[[470, 144], [50, 144]]], floor: [], planks: [[250, 144, 58, 98], [70, 216, 50, 34]], add: [['barrels', 436, 58, 0], ['weed', 380, 240, 1], ['floats', 224, 238, 0], ['polyp', 118, 56, 1]] },
  'coral-garden': { title: 'Coral Garden', trails: [[[0, 144], [240, 150], [240, 20]]], floor: [], garden: 1, add: [['weed', 60, 70, 0], ['weed', 60, 230, 1], ['polyp', 100, 116, 0], ['polyp', 260, 230, 1], ['polyp', 440, 100, 2], ['weed', 300, 240, 2], ['polyp', 330, 128, 1], ['polyp', 40, 190, 2], ['weed', 450, 236, 0], ['polyp', 210, 110, 2]] },
  'coral-pearl': { title: 'Forgotten Pool', trails: [[[240, 272], [240, 150]]], floor: [[240, 126, 90, 56]], pearl: [240, 122], add: [['weed', 40, 232, 0], ['weed', 440, 232, 1], ['polyp', 120, 144, 0], ['polyp', 362, 144, 2]] },
  'coral-deep': { title: 'The Deep Stair', trails: [[[240, 272], [240, 20]], [[240, 144], [470, 144]]], floor: [[170, 160, 150, 62], [420, 150, 60, 60]], stair: 1, add: [['polyp', 36, 150, 1], ['weed', 286, 232, 0], ['stump', 180, 156, 0]] },
  'coral-throne': { title: "Siyokoy's Throne", trails: [[[240, 272], [240, 20]]], floor: [[240, 146, 190, 104]], fan: 1, crest: [240, 158], add: [['riches', 108, 100, 0], ['riches', 372, 100, 0], ['stump', 118, 170, 0], ['stump', 362, 170, 1], ['polyp', 150, 232, 0], ['polyp', 330, 232, 0]] },
};
export const ROCKS = new Set([87, 88, 46]);
/** Rooms whose water moves. */
export const TIDAL = Object.keys(ROOMS).filter((id) => ROOMS[id].objects.some((o) => o.type === 'tide'));
const COLOR = { 'coral-red': 0, 'coral-gold': 1, 'coral-violet': 2 };
/** Everything that never changes in a room: [kind, x, y, number]. The page adds the gates, rafts and chests. */
export const furnish = (id) => {
  const room = ROOMS[id], out = [...LOOK[id].add];
  room.solid.forEach((row, y) => row.forEach((t, x) => { if (t === 21) out.push(['pot', x * 16 + 8, y * 16 + 14, 0]); if (t === 32) out.push(['campfire', x * 16 + 8, y * 16 + 12, 0]); }));
  room.objects.forEach((o, i) => { if (o.type === 'exit' && o.name === 'north' && o.to !== 'coral-pearl') out.push(['sconce', o.x - 13, 32, 0], ['sconce', o.x + 45, 32, 0]); if (o.type === 'gather') out.push([o.name, o.x, o.y + 5, 0]); if (o.type === 'prop') out.push(['reef', o.x, o.y + 7, COLOR[o.name] + 3 * (i % 3)]); if (o.type === 'tidestone') out.push(['tideshell', o.x, o.y + 6, 0]); });
  return out;
};
const base = { sheet: [1100, 420], things: Object.entries(MANY).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [kind, 0, 0, i])), day: false, ramps: RAMPS, ambient: [0.42, 0.52, 0.66], sun: [0xc0f0ff, 0.7] }, size = (id) => (ROOMS[id] ? { w: ROOMS[id].w * 16, h: ROOMS[id].h * 16 } : { w: 16, h: 16 });
export const MAPS = Object.fromEntries([...Object.keys(ROOMS), ...TIDAL.map((id) => `${id}-low`), 'pieces'].map((name) => { const id = name.replace('-low', ''); return [name, make({ ...base, id, low: name !== id, title: LOOK[id]?.title ?? 'Pieces', world: size(id) })]; }));
export const lampsOf = (id) => (ROOMS[id] ? [...furnish(id).flatMap(([k, x, y]) => ({ sconce: [[x, y + 14, 74, 0.26, 'moon']], campfire: [[x, y + 6, 130, 0.36]], tideshell: [[x, y + 2, 76, 0.24, 'moon']], riches: [[x, y, 46, 0.16]] })[k] ?? []), ...(LOOK[id].pearl ? [[...LOOK[id].pearl, 130, 0.36, 'moon']] : []), ...(LOOK[id].crest ? [[...LOOK[id].crest, 110, 0.24, 'moon']] : []), ...(LOOK[id].spiral ? [[...LOOK[id].spiral, 100, 0.2, 'moon']] : [])] : []);
export const LAMPS = lampsOf((new URLSearchParams(globalThis.location?.search ?? '').get('village') ?? '').replace('-low', '')), SET = {}, inside = () => 0;
