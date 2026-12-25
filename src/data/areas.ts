export type AreaId =
  | 'village' | 'forest' | 'swamp' | 'hidden-city'
  | 'cave-entrance' | 'cave-hall' | 'cave-puzzle' | 'cave-treasure' | 'cave-boss'
  | 'mountain'
  | 'tree-roots' | 'tree-heart' | 'tree-hollow' | 'tree-store' | 'tree-lamps' | 'tree-wind' | 'tree-fireflies' | 'tree-branch' | 'tree-crown'
  | 'cave-cross' | 'cave-stones' | 'cave-nest' | 'cave-secret' | 'cave-lost' | 'cave-shrine';

export interface EncounterConfig {
  /** Steps that are always safe after a fight. One step = one 16px tile. */
  graceSteps: number;
  /** Chance per step after that. */
  chance: number;
  /** Battle ids from battles.ts; one is picked at random. */
  battles: string[];
}

export interface AreaConfig {
  title: string;
  mood: 'village' | 'forest' | 'cave' | 'swamp' | 'hidden' | 'mountain' | 'tree';
  /** From 0 to 1. */
  fog?: number;
  /** The fog is almost gone once this flag is set. */
  fogClears?: string;
  /** Smoke that makes everything gray until the same flag is set. From 0 to 1. */
  haze?: number;
  music: string;
  /** Dogs that live here. Only for looks. */
  dogs?: { x: number; y: number }[];
  /** It is always the same soft evening here. */
  timeless?: boolean;
  /** Food can only be eaten in dungeons. */
  dungeon?: boolean;
  /** Leave this out for safe areas. */
  encounters?: EncounterConfig;
  /** Used at night instead of `encounters`. */
  nightEncounters?: EncounterConfig;
}

export const AREAS: Record<AreaId, AreaConfig> = {
  village: { title: 'Baryo', mood: 'village', music: 'village', dogs: [{ x: 430, y: 372 }],
    // Safe by day only.
    nightEncounters: { graceSteps: 80, chance: 0.01, battles: ['forest-aswang', 'night-manananggal'] },
  },
  forest: {
    title: 'Whispering Forest',
    mood: 'forest',
    music: 'forest',
    encounters: { graceSteps: 80, chance: 0.01, battles: ['forest-aswang', 'forest-tiyanak', 'forest-pair'] },
    nightEncounters: { graceSteps: 80, chance: 0.01, battles: ['forest-pair', 'forest-tiyanak', 'night-manananggal'] },
  },
  /** A part of the forest world. Only its settings are used, not a map of its own. */
  swamp: {
    title: 'Sleeping Bakawan', mood: 'swamp', music: 'swamp', fog: 0.8, fogClears: 'anting-anting',
    encounters: { graceSteps: 80, chance: 0.01, battles: ['swamp-santelmo', 'swamp-mixed', 'swamp-tiyanak'] },
    nightEncounters: { graceSteps: 80, chance: 0.01, battles: ['swamp-mixed', 'swamp-pair', 'night-manananggal'] },
  },
  mountain: {
    title: 'Smoky Terraces', mood: 'mountain', music: 'mountain', fog: 0.9, haze: 0.42, fogClears: 'won-kapre',
    encounters: { graceSteps: 80, chance: 0.01, battles: ['mountain-sigbin', 'mountain-mixed'] },
    nightEncounters: { graceSteps: 80, chance: 0.01, battles: ['mountain-pair', 'mountain-mixed', 'night-manananggal'] },
  },
  'tree-roots': { title: 'The Giant Balete', mood: 'tree', music: 'tree', dungeon: true },
  'tree-heart': { title: 'Heart of the Tree', mood: 'tree', music: 'tree', dungeon: true },
  'tree-hollow': { title: 'Scratching Hollow', mood: 'tree', music: 'tree', dungeon: true },
  'tree-store': { title: 'The Giant\'s Pantry', mood: 'tree', music: 'tree', dungeon: true },
  'tree-lamps': { title: 'Room of Sleeping Lamps', mood: 'tree', music: 'tree', dungeon: true },
  'tree-wind': { title: 'Whistling Room', mood: 'tree', music: 'tree', dungeon: true },
  'tree-fireflies': { title: 'Nest of Fireflies', mood: 'tree', music: 'tree', dungeon: true },
  'tree-branch': { title: 'The High Branch', mood: 'tree', music: 'tree', dungeon: true },
  'tree-crown': { title: 'Crown of the Balete', mood: 'tree', music: 'tree', dungeon: true },
  'hidden-city': { title: 'The Hidden City', mood: 'hidden', music: 'hidden', timeless: true },
  'cave-entrance': { title: 'Cave of Lost Paths', mood: 'cave', music: 'cave', dungeon: true },
  'cave-hall': { title: 'Echoing Hall', mood: 'cave', music: 'cave', dungeon: true },
  'cave-puzzle': { title: 'Room of Three Flames', mood: 'cave', music: 'cave', dungeon: true },
  'cave-treasure': { title: 'Crystal Chamber', mood: 'cave', music: 'cave', dungeon: true },
  'cave-cross': { title: 'Crossing of Echoes', mood: 'cave', music: 'cave', dungeon: true },
  'cave-stones': { title: 'Room of Three Stones', mood: 'cave', music: 'cave', dungeon: true },
  'cave-nest': { title: "Old Aswang's Nest", mood: 'cave', music: 'cave', dungeon: true },
  'cave-secret': { title: 'Forgotten Room', mood: 'cave', music: 'cave', dungeon: true },
  'cave-lost': { title: 'The Endless Hall', mood: 'cave', music: 'cave', dungeon: true },
  'cave-shrine': { title: 'Broken Shrine', mood: 'cave', music: 'cave', dungeon: true },
  'cave-boss': { title: "Tikbalang's Den", mood: 'cave', music: 'cave', dungeon: true },
};
