import { describe, expect, it } from 'vitest';
import { PROMISES } from '../src/data/promises';
import { GOALS, PLACES, VILLAGERS } from '../src/data/text';
import { GameState, newGame } from '../src/systems/GameState';
import { turnBack } from '../src/systems/memory';
import { finish, promisesMade, turnFor } from '../src/systems/promises';

const open = (more = {}) => new GameState({ ...newGame(), flags: PROMISES.flatMap((p) => [p.when, p.also ?? p.when]), ...more });

describe('promises', () => {
  it('can all be kept, and stay kept when the moon turns back', () => {
    const state = open({ bag: { 'puto-bumbong': 1, abaca: 1, bamboo: 1, capiz: 1 } });
    for (const quest of PROMISES) for (const step of quest.steps) {
      state.data.time = step.hours?.[0] ?? 12;
      const turn = turnFor(state, step.who)!;
      expect(turn?.step, `${quest.id}: ${step.who}`).toBe(step);
      expect(finish(state, turn)).toBe(true);
      expect(finish(state, turn)).toBe(false);
      turnBack(state);
    }
    expect(promisesMade(state).map((p) => p.kept)).toEqual(PROMISES.map(() => true));
    expect(state.data).toMatchObject({ coins: 310, maxHp: newGame().maxHp + 4 });
    expect(state.data.bag['puto-bumbong'] ?? 0).toBe(0);
  });
  it('waits for the right hour and the right food', () => {
    const state = open({ time: 8 });
    expect(turnFor(state, 'aling-nena')).toBe(null);
    state.data.time = 9;
    finish(state, turnFor(state, 'aling-nena')!);
    expect(turnFor(state, 'aling-nena')).toBe(null); // too late today
    state.data.time = 6;
    expect(turnFor(state, 'aling-nena')?.number).toBe(1);
    state.set('promise-birthday-1');
    expect(turnFor(state, 'aling-rosa')).toBe(null);
  });
  it('is closed at the start of the game', () => {
    for (const who of Object.keys(VILLAGERS)) expect(turnFor(new GameState({ ...newGame(), time: 9 }), who)).toBe(null);
  });
  it('teaches the tide only to someone with a flute', () => {
    const state = new GameState({ ...newGame(), flags: ['siyokoy-done'] });
    expect(turnFor(state, 'sirena')).toBe(null);
    state.set('song-road');
    expect(turnFor(state, 'sirena')?.quest.id).toBe('tide');
  });
  it('has real people and texts that fit', () => {
    for (const { when, steps, name } of PROMISES) {
      expect(when === 'won-first-fight' || when === 'song-road' || GOALS.some((g) => g.when === when), when).toBe(true);
      expect(name.length).toBeLessThan(18);
      steps.forEach(({ who, pages, hint }, i) => {
        if (who !== 'find') expect({ ...VILLAGERS, ...PLACES }).toHaveProperty([who]);
        for (const page of pages) expect(page.length, page).toBeLessThan(150);
        if (i < steps.length - 1) expect(hint, name).toBeTruthy();
        expect((hint ?? '').length, hint).toBeLessThan(110);
      });
    }
  });
});
