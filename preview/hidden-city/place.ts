// The Hidden City: who lives there, and where things happen. It is always evening.
import type { Folk, Pet } from 'place';
export { MAPS, PASSES, SET, WORLD, inside } from './hidden-city.mjs';
export { BLOCKED, OBJECTS } from './map.mjs';
const boy = (line: string) => ({ name: 'Totoy', about: 'Three boys play in the garden. Only one of them is real', face: 68, busy: 1, roam: 34, small: 1, lines: [line], night: [line] });
export const PEOPLE: Folk = {
  engkantada: { name: 'Engkantada', about: 'The lady of the city. She was lonely', face: 40, still: 1, lines: [], night: ['A visitor who said "tabi-tabi po"! How rare. Welcome to our city. Humans see only a tree.', 'You came for the boy? He laughed so brightly that I invited him in. I did not think anyone would miss him.', 'Three children play in my garden. Two are only dreams of mine. Find the real one, and I will let him go.', 'Choose a dream, and you will wake up outside. Now, are you hungry? The table is ready...'] },
  ambo: { name: 'Ambo the Duwende', about: 'Sells charms, under a leaf that is bigger than him', face: 68, still: 1, small: 1, lines: [], night: ['Psst! Down here. Welcome to the night market. It is always night enough, in this city.', 'I sell charms. Old words, small stones. Wear one at a time, or they will argue.'] },
  lira: { name: 'Lira the Weaver', about: 'Makes bags from leaves that never dry', face: 40, still: 1, lines: [], night: ['I weave bayong from leaves that never dry, and maps from the light of fireflies.', 'I take human coins. They are so round and pretty. We do not know what you use them for.'] },
  /** In the game he stands at 88, 170. The new stall is bigger and would hide him, so he plays beside it, in the open. */
  'totoy-west': { ...boy('This black rice is the best thing I ever ate! Did you try it? You should eat too. Eat, eat!'), at: [66, 122] },
  'totoy-south': boy('Home? What home? I have always lived here, in the garden. Come and play with me forever!'),
  'totoy-east': boy('You came! I am so hungry, but I did not eat. The rice smelled wrong. No salt! And see, my shirt is inside out.'),
};
/** The last number of AIR: silver leaves fall here, not green ones. */
export const START = [288, 392], SMOKE: number[][] = [], SPARKS: number[][] = [], AIR = [30, 40, 516, 380, 1], GULLS = 0, TIDE = null, FOG = 1.1, KEEP = null, SHORE: number[][] = [], GLINTS = [0, 0], GHOSTS: number[][] = [], FALLS: number[][] = [], RIPPLES: number[][] = [], DRY: number[][] = [];
export const SPOTS: [string, number, number][] = [['Way in', 288, 400], ['Star plaza', 288, 286], ['Engkantada', 262, 214], ['The feast', 360, 276], ['Charm stall', 146, 230], ['Weaver stall', 430, 230], ['Boy, west', 92, 126], ['Boy, south', 112, 382], ['Boy, east', 462, 382]];
export const PETS: Pet[] = [['deer', 200, 348, 0, 34, 1], ['deer', 392, 392, 0, 34, 3], ['deer', 474, 130, 0, 26, 2]];
export const ROAD: number[][] = [], CLOUDS: number[][] = [], DARK = true, BOAT = false;
