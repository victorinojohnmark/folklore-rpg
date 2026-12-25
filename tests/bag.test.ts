import { describe, expect, it } from 'vitest';
import { ITEMS, RECIPES, type ItemId } from '../src/data/items';
import { addToBag, BAG_SLOTS, cook, slotsUsed, STACK_SIZE, storeMaterials, type Items } from '../src/systems/bag';
import { newGame } from '../src/systems/GameState';
import { load } from '../src/systems/SaveManager';

const sinigang = RECIPES.find((r) => r.makes === 'sinigang')!;

describe('bag', () => {
  it('stops when all slots are full', () => {
    const bag: Items = {};
    for (let i = 0; i < BAG_SLOTS * STACK_SIZE; i++) expect(addToBag(bag, 'rice')).toBe(true);
    expect(addToBag(bag, 'rice')).toBe(false);
    expect(addToBag(bag, 'herbs')).toBe(false);
    expect(slotsUsed(bag)).toBe(BAG_SLOTS);
  });
  it('stores materials but keeps food', () => {
    const bag: Items = { rice: 3, sinigang: 1 };
    const storage: Items = { rice: 1 };
    expect(storeMaterials(bag, storage)).toBe(3);
    expect([bag, storage]).toEqual([{ sinigang: 1 }, { rice: 4 }]);
  });
});

describe('cook', () => {
  it('uses storage first, then the bag', () => {
    const bag: Items = { herbs: 2, tamarind: 1 };
    const storage: Items = { herbs: 1 };
    expect(cook(sinigang, bag, storage)).toBe('cooked');
    expect([bag, storage]).toEqual([{ herbs: 1, sinigang: 1 }, {}]);
  });
  it('changes nothing when materials are missing or the bag is full', () => {
    const few: Items = { herbs: 2 };
    expect(cook(sinigang, few, {})).toBe('missing');
    expect(few).toEqual({ herbs: 2 });
    const full: Items = { rice: BAG_SLOTS * STACK_SIZE };
    const storage: Items = { herbs: 2, tamarind: 1 };
    expect(cook(sinigang, full, storage)).toBe('full');
    expect(storage).toEqual({ herbs: 2, tamarind: 1 });
  });
  it('only makes food', () => {
    for (const r of RECIPES) expect(ITEMS[r.makes as ItemId].food).toBeDefined();
  });
});

describe('older saves', () => {
  const store = (data: object) => ({ getItem: () => JSON.stringify(data) }) as unknown as Storage;
  it('still load, with an empty bag', () => {
    const old = { version: 1, area: 'forest', position: null, hp: 6, maxHp: 12, flags: ['moon-key'] };
    expect(load(store(old))).toEqual({ ...newGame(), ...old });
  });
  it('are refused if the bag is damaged', () => {
    expect(load(store({ ...newGame(), bag: { gold: 5 } }))).toBeNull();
  });
});
