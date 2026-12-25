import { describe, expect, it } from 'vitest';
import { DialogueSession } from '../src/systems/DialogueSession';
import { GameState, newGame } from '../src/systems/GameState';
import { targetInFront } from '../src/systems/interaction';
import { CHAPTERS, ENDING, OPENING, TURNED_BACK } from '../src/data/story';
import { GOALS, VILLAGERS } from '../src/data/text';
import { BATTLES } from '../src/data/battles';
import { greeting, nowKnows, turnBack } from '../src/systems/memory';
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

describe('the moon turns back', () => {
  const rosa = VILLAGERS['aling-rosa'];
  it('makes people forget, but keeps all progress', () => {
    const state = new GameState({ ...newGame(), coins: 70, maxHp: 14, bag: { rice: 2 }, flags: ['quest-started', 'won-tikbalang'] });
    expect(greeting(state, 'aling-rosa', rosa)).toEqual([]); // the first time they meet
    nowKnows(state, 'aling-rosa', rosa);
    expect(greeting(state, 'aling-rosa', rosa)).toEqual([]);
    turnBack(state);
    expect(greeting(state, 'aling-rosa', rosa)).toBe(rosa.forgets![0]);
    nowKnows(state, 'aling-rosa', rosa);
    expect(greeting(state, 'aling-rosa', rosa)).toEqual([]);
    turnBack(state);
    expect(greeting(state, 'aling-rosa', rosa)).toBe(rosa.forgets![1]);
    expect(state.data).toMatchObject({ loops: 2, coins: 70, maxHp: 14, bag: { rice: 2 } });
    expect(state.has('won-tikbalang') && state.has('quest-started')).toBe(true);
  });
  it('ends for a villager when their Moon Stone is found', () => {
    const state = new GameState();
    nowKnows(state, 'aling-rosa', rosa);
    turnBack(state);
    nowKnows(state, 'aling-rosa', rosa); // she met the player as a stranger
    state.set('won-kapre');
    expect(greeting(state, 'aling-rosa', rosa)).toBe(rosa.recalls);
    nowKnows(state, 'aling-rosa', rosa);
    turnBack(state);
    expect(greeting(state, 'aling-rosa', rosa)).toEqual([]);
  });
  it('says nothing about forgetting to a player who never fell', () => {
    const state = new GameState();
    nowKnows(state, 'aling-rosa', rosa);
    state.set('won-kapre');
    expect(greeting(state, 'aling-rosa', rosa)).toEqual([]);
  });
  it('gives every memory back before the last fight', () => {
    for (const { forgets, remembers, recalls, name } of Object.values(VILLAGERS)) if (forgets) {
      expect(['won-kapre', 'won-siyokoy', 'won-buwaya'], name).toContain(remembers);
      expect(recalls?.length, name).toBeGreaterThan(0);
    }
  });
  it('has pages and chapters that fit', () => {
    const pages = [...Object.values(VILLAGERS).flatMap((v) => [...(v.forgets ?? []).flat(), ...(v.recalls ?? [])]), ...[...OPENING, ...ENDING].map((t) => t.page), ...Object.values(TURNED_BACK).flat(), ...Object.values(BATTLES).flatMap((b) => [...(b.intro ?? []), ...(b.midway ?? [])])];
    for (const page of pages) expect(page.length, page).toBeLessThan(150);
    for (const { title, about, when } of CHAPTERS) {
      expect(title.length * 16, title).toBeLessThan(440);
      expect(about.length, about).toBeLessThan(100);
      if (when) expect(GOALS.some((g) => g.when === when), when).toBe(true); // every chapter starts with a new goal
    }
  });
  it('loads saves from before the chapters', () => {
    const { loops: _, chapter: __, ...old } = newGame();
    expect(load(memory(JSON.stringify(old)))).toMatchObject({ loops: 0, chapter: 0 });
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
