// Shell Island: who lives there, and where things happen.
import { SET, inside } from './coast.mjs';
import type { Folk, Pet, Tide } from 'place';
export { MAPS, PASSES, SET, WORLD, inside } from './coast.mjs';
export { BLOCKED, OBJECTS } from './map.mjs';
export const PEOPLE: Folk = {
  'lolo-isko': { name: 'Lolo Isko', about: 'The oldest fisherman. He blows the budyong when the boats come home', face: 38, lines: ['Tomas lent you his bangka? Then it must be serious. Welcome to Shell Island!', 'The Sirena in the lagoon used to sing for us, and the nets were full. Now she only cries.'], night: ['The moon pulls the sea. That is the tide. But now something under the island pulls it too, and our homes flood at night.'] },
  maya: { name: 'Maya', about: 'Collects shells and puts them on her roof', face: 70, busy: 1, roam: 44, small: 1, lines: ['Watch out for the giant Alimango! Hit it when it is tired. When it walks, its shell is too hard.'], night: ['The water comes up to our stairs at night! I put my shells on the roof.'] },
  sirena: { name: 'Sirena', about: 'Guards the water. Talk to her, she knows the tide', face: 42, still: 1, tempo: 0.4, lines: ['You again. The land forgets, but the sea knows every face. Please, listen.', 'The Coral Cave is in the north. LOW tide opens the pools. HIGH tide lifts the rafts. You need both to reach him.'], night: ['A piece of a broken moon. It pulls the sea, as the moon does. In my hands it was gentle.'] },
};
export const START = [700, 368], SMOKE = [[536, 404]], SPARKS = [[536, 418]], AIR = [70, 120, 700, 420], GULLS = 5, RIPPLES = [[180, 502, 34], [810, 342, 50], [728, 490, 50]], /* the dock */ DRY = [[700, 349, 154, 50]], GLINTS = [864, 260], GHOSTS: number[][] = [], FALLS: number[][] = [], FOG = 1, KEEP = null;
export const SPOTS: [string, number, number][] = [['Dock', 790, 370], ['Lolo Isko', 440, 366], ['Maya and the fire', 556, 440], ['Lagoon', 176, 456], ['Coral Cave', 256, 124], ['Tide pool', 560, 540], ['Small islands', 400, 696], ['West beach', 80, 300], ['East beach', 720, 220]];
export const PETS: Pet[] = [['crab', 120, 210, 0, 30, 0], ['crab', 706, 440, 0, 24, 1], ['crab', 420, 580, 0, 40, 2], ['crab', 650, 170, 0, 30, 3], ['crab', 90, 390, 0, 36, 1.5], ['crab', 390, 710, 0, 20, 2.5], ['crab', 330, 560, 0, 40, 0.5]];
export const TIDE: Tide = { zones: [['low', 592, 496, 80, 32], ['low', 368, 608, 32, 64], ['high', 448, 688, 48, 32]], shell: [552, 520], safe: [540, 548] };
/** Where the foam runs up the beach: a point, and the way to the land. */
export const SHORE: number[][] = []; const wet = (x: number, y: number) => inside(SET.water, x, y); for (let y = 104; y < 790; y += 3) for (let x = 4; x < 860; x += 3) { if (Math.abs(wet(x, y)) > 1.1 || (x > 735 && y > 335 && y < 400) || (y > 455 && y < 566 && (x > 582 || x < 280))) continue; const a = wet(x - 4, y) - wet(x + 4, y), b = wet(x, y - 4) - wet(x, y + 4), n = Math.hypot(a, b); if (n > 1) SHORE.push([x, y, a / n, b / n]); }
export const ROAD: number[][] = [], DARK = false, BOAT = false;
export const CLOUDS: number[][] = [];
