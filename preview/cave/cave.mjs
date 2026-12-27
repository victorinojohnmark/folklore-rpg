// The Cave of Lost Paths: 11 rooms, the same as in the game, with new pictures. The colors come from the Tikbalang's battle place. It is always dark here.
import { KIND, make } from './places.mjs';
import { ROOMS } from './rooms.mjs';
import { NIGHT, USED as BASE } from './style.mjs';
Object.assign(KIND, {
  rock: { box: [21, 22, 7], shade: 15 },
  gems: { box: [17, 34, 7], shade: 13, light: [[0, -12, 34, 'moon']] }, stalag: { box: [16, 40, 6], shade: 12 }, torchoff: { box: [18, 56, 8], shade: 14 }, torch: { box: [18, 56, 8], shade: 14, light: [[0, -38, 62, 'fire', 1]] }, sconce: { box: [8, 26, 4], shade: 0, light: [[0, -15, 34, 'fire', 1]] },
  bars: { box: [20, 48, 6], shade: 0 }, sidebars: { box: [10, 66, 8], shade: 0 }, crack: { box: [42, 44, 6], shade: 0 }, box: { box: [18, 28, 6], shade: 15 }, boxopen: { box: [18, 34, 6], shade: 15 }, lever: { box: [16, 30, 6], shade: 10 }, plate: { box: [10, 10, 10], shade: 0 }, pushstone: { box: [13, 26, 6], shade: 12 },
  glass: { box: [16, 40, 6], shade: 11, light: [[0, -20, 26, 'moon']] }, eye: { box: [14, 34, 6], shade: 11 }, eyeopen: { box: [14, 34, 6], shade: 11, light: [[0, -20, 44, 'moon']] }, horse: { box: [62, 74, 14], shade: 44, light: [[-38, -4, 26, 'fire'], [30, -2, 22, 'fire']] }, loot: { box: [22, 18, 8], shade: 12 }, pack: { box: [22, 26, 6], shade: 14 }, bed: { box: [48, 22, 14], shade: 0 },
  ore: { box: [15, 18, 6], shade: 9 }, campfire: { box: [20, 34, 10], shade: 0, light: [[0, -8, 66, 'fire', 1]] }, shrooms: { box: [13, 18, 5], shade: 6, light: [[0, -6, 16, 'moon']] }, bat: { box: [10, 8, 6], shade: 0 }, window: { box: [18, 34, 4], shade: 0, light: [[0, -16, 46, 'moon']] },
});
// The pieces are painted side by side, so the light of one would fall on the next. The page adds the light instead.
if (new URLSearchParams(globalThis.location?.search ?? '').get('village') === 'pieces') for (const kind of Object.values(KIND)) delete kind.light;
const RAMPS = { ...NIGHT, GRASS: [0x181224, 0x322a44, 0x544a64, 0x8c7e94], DIRT: [0x201828, 0x483a4c, 0x76606e, 0xb09a94], STONE: [0x201e36, 0x4c4866, 0x827c98, 0xccc6cc], MUSH: [0x2c1c60, 0x5c48b4, 0x9c94f0, 0xf0f0ff], WATER: [0x0a1030, 0x1c3058, 0x3c6494, 0x9ccce8], CLOTH: [0x4c4060, 0x988ca4, 0xd8ccc4, 0xfff8e8] };
export const USED = [...BASE, 'MUSH', 'CLOTH'];
/** How many different pictures there are of each thing. gems 3-5 are small. bars: plain, moon lock, small lock, stone, roots. */
export const MANY = { rock: 4, gems: 6, crystal: 2, pillar: 4, stalag: 4, torchoff: 1, torch: 1, sconce: 1, bars: 5, sidebars: 2, crack: 1, box: 1, boxopen: 1, lever: 2, plate: 1, pushstone: 1, glass: 2, eye: 1, eyeopen: 1, horse: 1, loot: 2, pack: 1, bed: 2, ore: 1, campfire: 1, shrooms: 4, bat: 2, window: 1, cradle: 1, nest: 1, fern: 2, dead: 1 };
/** What makes each room its own place. `floor`: old paving (x, y, wide, high). `trails`: worn earth. `murals`: pictures on the wall. */
export const LOOK = {
  'cave-entrance': { title: 'Cave of Lost Paths', floor: [[240, 24, 70, 40]], trails: [[[240, 272], [236, 190], [240, 100], [240, 20]], [[240, 150], [340, 142], [470, 144]], [[236, 170], [110, 146]]], murals: { 10: 'horse', 19: 'order' }, moss: 1, pools: [[70, 218, 34, 13]], add: [['pack', 72, 158, 0], ['fern', 206, 250, 0], ['fern', 276, 252, 1]] },
  'cave-hall': { title: 'Echoing Hall', floor: [[240, 144, 176, 92]], trails: [[[240, 272], [240, 20]], [[0, 144], [470, 144]]], rings: [240, 146], pools: [[64, 66, 24, 9], [404, 236, 30, 10]], add: [] },
  'cave-puzzle': { title: 'Room of Three Flames', floor: [[236, 96, 170, 44]], trails: [[[470, 144], [300, 140], [230, 96]], [[240, 20], [240, 110]], [[180, 110], [130, 200]]], murals: { 7: 'mountain', 11: 'bamboo', 21: 'moon' }, pools: [[200, 224, 30, 11]], add: [] },
  'cave-treasure': { title: 'Crystal Chamber', floor: [[376, 144, 74, 46]], trails: [[[0, 144], [200, 146], [376, 146]]], veins: 1, pools: [[250, 226, 46, 15]], add: [['crystal', 456, 252, 0], ['crystal', 40, 254, 1], ['gems', 300, 38, 4], ['gems', 200, 38, 5], ['gems', 464, 118, 3], ['gems', 88, 38, 3], ['gems', 420, 38, 5]] },
  'cave-cross': { title: 'Crossing of Echoes', floor: [[288, 206, 130, 82], [288, 60, 40, 80], [288, 340, 40, 80], [80, 208, 110, 34], [496, 208, 110, 34]], trails: [[[288, 384], [288, 20]], [[0, 208], [576, 208]]], murals: { 12: 'lost' }, compass: [288, 214], pools: [[110, 330, 40, 14], [470, 96, 36, 12]], add: [] },
  'cave-stones': { title: 'Room of Three Stones', floor: [[220, 140, 150, 80]], trails: [[[240, 272], [240, 140], [470, 144]], [[240, 200], [130, 214]]], murals: { 19: 'stones' }, pools: [[400, 210, 32, 11]], add: [] },
  'cave-nest': { title: "Old Aswang's Nest", floor: [], trails: [[[0, 144], [200, 146], [370, 150]]], claws: 1, webs: [[16, 32, 1, 40], [464, 32, -1, 46], [16, 250, 1, 24]], pools: [], add: [['nest', 238, 216, 0], ['cradle', 300, 84, 0], ['bed', 372, 96, 1], ['nest', 86, 226, 0]] },
  'cave-secret': { title: 'Forgotten Room', floor: [[240, 122, 96, 58]], trails: [[[240, 272], [240, 130]]], murals: { 10: 'days' }, shaft: [240, 116], moss: 1, pools: [[110, 214, 40, 15]], add: [['shrooms', 150, 200, 0], ['shrooms', 74, 206, 2], ['shrooms', 330, 214, 0], ['fern', 180, 140, 0], ['fern', 306, 138, 1]] },
  'cave-lost': { title: 'The Endless Hall', floor: [[240, 144, 260, 150]], trails: [], steps: [240, 158], pools: [], add: [] },
  'cave-shrine': { title: 'Broken Shrine', floor: [[128, 132, 100, 62], [330, 150, 110, 80]], trails: [[[240, 272], [240, 150], [240, 20]], [[240, 150], [470, 144]], [[240, 160], [128, 160]]], pools: [[90, 226, 32, 12]], add: [['loot', 74, 164, 0], ['loot', 190, 152, 1]] },
  'cave-boss': { title: "Tikbalang's Den", floor: [[240, 146, 200, 104]], trails: [[[240, 272], [240, 20]]], moons: [240, 142], hooves: 1, moss: 1, pools: [], add: [['bed', 136, 62, 0], ['bed', 344, 234, 0]] },
};
/** Tile numbers of rock walls, and of what stands inside a room. */
export const ROCKS = new Set([42, 43, 46]), PLACE = { rock: 48, crystal: 45, campfire: 32 };
const r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
/** Everything that never changes in a room: [kind, x, y, number]. The page adds the gates, torches and chests. */
export const furnish = (id) => {
  const room = ROOMS[id], out = [...LOOK[id].add], pillars = { 'cave-hall': 1, 'cave-lost': 1, 'cave-cross': 1 }[id];
  room.solid.forEach((row, y) => row.forEach((t, x) => { const X = x * 16 + 8, Y = y * 16 + 14, n = Math.floor(r(x * 3.3 + y * 17.1) * 12); if (t === PLACE.rock) out.push(pillars && (id !== 'cave-cross' || [10, 24].includes(x)) && !(id === 'cave-cross' && [8, 16].includes(y)) ? ['pillar', X, Y, n % 4] : ['rock', X, Y, n % 4]); if (t === PLACE.crystal) out.push(n > 7 ? ['crystal', X, Y, n % 2] : ['gems', X, Y, n % 3]); if (t === PLACE.campfire) out.push(['campfire', X, Y - 2, 0]); }));
  for (const o of room.objects) { if ((o.type === 'exit' || o.type === 'lost') && o.name === 'north' && o.to !== 'cave-secret') out.push(['sconce', o.x - 9, 33, 0], ['sconce', o.x + 41, 33, 0]); if (o.type === 'gather') out.push(['ore', o.x, o.y + 4, 0]); if (o.name === 'horse-shrine') out.push(['horse', o.x, o.y, 0]); if (o.type === 'beam') out.push(['window', o.x, 32, 0]); }
  // Teeth of stone along the edges, on the rock and never on the floor. Mushrooms in the corners.
  for (let i = 0; i < room.w; i++) if (r(i * 7.7 + room.w + out.length) > 0.8 && ROCKS.has(room.solid[room.h - 1][i]) && ROCKS.has(room.solid[room.h - 1][i - 1])) out.push(['stalag', i * 16, room.h * 16 + 4, i % 4]);
  return out;
};
const base = { sheet: [1100, 420], things: Object.entries(MANY).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [kind, 0, 0, i])), day: false, ramps: RAMPS, ambient: [0.44, 0.42, 0.63], sun: [0xc0b8f4, 0.66] };
export const MAPS = Object.fromEntries([...Object.keys(ROOMS), 'pieces'].map((id) => [id, make({ ...base, id, title: LOOK[id]?.title ?? 'Pieces', world: ROOMS[id] ? { w: ROOMS[id].w * 16, h: ROOMS[id].h * 16 } : { w: 16, h: 16 } })]));
/** Lights on the floor of one room. */
export const lampsOf = (id) => (ROOMS[id] ? [...furnish(id).flatMap(([k, x, y]) => ({ sconce: [[x, y + 12, 70, 0.26]], campfire: [[x, y + 6, 130, 0.36]], crystal: [[x, y, 74, 0.24, 'moon']], gems: [[x, y, 46, 0.16, 'moon']], horse: [[x - 38, y + 6, 60, 0.24], [x + 30, y + 6, 50, 0.2]], window: [[x, y + 24, 80, 0.3, 'moon']] })[k] ?? []), ...ROOMS[id].objects.filter((o) => o.type === 'torch' || o.type === 'step').map((o) => [o.x, o.y + 8, 64, 0.16]), ...(LOOK[id].shaft ? [[...LOOK[id].shaft, 130, 0.42, 'moon']] : []), ...(LOOK[id].moons ? [[...LOOK[id].moons, 120, 0.3, 'moon']] : [])] : []);
export const LAMPS = lampsOf(new URLSearchParams(globalThis.location?.search ?? '').get('village')), SET = {}, inside = () => 0;
