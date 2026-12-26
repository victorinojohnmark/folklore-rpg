import type { AreaId } from '../data/areas';
import type { CharmId } from '../data/charms';
import type { ClothId } from '../data/cloths';
import type { WeaponId } from '../data/weapons';
import type { Items } from './bag';
import type { WorldData } from './exploration';
import type { OwnedWeapons } from './gear';

/** Everything that is saved. Health is counted in half hearts. */
export interface SaveData {
  version: 1;
  area: AreaId;
  /** Where the player's feet are, or null for the area's spawn point. */
  position: { x: number; y: number } | null;
  hp: number;
  maxHp: number;
  flags: string[];
  bag: Items;
  /** Materials kept at home. There is no limit. */
  storage: Items;
  /** Plants already picked. They grow back when the player returns to the village. */
  picked: string[];
  /** Double sword power in the next fight. */
  strong: boolean;
  coins: number;
  /** Time of day in hours, from 0 up to 24. */
  time: number;
  weapon: WeaponId;
  weapons: OwnedWeapons;
  /** How many times the blacksmith improved each weapon. */
  forged: Partial<Record<WeaponId, number>>;
  charms: CharmId[];
  /** The charm being worn. */
  charm: CharmId | null;
  cloths: ClothId[];
  /** The cloth being worn. */
  cloth: ClothId | null;
  /** Which bag, from BAGS in data/charms.ts. */
  bagSize: number;
  /** The wild land of this trip, or null before the first one. */
  world: WorldData | null;
  /** What was seen of the mountain. It never changes, so this is kept. */
  mountain: WorldData | null;
  sea: WorldData | null;
  coast: WorldData | null;
  /** How often the moon turned back to the first morning. */
  loops: number;
  /** The last chapter whose title was shown, from 1. */
  chapter: number;
}

export const newGame = (): SaveData => ({
  version: 1, area: 'village', position: null, hp: 10, maxHp: 10, flags: [],
  bag: {}, storage: {}, picked: [], strong: false,
  coins: 0, time: 8, weapon: 'sword', weapons: {}, forged: {}, charms: [], charm: null, cloths: [], cloth: null, bagSize: 0, world: null, mountain: null, sea: null, coast: null, loops: 0, chapter: 0,
});

/** The current game: health, story flags and place. */
export class GameState {
  constructor(readonly data: SaveData = newGame()) {}

  has(flag: string) {
    return this.data.flags.includes(flag);
  }
  set(flag: string) {
    if (!this.has(flag)) this.data.flags.push(flag);
  }
  clear(flag: string) {
    this.data.flags = this.data.flags.filter((f) => f !== flag);
  }
  /** Picks the last entry whose flag is set. Entries with no flag always count. */
  pick<T extends { when?: string }>(entries: T[]): T {
    return entries.filter((e) => !e.when || this.has(e.when)).at(-1) ?? entries[0];
  }
  heal(amount = this.data.maxHp) {
    this.data.hp = Math.min(this.data.maxHp, this.data.hp + amount);
  }
  hurt(amount: number) {
    this.data.hp = Math.max(0, this.data.hp - amount);
  }
  addHeart() {
    this.data.maxHp += 2;
    this.heal();
  }
}
