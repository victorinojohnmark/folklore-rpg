import { expect, it } from 'vitest';
import { BATTLES } from '../src/data/battles';
import { ENEMIES } from '../src/data/enemies';
import { NOTEBOOK } from '../src/data/notebook';
import { GameState, newGame } from '../src/systems/GameState';
import { turnBack } from '../src/systems/memory';
import { noteWin, pagesKnown } from '../src/systems/notebook';

it('gets a page for each new creature, and keeps it when the moon turns back', () => {
  const state = new GameState();
  expect(pagesKnown(state)).toEqual([]);
  expect(noteWin(state, 'forest-pair')).toEqual(['Aswang']);
  expect(noteWin(state, 'forest-aswang')).toEqual([]);
  turnBack(state);
  expect(pagesKnown(state).map((p) => p.name)).toEqual(['Aswang']);
});
it('knows the bosses that older saves already won', () => {
  expect(pagesKnown(new GameState({ ...newGame(), flags: ['won-kapre', 'lady-met'] })).map((p) => p.name)).toEqual(['Kapre', 'White Lady']);
});
it('has a page for every enemy from folklore, with texts that fit', () => {
  const sprites = new Set(Object.values(BATTLES).flatMap((b) => b.enemies).map((id) => ENEMIES[id].sprite));
  sprites.delete('alimango'); // just a big crab
  expect(NOTEBOOK.flatMap((p) => p.beat ?? []).sort()).toEqual([...sprites].sort());
  for (const { tip, tale } of NOTEBOOK) {
    expect(tip.length, tip).toBeLessThan(66);
    for (const page of tale) expect(page.length, page).toBeLessThan(150);
  }
});
