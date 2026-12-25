import { WEAPONS, type WeaponId } from '../data/weapons';
import { pay } from './bag';
import type { SaveData } from './GameState';

/** Hits left for each weapon the player owns. A broken one stays here with 0. */
export type OwnedWeapons = Partial<Record<WeaponId, number>>;

export const hitsLeft = (data: SaveData, id: WeaponId) =>
  WEAPONS[id].durability === undefined ? Infinity : data.weapons[id] ?? 0;

/** Call after every hit that lands. Returns true if the weapon just broke. */
export function wear(data: SaveData): boolean {
  const id = data.weapon;
  if (WEAPONS[id].durability === undefined) return false;
  data.weapons[id] = Math.max(0, hitsLeft(data, id) - 1);
  if (data.weapons[id]! > 0) return false;
  data.weapon = 'sword'; // the player always has a working weapon
  return true;
}

export function equip(data: SaveData, id: WeaponId): boolean {
  if (hitsLeft(data, id) <= 0) return false;
  data.weapon = id;
  return true;
}

/** Makes the weapon, or repairs it if the player already owns it. */
export function useWorkbench(data: SaveData, id: WeaponId): 'made' | 'repaired' | 'missing' | 'fine' {
  const { durability, craft, repair } = WEAPONS[id];
  if (durability === undefined) return 'fine';
  const owned = data.weapons[id] !== undefined;
  if (owned && data.weapons[id] === durability) return 'fine';
  if (!pay((owned ? repair : craft) ?? {}, data.bag, data.storage)) return 'missing';
  data.weapons[id] = durability;
  if (!owned) data.weapon = id;
  return owned ? 'repaired' : 'made';
}
