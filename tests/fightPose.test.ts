import { describe, expect, it } from 'vitest';
import { fightPose, POSE, SWING, swingStep, type FightMoment } from '../src/systems/fightPose';

const calm: FightMoment = { now: 5000, clock: 0, swingAt: -Infinity, swings: 0, hurtAt: -Infinity, dodging: false, moving: false };

describe('fightPose', () => {
  it('stands ready, then runs', () => {
    expect(fightPose(calm)).toBe(POSE.ready);
    expect(fightPose({ ...calm, moving: true })).toBe(POSE.run);
  });
  it('goes through three swing steps, and stops', () => {
    expect([0, 50, 120, SWING.ms + SWING.followMs].map((ms) => swingStep(5000 + ms, 5000))).toEqual([0, 1, 2, -1]);
  });
  it('swings the other way every second time', () => {
    expect(fightPose({ ...calm, swingAt: 5000, swings: 1 })).toBe(POSE.swing);
    expect(fightPose({ ...calm, swingAt: 5000, swings: 2 })).toBe(POSE.swingBack);
  });
  it('shows pain, but a new swing or dodge comes first', () => {
    expect(fightPose({ ...calm, hurtAt: 4900 })).toBe(POSE.hurt);
    expect(fightPose({ ...calm, hurtAt: 4900, swingAt: 4950, swings: 1 })).toBe(POSE.swing + 1);
    expect(fightPose({ ...calm, hurtAt: 4900, dodging: true })).toBe(POSE.dodge);
  });
  it('ends with the result', () => {
    expect(fightPose({ ...calm, dodging: true, outcome: 'win' })).toBe(POSE.win);
    expect(fightPose({ ...calm, outcome: 'faint' })).toBe(POSE.faint);
  });
});
