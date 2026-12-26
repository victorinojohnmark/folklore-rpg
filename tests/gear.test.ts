import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { STORES } from '../src/data/shop';
import { WEAPONS } from '../src/data/weapons';
import { entries } from '../src/systems/bag';
import { equip, useWorkbench, wear } from '../src/systems/gear';
import { newGame } from '../src/systems/GameState';

describe('weapons', () => {
  it('can be made, worn out, and repaired, but never lost', () => {
    const data = { ...newGame(), bag: { bamboo: 4, herbs: 1 } };
    expect(useWorkbench(data, 'bamboo-spear')).toBe('made');
    expect(data.weapon).toBe('bamboo-spear');
    const hits = WEAPONS['bamboo-spear'].durability!;
    for (let i = 1; i < hits; i++) expect(wear(data)).toBe(false);
    expect(wear(data)).toBe(true);
    expect(data.weapon).toBe('sword');
    expect(equip(data, 'bamboo-spear')).toBe(false);
    expect(useWorkbench(data, 'bamboo-spear')).toBe('repaired');
    expect(equip(data, 'bamboo-spear')).toBe(true);
    expect(data.bag).toEqual({});
  });
  it('are not made without the materials', () => {
    const data = { ...newGame(), bag: { iron: 2, bamboo: 5 } };
    expect(useWorkbench(data, 'iron-bolo')).toBe('missing');
    expect(data.bag).toEqual({ iron: 2, bamboo: 5 });
  });
  it('the old sword never breaks', () => {
    const data = newGame();
    for (let i = 0; i < 1000; i++) expect(wear(data)).toBe(false);
  });
});

it('trading never makes free money', () => {
  const stores = Object.values(STORES);
  for (const { sells } of stores) for (const [id, price] of entries(sells)) {
    for (const { buys } of stores) expect(buys[id] ?? 0, ITEMS[id].name).toBeLessThan(price); // also between the villages
    expect(ITEMS[id].food).toBeUndefined();
  }
});
