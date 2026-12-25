import type { ItemId } from './items';

export type WeaponId = 'sword' | 'bamboo-spear' | 'iron-bolo' | 'kampilan';

export interface WeaponConfig {
  name: string;
  icon: number;
  about: string;
  damage: number;
  /** How far in front of the player it hits, and how wide. */
  reach: number;
  radius: number;
  /** Time between swings. */
  cooldownMs: number;
  /** Hits before it breaks. Leave out for a weapon that never breaks. */
  durability?: number;
  craft?: Partial<Record<ItemId, number>>;
  repair?: Partial<Record<ItemId, number>>;
}

export const WEAPONS: Record<WeaponId, WeaponConfig> = {
  sword: { name: 'Old Sword', icon: 9, about: 'Simple, but it never breaks.', damage: 1, reach: 20, radius: 19, cooldownMs: 340 },
  'bamboo-spear': {
    name: 'Bamboo Spear', icon: 10, about: 'Long reach and quick.', damage: 1, reach: 32, radius: 20, cooldownMs: 300,
    durability: 70, craft: { bamboo: 3, herbs: 1 }, repair: { bamboo: 1 },
  },
  'iron-bolo': {
    name: 'Iron Bolo', icon: 11, about: 'A heavy blade. Hits twice as hard.', damage: 2, reach: 20, radius: 20, cooldownMs: 420,
    durability: 60, craft: { iron: 3, bamboo: 1 }, repair: { iron: 1 },
  },
  kampilan: {
    name: 'Kampilan', icon: 16, about: 'A long blade from Mindanao. Strong, with long reach.', damage: 2, reach: 28, radius: 23, cooldownMs: 400,
    durability: 90, craft: { iron: 4, capiz: 2, bamboo: 1 }, repair: { iron: 1, capiz: 1 },
  },
};
