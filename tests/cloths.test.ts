import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLOTHS, DIZZY, type ClothId } from '../src/data/cloths';
import { ENEMIES } from '../src/data/enemies';
import { PROMISES } from '../src/data/promises';
import { EnemyBrain } from '../src/systems/EnemyBrain';
import { newGame } from '../src/systems/GameState';
import { wearCloth, weaveCloth } from '../src/systems/gear';
import { load, save } from '../src/systems/SaveManager';
import type { TiledMap } from '../src/systems/worldgen';

const IDS = Object.keys(CLOTHS) as ClothId[];
const things = (area: string) => (JSON.parse(readFileSync(`public/assets/maps/${area}.tmj`, 'utf8')) as TiledMap).layers.find((l) => l.name === 'things')!.objects!;

describe('cloths', () => {
  it('are woven once, and one is worn at a time', () => {
    const data = { ...newGame(), coins: 999, storage: { abaca: 99, herbs: 99 } };
    for (const id of IDS) { expect(weaveCloth(data, id)).toBe(true); expect(data.cloth).toBe(id); }
    expect(weaveCloth(data, 'binakol')).toBe(false);
    expect(data.coins).toBe(999 - IDS.reduce((sum, id) => sum + CLOTHS[id].coins, 0));
    wearCloth(data, 'binakol');
    expect(data.cloth).toBe('binakol');
    wearCloth(data, 'binakol');
    expect(data.cloth).toBe(null);
    let text: string | null = null;
    const store = { getItem: () => text, setItem: (_: string, v: string) => { text = v; } };
    save(store, data);
    expect(load(store)).toEqual(data);
  });
  it('take nothing when something is missing', () => {
    const poor = { ...newGame(), coins: 1, bag: { abaca: 5 } }, empty = { ...newGame(), coins: 999 };
    expect([weaveCloth(poor, 'binakol'), weaveCloth(empty, 'binakol')]).toEqual([false, false]);
    expect([poor.coins, poor.bag, empty.coins, empty.cloths]).toEqual([1, { abaca: 5 }, 999, []]);
  });
  it('make monsters wait longer, but not forever', () => {
    const waits = (patience: number) => {
      const brain = new EnemyBrain(ENEMIES.aswang, () => 0, patience);
      let ms = 0;
      while (brain.mode === 'approach' && ms < 60_000) { brain.update(10, { x: 0, y: 0 }, { x: 80, y: 0 }, false); ms += 10; }
      return ms;
    };
    expect(waits(DIZZY) / waits(1)).toBeCloseTo(DIZZY, 1);
  });
});

describe('the cloud village', () => {
  it('has enough abaca in one trip for any cloth', () => {
    const abaca = things('ulap').filter((o) => o.type === 'gather' && o.name === 'abaca').length;
    for (const id of IDS) expect(abaca).toBeGreaterThan(CLOTHS[id].needs.abaca!);
  });
  it('shows a guest for every promise that waits at a place', () => {
    const guests = things('ulap').filter((o) => o.type === 'guest').map((o) => o.properties.find((p) => p.name === 'who')!.value).sort();
    const places = PROMISES.flatMap((q) => q.steps).map((s) => s.who).filter((who) => things('ulap').some((o) => o.type === 'look' && o.name === who));
    expect(guests).toEqual([...new Set(places)].sort());
  });
});
