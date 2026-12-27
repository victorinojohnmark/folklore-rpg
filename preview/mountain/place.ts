// The mountain: who lives there, and where things happen.
import { BLOCKED as OPEN } from './map.mjs';
import type { Folk, Pet } from 'place';
export { FALLS, MAPS, PASSES, SET, WORLD, inside } from './mountain.mjs';
export { OBJECTS } from './map.mjs';
/** Two places are still closed by the Kapre's smoke: the corner with the chest, and the east road to the cloud village. */
const shut = (row: string, x: number) => row.slice(0, x) + '#' + row.slice(x + 1);
export const BLOCKED = OPEN.map((row, y) => (y === 11 || y === 12 ? shut(row, 8) : y === 24 || y === 25 ? shut(row, 46) : row));
export const PEOPLE: Folk = {
  'apo-ines': { name: 'Apo Ines', about: 'The elder of the mountain. She knows the Kapre since she was a girl', face: 40, lines: ['Rosa sent you? She always worries. Sit, child. Mind the smoke, it gets in your eyes.', 'You see that giant balete above us? A Kapre lives in it. He smoked there since I was a girl, and he never hurt anyone.', 'Something is wrong. Go up and ask him. Somewhere in his tree he keeps a woven fan. I think you will need it.'], night: ['Every night now, the fireflies come down to the rice fields. Or are they his embers?'] },
  dalisay: { name: 'Dalisay', about: 'Brings rice cakes to the big tree, and always has leaves in the hair', face: 68, busy: 1, roam: 40, small: 1, lines: ['I leave rice cakes at the big tree, and in the morning they are gone. He leaves me shiny stones. We are friends!'], night: ['Shh! Count the lights in the tree. One of them is his cigar.'] },
};
const GATES = [[126, 190], [136, 200], [146, 208], [136, 212], [734, 398], [744, 408], [752, 416], [742, 420]];
export const START = [384, 972], SMOKE = [[328, 424], [438, 68], [152, 238], ...GATES], SPARKS = [[328, 436], [438, 72]], AIR = [30, 40, 700, 940], GULLS = 0, TIDE = null, FOG = 1.35, KEEP = null, SHORE: number[][] = [], GLINTS = [768, 170], GHOSTS: number[][] = [], RIPPLES: number[][] = [], DRY: number[][] = [];
export const SPOTS: [string, number, number][] = [['Entrance', 384, 972], ['Rice terraces', 384, 790], ['Upper fields', 300, 626], ['Apo Ines', 292, 400], ['Dalisay', 430, 452], ['Kubo', 600, 500], ['Giant balete', 384, 160], ['Smoky east road', 708, 396]];
export const PETS: Pet[] = [['carabao', 180, 950, 0, 46, 1], ['carabao', 590, 800, 0, 50, 3], ['hen', 200, 412, 0, 40, 0], ['hen', 230, 420, 4, 40, 1], ['hen', 470, 410, 0, 44, 2], ['hen', 620, 520, 4, 40, 0.5]];
export const ROAD: number[][] = [], DARK = false, BOAT = false;
export const CLOUDS: number[][] = [];
