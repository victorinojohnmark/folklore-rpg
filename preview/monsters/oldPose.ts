// The hero poses as they were when this page was approved. The game has new ones.
/** Picks the hero's picture in a fight. Column order of the hero-<weapon> sheets, drawn by tools/art-fighter.mjs. */
export const POSE = { ready: 0, run: 2, swing: 6, swingBack: 9, dodge: 12, hurt: 13, win: 14, faint: 15, crouch: 16, tuck: 17, handsUp: 18, weapon: 19 };
export const POSES_PER_ROW = 20;

/** The swing hits for `ms`. The last pose stays a little longer, so the eye can follow it. */
export const SWING = { ms: 150, bufferMs: 160, followMs: 90 };
const HURT_MS = 280;

export interface FightMoment {
  now: number;
  /** Runs all the time, also while someone is talking. */
  clock: number;
  swingAt: number;
  /** Swings so far. Every second swing goes the other way. */
  swings: number;
  hurtAt: number;
  dodging: boolean;
  moving: boolean;
  outcome?: 'win' | 'escape' | 'faint';
}

/** 0 pulls back, 1 strikes, 2 follows through, -1 is not swinging. */
export function swingStep(now: number, swingAt: number): number {
  const since = now - swingAt;
  if (since < 0 || since >= SWING.ms + SWING.followMs) return -1;
  return since < 35 ? 0 : since < 90 ? 1 : 2;
}

export function fightPose(m: FightMoment): number {
  if (m.outcome === 'win') return POSE.win;
  if (m.outcome === 'faint') return POSE.faint;
  if (m.dodging) return POSE.dodge;
  if (m.hurtAt > m.swingAt && m.now < m.hurtAt + HURT_MS) return POSE.hurt;
  const step = swingStep(m.now, m.swingAt);
  if (step >= 0) return (m.swings % 2 ? POSE.swing : POSE.swingBack) + step;
  if (m.moving) return POSE.run + (Math.floor(m.clock / 90) % 4);
  return POSE.ready + (Math.floor(m.clock / 420) % 2);
}
