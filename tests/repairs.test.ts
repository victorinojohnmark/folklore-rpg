import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REPAIRS, RIDES, type RepairId } from '../src/data/repairs';
import { GameState, newGame } from '../src/systems/GameState';
import { turnBack } from '../src/systems/memory';
import { isFixed, repair, ridesFor } from '../src/systems/repairs';
import { makeWorld, type TiledMap } from '../src/systems/worldgen';

const IDS = Object.keys(REPAIRS) as RepairId[];
const file = (area: string) => JSON.parse(readFileSync(`public/assets/maps/${area}.tmj`, 'utf8')) as TiledMap;
const things = (map: TiledMap) => map.layers.find((l) => l.name === 'things')!.objects!;

describe('village repairs', () => {
  it('takes coins once, and nothing from a player who has too few', () => {
    const state = new GameState({ ...newGame(), coins: REPAIRS.lamps.price });
    expect(repair(state, 'kalesa')).toBe('no');
    expect(repair(state, 'lamps')).toBe('done');
    expect(repair(state, 'lamps')).toBe('no');
    expect(state.data.coins).toBe(0);
  });
  it('gives one heart for fixing everything, and stays when the moon turns back', () => {
    const state = new GameState({ ...newGame(), coins: 9999 });
    expect(IDS.map((id) => repair(state, id))).toEqual(['done', 'done', 'done', 'all']);
    expect(state.data.maxHp).toBe(newGame().maxHp + 2);
    turnBack(state);
    expect(IDS.every((id) => isFixed(state, id))).toBe(true);
  });
  it('shows every repair in the village', () => {
    const shown = things(file('village')).filter((o) => o.type === 'repair').map((o) => o.properties.find((p) => p.name === 'repair')!.value);
    expect([...new Set(shown)].sort()).toEqual([...IDS].sort());
  });
});

describe('the kalesa', () => {
  it('only goes to places the player already reached', () => {
    const state = new GameState();
    expect(ridesFor(state)).toEqual([]);
    state.set('found-cave');
    expect(ridesFor(state).map((r) => r.at)).toEqual(['from-cave']);
  });
  it('always has a place to stop', () => {
    for (const { to, at } of RIDES) for (const seed of to === 'forest' ? [1, 2, 3, 4, 5] : [1]) {
      const map = to === 'forest' ? makeWorld(seed, file('swamp')) : file(to);
      expect(things(map).some((o) => o.type === 'point' && o.name === at), `${to} ${at}`).toBe(true);
    }
    expect(things(file('village')).some((o) => o.type === 'point' && o.name === 'kalesa')).toBe(true);
  });
  it('has texts that fit', () => {
    for (const r of Object.values(REPAIRS)) for (const page of r.pages) expect(page.length, page).toBeLessThan(150);
    for (const { about } of [...Object.values(REPAIRS), ...RIDES]) expect(about.length, about).toBeLessThan(100);
  });
});
