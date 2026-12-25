import type { ItemId } from './items';

/** Coins to buy one. Selling always pays less, so trading cannot make free money. */
export const PRICES: Partial<Record<ItemId, number>> = {
  bamboo: 5, coconut: 5, herbs: 4, tamarind: 6, rice: 4, iron: 12, capiz: 10, crab: 10,
};
export const sellPrice = (id: ItemId) => Math.floor((PRICES[id] ?? 0) / 2);
