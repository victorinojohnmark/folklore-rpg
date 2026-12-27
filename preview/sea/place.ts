// The open sea, between the village and Shell Island. The hero sails the bangka of Mang Tomas.
import { DOCKS, ROCKS, SET, inside } from './sea.mjs';
import type { Folk, Pet } from 'place';
export { MAPS, PASSES, SET, WORLD, inside } from './sea.mjs';
export { BLOCKED, OBJECTS } from './map.mjs';
export const PEOPLE: Folk = {}, PETS: Pet[] = [], DARK = false, BOAT = true;
export const START = [856, 360], SMOKE: number[][] = [[28, 340]], SPARKS: number[][] = [], AIR = [4, 90, 90, 500], GULLS = 8, TIDE = null, FOG = 0.75, KEEP = null, GLINTS = [1024, 240], GHOSTS: number[][] = [], FALLS: number[][] = [], ROAD: number[][] = [];
export const RIPPLES: number[][] = ROCKS.filter((_, i) => i % 2 === 0).map(([x, y]) => [x, y, 19]), DRY = DOCKS.map(([x, y, w, h]) => [x - 2, y - 2, w + 6, h + 14]);
export const SPOTS: [string, number, number][] = [['Village dock', 856, 360], ['Reef gap', 740, 470], ['Smallest island', 632, 560], ['Broken Reef', 440, 268], ['West reef', 300, 300], ['Shell Island dock', 216, 360]];
/** Where the foam runs up the beach: a point, and the way to the land. */
export const SHORE: number[][] = []; const wet = (x: number, y: number) => inside(SET.water, x, y); for (let y = 4; y < 700; y += 3) for (let x = 4; x < 1020; x += 3) { if (Math.abs(wet(x, y)) > 1.1 || ((x > 900 || x < 170) && y > 322 && y < 386)) continue; const a = wet(x - 4, y) - wet(x + 4, y), b = wet(x, y - 4) - wet(x, y + 4), n = Math.hypot(a, b); if (n > 1) SHORE.push([x, y, a / n, b / n]); }
export const CLOUDS: number[][] = [];
