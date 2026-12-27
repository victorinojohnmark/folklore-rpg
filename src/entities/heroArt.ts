import { artKey } from '../systems/art';
import type { WeaponId } from '../data/weapons';
import type { Facing } from '../systems/movement';

/** How many pictures each move of the hero has. The sheets are made by tools/new-art.mjs. */
export const CLIPS = { ready: 12, run: 12, swing: 11, back: 11, roll: 14, hurt: 6 };
export type Clip = keyof typeof CLIPS;
/** Two dots of the picture are one unit of the game. */
export const PEOPLE_SCALE = 0.5;
/** The size of one picture and the place of the feet in it, in dots. */
export const HERO_CELL = { size: 176, x: 88, y: 120 };
export const heroSheet = (weapon: WeaponId) => artKey(`hero-${weapon}`);

/** `part` is how much of the move is done, from 0 to 1. He looks left in a mirror. */
export function heroFrame(facing: Facing, clip: Clip, part: number) {
  const side = facing === 'left' || facing === 'right', n = Math.max(0, Math.min(CLIPS[clip] - 1, Math.floor(part * CLIPS[clip])));
  return { frame: `${side ? 'side' : facing}-${clip}-${n}`, flip: facing === 'left' };
}
