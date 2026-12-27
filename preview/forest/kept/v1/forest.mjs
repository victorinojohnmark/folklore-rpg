// The Whispering Forest. The game builds a new forest for every trip, so here are only the pieces: page.ts puts them where the game's own world builder says.
import { KIND, make } from './places.mjs';
import { DAY, NIGHT, USED as BASE } from './style.mjs';
Object.assign(KIND, {
  wood: { box: [52, 124, 6], shade: 30, sway: 1.5 }, sapling: { box: [26, 56, 6], shade: 15, sway: 1.2 }, cane: { box: [44, 116, 6], shade: 20, sway: 3.6 }, balete: { box: [122, 206, 14], shade: 78, light: [[1, -34, 54, 'moon']] },
  cavehill: { box: [160, 190, 18], shade: 0, light: [[0, -22, 66, 'moon']] }, den: { box: [62, 92, 12], shade: 0, light: [[0, -14, 34, 'moon']] }, nuno: { box: [38, 62, 12], shade: 32, light: [[0, -10, 34, 'fire'], [24, -20, 20, 'fire']] }, menhir: { box: [18, 58, 8], shade: 15, light: [[0, -28, 24, 'moon']] },
  cogon: { box: [17, 34, 5], shade: 0, sway: 2.2 }, shrooms: { box: [13, 18, 5], shade: 6, light: [[0, -6, 13, 'moon']] }, campfire: { box: [20, 34, 10], shade: 0, light: [[0, -8, 62, 'fire', 1]] }, box: { box: [18, 26, 6], shade: 15 },
  herbs: { box: [15, 20, 5], shade: 8, sway: 0.6 }, pods: { box: [13, 14, 5], shade: 7 }, shoots: { box: [11, 21, 5], shade: 7 }, sheaf: { box: [15, 22, 5], shade: 8 }, coco: { box: [13, 14, 6], shade: 8 }, capiz: { box: [12, 14, 6], shade: 6 }, crab: { box: [13, 17, 5], shade: 7 },
  // Small things on the ground. They become part of the floor.
  tuft: { box: [9, 14, 3], shade: 0 }, pebble: { box: [7, 6, 5], shade: 0 }, litter: { box: [9, 6, 6], shade: 0 }, specks: { box: [11, 8, 7], shade: 0 }, twig: { box: [9, 6, 5], shade: 0 }, paddy: { box: [7, 14, 3], shade: 0 }, lily: { box: [14, 9, 8], shade: 0 }, plank: { box: [9, 10, 10], shade: 0 },
});
const BOG = { night: [0x060c18, 0x0c2028, 0x1c4048, 0x5c9890], day: [0x0e2030, 0x1c3e50, 0x38686e, 0x90bcaa] }, CORAL = { night: [0x2c1024, 0x702c3c, 0xb45848, 0xe8a078], day: [0x3c1c30, 0x8c4050, 0xd4745c, 0xfcc090] }, SHELL = { night: [0x2c2c48, 0x605c7c, 0xa49cac, 0xe4dcd4], day: [0x3e3c58, 0x7c7890, 0xc0b8c0, 0xf8f0e4] };
export const USED = [...BASE, 'MUSH', 'BOG', 'CORAL', 'SHELL'];
/** The floor's colors, painted and lit by pixelcore. One row for each family, dark to light. */
export const CHIPS = ['GRASS', 'LEAF', 'DEEP', 'DIRT', 'SAND', 'WATER', 'BOG'], CHIP = 16;
/** How many different pictures there are of each thing. */
export const MANY = { wood: 9, sapling: 3, cane: 4, bigpalm: 3, lowpalm: 3, balete: 1, cavehill: 1, den: 1, nuno: 1, menhir: 4, crystal: 1, bush: 3, rock: 4, boulder: 2, log: 2, dead: 2, banana: 2, fern: 3, shrub: 3, blooms: 5, reeds: 3, cogon: 5, shrooms: 4, campfire: 1, signpost: 1, potplant: 1, box: 1, herbs: 1, pods: 1, shoots: 1, sheaf: 1, coco: 1, capiz: 1, crab: 1, tuft: 14, pebble: 6, litter: 4, specks: 4, twig: 3, paddy: 4, lily: 3, plank: 4 };
const base = { title: 'Whispering Forest', world: { w: 8 * CHIP, h: CHIPS.length * CHIP }, sheet: [1200, 640], things: Object.entries(MANY).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [kind, 0, 0, i])) };
const ramps = (when, own) => ({ ...own, BOG: BOG[when], CORAL: CORAL[when], SHELL: SHELL[when] });
export const MAPS = { day: make({ ...base, day: true, ramps: ramps('day', DAY), ambient: [0.54, 0.56, 0.58], sun: [0xffe2b0, 0.8] }), night: make({ ...base, day: false, ramps: ramps('night', NIGHT), ambient: [0.34, 0.42, 0.6], sun: [0xb8ccff, 0.75] }) };
export const PASSES = 0, LAMPS = [], SET = {}, inside = () => 0;
