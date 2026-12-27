// The Giant Balete, home of the Kapre: 9 rooms, the same as in the game, with new pictures. The colors come from the Kapre's battle place. Doors, chests and bars are the cave's pieces.
import { MANY as CAVE } from './cave.mjs';
import { KIND, make } from './places.mjs';
import { ROOMS } from './rooms.mjs';
import { NIGHT, USED as BASE } from './style.mjs';
Object.assign(KIND, {
  knot: { box: [19, 26, 6], shade: 15 }, sconce: { box: [9, 30, 4], shade: 0, light: [[0, -13, 38, 'fire', 1]] }, lampoff: { box: [16, 52, 7], shade: 12 }, lampon: { box: [16, 52, 7], shade: 12, light: [[0, -31, 66, 'fire', 1]] },
  sidecrack: { box: [12, 54, 8], shade: 0 }, bigjar: { box: [22, 50, 7], shade: 19 }, sacks: { box: [32, 34, 8], shade: 26 }, shelf: { box: [44, 34, 4], shade: 0 }, bowl: { box: [28, 24, 8], shade: 22 }, silver: { box: [44, 92, 8], shade: 20, light: [[0, -56, 60, 'fire'], [0, -20, 40, 'fire']] },
  leafbed: { box: [44, 56, 8], shade: 0 }, hook: { box: [9, 36, 6], shade: 9 }, pick: { box: [14, 24, 6], shade: 7 }, hoard: { box: [28, 22, 8], shade: 20, light: [[0, -8, 26, 'fire']] }, ash: { box: [34, 26, 10], shade: 28, light: [[0, -12, 60, 'fire', 1]] }, stub: { box: [30, 18, 8], shade: 20, light: [[24, -7, 24, 'fire', 1]] }, cap: { box: [18, 34, 5], shade: 9, light: [[0, -16, 26, 'fire']] },
});
if (new URLSearchParams(globalThis.location?.search ?? '').get('village') === 'pieces') for (const kind of Object.values(KIND)) delete kind.light;
const RAMPS = { ...NIGHT, GRASS: [0x181824, 0x343830, 0x5c5c3c, 0x949054], DIRT: [0x1e1622, 0x443234, 0x6e5444, 0xa4845c], BARK: [0x180e1c, 0x3c2830, 0x6c4c44, 0xa8846a], WOOD: [0x1e121c, 0x50343a, 0x885c48, 0xcc9c6c], LEAF: [0x101c20, 0x284830, 0x58783c, 0xa4b050], DEEP: [0x0c0a16, 0x1c1a28, 0x3c3438, 0x685848], MUSH: [0x3c1028, 0x8c2438, 0xd8543c, 0xffc890], STONE: [0x1e1a2a, 0x4a4450, 0x827878, 0xc8bcac], CLOTH: [0x4c4058, 0x988c98, 0xd8ccb8, 0xfff8e4] };
export const USED = [...new Set([...BASE, 'MUSH', 'CLOTH', 'GOLD'])];
const TAKE = ['bars', 'sidebars', 'box', 'boxopen', 'lever', 'plate', 'pushstone', 'campfire', 'shrooms', 'bat'];
export const MANY = { ...Object.fromEntries(TAKE.map((k) => [k, CAVE[k]])), knot: 4, sconce: 1, lampoff: 1, lampon: 1, sidecrack: 1, bigjar: 3, sacks: 1, shelf: 2, bowl: 1, silver: 1, leafbed: 1, hook: 1, pick: 3, hoard: 1, ash: 1, stub: 1, cap: 4, fern: 2 };
/** What makes each room its own place. `rings`: the middle of the growth rings and how far apart they are. `trails`: wood worn by feet. */
export const LOOK = {
  'tree-roots': { title: 'The Giant Balete', rings: [240, 420, 13], trails: [[[240, 272], [244, 150], [240, 20]], [[240, 150], [470, 144]], [[236, 160], [120, 150]]], soil: 1, moss: 0.56, roots: 9, add: [['fern', 206, 250, 0], ['fern', 280, 250, 1], ['fern', 30, 170, 0]] },
  'tree-heart': { title: 'Heart of the Tree', rings: [288, 208, 11], trails: [[[288, 384], [288, 20]], [[0, 208], [576, 208]]], sap: [288, 208], moss: 0.7, roots: 6, carving: 200, add: [] },
  'tree-hollow': { title: 'Scratching Hollow', rings: [-60, 150, 12], trails: [[[470, 144], [90, 150]], [[240, 20], [240, 150]]], claws: 1, moss: 0.68, roots: 5, add: [['hoard', 46, 150, 0]] },
  'tree-store': { title: "The Giant's Pantry", rings: [240, -120, 14], trails: [[[0, 144], [390, 150]]], mat: [388, 150], moss: 0.75, roots: 3, add: [['shelf', 90, 31, 0], ['shelf', 330, 31, 1], ['shelf', 214, 31, 0], ['sacks', 440, 72, 0], ['bowl', 330, 158, 0], ['sacks', 60, 232, 0], ['bigjar', 424, 108, 1]] },
  'tree-lamps': { title: 'Room of Sleeping Lamps', rings: [240, 144, 15], trails: [[[240, 272], [240, 20]], [[0, 144], [240, 144]]], inlay: 1, moss: 0.72, roots: 4, add: [] },
  'tree-wind': { title: 'Whistling Room', rings: [540, 60, 12], trails: [[[470, 144], [240, 150], [240, 272]]], holes: [70, 150, 236, 330, 410], moss: 0.7, roots: 4, add: [] },
  'tree-fireflies': { title: 'Nest of Fireflies', rings: [400, 230, 12], trails: [[[0, 144], [330, 150]]], moss: 0.45, bloom: 1, roots: 7, add: [['fern', 60, 210, 0], ['fern', 250, 120, 1], ['fern', 150, 160, 0], ['fern', 440, 90, 1]] },
  'tree-branch': { title: 'The High Branch', rings: [240, 1100, 9], trails: [[[240, 272], [240, 20]], [[240, 150], [470, 144]]], sky: 1, moss: 0.62, roots: 0, add: [['fern', 118, 64, 0], ['fern', 330, 180, 1]] },
  'tree-crown': { title: 'Crown of the Balete', rings: [240, 150, 16], trails: [[[240, 272], [240, 20]]], sap: [240, 156], ashy: 1, moss: 0.6, roots: 8, add: [['ash', 398, 150, 0], ['stub', 90, 146, 0], ['stub', 366, 232, 0]] },
};
export const ROCKS = new Set([75, 76, 46]), SKY = 78;
const r = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };
/** Everything that never changes in a room: [kind, x, y, number]. The page adds the gates, lamps and chests. */
export const furnish = (id) => {
  const room = ROOMS[id], out = [...LOOK[id].add];
  room.solid.forEach((row, y) => row.forEach((t, x) => { if (t === 21) out.push(['bigjar', x * 16 + 8, y * 16 + 14, (x + y) % 3]); if (t === 32) out.push(['campfire', x * 16 + 8, y * 16 + 12, 0]); }));
  room.objects.forEach((o, i) => {
    if (o.type === 'exit' && o.name === 'north' && !LOOK[id].sky) out.push(['sconce', o.x - 12, 33, 0], ['sconce', o.x + 44, 33, 0]); if (o.type === 'gather') out.push(['pick', o.x, o.y + 6, ['bamboo', 'tamarind', 'herbs'].indexOf(o.name)]); if (o.type === 'post') out.push(['hook', o.x, o.y + 7, 0]);
    if (o.type === 'prop') out.push({ knot: ['knot', o.x, o.y + 7, i % 4], mushrooms: ['cap', o.x, o.y + 7, i % 4], 'silver-tree': ['silver', o.x, o.y + 2, 0], 'garden-bush': ['leafbed', 96, 158, 0] }[o.name]);
  });
  const own = [...id].reduce((n, q) => n * 1.7 + q.charCodeAt(0), 0) % 97; for (let i = 0; i < 6; i++) { const x = 24 + r(i * 5.3 + own) * (room.w * 16 - 48), y = room.h * 16 - 20 - r(i + own) * 8; if (!LOOK[id].sky && Math.abs(x - room.w * 8) > 44 && r(i * 3 + own) > 0.45) out.push(['shrooms', x, y, i % 4]); }
  return out;
};
const base = { sheet: [1100, 420], things: Object.entries(MANY).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [kind, 0, 0, i])), day: false, ramps: RAMPS, ambient: [0.54, 0.46, 0.53], sun: [0xffdcb8, 0.68] };
export const MAPS = Object.fromEntries([...Object.keys(ROOMS), 'pieces'].map((id) => [id, make({ ...base, id, title: LOOK[id]?.title ?? 'Pieces', world: ROOMS[id] ? { w: ROOMS[id].w * 16, h: ROOMS[id].h * 16 } : { w: 16, h: 16 } })]));
export const lampsOf = (id) => (ROOMS[id] ? [...furnish(id).flatMap(([k, x, y]) => ({ sconce: [[x, y + 12, 72, 0.26]], campfire: [[x, y + 6, 130, 0.36]], cap: [[x, y, 40, 0.14]], silver: [[x, y, 110, 0.26]], ash: [[x, y, 90, 0.26]], hoard: [[x, y, 44, 0.16]] })[k] ?? []), ...ROOMS[id].objects.filter((o) => o.type === 'lamp').map((o) => [o.x, o.y + 8, 60, 0.12]), ...(LOOK[id].sap ? [[...LOOK[id].sap, 120, 0.3]] : [])] : []);
export const LAMPS = lampsOf(new URLSearchParams(globalThis.location?.search ?? '').get('village')), SET = {}, inside = () => 0;
