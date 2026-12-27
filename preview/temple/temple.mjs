// The Moon Temple, home of the last moon: 10 rooms, the same as in the game, with new pictures. The two rooms with a tide are painted twice: high and low.
import { MANY as CAVE } from './cave.mjs';
import { KIND, make } from './places.mjs';
import { ROOMS } from './rooms.mjs';
import { NIGHT, USED as BASE } from './style.mjs';
Object.assign(KIND, {
  sconce: { box: [12, 40, 5], shade: 0, light: [[0, -27, 44, 'moon']] }, glass: { box: [18, 44, 7], shade: 13 }, eyestone: { box: [18, 44, 7], shade: 14 }, tideshell: { box: [26, 38, 10], shade: 22, light: [[0, -11, 40, 'moon']] }, hook: { box: [12, 42, 7], shade: 10 },
  column: { box: [18, 84, 7], shade: 15 }, broken: { box: [32, 46, 8], shade: 24 }, gong: { box: [40, 78, 7], shade: 30, light: [[0, -38, 30, 'fire']] }, brazier: { box: [16, 52, 6], shade: 13, light: [[0, -38, 46, 'moon']] }, bigmoon: { box: [54, 112, 6], shade: 0, light: [[0, -56, 128, 'moon']] },
  altar: { box: [36, 34, 9], shade: 32 }, flower: { box: [14, 20, 5], shade: 6, light: [[0, -9, 14, 'moon']] }, capiz: { box: [12, 14, 6], shade: 6 }, ore: { box: [14, 18, 6], shade: 10 }, urn: { box: [13, 30, 5], shade: 11 }, offering: { box: [18, 24, 6], shade: 14, light: [[0, -20, 20, 'fire', 1]] },
});
if (new URLSearchParams(globalThis.location?.search ?? '').get('village') === 'pieces') for (const kind of Object.values(KIND)) delete kind.light;
const RAMPS = { ...NIGHT, STONE: [0x1e1c40, 0x424674, 0x767ea8, 0xd0d4ec], SHELL: [0x3a3862, 0x787ca8, 0xb8bedc, 0xf6f6ff], DEEP: [0x0a0a20, 0x151a3c, 0x26325e, 0x5068a4], DIRT: [0x1c1a38, 0x3c3a5c, 0x6c6c8c, 0xb0b0c8], GRASS: [0x102440, 0x1c4854, 0x388074, 0x94d0a0], LEAF: [0x102040, 0x1c4c58, 0x3c8c80, 0xa8e0b0], GOLD: [0x40241c, 0x90601f, 0xdca43c, 0xffe8a4], RED: [0x2c0e24, 0x741c38, 0xc04444, 0xf4a070], BLUE: [0x181440, 0x2c2464, 0x54409c, 0xa088dc], WATER: [0x0a1840, 0x143c74, 0x2c7cb0, 0xace8ff], MUSH: [0x3c50a4, 0x7c9ce8, 0xb8d4ff, 0xffffff], SAND: [0x585c88, 0x989fc4, 0xd0d6ea, 0xffffff], CLOUD: [0x2c2c64, 0x585c98, 0x9498c8, 0xe8e4f8], CORAL: [0x541848, 0xa83454, 0xf0705c, 0xffd0a0], CORAL2: [0x5c3024, 0xb06c2c, 0xf0b44c, 0xfff0a8] };
export const USED = [...new Set([...BASE, 'MUSH', 'GOLD', 'SHELL', 'CLOUD', 'CORAL', 'CORAL2'])];
const TAKE = ['bars', 'sidebars', 'crack', 'box', 'boxopen', 'lever', 'campfire'];
export const MANY = { ...Object.fromEntries(TAKE.map((k) => [k, CAVE[k]])), sconce: 1, glass: 2, eyestone: 2, tideshell: 1, hook: 1, column: 3, broken: 3, gong: 1, brazier: 1, bigmoon: 1, altar: 2, flower: 2, capiz: 1, ore: 1, urn: 2, offering: 1 };
/** What makes each room its own place. `rugs`: old red cloth [left, top, right, bottom]. `seal`: the seven moons. */
export const LOOK = {
  'temple-gate': { title: 'Moon Temple', rugs: [[222, 36, 258, 272]], seal: [240, 150, 62], murals: { 8: 'seven', 21: 'noise' }, add: [['urn', 40, 70, 0], ['urn', 58, 64, 1], ['flower', 60, 180, 0], ['flower', 376, 236, 1], ['urn', 440, 236, 0]] },
  'temple-hall': { title: 'Hall of Pale Light', rugs: [[270, 36, 306, 384], [0, 192, 250, 224], [326, 192, 576, 224]], seal: [288, 208, 80], murals: { 22: 'mirror' }, add: [['urn', 40, 70, 1], ['urn', 540, 340, 0], ['flower', 320, 330, 0], ['flower', 130, 330, 1], ['brazier', 226, 340, 0], ['brazier', 350, 340, 0]] },
  'temple-mirror': { title: 'The Silver Mirror', rugs: [], silver: [270, 146, 150], add: [['brazier', 40, 74, 0], ['brazier', 40, 236, 0], ['urn', 440, 70, 0]] },
  'temple-lens': { title: 'The First Light', rugs: [[0, 128, 70, 160]], rays: [88, 38], add: [['urn', 440, 70, 1], ['flower', 200, 60, 0], ['flower', 60, 236, 1], ['urn', 250, 238, 0]] },
  'temple-eyes': { title: 'Room of Two Eyes', rugs: [[404, 128, 480, 160]], eyes: [[176, 124, 36], [318, 180, 36]], add: [['urn', 440, 70, 0], ['flower', 120, 236, 0], ['urn', 440, 238, 1]] },
  'temple-trial': { title: 'Room of Four Gifts', rugs: [[222, 204, 258, 272]], gifts: [220, 142, 50], murals: { 9: 'gifts' }, add: [['urn', 440, 70, 0], ['flower', 52, 60, 0]] },
  'temple-pools': { title: 'Moon Pools', rugs: [[0, 128, 60, 160]], pond: 1, add: [['flower', 268, 236, 0], ['flower', 440, 120, 1], ['urn', 40, 60, 0]] },
  'temple-secret': { title: 'The Quiet Moon', rugs: [], quiet: [232, 112], add: [['flower', 60, 130, 0], ['flower', 420, 150, 1], ['flower', 180, 60, 1], ['flower', 300, 62, 0]] },
  'temple-stair': { title: 'The Long Stair', rugs: [[220, 36, 260, 272]], steps: [240, 44, 44, 240], add: [['urn', 40, 240, 0], ['urn', 440, 236, 1], ['flower', 130, 150, 0], ['flower', 350, 230, 1], ['brazier', 150, 74, 0], ['brazier', 330, 74, 0]] },
  'temple-top': { title: 'The Seventh Moon', rugs: [[222, 206, 258, 272]], seal: [240, 170, 92], sky: 1, add: [['offering', 196, 174, 0], ['offering', 284, 174, 0], ['flower', 60, 90, 0], ['flower', 430, 170, 1]] },
};
export const ROCKS = new Set([93, 94, 46]);
/** Rooms with a tide. Their other pictures end with -low. */
export const TIDAL = Object.keys(ROOMS).filter((id) => ROOMS[id].objects.some((o) => o.type === 'tide'));
/** Everything that never changes in a room: [kind, x, y, number]. The page adds the gates, mirrors, eyes and chests. */
export const furnish = (id) => {
  const room = ROOMS[id], out = [...LOOK[id].add], prop = { pillar: ['column', 2, 7], 'broken-pillar': ['broken', 3, 7], gong: ['gong', 1, 7], 'big-moon': ['bigmoon', 1, 12] };
  room.objects.forEach((o, i) => { if (o.type === 'exit' && o.name === 'north' && o.to !== 'temple-secret') out.push(['sconce', o.x - 20, 34, 0], ['sconce', o.x + 52, 34, 0]); if (o.type === 'look' && o.name === 'temple-campfire') out.push(['campfire', o.x, o.y + 5, 0]); if (o.type === 'tidestone') out.push(['tideshell', o.x, o.y + 6, 0]); if (o.type === 'gather') out.push([o.name === 'iron' ? 'ore' : 'capiz', o.x, o.y + 5, 0]); if (o.type === 'prop' && prop[o.name]) { const [kind, n, down] = prop[o.name]; out.push([kind, o.x, o.y + down, kind === 'column' && (i % 5 === 3 || (o.y < 100 && Object.keys(LOOK[id].murals ?? {}).some((t) => Math.abs(t * 16 + 8 - o.x) < 46))) ? 2 : i % n]); } });
  return out;
};
const base = { sheet: [1000, 620], things: Object.entries(MANY).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [kind, 0, 0, i])), day: false, ramps: RAMPS, ambient: [0.42, 0.44, 0.64], sun: [0xd8e0ff, 0.66] }, size = (id) => (ROOMS[id] ? { w: ROOMS[id].w * 16, h: ROOMS[id].h * 16 } : { w: 16, h: 16 });
export const MAPS = Object.fromEntries([...Object.keys(ROOMS), ...TIDAL.map((id) => `${id}-low`), 'pieces'].map((name) => { const id = name.replace(/-low$/, ''); return [name, make({ ...base, id, low: name.endsWith('-low'), title: LOOK[id]?.title ?? 'Pieces', world: size(id) })]; }));
export const lampsOf = (id) => (ROOMS[id] ? [...furnish(id).flatMap(([k, x, y]) => ({ sconce: [[x, y + 14, 78, 0.24, 'moon']], brazier: [[x, y + 4, 90, 0.24, 'moon']], campfire: [[x, y + 6, 130, 0.36]], tideshell: [[x, y + 2, 76, 0.24, 'moon']], bigmoon: [[x, y + 34, 220, 0.34, 'moon']], offering: [[x, y, 40, 0.2]] })[k] ?? []), ...ROOMS[id].objects.filter((o) => o.type === 'beam').map((o) => [o.x, 60, 90, 0.28, 'moon']), ...(LOOK[id].seal && !LOOK[id].sky ? [[LOOK[id].seal[0], LOOK[id].seal[1], 90, 0.22, 'moon']] : []), ...(LOOK[id].silver ? [[LOOK[id].silver[0], LOOK[id].silver[1], 170, 0.26, 'moon']] : []), ...(LOOK[id].quiet ? [[232, 116, 150, 0.34, 'moon']] : [])] : []);
export const LAMPS = lampsOf((new URLSearchParams(globalThis.location?.search ?? '').get('village') ?? '').replace(/-low$/, '')), SET = {}, inside = () => 0;
