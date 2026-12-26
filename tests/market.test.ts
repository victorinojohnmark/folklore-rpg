import { describe, expect, it } from 'vitest';
import { BAGS, CHARMS, FORGE, type CharmId } from '../src/data/charms';
import { VILLAGERS } from '../src/data/text';
import { WEAPONS, type WeaponId } from '../src/data/weapons';
import { addToBag, slotsUsed, type Items } from '../src/systems/bag';
import { bagSlots, buyBag, buyCharm, forge, hitsLeft, repairAll, repairPrice, wearCharm, weaponOf } from '../src/systems/gear';
import { newGame } from '../src/systems/GameState';
import { load, save } from '../src/systems/SaveManager';

const rich = () => ({ ...newGame(), coins: 9999, storage: { iron: 99, capiz: 99, 'star-iron': 9 } });

describe('blacksmith', () => {
  it('makes every weapon better with every step', () => {
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      const data = rich();
      for (let i = 0; i < FORGE.length; i++) {
        const before = weaponOf(data, id);
        expect(forge(data, id)).toBe('done');
        const after = weaponOf(data, id);
        expect(after.cooldownMs < before.cooldownMs || after.damage > before.damage || after.reach > before.reach, `${id} ${i}`).toBe(true);
        expect(after.damage).toBeGreaterThanOrEqual(before.damage);
      }
      expect(forge(data, id)).toBe('best');
    }
  });
  it('takes nothing when coins or materials are missing', () => {
    const poor = { ...newGame(), coins: 5, bag: { iron: 5 } };
    expect(forge(poor, 'sword')).toBe('coins');
    const empty = { ...newGame(), coins: 500 };
    expect(forge(empty, 'sword')).toBe('missing');
    expect([poor.coins, poor.bag, poor.forged, empty.coins, empty.forged]).toEqual([5, { iron: 5 }, {}, 500, {}]);
  });
  it('repairs broken weapons for coins', () => {
    const data = { ...newGame(), coins: 100, weapons: { 'iron-bolo': 0, 'bamboo-spear': 69 } };
    const price = repairPrice(data);
    expect(price).toBeGreaterThan(0);
    expect(repairAll(data)).toBe(true);
    expect(data.coins).toBe(100 - price);
    expect(hitsLeft(data, 'iron-bolo')).toBe(WEAPONS['iron-bolo'].durability);
    expect(repairPrice(data)).toBe(0);
    expect(repairAll(data)).toBe(false);
  });
});

describe('night market', () => {
  it('sells each charm once, and one is worn at a time', () => {
    const data = rich();
    for (const id of Object.keys(CHARMS) as CharmId[]) { expect(buyCharm(data, id)).toBe(true); expect(data.charm).toBe(id); }
    expect(buyCharm(data, 'kabal')).toBe(false);
    wearCharm(data, 'kabal');
    expect(data.charm).toBe(null);
    expect(buyCharm(newGame(), 'kabal')).toBe(false);
  });
  it('sells bigger bags until the biggest', () => {
    const data = rich();
    const bag: Items = {};
    while (buyBag(data));
    expect(bagSlots(data)).toBe(BAGS.at(-1)!.slots);
    while (addToBag(bag, 'iron', bagSlots(data)));
    expect(slotsUsed(bag)).toBe(bagSlots(data));
  });
  it('is saved, and older saves still load', () => {
    let text: string | null = null;
    const store = { getItem: () => text, setItem: (_: string, v: string) => { text = v; } };
    const data = rich();
    forge(data, 'sword'); buyCharm(data, 'kabal'); buyBag(data);
    save(store, data);
    expect(load(store)).toEqual(data);
    const { forged, charms, charm, cloths, cloth, bagSize, ...old } = newGame();
    text = JSON.stringify(old);
    expect(load(store)).toMatchObject({ forged: {}, charms: [], charm: null, cloths: [], cloth: null, bagSize: 0 });
    text = JSON.stringify({ ...newGame(), bagSize: 9 });
    expect(load(store)).toBe(null);
  });
  it('has a seller for every shop', () => {
    expect(Object.values(VILLAGERS).map((v) => v.shop).filter(Boolean).sort()).toEqual(['charms', 'forge', 'loom', 'store', 'trade', 'weaver']);
  });
});
