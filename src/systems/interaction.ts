import type { Direction, Facing } from './movement';

const REACH = 12;
const RANGE = 18;
const STEP: Record<Facing, Direction> = {
  down: { x: 0, y: 1 }, up: { x: 0, y: -1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};

/** Finds the closest thing in front of the player, if any is near enough. */
export function targetInFront<T extends Direction>(feet: Direction, facing: Facing, things: T[]): T | null {
  const x = feet.x + STEP[facing].x * REACH;
  const y = feet.y + STEP[facing].y * REACH;
  let best: T | null = null;
  let bestDistance = RANGE;
  for (const thing of things) {
    const distance = Math.hypot(thing.x - x, thing.y - y);
    if (distance <= bestDistance) [best, bestDistance] = [thing, distance];
  }
  return best;
}
