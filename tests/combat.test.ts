import { describe, expect, it } from 'vitest';
import { AREAS } from '../src/data/areas';
import { BATTLES, LIGHTS } from '../src/data/battles';
import { ENEMIES } from '../src/data/enemies';
import { MUSIC } from '../src/data/music';
import { parseNotes } from '../src/systems/audio';
import { EncounterTracker } from '../src/systems/EncounterTracker';
import { EnemyBrain } from '../src/systems/EnemyBrain';
import { TorchPuzzle } from '../src/systems/TorchPuzzle';

describe('EncounterTracker', () => {
  const config = { graceSteps: 80, chance: 0.01, battles: ['a', 'b'] };
  it('is always safe for the first 80 steps', () => {
    const t = new EncounterTracker(() => 0);
    expect(t.walk(80 * 16, config)).toBeNull();
    expect(t.walk(16, config)).toBe('a');
    expect(t.walk(80 * 16, config)).toBeNull(); // safe again after a fight
  });
  it('never starts a fight while standing still', () => {
    const t = new EncounterTracker(() => 0);
    t.walk(80 * 16, config);
    for (let i = 0; i < 1000; i++) expect(t.walk(0, config)).toBeNull();
  });
  it('gives a fight about every 180 steps', () => {
    const t = new EncounterTracker();
    let fights = 0;
    for (let i = 0; i < 360_000; i++) if (t.walk(16, config)) fights++;
    expect(360_000 / fights).toBeGreaterThan(165);
    expect(360_000 / fights).toBeLessThan(195);
  });
});

describe('EnemyBrain', () => {
  const run = (id: string, target = { x: 100, y: 0 }, wall = false) => {
    const brain = new EnemyBrain(ENEMIES[id], () => 0);
    const modes: string[] = [];
    for (let t = 0; t < 12_000; t += 16) {
      brain.update(16, { x: 0, y: 0 }, target, wall && brain.mode === 'dash');
      if (modes.at(-1) !== brain.mode) modes.push(brain.mode);
    }
    return modes;
  };
  it('always warns before a dash and rests after it', () => {
    for (const id of Object.keys(ENEMIES)) {
      const modes = run(id);
      expect(modes).toContain('tired');
      modes.forEach((mode, i) => { if (mode === 'dash') expect(modes[i - 1]).toBe('windup'); });
    }
  });
  it('makes the Tiyanak dash twice', () => {
    expect(run('tiyanak').slice(0, 6)).toEqual(['approach', 'windup', 'dash', 'windup', 'dash', 'tired']);
  });
  it('keeps the Tiyanak disguised until it attacks', () => {
    const brain = new EnemyBrain(ENEMIES.tiyanak, () => 0);
    brain.update(1000, { x: 0, y: 0 }, { x: 200, y: 0 }, false);
    expect(brain.disguised).toBe(true);
    brain.update(16, { x: 0, y: 0 }, { x: 40, y: 0 }, false);
    expect(brain.disguised).toBe(false);
  });
  it('ends a dash at a wall', () => {
    expect(run('tikbalang', undefined, true).slice(0, 4)).toEqual(['approach', 'windup', 'dash', 'tired']);
  });
});

describe('TorchPuzzle', () => {
  it('is solved in the right order, and a mistake only resets it', () => {
    const p = new TorchPuzzle(['a', 'b', 'c']);
    expect([p.light('a'), p.light('a'), p.light('c')]).toEqual(['lit', 'already', 'wrong']);
    expect(p.lit).toEqual([]);
    expect([p.light('a'), p.light('b'), p.light('c')]).toEqual(['lit', 'lit', 'solved']);
  });
});

describe('swamp quest', () => {
  it('has three fixed lights that wait for the White Lady', () => {
    for (const id of LIGHTS) expect(BATTLES[id]).toMatchObject({ needs: 'lady-met', canEscape: false });
  });
});

describe('data', () => {
  it('only uses enemies, battles and music that exist', () => {
    for (const b of Object.values(BATTLES)) for (const e of b.enemies) expect(ENEMIES).toHaveProperty([e]);
    for (const a of Object.values(AREAS)) {
      expect(MUSIC).toHaveProperty([a.music]);
      for (const b of a.encounters?.battles ?? []) expect(BATTLES[b].canEscape).toBe(true);
    }
  });
  it('has valid notes', () => {
    for (const track of Object.values(MUSIC)) for (const v of track.voices) expect(parseNotes(v.notes).length).toBeGreaterThan(0);
  });
});
