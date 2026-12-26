export type AreaId =
  | 'village' | 'forest' | 'swamp' | 'hidden-city'
  | 'cave-entrance' | 'cave-hall' | 'cave-puzzle' | 'cave-treasure' | 'cave-boss'
  | 'roots-door' | 'roots-hub' | 'roots-well' | 'roots-pond' | 'roots-sluice' | 'roots-posts' | 'roots-moss' | 'roots-spring' | 'roots-deep' | 'roots-den'
  | 'ruins' | 'temple-gate' | 'temple-hall' | 'temple-mirror' | 'temple-lens' | 'temple-eyes' | 'temple-trial' | 'temple-pools' | 'temple-secret' | 'temple-stair' | 'temple-top'
  | 'mountain' | 'ulap' | 'sea' | 'coast'
  | 'coral-mouth' | 'coral-hall' | 'coral-nets' | 'coral-shell' | 'coral-cross' | 'coral-wreck' | 'coral-garden' | 'coral-pearl' | 'coral-deep' | 'coral-throne'
  | 'tree-roots' | 'tree-heart' | 'tree-hollow' | 'tree-store' | 'tree-lamps' | 'tree-wind' | 'tree-fireflies' | 'tree-branch' | 'tree-crown'
  | 'lungga-bamboo' | 'lungga-cogon' | 'lungga-palms' | 'lungga-deep'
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
  mood: 'village' | 'forest' | 'cave' | 'swamp' | 'hidden' | 'mountain' | 'cloud' | 'tree' | 'sea' | 'coast' | 'coral' | 'roots' | 'temple';
  /** From 0 to 1. */
  fog?: number;
  /** The fog is almost gone once this flag is set. */
  fogClears?: string;
  /** Smoke that makes everything gray until the same flag is set. From 0 to 1. */
  haze?: number;
  music: string;
  /** Dogs that live here. Only for looks. */
  dogs?: { x: number; y: number }[];
  /** The player is in a boat here. */
  boat?: boolean;
  /** It is always the same soft evening here. */
  timeless?: boolean;
  /** It is always deep night here. Use it with `timeless`. */
  night?: boolean;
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
  /** The weaving village above the clouds. Always safe. */
  ulap: { title: 'Baryo Ulap', mood: 'cloud', music: 'ulap', fog: 0.4 },
  sea: { title: 'Open Sea', mood: 'sea', music: 'sea', boat: true },
  coast: {
    title: 'Shell Island', mood: 'coast', music: 'coast',
    encounters: { graceSteps: 80, chance: 0.01, battles: ['coast-crab', 'coast-mixed'] },
    nightEncounters: { graceSteps: 80, chance: 0.01, battles: ['coast-pair', 'coast-mixed', 'coast-night'] },
  },
  'coral-mouth': { title: 'Coral Cave', mood: 'coral', music: 'coral', dungeon: true },
  'coral-hall': { title: 'Hall of Two Tides', mood: 'coral', music: 'coral', dungeon: true },
  'coral-nets': { title: 'Tangled Nets', mood: 'coral', music: 'coral', dungeon: true },
  'coral-shell': { title: 'Listening Room', mood: 'coral', music: 'coral', dungeon: true },
  'coral-cross': { title: 'Where Waters Meet', mood: 'coral', music: 'coral', dungeon: true },
  'coral-wreck': { title: 'The Drowned Maze', mood: 'coral', music: 'coral', dungeon: true },
  'coral-garden': { title: 'Coral Garden', mood: 'coral', music: 'coral', dungeon: true },
  'coral-pearl': { title: 'Forgotten Pool', mood: 'coral', music: 'coral', dungeon: true },
  'coral-deep': { title: 'The Deep Stair', mood: 'coral', music: 'coral', dungeon: true },
  'coral-throne': { title: "Siyokoy's Throne", mood: 'coral', music: 'coral', dungeon: true },
  'roots-door': { title: 'Sunken Roots', mood: 'roots', music: 'roots', dungeon: true },
  'roots-hub': { title: 'Hall of Wheels', mood: 'roots', music: 'roots', dungeon: true },
  'roots-well': { title: 'The Old Well', mood: 'roots', music: 'roots', dungeon: true },
  'roots-pond': { title: 'Fish Pond', mood: 'roots', music: 'roots', dungeon: true },
  'roots-sluice': { title: 'The Water Gate', mood: 'roots', music: 'roots', dungeon: true },
  'roots-posts': { title: 'Room of Posts', mood: 'roots', music: 'roots', dungeon: true },
  'roots-moss': { title: 'Mossy Hollow', mood: 'roots', music: 'roots', dungeon: true },
  'roots-spring': { title: 'Hidden Spring', mood: 'roots', music: 'roots', dungeon: true },
  'roots-deep': { title: 'The Drowned Road', mood: 'roots', music: 'roots', dungeon: true },
  'roots-den': { title: "The Old One's Den", mood: 'roots', music: 'roots', dungeon: true },
  ruins: { title: 'Ruins of the Moon', mood: 'temple', music: 'ruins', timeless: true, night: true },
  'temple-gate': { title: 'Moon Temple', mood: 'temple', music: 'temple', dungeon: true },
  'temple-hall': { title: 'Hall of Pale Light', mood: 'temple', music: 'temple', dungeon: true },
  'temple-mirror': { title: 'The Silver Mirror', mood: 'temple', music: 'temple', dungeon: true },
  'temple-lens': { title: 'The First Light', mood: 'temple', music: 'temple', dungeon: true },
  'temple-eyes': { title: 'Room of Two Eyes', mood: 'temple', music: 'temple', dungeon: true },
  'temple-trial': { title: 'Room of Four Gifts', mood: 'temple', music: 'temple', dungeon: true },
  'temple-pools': { title: 'Moon Pools', mood: 'temple', music: 'temple', dungeon: true },
  'temple-secret': { title: 'The Quiet Moon', mood: 'temple', music: 'temple', dungeon: true },
  'temple-stair': { title: 'The Long Stair', mood: 'temple', music: 'temple', dungeon: true },
  'temple-top': { title: 'The Seventh Moon', mood: 'temple', music: 'temple', dungeon: true },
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
  'lungga-bamboo': { title: 'Burrow of Whispers', mood: 'cave', music: 'cave', dungeon: true },
  'lungga-cogon': { title: 'Hungry Burrow', mood: 'cave', music: 'cave', dungeon: true },
  'lungga-palms': { title: 'Smoky Burrow', mood: 'cave', music: 'cave', dungeon: true },
  'lungga-deep': { title: 'Empty Burrow', mood: 'cave', music: 'cave', dungeon: true },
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
