// The Ruins of the Moon. Nobody lives here, and it is always night.
import type { Folk, Pet } from 'place';
export { MAPS, PASSES, SET, WORLD, inside, LIGHTROAD as ROAD } from './ruins.mjs';
export { BLOCKED, OBJECTS } from './map.mjs';
export const PEOPLE: Folk = {}, PETS: Pet[] = [], DARK = true, BOAT = false;
export const START = [320, 660], SMOKE = [[392, 538]], SPARKS = [[392, 550]], AIR = [30, 40, 580, 630], GULLS = 0, TIDE = null, FOG = 1.35, KEEP = null, SHORE: number[][] = [], GLINTS = [230, 26], GHOSTS: number[][] = [], FALLS: number[][] = [], RIPPLES = [[192, 494, 18], [92, 470, 9], [96, 560, 9]], DRY: number[][] = [];
export const SPOTS: [string, number, number][] = [['Entrance', 320, 660], ['Campfire', 420, 536], ['Old stone', 384, 488], ['Bend of the road', 480, 380], ['Moon circle', 320, 246], ['Moon Temple', 320, 200], ['Stone horse', 128, 404], ['Pond', 236, 500]];
export const CLOUDS: number[][] = [];
