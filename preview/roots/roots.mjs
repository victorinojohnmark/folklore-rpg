// The Sunken Roots, home of the Old One: 10 rooms, the same as in the game, with new pictures. Rooms with wheels are painted three times: high, middle and low water.
import { MANY as CAVE } from './cave.mjs';
import { KIND, make } from './places.mjs';
import { ROOMS } from './rooms.mjs';
import { NIGHT, USED as BASE } from './style.mjs';
Object.assign(KIND, {
  sconce: { box: [14, 28, 5], shade: 0, light: [[0, -13, 40, 'moon']] }, valve: { box: [20, 46, 7], shade: 14 }, logs: { box: [28, 6, 40], shade: 0 }, hook: { box: [12, 42, 7], shade: 10 }, herb: { box: [14, 20, 6], shade: 8 }, crab: { box: [14, 18, 5], shade: 8 },
  shroom: { box: [18, 40, 6], shade: 12, light: [[0, -20, 34, 'moon']] }, knot: { box: [20, 34, 8], shade: 15 }, oldroot: { box: [30, 40, 7], shade: 22 }, fish: { box: [14, 12, 6], shade: 7 }, fishbone: { box: [18, 12, 6], shade: 6 }, sedge: { box: [14, 38, 4], shade: 6, sway: 1.6 }, sprout: { box: [10, 16, 4], shade: 5 },
  croc: { box: [20, 44, 8], shade: 17 }, offering: { box: [18, 22, 7], shade: 15 }, pot: { box: [12, 24, 5], shade: 10 }, stump: { box: [18, 52, 7], shade: 16 },
});
if (new URLSearchParams(globalThis.location?.search ?? '').get('village') === 'pieces') for (const kind of Object.values(KIND)) delete kind.light;
const RAMPS = { ...NIGHT, GRASS: [0x12261f, 0x274a35, 0x4a7444, 0xa0b85c], DIRT: [0x241c20, 0x4c3e38, 0x7e6a50, 0xc4ac80], STONE: [0x1a2630, 0x42565c, 0x7a8e88, 0xccd8b8], BARK: [0x1c141e, 0x46322e, 0x7a5a42, 0xbc9668], DEEP: [0x080f16, 0x12232a, 0x24423f, 0x50786a], LEAF: [0x0e2822, 0x22543a, 0x4c8844, 0xb4cc60], WATER: [0x08202e, 0x124c56, 0x268a80, 0xa0f0c8], MUSH: [0x145060, 0x2c98a0, 0x74ecd0, 0xe8fff4], CORAL: [0x541c2c, 0xa83c3c, 0xe87c54, 0xffd0a0], SHELL: [0x545068, 0xa098a4, 0xe0d8c8, 0xfffaf0], CLOTH: [0x4c4868, 0x8c8ca0, 0xd8d4c4, 0xfffcec] };
export const USED = [...new Set([...BASE, 'MUSH', 'CLOTH', 'GOLD', 'CORAL', 'SHELL'])];
const TAKE = ['bars', 'sidebars', 'crack', 'box', 'boxopen', 'lever', 'campfire'];
export const MANY = { ...Object.fromEntries(TAKE.map((k) => [k, CAVE[k]])), sconce: 1, valve: 4, logs: 1, hook: 1, herb: 1, crab: 1, shroom: 3, knot: 2, oldroot: 3, fish: 2, fishbone: 1, sedge: 3, sprout: 2, croc: 1, offering: 1, pot: 1, stump: 2 };
/** What makes each room its own place. `trails`: worn mud. `floor`: the old stone road. */
export const LOOK = {
  'roots-door': { title: 'Sunken Roots', trails: [[[240, 272], [240, 20]], [[240, 150], [470, 144]], [[236, 160], [120, 150]]], floor: [[240, 70, 90, 34]], murals: { 10: 'croc', 19: 'levels' }, add: [['croc', 202, 70, 0], ['croc', 278, 70, 0], ['pot', 40, 130, 0], ['sedge', 444, 116, 0]] },
  'roots-hub': { title: 'Hall of Wheels', trails: [[[288, 384], [288, 20]], [[0, 208], [576, 208]]], floor: [[288, 220, 170, 84], [288, 54, 100, 24]], levels: [288, 270], murals: { 12: 'ogre' }, add: [['sedge', 74, 180, 0], ['sedge', 136, 330, 1], ['sedge', 72, 300, 2], ['stump', 330, 330, 1]] },
  'roots-well': { title: 'The Old Well', trails: [[[470, 144], [250, 144]], [[110, 146], [40, 146]]], floor: [[320, 146, 90, 62], [60, 144, 50, 40]], well: [330, 148], add: [['sedge', 122, 220, 0], ['sedge', 216, 70, 1], ['sedge', 214, 240, 2], ['pot', 384, 116, 0]] },
  'roots-pond': { title: 'Fish Pond', trails: [[[0, 144], [100, 144]]], floor: [], mud: [264, 150, 176, 92], add: [['fishbone', 220, 112, 0], ['fishbone', 330, 208, 0], ['fish', 246, 196, 1], ['fish', 300, 90, 0], ['sedge', 60, 120, 0], ['sedge', 446, 176, 1]] },
  'roots-sluice': { title: 'The Water Gate', trails: [[[240, 272], [240, 20]], [[0, 144], [470, 144]]], floor: [[238, 130, 96, 74]], levels: [240, 160], add: [['sedge', 74, 70, 0], ['sedge', 134, 240, 1], ['sedge', 330, 70, 2]] },
  'roots-posts': { title: 'Room of Posts', trails: [[[470, 144], [370, 144]], [[230, 144], [40, 144]]], floor: [[400, 150, 62, 50]], planks: [[232, 144, 46, 96], [70, 200, 48, 44]], add: [['sedge', 122, 60, 0], ['sedge', 182, 244, 1], ['sedge', 358, 60, 2], ['pot', 440, 60, 0]] },
  'roots-moss': { title: 'Mossy Hollow', trails: [[[0, 144], [240, 150], [240, 20]]], floor: [], lush: 1, add: [['sprout', 60, 60, 0], ['sprout', 70, 226, 1], ['shroom', 446, 160, 1], ['shroom', 60, 180, 2], ['sprout', 256, 120, 0], ['sprout', 330, 150, 1], ['sprout', 420, 60, 0], ['stump', 450, 60, 0]] },
  'roots-spring': { title: 'Hidden Spring', trails: [[[240, 272], [240, 120]]], floor: [[240, 92, 52, 44]], clear: 1, add: [['sedge', 136, 74, 0], ['sedge', 344, 74, 1], ['sprout', 60, 210, 0], ['sprout', 420, 210, 1], ['sprout', 200, 220, 0]] },
  'roots-deep': { title: 'The Drowned Road', trails: [[[240, 272], [240, 20]], [[380, 144], [470, 144]]], floor: [[240, 150, 74, 150], [414, 148, 56, 46], [90, 206, 70, 30]], add: [['stump', 190, 70, 0], ['stump', 300, 236, 1], ['sedge', 60, 92, 0], ['sedge', 378, 190, 1], ['sedge', 40, 168, 2]] },
  'roots-den': { title: "The Old One's Den", trails: [[[240, 272], [240, 20]]], floor: [[240, 146, 160, 104]], croc: [240, 162], add: [['offering', 168, 92, 0], ['offering', 312, 92, 0], ['fishbone', 140, 190, 0], ['fishbone', 346, 198, 0], ['sedge', 88, 180, 0], ['sedge', 394, 180, 1], ['stump', 104, 200, 0], ['stump', 378, 208, 1]] },
};
export const ROCKS = new Set([75, 76, 46]);
/** Rooms whose water moves. The names of their other pictures end with these words. */
export const TIDAL = Object.keys(ROOMS).filter((id) => ROOMS[id].objects.some((o) => o.type === 'water')), HEIGHT = ['-low', '-mid', ''];
/** Everything that never changes in a room: [kind, x, y, number]. The page adds the gates, wheels, logs and chests. */
export const furnish = (id) => {
  const room = ROOMS[id], out = [...LOOK[id].add], prop = { mushrooms: ['shroom', 3, 6], knot: ['knot', 2, 7], 'old-roots': ['oldroot', 3, 0], 'dry-fish': ['fish', 2, 4] };
  room.solid.forEach((row, y) => row.forEach((t, x) => { if (t === 32) out.push(['campfire', x * 16 + 8, y * 16 + 12, 0]); if (t === 62) out.push(['sprout', x * 16 + 8, y * 16 + 13, (x + y) % 2]); }));
  room.objects.forEach((o, i) => { if (o.type === 'exit' && o.name === 'north' && o.to !== 'roots-spring') out.push(['sconce', o.x - 13, 33, 0], ['sconce', o.x + 45, 33, 0]); if (o.type === 'gather') out.push([o.name === 'herbs' ? 'herb' : 'crab', o.x, o.y + 5, 0]); if (o.type === 'prop') { const [kind, n, down] = prop[o.name]; out.push([kind, o.x, o.y + down, i % n]); } });
  return out;
};
const base = { sheet: [1000, 460], things: Object.entries(MANY).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [kind, 0, 0, i])), day: false, ramps: RAMPS, ambient: [0.36, 0.45, 0.5], sun: [0xd0f0e0, 0.66] }, size = (id) => (ROOMS[id] ? { w: ROOMS[id].w * 16, h: ROOMS[id].h * 16 } : { w: 16, h: 16 });
export const MAPS = Object.fromEntries([...Object.keys(ROOMS), ...TIDAL.flatMap((id) => [`${id}-low`, `${id}-mid`]), 'pieces'].map((name) => { const id = name.replace(/-(low|mid)$/, ''); return [name, make({ ...base, id, water: name.endsWith('-low') ? 0 : name.endsWith('-mid') ? 1 : 2, title: LOOK[id]?.title ?? 'Pieces', world: size(id) })]; }));
export const lampsOf = (id) => (ROOMS[id] ? [...furnish(id).flatMap(([k, x, y]) => ({ sconce: [[x, y + 14, 74, 0.26, 'moon']], campfire: [[x, y + 6, 130, 0.36]], shroom: [[x, y, 58, 0.24, 'moon']] })[k] ?? []), ...(LOOK[id].clear ? [[240, 96, 130, 0.34, 'moon']] : []), ...(LOOK[id].croc ? [[...LOOK[id].croc, 120, 0.2, 'moon']] : []), ...(LOOK[id].well ? [[...LOOK[id].well, 80, 0.24, 'moon']] : []), ...(LOOK[id].levels ? [[...LOOK[id].levels, 80, 0.16, 'moon']] : [])] : []);
export const LAMPS = lampsOf((new URLSearchParams(globalThis.location?.search ?? '').get('village') ?? '').replace(/-(low|mid)$/, '')), SET = {}, inside = () => 0;
