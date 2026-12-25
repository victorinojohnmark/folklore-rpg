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
  title: string;
  rooms: Partial<Record<AreaId, Room>>;
  links: Link[];
}

/** One entry for each dungeon. Maps, keys and doors work the same way in all of them. */
export const DUNGEONS: Record<string, Dungeon> = {
  cave: {
    title: 'Cave of Lost Paths',
    rooms: {
      'cave-boss': { label: 'Den', x: 1, y: 0 },
      'cave-shrine': { label: 'Shrine', chests: ['shrine-chest'], x: 1, y: 1 },
      'cave-secret': { label: 'Secret', x: 0, y: 2, chests: ['heart-chest'], secret: true },
      'cave-lost': { label: 'Endless', x: 1, y: 2 },
      'cave-stones': { label: 'Stones', x: 0, y: 3, chests: ['stones-chest'] },
      'cave-cross': { label: 'Crossing', x: 1, y: 3 },
      'cave-nest': { label: 'Nest', x: 2, y: 3, chests: ['nest-chest'] },
      'cave-puzzle': { label: 'Flames', x: 0, y: 4 },
      'cave-hall': { label: 'Hall', x: 1, y: 4 },
      'cave-treasure': { label: 'Crystals', x: 2, y: 4, chests: ['moon-chest'] },
      'cave-entrance': { label: 'Entrance', chests: ['ash-chest'], x: 1, y: 5 },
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
  coral: {
    title: 'Coral Cave',
    rooms: {
      'coral-throne': { label: 'Throne', x: 1, y: 0 },
      'coral-deep': { label: 'Deep', x: 1, y: 1 },
      'coral-pearl': { label: 'Secret', x: 2, y: 1, chests: ['pearl-chest'], secret: true },
      'coral-wreck': { label: 'Maze', x: 0, y: 2, chests: ['wreck-chest'] },
      'coral-cross': { label: 'Meeting', x: 1, y: 2 },
      'coral-garden': { label: 'Garden', x: 2, y: 2, chests: ['garden-chest'] },
      'coral-nets': { label: 'Nets', x: 0, y: 3, chests: ['nets-chest'] },
      'coral-hall': { label: 'Tides', x: 1, y: 3 },
      'coral-shell': { label: 'Listen', x: 2, y: 3, chests: ['horn-chest'] },
      'coral-mouth': { label: 'Mouth', x: 1, y: 4 },
    },
    links: [
      { rooms: ['coral-mouth', 'coral-hall'] },
      { rooms: ['coral-hall', 'coral-shell'] },
      { rooms: ['coral-hall', 'coral-nets'] },
      { rooms: ['coral-hall', 'coral-cross'] },
      { rooms: ['coral-cross', 'coral-wreck'] },
      { rooms: ['coral-cross', 'coral-garden'] },
      { rooms: ['coral-garden', 'coral-pearl'], gate: 'cracked-coral' },
      { rooms: ['coral-cross', 'coral-deep'], gate: 'deep-lock' },
      { rooms: ['coral-deep', 'coral-throne'], gate: 'throne-lock' },
      { rooms: ['coral-deep', 'coral-mouth'], gate: 'current-gate', stairs: true },
    ],
  },
  roots: {
    title: 'Sunken Roots',
    rooms: {
      'roots-den': { label: 'Den', x: 1, y: 0 },
      'roots-deep': { label: 'Road', x: 1, y: 1 },
      'roots-spring': { label: 'Secret', x: 2, y: 1, chests: ['spring-chest'], secret: true },
      'roots-posts': { label: 'Posts', x: 0, y: 2, chests: ['posts-chest'] },
      'roots-sluice': { label: 'Gate', x: 1, y: 2 },
      'roots-moss': { label: 'Moss', x: 2, y: 2, chests: ['moss-chest'] },
      'roots-well': { label: 'Well', x: 0, y: 3, chests: ['well-chest'] },
      'roots-hub': { label: 'Wheels', x: 1, y: 3 },
      'roots-pond': { label: 'Pond', x: 2, y: 3, chests: ['hook-chest'] },
      'roots-door': { label: 'Door', x: 1, y: 4 },
    },
    links: [
      { rooms: ['roots-door', 'roots-hub'] },
      { rooms: ['roots-hub', 'roots-well'] },
      { rooms: ['roots-hub', 'roots-pond'] },
      { rooms: ['roots-hub', 'roots-sluice'] },
      { rooms: ['roots-sluice', 'roots-posts'] },
      { rooms: ['roots-sluice', 'roots-moss'] },
      { rooms: ['roots-moss', 'roots-spring'], gate: 'cracked-root' },
      { rooms: ['roots-sluice', 'roots-deep'], gate: 'road-lock' },
      { rooms: ['roots-deep', 'roots-den'], gate: 'den-lock' },
      { rooms: ['roots-deep', 'roots-door'], gate: 'drain-gate', stairs: true },
    ],
  },
  temple: {
    title: 'Moon Temple',
    rooms: {
      'temple-top': { label: 'Top', x: 1, y: 0 },
      'temple-stair': { label: 'Stair', x: 1, y: 1 },
      'temple-secret': { label: 'Secret', x: 2, y: 1, chests: ['quiet-chest'], secret: true },
      'temple-eyes': { label: 'Two Eyes', x: 0, y: 2, chests: ['eyes-chest'] },
      'temple-trial': { label: 'Gifts', x: 1, y: 2 },
      'temple-pools': { label: 'Pools', x: 2, y: 2, chests: ['pools-chest'] },
      'temple-mirror': { label: 'Mirror', x: 0, y: 3, chests: ['mirror-chest'] },
      'temple-hall': { label: 'Hall', x: 1, y: 3 },
      'temple-lens': { label: 'Light', x: 2, y: 3, chests: ['lens-chest'] },
      'temple-gate': { label: 'Gate', x: 1, y: 4 },
    },
    links: [
      { rooms: ['temple-gate', 'temple-hall'] },
      { rooms: ['temple-hall', 'temple-mirror'] },
      { rooms: ['temple-hall', 'temple-lens'] },
      { rooms: ['temple-hall', 'temple-trial'], gate: 'hall-gate' },
      { rooms: ['temple-trial', 'temple-eyes'], gate: 'eyes-lock' },
      { rooms: ['temple-trial', 'temple-pools'] },
      { rooms: ['temple-pools', 'temple-secret'], gate: 'cracked-moon' },
      { rooms: ['temple-trial', 'temple-stair'], gate: 'trial-gate' },
      { rooms: ['temple-stair', 'temple-top'], gate: 'top-lock' },
      { rooms: ['temple-stair', 'temple-gate'], gate: 'temple-bars', stairs: true },
    ],
  },
  tree: {
    title: 'The Giant Balete',
    rooms: {
      'tree-crown': { label: 'Crown', x: 1, y: 0 },
      'tree-branch': { label: 'Branch', chests: ['branch-chest'], x: 1, y: 1 },
      'tree-wind': { label: 'Whistle', x: 0, y: 2, chests: ['wind-chest'] },
      'tree-lamps': { label: 'Lamps', x: 1, y: 2 },
      'tree-fireflies': { label: 'Secret', x: 2, y: 2, chests: ['firefly-chest'], secret: true },
      'tree-hollow': { label: 'Hollow', x: 0, y: 3, chests: ['hollow-chest'] },
      'tree-heart': { label: 'Heart', x: 1, y: 3 },
      'tree-store': { label: 'Pantry', x: 2, y: 3, chests: ['fan-chest'] },
      'tree-roots': { label: 'Roots', x: 1, y: 4 },
    },
    links: [
      { rooms: ['tree-roots', 'tree-heart'] },
      { rooms: ['tree-heart', 'tree-hollow'] },
      { rooms: ['tree-heart', 'tree-store'] },
      { rooms: ['tree-heart', 'tree-lamps'], gate: 'heart-smoke' },
      { rooms: ['tree-lamps', 'tree-wind'], gate: 'lamps-smoke' },
      { rooms: ['tree-lamps', 'tree-fireflies'], gate: 'cracked-bark' },
      { rooms: ['tree-lamps', 'tree-branch'], gate: 'lamps-gate' },
      { rooms: ['tree-wind', 'tree-hollow'], gate: 'hollow-gate' },
      { rooms: ['tree-branch', 'tree-crown'], gate: 'crown-lock' },
      { rooms: ['tree-branch', 'tree-roots'], gate: 'rope-gate', stairs: true },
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
