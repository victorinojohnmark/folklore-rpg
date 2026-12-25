import type { ItemId } from './items';

/** Only one is worn at a time. The names are old Tagalog words for kinds of anting-anting; what they do here is our own idea. */
export type CharmId = 'tagabulag' | 'tagaliwas' | 'kabal';
export const CHARMS: Record<CharmId, { name: string; icon: number; price: number; about: string }> = {
  tagabulag: { name: 'Tagabulag', icon: 19, price: 100, about: 'Hard to see. Monsters find you half as often on the road.' },
  tagaliwas: { name: 'Tagaliwas', icon: 20, price: 150, about: 'A longer dodge, and ready sooner.' },
  kabal: { name: 'Kabal', icon: 21, price: 250, about: 'Tough skin. Strong hits hurt half a heart less.' },
};

/** Each bigger bag the weaver sells. The first number is what every player starts with. */
export const BAGS: { name: string; slots: number; price: number }[] = [
  { name: 'Old Bag', slots: 6, price: 0 }, { name: 'Woven Bayong', slots: 8, price: 80 }, { name: 'Great Bayong', slots: 10, price: 200 },
];
/** Shows all normal rooms and chests on dungeon maps. Secret rooms stay secret. */
export const FIREFLY_MAP = 'firefly-map';
export const FIREFLY_PRICE = 120;

/** What the blacksmith can do to a weapon, in this order. It never wears off. */
export const FORGE: { name: string; about: string; coins: number; needs: Partial<Record<ItemId, number>> }[] = [
  { name: 'Sharpen', about: 'Faster swings.', coins: 30, needs: { iron: 1 } },
  { name: 'Temper', about: 'Hits harder.', coins: 90, needs: { iron: 3 } },
  { name: 'Lengthen', about: 'Reaches farther.', coins: 200, needs: { iron: 4, capiz: 2 } },
  { name: 'Awaken', about: 'The blade remembers the sky. Hits even harder.', coins: 250, needs: { 'star-iron': 1 } },
];
/** The blacksmith repairs this many lost hits for one coin. */
export const HITS_PER_COIN = 4;
