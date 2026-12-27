// The story pictures. Each one has a far layer (`-back`) and a near layer (`-front`, on pink), a little wider than the screen, so the page can move them. `pieces` are things that move by themselves.
import { KIND, make } from './places.mjs';
import { DAY, NIGHT, USED as BASE } from './style.mjs';
export const WORLD = { w: 544, h: 272 };
Object.assign(KIND, { bigmoon: { box: [42, 82, 2], shade: 0 }, smallmoon: { box: [20, 38, 2], shade: 0 }, darkmoon: { box: [42, 82, 2], shade: 0 }, coil: { box: [64, 92, 24], shade: 0 }, fisher: { box: [56, 60, 14], shade: 0 }, table: { box: [98, 46, 12], shade: 0 }, puff: { box: [66, 26, 22], shade: 0 }, mstone: { box: [9, 16, 3], shade: 0 }, pot: { box: [9, 11, 9], shade: 0 }, pan: { box: [13, 8, 8], shade: 0 }, bonfire: { box: [26, 30, 10], shade: 0 } });
const SKY = { night: [0x0a0c2c, 0x1a2458, 0x3a4c90, 0x90a0d0], storm: [0x140a24, 0x3c1438, 0x7c2444, 0xe0685c], dawn: [0x3c3a7c, 0x9c5c94, 0xf0906c, 0xffe8a8], calm: [0x081030, 0x143860, 0x2c7090, 0xa8dcd8], late: [0x0a1030, 0x1c2a5c, 0x40508c, 0x9c94c0], morning: [0x4868b0, 0x7ca4d0, 0xf4c894, 0xfff4c8] };
const FAR = { night: [0x101838, 0x1c2c54, 0x30487c, 0x6078ac], storm: [0x100814, 0x240c20, 0x481830, 0x903848], dawn: [0x342c5c, 0x5c4878, 0x906888, 0xe0a08c], calm: [0x081428, 0x102c48, 0x20506c, 0x5c98a4], late: [0x0c1230, 0x182448, 0x2c3c68, 0x5c6c98], morning: [0x2c4c64, 0x3c7070, 0x609078, 0xb8c888] };
const extra = { MUSH: [0x34407c, 0x7c88c8, 0xccd8f8, 0xffffff], CLOTH: [0x54486c, 0xa498ac, 0xe0d4c8, 0xfffaea], CLOUD: [0x1c2450, 0x3c4880, 0x7480b4, 0xc8d0f0] };
const storm = { DIRT: [0x140c18, 0x2c1c2c, 0x54344a, 0x986070], STONE: [0x140e1e, 0x342438, 0x6c4458, 0xd08078], GRASS: [0x120c1c, 0x281a30, 0x482c44, 0x805060], LEAF: [0x0c0a18, 0x201830, 0x382c44, 0x685060], WATER: [0x0c0818, 0x241430, 0x502444, 0xd0585c], CLOUD: [0x180c24, 0x381834, 0x6c2844, 0xd06058], DEEP: [0x06040c, 0x100818, 0x241428, 0x4c2c40], MUSH: extra.MUSH };
const day = { ...extra, ...DAY, WATER: [0x2c4c80, 0x4c7ca8, 0xa8b0b8, 0xffe8b8], CLOUD: [0x8c6898, 0xd08c94, 0xffc49c, 0xfff0cc] };
const look = (kind, ramps, ambient, sun, isDay = false) => ({ ramps: { ...extra, ...ramps, SKY: SKY[kind], FAR: FAR[kind] }, ambient, sun, day: isDay });
const LIGHT = {
  moons: look('night', NIGHT, [0.42, 0.48, 0.66], [0xc8d4ff, 0.8]), fall: look('storm', { ...NIGHT, ...storm }, [0.5, 0.42, 0.5], [0xff9c8c, 0.7]), dawn: look('dawn', day, [0.56, 0.52, 0.56], [0xffd8a0, 0.8], true), sea: look('calm', { ...NIGHT, WATER: [0x08142c, 0x103850, 0x24687c, 0x9cdcd0] }, [0.42, 0.5, 0.62], [0xd0e4ff, 0.75]),
  feast: look('late', NIGHT, [0.44, 0.44, 0.58], [0xc8d0ff, 0.75]), morning: look('morning', day, [0.56, 0.56, 0.56], [0xffe8b8, 0.85], true),
};
/** Warm lights: place, size, power. */
const LAMPS_OF = { 'moons-front': [[452, 178, 120, 0.4], [330, 190, 70, 0.3]], 'feast-front': [[272, 190, 190, 0.5], [92, 170, 120, 0.4], [462, 168, 120, 0.4], [180, 160, 80, 0.3], [366, 160, 80, 0.3]] };
export const PIECES = { bigmoon: 1, smallmoon: 3, darkmoon: 1, coil: 3, fisher: 1, table: 1, puff: 3, mstone: 1, pot: 2, pan: 1, bonfire: 1, hen: 8 };
export const USED = [...new Set([...BASE, 'MUSH', 'CLOTH', 'CLOUD', 'SKY', 'FAR'])];
const base = { world: WORLD, sheet: [700, 320], things: Object.entries(PIECES).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [kind, 0, 0, i])) };
export const MAPS = Object.fromEntries([...Object.keys(LIGHT).flatMap((id) => [`${id}-back`, `${id}-front`]), 'pieces', 'redpieces'].map((id) => [id, make({ ...base, ...(LIGHT[id.split('-')[0]] ?? (id === 'redpieces' ? LIGHT.fall : { ...LIGHT.feast, ambient: [0.62, 0.62, 0.68] })), id, title: id })]));
export const LAMPS = LAMPS_OF[new URLSearchParams(globalThis.location?.search ?? '').get('village')] ?? [], SET = {}, inside = () => 0;
