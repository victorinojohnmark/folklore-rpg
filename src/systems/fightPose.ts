import type { Clip } from '../entities/heroArt';

/** The swing hits for `ms`. The last pose stays a little longer, so the eye can follow it. */
export const SWING = { ms: 150, bufferMs: 160, followMs: 90 };
const HURT_MS = 280, RUN_MS = 600, BREATH_MS = 1250;

export interface FightMoment {
  now: number;
  /** Runs all the time, also while someone is talking. */
  clock: number;
  swingAt: number;
  /** Swings so far. Every second swing goes the other way. */
  swings: number;
  hurtAt: number;
  /** How much of the roll is done, from 0 to 1, or null. */
  roll: number | null;
  moving: boolean;
  outcome?: 'win' | 'escape' | 'faint';
}
/** Which move of the hero to show, and how much of it is done. */
export interface FightPose {
  clip: Clip;
  part: number;
}

/** How much of the swing is done, from 0 to 1, or null when he is not swinging. */
export function swingPart(now: number, swingAt: number): number | null {
  const since = now - swingAt;
  return since < 0 || since >= SWING.ms + SWING.followMs ? null : since / (SWING.ms + SWING.followMs);
}

export function fightPose(m: FightMoment): FightPose {
  if (m.outcome === 'faint') return { clip: 'hurt', part: 0 };
  if (m.outcome !== 'win') {
    if (m.roll !== null) return { clip: 'roll', part: m.roll };
    if (m.hurtAt > m.swingAt && m.now < m.hurtAt + HURT_MS) return { clip: 'hurt', part: (m.now - m.hurtAt) / HURT_MS };
    const part = swingPart(m.now, m.swingAt);
    if (part !== null) return { clip: m.swings % 2 ? 'swing' : 'back', part };
    if (m.moving) return { clip: 'run', part: (m.clock / RUN_MS) % 1 };
  }
  return { clip: 'ready', part: (m.clock / BREATH_MS) % 1 };
}

/** The bright trail of a swing: which of its pictures to show, or null. */
export function trailStep(part: number | null): number | null {
  if (part === null || part < 0.3 || part >= 0.84) return null;
  return part < 0.46 ? 1 : part < 0.62 ? 2 : 3;
}
