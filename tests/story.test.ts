import { describe, expect, it } from 'vitest';
import { DialogueSession } from '../src/systems/DialogueSession';
import { GameState, newGame } from '../src/systems/GameState';
import { targetInFront } from '../src/systems/interaction';
import { load, save } from '../src/systems/SaveManager';

const memory = (value: string | null = null) => {
  let v = value;
  return { getItem: () => v, setItem: (_: string, next: string) => void (v = next) };
};

describe('saving', () => {
  it('gives back what was saved', () => {
    const store = memory();
    const state = new GameState();
    state.set('moon-key');
    state.hurt(3);
    save(store, state.data);
    expect(load(store)).toEqual(state.data);
  });
  it('ignores missing or damaged saves', () => {
    expect(load(memory())).toBeNull();
    expect(load(memory('{oops'))).toBeNull();
    expect(load(memory(JSON.stringify({ ...newGame(), area: 'moon' })))).toBeNull();
    expect(load(memory(JSON.stringify({ ...newGame(), hp: 0 })))).toBeNull();
  });
  it('reports when the browser blocks saving', () => {
    const full = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    expect(save(full, newGame())).toBe(false);
  });
});

describe('DialogueSession', () => {
  it('shows the page first, then turns it', () => {
    const d = new DialogueSession(['Hello there', 'Bye']);
    d.update(100);
    expect(d.text).toBe('Hell');
    d.advance();
    expect(d.text).toBe('Hello there');
    d.advance();
    expect(d.text).toBe('');
    d.advance();
    d.advance();
    expect(d.finished).toBe(true);
  });
});

describe('GameState', () => {
  it('picks the latest story text', () => {
    const state = new GameState();
    const talks = [{ id: 1 }, { id: 2, when: 'a' }, { id: 3, when: 'b' }] as { id: number; when?: string }[];
    expect(state.pick(talks).id).toBe(1);
    state.set('b');
    expect(state.pick(talks).id).toBe(3);
  });
  it('keeps health between zero and the maximum', () => {
    const state = new GameState();
    state.hurt(99);
    expect(state.data.hp).toBe(0);
    state.heal();
    expect(state.data.hp).toBe(10);
  });
});

describe('targetInFront', () => {
  const well = { x: 100, y: 80 };
  it('finds things the player faces', () => {
    expect(targetInFront({ x: 100, y: 95 }, 'up', [well])).toBe(well);
  });
  it('ignores things behind or far away', () => {
    expect(targetInFront({ x: 100, y: 95 }, 'down', [well])).toBeNull();
    expect(targetInFront({ x: 200, y: 95 }, 'up', [well])).toBeNull();
  });
});
