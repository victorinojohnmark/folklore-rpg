// Baryo Ulap: who lives there, and where things happen.
import { BLOCKED as OPEN } from './map.mjs';
import type { Folk, Pet } from 'place';
export { CLOUDS, FALLS, MAPS, PASSES, SET, WORLD, inside } from './ulap.mjs';
export { OBJECTS } from './map.mjs';
/** The rocks next to the echo stone are still closed: the chest is behind them. */
export const BLOCKED = OPEN.map((row, y) => (y === 7 ? row.slice(0, 6) + '#' + row.slice(7) : row));
export const PEOPLE: Folk = {
  'lola-sinag': { name: 'Lola Sinag', about: 'The oldest weaver. Her patterns come to her in dreams', face: 40, still: 1, lines: ['Welcome to Baryo Ulap, child. Below us there are only clouds. We are weavers, all of us.', 'Bring me abaca, and I will weave for you. It grows around the village. A good cloth is worth more than armor.'], night: ['The threads are asleep, and I should be too. But I can still open the chest for you.'] },
  banog: { name: 'Banog', about: 'Trades with travelers, and has a goat that hates strangers', face: 40, lines: ['Do you see the black and white cloth on the line? That is binakol. The squares turn and turn.', 'Spirits with bad plans look at it and forget what they came for. We hang one where we sleep.', 'I also trade. Up here, nobody has a sea. Bring me shells and crabs, and I will pay well.'], night: ['Listen. No monsters here at night. It is the big cloth on the line. They look at the pattern, get dizzy, and go home.'] },
  tala: { name: 'Tala', about: 'Knows every person in the whole world. All eleven', face: 68, busy: 1, roam: 40, small: 1, lines: ['If you drop something over the edge, it falls into the clouds. I dropped a spoon. I am still waiting for the sound.'], night: ['Lola says that a star is a hole in the big cloth. Who is holding the lamp behind it?'] },
};
export const START = [48, 291], SMOKE = [[352, 74], [424, 300], [560, 92]], SPARKS = [[424, 312]], AIR = [30, 40, 610, 450], GULLS = 5, TIDE = null, FOG = 1.2, KEEP = null, SHORE: number[][] = [], GLINTS = [640, 60], GHOSTS: number[][] = [], RIPPLES: number[][] = [], DRY: number[][] = [];
export const SPOTS: [string, number, number][] = [['Mountain road', 48, 291], ['Echo stone', 144, 118], ['Lola Sinag', 290, 280], ['Tala', 380, 340], ['Banog', 560, 300], ['The edge', 640, 290], ['Rice fields', 352, 440], ['Old tree', 390, 500]];
export const PETS: Pet[] = [['goat', 612, 292, 0, 26, 1], ['goat', 520, 244, 0, 40, 3], ['hen', 90, 340, 0, 34, 0], ['hen', 128, 350, 4, 34, 1], ['hen', 250, 330, 0, 40, 2]];
export const ROAD: number[][] = [], DARK = false, BOAT = false;
