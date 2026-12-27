// The swamp: who lives there, and where things happen.
import { BLOCKED as OPEN } from './map.mjs';
import { WALKS } from './swamp.mjs';
import type { Folk, Pet } from 'place';
export { MAPS, PASSES, SET, WORLD, inside } from './swamp.mjs';
export { OBJECTS } from './map.mjs';
/** The door of the Sunken Roots is closed here. */
export const BLOCKED = OPEN.map((row, y) => (y === 27 || y === 28 ? row.slice(0, 18) + '##' + row.slice(20) : row));
export const PEOPLE: Folk = { 'white-lady': { name: 'White Lady', about: 'She waits for a boat. She is sad, not cruel', face: 42, tempo: 0.4, float: 1, lines: ['Long ago I waited here with a lantern, to guide my love\'s boat home. The storm took him, and broke my lantern.', 'Its three lights still wander in this swamp. The Santelmo keep them, and will not let go.', 'Three lights: one to the west, one to the east, and one to the south. Be careful of the fire.'], night: ['The living forgot you. But the dead do not forget. Please, stay a moment.'] } };
export const START = [384, 70], SMOKE = [[440, 54]], SPARKS = [[440, 66]], AIR = [20, 20, 730, 540], GULLS = 0, TIDE = null, FOG = 1.7, KEEP = 'bakawan', SHORE: number[][] = [], GLINTS = [768, 120];
export const RIPPLES = [[566, 444, 46], [120, 170, 9], [300, 200, 7], [560, 90, 9], [700, 470, 8], [200, 440, 9], [480, 390, 7], [90, 460, 8]];
/** The water effects stay away from the walkways. */
export const DRY = WALKS.map(([x, y, w, h]) => [x - 2, y - 2, w + 8, h + 14]);
/** The three lost lights: west, east and south. */
export const FALLS: number[][] = [], GHOSTS = [[88, 272], [664, 256], [288, 512]];
export const SPOTS: [string, number, number][] = [['Entrance', 384, 70], ['White Lady', 384, 296], ['West light', 110, 296], ['East light', 640, 288], ['South light', 330, 510], ['Sunken Roots', 336, 484], ['Long walkway', 584, 482]];
export const PETS: Pet[] = [['frog', 340, 96, 0, 24, 0], ['frog', 440, 306, 0, 26, 1], ['frog', 70, 320, 0, 28, 2], ['frog', 690, 300, 0, 24, 3], ['frog', 430, 510, 0, 30, 1.5], ['frog', 660, 230, 0, 24, 2.4]];
export const ROAD: number[][] = [], DARK = false, BOAT = false;
export const CLOUDS: number[][] = [];
