export type AreaId =
  | 'village' | 'forest'
  | 'cave-entrance' | 'cave-hall' | 'cave-puzzle' | 'cave-treasure' | 'cave-boss';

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
  music: string;
  /** Food can only be eaten in dungeons. */
  dungeon?: boolean;
  /** Leave this out for safe areas. */
  encounters?: EncounterConfig;
}

export const AREAS: Record<AreaId, AreaConfig> = {
  village: { title: 'Baryo', music: 'village' },
  forest: {
    title: 'Whispering Forest',
    music: 'forest',
    encounters: { graceSteps: 80, chance: 0.01, battles: ['forest-aswang', 'forest-tiyanak', 'forest-pair'] },
  },
  'cave-entrance': { title: 'Cave of Lost Paths', music: 'cave', dungeon: true },
  'cave-hall': { title: 'Echoing Hall', music: 'cave', dungeon: true },
  'cave-puzzle': { title: 'Room of Three Flames', music: 'cave', dungeon: true },
  'cave-treasure': { title: 'Crystal Chamber', music: 'cave', dungeon: true },
  'cave-boss': { title: "Tikbalang's Den", music: 'cave', dungeon: true },
};
