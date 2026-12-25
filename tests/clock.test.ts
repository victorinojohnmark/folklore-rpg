import { describe, expect, it } from 'vitest';
import { AREAS } from '../src/data/areas';
import { BATTLES } from '../src/data/battles';
import { ENEMIES } from '../src/data/enemies';
import { addTime, darknessAt, HOUR_MS, isNight, MORNING, timeLeft } from '../src/systems/clock';
import { EnemyBrain } from '../src/systems/EnemyBrain';

describe('clock', () => {
  it('goes around after midnight', () => {
    expect(addTime(23.5, HOUR_MS)).toBeCloseTo(0.5);
  });
  it('is dark at night and bright in the day', () => {
    expect([darknessAt(12), darknessAt(23), darknessAt(2), darknessAt(MORNING)]).toEqual([0, 1, 1, 0]);
    for (let h = 0; h < 24; h += 0.1) expect(Math.abs(darknessAt(h) - darknessAt((h + 0.1) % 24))).toBeLessThan(0.1);
    expect([isNight(18), isNight(20), isNight(3), isNight(MORNING)]).toEqual([false, true, true, false]);
  });
  it('shows the hour', () => {
    const show = (hour: number) => `${timeLeft(hour).night ? 'moon' : 'sun'} ${timeLeft(hour).eighths}`;
    expect([5, 12, 18.9, 19, 0, 4.9].map(show)).toEqual(['sun 8', 'sun 4', 'sun 1', 'moon 8', 'moon 4', 'moon 1']);
  });
});

it('keeps the village safe by day only', () => {
  expect(AREAS.village.encounters).toBeUndefined();
  for (const id of AREAS.village.nightEncounters!.battles) expect(BATTLES[id].canEscape).toBe(true);
});

it('a startled enemy stops attacking, then recovers', () => {
  const brain = new EnemyBrain(ENEMIES.manananggal, () => 0);
  const step = (ms: number) => brain.update(ms, { x: 0, y: 0 }, { x: 80, y: 0 }, false);
  step(1300);
  expect(brain.mode).toBe('windup');
  brain.startle(2000);
  step(1900);
  expect(brain.mode).toBe('tired');
  step(200);
  expect(brain.mode).toBe('approach');
});
