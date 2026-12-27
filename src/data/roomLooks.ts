import type { AreaId } from './areas';

/** How the light, the air and the water of each dungeon look. The rooms themselves are in public/assets/art/rooms. */
export interface DungeonLook {
  /** Colors of cold lights, mist [r, g, b, strength], and dark corners. */
  cold: string; mist: number[]; corners: number[];
  motes: number[];
  smoke?: number[];
  /** Small lights on the water, rings, and the slow light that falls from above. */
  glints?: number[]; ring?: number; shafts?: number; drops?: number;
  /** What a sunken raft or log looks like. */
  sunk?: number;
}
export const DUNGEON_LOOKS: Record<string, DungeonLook> = {
  cave: { cold: '128,136,255', mist: [150, 146, 204, 9], corners: [6, 4, 20, 21], motes: [0xffe0a0, 0xb8a8ff], smoke: [0x8c84a0, 0xb0a8bc, 0x6c6484] },
  tree: { cold: '170,220,110', mist: [206, 176, 160, 8], corners: [14, 5, 14, 21], motes: [0xffe0a0, 0xb8a8ff], smoke: [0xa08c8c, 0xc4b0a8, 0x786468] },
  coral: { cold: '90,190,250', mist: [110, 190, 210, 8], corners: [4, 8, 26, 21], motes: [0xa8f0ff, 0xe0fcff], glints: [0x8ce4f4, 0xdcfcff], ring: 0xc8f8ff, shafts: 0xa0e8ff, drops: 0xc8f4ff, sunk: 0x7c88a8 },
  roots: { cold: '90,230,190', mist: [130, 190, 170, 9], corners: [3, 10, 14, 23], motes: [0xa8ffd8, 0xe8ffb0], glints: [0x6cdcc0, 0xd8fff0], ring: 0xb8ffe8, shafts: 0xc0ffe0, drops: 0xc8fff0, sunk: 0x688488 },
  temple: { cold: '130,170,255', mist: [168, 180, 240, 7], corners: [8, 8, 30, 19], motes: [0xc8d8ff, 0xffffff, 0xffe8a8], smoke: [0x8c8cb0, 0xb8b8d8, 0x606488], glints: [0x84b8f0, 0xf0f6ff], ring: 0xc8dcff, shafts: 0xc0d4ff },
  lungga: { cold: '128,136,255', mist: [150, 146, 204, 9], corners: [6, 4, 20, 21], motes: [0xffe0a0, 0xb8a8ff], smoke: [0x8c84a0, 0xb0a8bc, 0x6c6484] },
};
/** Special air of some rooms: a color over everything [color, strength], floating dots, and how thick the mist is. */
export const ROOM_AIR: Partial<Record<AreaId, { tint?: [number, number]; motes?: number[]; mist?: number }>> = {
  'cave-nest': { tint: [0x781428, 0.13], motes: [0xe08070, 0xa89cb0] }, 'cave-lost': { tint: [0x141446, 0.2], mist: 1.8 }, 'cave-secret': { tint: [0x1e505a, 0.08], motes: [0xdcf4c0, 0xc8d0ff] },
  'cave-treasure': { motes: [0xd8d4ff, 0xa49cff, 0x8cd0f0] }, 'cave-boss': { motes: [0xd8d4ff, 0xffe0a0], mist: 1.2 },
  'tree-hollow': { tint: [0x3c0a1e, 0.14], motes: [0xe0a070, 0xa88870] }, 'tree-lamps': { tint: [0x140a28, 0.3], mist: 1.1 }, 'tree-fireflies': { tint: [0x0a2828, 0.26] }, 'tree-branch': { tint: [0x1e1e5a, 0.26] },
  'tree-crown': { motes: [0xffb040, 0xff7030, 0xffe08a], mist: 1.7 }, 'tree-heart': { motes: [0xffd070, 0xffa040], mist: 1.1 },
  'coral-wreck': { tint: [0x0a0e32, 0.24] }, 'coral-deep': { tint: [0x080a38, 0.3], mist: 1.2 }, 'coral-throne': { tint: [0x320832, 0.16], motes: [0xffb0a0, 0xc8a8ff], mist: 1.2 }, 'coral-pearl': { tint: [0x0a1e46, 0.2] }, 'coral-garden': { motes: [0xffc0a0, 0xffe08a, 0xd0b0ff] },
  'roots-deep': { tint: [0x041028, 0.28], mist: 1.5 }, 'roots-den': { tint: [0x041622, 0.24], mist: 1.5 }, 'roots-posts': { tint: [0x04101e, 0.14] }, 'roots-pond': { tint: [0x1e0e0a, 0.12], motes: [0xe8c890, 0xc8b088] }, 'roots-spring': { tint: [0x061e2c, 0.12] }, 'roots-moss': { motes: [0xd8ff9a, 0xa8ffd8, 0xfff0a0] },
  'temple-mirror': { tint: [0x0a0832, 0.2], mist: 1.1 }, 'temple-secret': { tint: [0x28326e, 0.08] }, 'temple-gate': { motes: [0xffe0a8, 0xc8d8ff] }, 'temple-top': { mist: 1.1 },
  'lungga-bamboo': { motes: [0xe0f0a0, 0xfff4c0], mist: 0.5 }, 'lungga-cogon': { motes: [0xffd890, 0xe8a070], mist: 0.5 }, 'lungga-palms': { motes: [0xc8c0cc, 0xffb070], mist: 1.3 }, 'lungga-deep': { motes: [0xa8f0f0, 0xc8c8ff], mist: 0.9 },
};
export const MIST: Record<string, number> = { cave: 0.7, tree: 0.6, coral: 0.7, roots: 0.9, temple: 0.6, lungga: 0.5 };

/** Big things on the floor that nobody walks through: how far from the middle, in units. */
export const THICK: Record<string, Record<string, number>> = {
  cave: { nest: 20, cradle: 20, dead: 20, pack: 14, crystal: 13, loot: 12, gems: 13 },
  tree: { bigjar: 19, sacks: 20, bowl: 20, hoard: 20, ash: 20, stub: 20 },
  coral: { stump: 13, hull: 38, barrels: 18, riches: 22, floats: 14, netpost: 36 },
  roots: { stump: 13, croc: 17, offering: 15, pot: 9 },
  temple: { urn: 9, brazier: 11, offering: 15 },
  lungga: { cradle: 20, straw: 20, cane: 16, husks: 20, palmroot: 17, ash: 9, shroom: 12, jar: 11, candle: 6, comb: 9, shoot: 8 },
};

/** Creatures that wait in a room until their fight. `frames`: first picture, how many, and how many each second. */
export interface Waiter { x: number; y: number; scale: number; frames: [number, number, number]; breath?: number; wide?: number; sprite?: string }
export const WAITERS: Record<string, Waiter[]> = {
  'nest-fight': [{ x: 306, y: 146, scale: 0.75, frames: [47, 12, 7], wide: 0.32 }],
  tikbalang: [{ x: 240, y: 104, scale: 0.75, frames: [0, 1, 0], breath: 0.012 }],
  kapre: [{ x: 240, y: 112, scale: 0.75, frames: [16, 1, 0], breath: 0.012 }],
  siyokoy: [{ x: 240, y: 124, scale: 0.86, frames: [0, 16, 7] }],
  berberoka: [{ x: 300, y: 146, scale: 0.86, frames: [0, 16, 7] }],
  buwaya: [{ x: 240, y: 136, scale: 1.12, frames: [84, 1, 0], breath: 0.02, wide: 0.3 }],
  'silent-shadow': [{ x: 296, y: 152, scale: 0.8, frames: [0, 12, 7] }],
  'burrow-fight': [{ x: 190, y: 104, scale: 0.75, frames: [24, 4, 7], wide: 0.28, sprite: 'tiyanak' }, { x: 240, y: 112, scale: 0.75, frames: [47, 12, 5], wide: 0.28, sprite: 'aswang' }, { x: 292, y: 106, scale: 0.75, frames: [24, 4, 7], wide: 0.28, sprite: 'tiyanak' }],
};
