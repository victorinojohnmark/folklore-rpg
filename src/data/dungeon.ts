import type { AreaId } from './areas';
import { CHESTS, GATES } from './text';

export interface Room {
  /** Place on the dungeon map, in rooms. */
  x: number;
  y: number;
  /** Short name for the map, up to 8 letters. */
  label: string;
  /** Chests in this room, by name. */
  chests?: string[];
  /** Not shown on the map until the player has been inside. */
  secret?: boolean;
}
export interface Link {
  rooms: [AreaId, AreaId];
  /** The gate between them, if any. */
  gate?: string;
  /** Stairs join rooms that are not next to each other. */
  stairs?: boolean;
}
export interface Dungeon {
  rooms: Partial<Record<AreaId, Room>>;
  links: Link[];
}

/** One entry for each dungeon. Maps, keys and doors work the same way in all of them. */
export const DUNGEONS: Record<string, Dungeon> = {
  cave: {
    rooms: {
      'cave-boss': { label: 'Den', x: 1, y: 0 },
      'cave-shrine': { label: 'Shrine', x: 1, y: 1 },
      'cave-secret': { label: 'Secret', x: 0, y: 2, chests: ['heart-chest'], secret: true },
      'cave-lost': { label: 'Endless', x: 1, y: 2 },
      'cave-stones': { label: 'Stones', x: 0, y: 3, chests: ['stones-chest'] },
      'cave-cross': { label: 'Crossing', x: 1, y: 3 },
      'cave-nest': { label: 'Nest', x: 2, y: 3, chests: ['nest-chest'] },
      'cave-puzzle': { label: 'Flames', x: 0, y: 4 },
      'cave-hall': { label: 'Hall', x: 1, y: 4 },
      'cave-treasure': { label: 'Crystals', x: 2, y: 4, chests: ['moon-chest'] },
      'cave-entrance': { label: 'Entrance', x: 1, y: 5 },
    },
    links: [
      { rooms: ['cave-entrance', 'cave-hall'] },
      { rooms: ['cave-hall', 'cave-puzzle'] },
      { rooms: ['cave-hall', 'cave-treasure'], gate: 'stone-gate' },
      { rooms: ['cave-hall', 'cave-cross'], gate: 'moon-gate' },
      { rooms: ['cave-cross', 'cave-stones'] },
      { rooms: ['cave-cross', 'cave-nest'] },
      { rooms: ['cave-cross', 'cave-lost'], gate: 'cross-lock' },
      { rooms: ['cave-stones', 'cave-secret'], gate: 'cracked-wall' },
      { rooms: ['cave-stones', 'cave-puzzle'], gate: 'lever-gate' },
      { rooms: ['cave-lost', 'cave-shrine'] },
      { rooms: ['cave-shrine', 'cave-boss'], gate: 'shrine-lock' },
      { rooms: ['cave-shrine', 'cave-entrance'], gate: 'stairs-gate', stairs: true },
    ],
  },
};

export const dungeonOf = (area: AreaId) => Object.values(DUNGEONS).find((d) => d.rooms[area]);

/** Saved when the player enters a room, so it shows on the map. */
export const roomFlag = (area: AreaId) => `room-${area}`;

/** Small keys in hand: the keys found in this dungeon, minus the doors opened with them. Nothing extra is saved. */
export function keysHeld(dungeon: Dungeon, has: (flag: string) => boolean): number {
  const chests = Object.values(dungeon.rooms).flatMap((room) => room.chests ?? []);
  const found = chests.filter((name) => CHESTS[name].smallKey && has(CHESTS[name].gives)).length;
  const used = dungeon.links.filter(({ gate }) => gate && GATES[gate].smallKey && has(GATES[gate].needs)).length;
  return found - used;
}
