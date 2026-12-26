import { BAGS, CHARMS, FORGE, HITS_PER_COIN, type CharmId } from '../data/charms';
import { CLOTHS, type ClothId } from '../data/cloths';
import { WEAPONS, type WeaponConfig, type WeaponId } from '../data/weapons';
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

export const ownedWeapons = (data: SaveData): WeaponId[] => ['sword', ...(Object.keys(data.weapons) as WeaponId[])];

/** The weapon with everything the blacksmith did to it. */
export function weaponOf(data: SaveData, id: WeaponId = data.weapon): WeaponConfig {
  const base = WEAPONS[id], level = data.forged[id] ?? 0;
  if (!level) return base;
  return {
    ...base, name: `${base.name} +${level}`,
    cooldownMs: Math.round(base.cooldownMs * 0.82),
    damage: base.damage + (level >= 2 ? 1 : 0) + (level >= 4 ? 1 : 0),
    reach: base.reach + (level >= 3 ? 5 : 0), radius: base.radius + (level >= 3 ? 4 : 0),
  };
}

/** Improves a weapon for good. Takes nothing unless it works. */
export function forge(data: SaveData, id: WeaponId): 'done' | 'coins' | 'missing' | 'best' {
  const level = data.forged[id] ?? 0, next = FORGE[level];
  if (!next) return 'best';
  if (data.coins < next.coins) return 'coins';
  if (!pay(next.needs, data.bag, data.storage)) return 'missing';
  data.coins -= next.coins;
  data.forged[id] = level + 1;
  return 'done';
}

const worn = (data: SaveData) => (Object.keys(data.weapons) as WeaponId[]).reduce((sum, id) => sum + (WEAPONS[id].durability ?? 0) - hitsLeft(data, id), 0);
/** Coins to repair all weapons at the blacksmith. */
export const repairPrice = (data: SaveData) => Math.ceil(worn(data) / HITS_PER_COIN);
export function repairAll(data: SaveData): boolean {
  const price = repairPrice(data);
  if (!price || data.coins < price) return false;
  data.coins -= price;
  for (const id of Object.keys(data.weapons) as WeaponId[]) data.weapons[id] = WEAPONS[id].durability;
  return true;
}

export function buyCharm(data: SaveData, id: CharmId): boolean {
  if (data.charms.includes(id) || data.coins < CHARMS[id].price) return false;
  data.coins -= CHARMS[id].price;
  data.charms.push(id);
  data.charm = id;
  return true;
}
/** Puts the charm on, or takes it off. */
export function wearCharm(data: SaveData, id: CharmId) {
  data.charm = data.charm === id ? null : id;
}

/** Lola Sinag weaves each cloth once. Takes nothing unless it works. */
export function weaveCloth(data: SaveData, id: ClothId): boolean {
  const { coins, needs } = CLOTHS[id];
  if (data.cloths.includes(id) || data.coins < coins || !pay(needs, data.bag, data.storage)) return false;
  data.coins -= coins;
  data.cloths.push(id);
  data.cloth = id;
  return true;
}
export function wearCloth(data: SaveData, id: ClothId) {
  data.cloth = data.cloth === id ? null : id;
}

export const bagSlots = (data: SaveData) => BAGS[data.bagSize].slots;
export function buyBag(data: SaveData): boolean {
  const next = BAGS[data.bagSize + 1];
  if (!next || data.coins < next.price) return false;
  data.coins -= next.price;
  data.bagSize++;
  return true;
}
