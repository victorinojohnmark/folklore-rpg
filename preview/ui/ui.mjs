// The pieces of the new screens: 32 item pictures, frames, hearts and small signs. Two dots are one game pixel, like the hero.
import { KIND, make } from './places.mjs';
const box = (w, up, down = up) => ({ box: [w, up, down], shade: 0 });
Object.assign(KIND, { icon: box(34, 34), frame: box(84, 84), plank: box(80, 28), slot: box(38, 38), sloton: box(38, 38), banig: box(32, 32), heart: box(15, 14), sun: box(26, 26), moon: box(26, 26), ring: box(48, 48), point: box(12, 12), note: box(17, 17), hole: box(19, 19), flute: box(170, 16), key: box(18, 14), lock: box(14, 16), chest: box(20, 18), room: box(40, 24), pause: box(20, 20) });
export const PIECES = { icon: 32, frame: 1, plank: 2, slot: 1, sloton: 1, banig: 2, heart: 3, sun: 1, moon: 1, ring: 1, point: 1, note: 4, hole: 1, flute: 1, key: 1, lock: 1, chest: 1, room: 3, pause: 1 };
export const WORLD = { w: 640, h: 960 };
const ramps = {
  WOOD: [0x1a0f18, 0x43262a, 0x7c4a38, 0xc08a58], CANE: [0x3a2018, 0x8a5a2c, 0xd0a048, 0xfce8a0], LEAF: [0x12302c, 0x2c6440, 0x62a048, 0xc8e078], STEEL: [0x20243c, 0x586484, 0x9cb0c8, 0xf4fcff], GOLD: [0x54240c, 0xb8701c, 0xf4bc3c, 0xfff8b8],
  RED: [0x3c0c20, 0x9c2030, 0xe4503c, 0xffb488], BLUE: [0x10183c, 0x284480, 0x4c88c8, 0xb8ecfc], WAX: [0x6c5860, 0xb8a49c, 0xeadcc4, 0xfffcf0], BARK: [0x20121a, 0x54302a, 0x8c5838, 0xd0985c], PLUM: [0x28103c, 0x5c2c78, 0x9c58b0, 0xe8b0e8],
  NIGHT: [0x0a0c1c, 0x151a34, 0x26305a, 0x4c5c90], FIRE: [0xa83c14, 0xf08428, 0xffd060, 0xfff8d0], STONE: [0x1c1c30, 0x484c64, 0x80889c, 0xd0d4d8], CRAB: [0x4c1420, 0xb03424, 0xf07038, 0xffd08c], TEAL: [0x0c2c38, 0x1c6070, 0x44a8a8, 0xc0fce8], INK: [0x07060f, 0x0e0a18, 0x181224, 0x2a2038],
};
export const USED = Object.keys(ramps);
export const MAPS = { pieces: make({ id: 'pieces', title: 'pieces', world: WORLD, sheet: [WORLD.w, WORLD.h], day: true, ramps, ambient: [0.66, 0.64, 0.7], sun: [0xfff0d8, 0.8], things: Object.entries(PIECES).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [kind, 0, 0, i])) }) };
export const LAMPS = [], SET = {}, inside = () => 0;
