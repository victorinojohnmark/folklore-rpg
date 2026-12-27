// The village: who lives there, and where things happen.
import { SET, inside } from './village.mjs';
import type { Folk, Pet } from 'place';
export { MAPS, PASSES, SET, WORLD, inside } from './village.mjs';
export { BLOCKED, OBJECTS } from './map.mjs';
export const PEOPLE: Folk = {
  'aling-rosa': { name: 'Aling Rosa', face: 44, busy: 1, roam: 16, tempo: 0.7, flip: 1, about: 'Cooks sinigang and sweeps her yard', lines: ['Good morning! A new face? Welcome, anak...', 'Hello, traveler! You look hungry. I was just making... how did you know it is sinigang?'], night: ['You did well, anak. Come, there is hot sinigang waiting.'] },
  'aling-nena': { name: 'Aling Nena', face: 44, about: 'Runs the store', lines: ['Welcome, suki! The carts cannot get through the forest, so I only have a few things. I buy materials too.', 'Here, take this pandesal for the road. Come back if you run out!'], night: ['Welcome, suki! The carts cannot get through the forest, so I only have a few things.'] },
  'mang-tomas': { name: 'Mang Tomas', face: 38, flip: 1, about: 'Fisherman, with his paddle and his dog', lines: ['Careful out there. If you hear a baby crying in the forest, do not run to it.', 'It could be a Tiyanak. It pretends to be a baby, then it jumps at you. Step aside, then strike.'], night: ['Still outside? I put salt and garlic by my door. Go home and sleep until morning!'] },
  'mang-berting': { name: 'Mang Berting', face: 38, busy: 1, about: 'The panday. He works at the fire', lines: ['I am Berting, the panday. Bring me iron from the cave and some coins, and I will improve your blade.', 'My work never wears off. Not even when the sun rises twice, as they say.'], night: ['I work at night too. The fire keeps bad things away. What do you need?'] },
  totoy: { name: 'Totoy', face: 74, busy: 1, roam: 62, small: 1, about: 'Always playing, with a slingshot in his pocket', lines: ['My lola says when you are lost, wear your shirt inside out. Then the Tikbalang cannot trick you!'], night: ['Lola says something with wings flies at night. I am not scared! ...Will you walk me home?'] },
};
export const START = [262, 330], SMOKE = [[280, 362], [630, 230]], SPARKS = [[281, 452]], AIR = [130, 40, 620, 520], GULLS = 0, RIPPLES: number[][] = [], DRY = [[10, 306, 110, 62]], GLINTS = [160, 110], GHOSTS: number[][] = [], FALLS: number[][] = [], FOG = 1, KEEP = null, TIDE = null;
export const SPOTS: [string, number, number][] = [['Plaza', 368, 336], ['Home', 262, 318], ['Store', 548, 322], ['Aling Rosa', 600, 326], ['Forge', 330, 500], ['Well and rice field', 476, 432], ['Dock', 90, 338], ['Garden', 520, 108], ['East road', 690, 338]];
/** Kind, place, first picture, how far it walks, when it starts. */
export const PETS: Pet[] = [['hen', 352, 562, 0, 34, 0], ['hen', 310, 560, 0, 34, 0.7], ['hen', 372, 520, 0, 34, 1.4], ['hen', 364, 540, 4, 34, 2.1], ['hen', 640, 330, 0, 34, 2.8], ['hen', 668, 318, 0, 34, 3.5], ['dog', 474, 440, 0, 26, 5]];
/** Where the foam runs up the beach: a point, and the way to the land. */
export const SHORE: number[][] = []; for (let y = 0; y < 576; y += 3) { if (y > 316 && y < 362) continue; let x = 190; while (x > 8 && inside(SET.water, x, y) <= 0) x -= 2; if (x > 40) SHORE.push([x, y, 1, 0]); }
export const ROAD: number[][] = [], DARK = false, BOAT = false;
export const CLOUDS: number[][] = [];
