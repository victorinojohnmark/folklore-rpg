// The hero's other weapons, their attack trails, and a straw dummy to try them on. The hand is at the middle point of each weapon; the tip points right.
import { KIND, make } from './places.mjs';
const box = (w, up, down = up) => ({ box: [w, up, down], shade: 0 });
Object.assign(KIND, { arms: box(112, 20), trail: box(128, 110), dummy: box(44, 118, 14) });
const ramps = {
  WOOD: [0x1c1018, 0x4a2a2a, 0x885438, 0xc89860], CANE: [0x3a2018, 0x8a5a2c, 0xd0a048, 0xfce8a0], LEAF: [0x142c2c, 0x34603c, 0x72a04c, 0xcce084], STEEL: [0x262a48, 0x5c6c94, 0xa4bcdc, 0xf4fcff], GOLD: [0x54240c, 0xb8701c, 0xf0b444, 0xfff4b0], RED: [0x3c0c20, 0x94243c, 0xd84c3c, 0xffa880],
  STRAW: [0x2a1c22, 0x5c422e, 0x94763f, 0xd0b878], INK: [0x0a0810, 0x180e1e, 0x2a1c30, 0x40304a], WIND: [0x4c80c0, 0x8cc8f0, 0xd0f0ff, 0xffffff], JADE: [0x3c8850, 0x84cc68, 0xd0f498, 0xfcffe0], EMBER: [0xa84420, 0xf08c34, 0xffd468, 0xfffce0],
};
export const USED = Object.keys(ramps), NAMES = ['sword', 'bamboo-spear', 'iron-bolo', 'kampilan'], STEPS = 4;
const things = [...[0, 1, 2].map((i) => ['arms', 0, 0, i]), ...Array.from({ length: 16 }, (_, i) => ['trail', 0, 0, i]), ['dummy', 0, 0, 0], ['dummy', 0, 0, 1]];
export const MAPS = { weapons: make({ id: 'weapons', title: 'weapons', world: { w: 1040, h: 1080 }, sheet: [1040, 1080], day: true, ramps, ambient: [0.62, 0.62, 0.7], sun: [0xfff0d8, 0.8], things }) };
export const LAMPS = [], SET = {}, inside = () => 0;
