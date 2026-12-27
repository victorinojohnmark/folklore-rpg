// What every map shares: the sizes of things, the barrio arena's colors by night and by day, and the last step that gets a map ready for the painter.
import { KIND, make } from './places.mjs';
Object.assign(KIND, {
  well: { box: [30, 64, 6], shade: 24 }, home: { box: [82, 142, 14], shade: 74, light: [[-39, -56, 38, 'fire'], [38, -56, 38, 'fire'], [16, -52, 34, 'fire']] }, house: { box: [84, 142, 16], shade: 74, light: [[-24, -52, 42, 'fire'], [24, -44, 36, 'fire']] }, shop: { box: [80, 160, 8], shade: 68, light: [[-50, -48, 44, 'fire'], [50, -48, 44, 'fire']] },
  counter: { box: [50, 44, 8], shade: 40 }, forge: { box: [66, 120, 10], shade: 54, light: [[-24, -18, 56, 'fire', 1]] }, notice: { box: [28, 62, 6], shade: 16 }, kalesa: { box: [66, 68, 12], shade: 46, light: [[2, -38, 26, 'fire']] }, garden: { box: [60, 46, 10], shade: 0 }, flags: { box: [66, 84, 8], shade: 0, sway: 1.4 },
  rail: { box: [24, 30, 6], shade: 16 }, panel: { box: [36, 50, 6], shade: 28 }, hedge: { box: [44, 36, 6], shade: 34, sway: 0.7 }, shrub: { box: [30, 28, 8], shade: 18, sway: 0.6 }, fern: { box: [26, 24, 6], shade: 10, sway: 0.8 }, blooms: { box: [18, 20, 6], shade: 8, sway: 0.8 }, potplant: { box: [24, 40, 6], shade: 10, sway: 0.7 }, bigpalm: { box: [74, 142, 8], shade: 28, sway: 3 }, lowpalm: { box: [54, 80, 8], shade: 22, sway: 2 },
  bangka: { box: [58, 34, 18], shade: 0, bob: 1 }, laundry: { box: [54, 58, 6], shade: 26, sway: 2.4 }, coop: { box: [34, 58, 10], shade: 24 }, dryfish: { box: [34, 40, 6], shade: 18 }, haystack: { box: [30, 54, 6], shade: 26 }, signpost: { box: [24, 46, 8], shade: 10 }, hen: { box: [15, 24, 5], shade: 0 }, dog: { box: [23, 34, 6], shade: 0 },
});
/** Night has the barrio arena's own colors (BASE in paint.js). These are only the ones it does not have. */
export const NIGHT = { SAND: [0x2a2028, 0x50403c, 0x867056, 0xc0a87c], WATER: [0x0a1428, 0x14304c, 0x28587c, 0x78b0b8], RED: [0x240c18, 0x5c2028, 0x9c4038, 0xd08460], GOLD: [0x2c1a18, 0x684420, 0xa87c34, 0xdcbc6c], BLUE: [0x10182c, 0x243c58, 0x40688c, 0x84acb8] };
/** The color families this painter may use. */
export const USED = ['GRASS', 'DIRT', 'BARK', 'LEAF', 'DEEP', 'THATCH', 'WOOD', 'STONE', 'CLAY', 'BANANA', 'WAX', 'FIRE', 'SAND', 'WATER', 'RED', 'GOLD', 'BLUE'];
const ARENA = { GRASS: [0x0f1c20, 0x1f3a34, 0x3a5c42, 0x6b8a58], DIRT: [0x1c1620, 0x3e3034, 0x6a5348, 0x9c8264], BARK: [0x120e18, 0x2f2630, 0x5a4a4a, 0x94806c], LEAF: [0x08161c, 0x143430, 0x2a5a44, 0x5c8c58], DEEP: [0x060e18, 0x0e2228, 0x1c3c38, 0x3a6450], THATCH: [0x1e1618, 0x4c3a2c, 0x86693f, 0xc4a266], WOOD: [0x18121a, 0x40302e, 0x74543e, 0xb08a5c], STONE: [0x1c1e2c, 0x444a58, 0x747c84, 0xb4bab4], CLAY: [0x24101a, 0x5a2c28, 0x9a5038, 0xd48c58], BANANA: [0x0a2020, 0x1c4a34, 0x4a7c3c, 0xa0b854], WAX: [0x6a5a50, 0xb4a488, 0xe8dcb8, 0xfff8e0] };
/** Day is the same paint in a warm morning light. */
const morning = (c) => { const k = (v, m, a) => Math.min(255, Math.round(v * m + a)); return (k(c >> 16, 1.3, 12) << 16) | (k((c >> 8) & 255, 1.27, 10) << 8) | k(c & 255, 1.12, 6); };
export const DAY = Object.fromEntries(Object.entries({ ...ARENA, ...NIGHT }).map(([k, r]) => [k, r.map(morning)])); Object.assign(DAY, { BANANA: [0x12302c, 0x245838, 0x467a3e, 0x86a450], GRASS: [0x16302c, 0x2c5240, 0x52804c, 0x98b468], WATER: [0x16324c, 0x285c78, 0x4c94a0, 0xb0dccc] });
/** How close a place is to one kind of tile, in pixels: above 0 is inside. */
export const near = (GROUND) => (set, x, y) => { let sum = 0, all = 0; const h = GROUND.length - 1, w0 = GROUND[0].length - 1, tx = Math.floor(x / 16), ty = Math.floor(y / 16); for (let j = ty - 2; j <= ty + 2; j++) for (let i = tx - 2; i <= tx + 2; i++) { const d = Math.hypot(x - i * 16 - 8, y - j * 16 - 8), w = Math.max(0, 1 - d / 21) ** 1.5; if (!w) continue; all += w; if (set.has(GROUND[Math.max(0, Math.min(h, j))][Math.max(0, Math.min(w0, i))])) sum += w; } return (sum / all - 0.5) * 26; };
const boxed = (t) => { const [w, u, d] = KIND[t.kind].box; return [t.x - w, t.y - u, t.x + w, t.y + d]; }, touch = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
/** Lamps for the painter: place, size, power. Softer than the barrio's, because many lamps stand close together here. */
const LIT = { lamp: (x, y) => [x + 14, y - 10, 110, 0.24], home: (x, y) => [x, y + 10, 110, 0.2], house: (x, y) => [x + 14, y + 10, 110, 0.2], shop: (x, y) => [x, y - 10, 120, 0.22], forge: (x, y) => [x - 24, y + 4, 74, 0.3] };
/** `things` stand on the map and are painted in their real place; pictures that would touch go into different passes, like in aswang.layout.mjs. `pets` move, so they get a sheet of their own (slots). */
export function finish({ title, world, things, pets, lit = {}, sheet = [400, 200] }) {
  const base = { title, world, sheet, things: pets }, placed = things.map(([kind, x, y, seed = 0]) => ({ kind, x, y, seed }));
  const MAPS = { day: make({ ...base, day: true, ramps: DAY, ambient: [0.54, 0.56, 0.58], sun: [0xffe2b0, 0.8] }), night: make({ ...base, day: false, ramps: NIGHT, ambient: [0.34, 0.42, 0.6], sun: [0xb8ccff, 0.75] }) };
  for (const t of placed) { let n = 0; while (placed.some((o) => o !== t && o.pass === n && touch(boxed(o), boxed(t)))) n++; t.pass = n; }
  for (const map of Object.values(MAPS)) map.things = placed; const lamps = { ...LIT, ...lit };
  return { MAPS, PASSES: 1 + Math.max(...placed.map((t) => t.pass)), LAMPS: placed.filter((t) => lamps[t.kind]).map((t) => lamps[t.kind](t.x, t.y)) };
}
