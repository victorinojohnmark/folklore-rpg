import { BAGS } from '../data/charms';
import { ITEMS, type ItemId, type Recipe } from '../data/items';

/** How many of each item. Items with none left are removed. */
export type Items = Partial<Record<ItemId, number>>;

export const BAG_SLOTS = BAGS[0].slots;
export const STACK_SIZE = 5;

export const entries = (items: Items) => Object.entries(items) as [ItemId, number][];

export const slotsUsed = (bag: Items) =>
  entries(bag).reduce((total, [, count]) => total + Math.ceil(count / STACK_SIZE), 0);

function change(items: Items, id: ItemId, amount: number) {
  const count = (items[id] ?? 0) + amount;
  if (count > 0) items[id] = count;
  else delete items[id];
}

/** Returns false, and changes nothing, if there is no room. */
export function addToBag(bag: Items, id: ItemId, slots = BAG_SLOTS): boolean {
  if (slotsUsed({ ...bag, [id]: (bag[id] ?? 0) + 1 }) > slots) return false;
  change(bag, id, 1);
  return true;
}

export function takeOne(items: Items, id: ItemId): boolean {
  if (!items[id]) return false;
  change(items, id, -1);
  return true;
}

/** Moves everything that is not food from the bag to home storage. Returns how many moved. */
export function storeMaterials(bag: Items, storage: Items): number {
  let moved = 0;
  for (const [id, count] of entries(bag)) {
    if (ITEMS[id].food) continue;
    change(storage, id, count);
    delete bag[id];
    moved += count;
  }
  return moved;
}

export const countOf = (id: ItemId, bag: Items, storage: Items) => (bag[id] ?? 0) + (storage[id] ?? 0);

/** Takes materials from storage first, then the bag. Changes nothing if any are missing. */
export function pay(needs: Items, bag: Items, storage: Items): boolean {
  if (entries(needs).some(([id, need]) => countOf(id, bag, storage) < need)) return false;
  for (const [id, need] of entries(needs)) {
    for (let i = 0; i < need; i++) if (!takeOne(storage, id)) takeOne(bag, id);
  }
  return true;
}

/** Changes nothing unless it works. */
export function cook(recipe: Recipe, bag: Items, storage: Items, slots = BAG_SLOTS): 'cooked' | 'missing' | 'full' {
  const newBag = { ...bag };
  const newStorage = { ...storage };
  if (!pay(recipe.needs, newBag, newStorage)) return 'missing';
  if (!addToBag(newBag, recipe.makes, slots)) return 'full';
  replace(bag, newBag);
  replace(storage, newStorage);
  return 'cooked';
}

function replace(items: Items, next: Items) {
  for (const [id] of entries(items)) delete items[id];
  Object.assign(items, next);
}
