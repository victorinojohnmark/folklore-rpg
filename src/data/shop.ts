import type { ItemId } from './items';

type Prices = Partial<Record<ItemId, number>>;
export type StoreId = 'baryo' | 'ulap';
/**
 * Each village wants what the other one has. `sells` is what the player pays, `buys` is what the player gets.
 * Nothing may be bought anywhere for less than it sells for somewhere else, so trading cannot make free money.
 */
export const STORES: Record<StoreId, { title: string; hint: string; sells: Prices; buys: Prices }> = {
  baryo: {
    title: "Aling Nena's store", hint: 'She pays best for abaca from the mountain.',
    sells: { bamboo: 5, coconut: 5, herbs: 4, tamarind: 6, rice: 4, iron: 12, capiz: 10, crab: 10 },
    buys: { bamboo: 2, coconut: 2, herbs: 2, tamarind: 3, rice: 2, iron: 6, capiz: 5, crab: 5, abaca: 6 },
  },
  ulap: {
    title: "Banog's goods", hint: 'He pays more for iron, honey, and things from the sea.',
    sells: { abaca: 8, rice: 3, herbs: 3, tamarind: 5 },
    buys: { capiz: 8, crab: 8, iron: 9, coconut: 4, bamboo: 4, 'wild-honey': 12 },
  },
};
