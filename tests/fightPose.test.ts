import { describe, expect, it } from 'vitest';
import { fightPose, SWING, swingPart, trailStep, type FightMoment } from '../src/systems/fightPose';

const calm: FightMoment = { now: 5000, clock: 0, swingAt: -Infinity, swings: 0, hurtAt: -Infinity, roll: null, moving: false };
const clip = (m: Partial<FightMoment>) => fightPose({ ...calm, ...m }).clip;

describe('fightPose', () => {
  it('stands ready, then runs', () => {
    expect(clip({})).toBe('ready');
    expect(clip({ moving: true })).toBe('run');
  });
  it('goes through the whole swing, and stops', () => {
    expect([0, 120, 239].map((ms) => swingPart(5000 + ms, 5000)!.toFixed(1))).toEqual(['0.0', '0.5', '1.0']);
    expect(swingPart(5000 + SWING.ms + SWING.followMs, 5000)).toBeNull();
  });
  it('shows the trail only in the middle of a swing', () => {
    expect([null, 0.1, 0.4, 0.5, 0.7, 0.9].map(trailStep)).toEqual([null, null, 1, 2, 3, null]);
  });
  it('swings the other way every second time', () => {
    expect(clip({ swingAt: 5000, swings: 1 })).toBe('swing');
    expect(clip({ swingAt: 5000, swings: 2 })).toBe('back');
  });
  it('shows pain, but a new swing or roll comes first', () => {
    expect(clip({ hurtAt: 4900 })).toBe('hurt');
    expect(clip({ hurtAt: 4900, swingAt: 4950, swings: 1 })).toBe('swing');
    expect(fightPose({ ...calm, hurtAt: 4900, roll: 0.5 })).toEqual({ clip: 'roll', part: 0.5 });
  });
  it('ends with the result', () => {
    expect(clip({ roll: 0.5, outcome: 'win' })).toBe('ready');
    expect(clip({ moving: true, outcome: 'faint' })).toBe('hurt');
  });
});
