import type { Facing } from '../src/systems/movement';
import { hookLanding } from '../src/systems/HookLine';

const SIDES: Facing[] = ['up', 'down', 'left', 'right'];
type Object = { type: string; x: number; y: number };

/** The tiles of the posts for the rope hook. */
export const postsOf = (things: Object[]) => things.filter((t) => t.type === 'post').map((t) => ({ x: Math.floor(t.x / 16), y: Math.floor(t.y / 16) }));

/** Every tile where the hook can bring the player from here, with the same rules as the game. */
export const hookWays = (x: number, y: number, posts: { x: number; y: number }[], stops: (x: number, y: number) => boolean, canStand: (x: number, y: number) => boolean) =>
  posts.some((p) => p.x === x || p.y === y)
    ? SIDES.flatMap((side) => hookLanding({ x, y }, side, posts, (t) => stops(t.x, t.y), (t) => canStand(t.x, t.y)) ?? [])
    : [];
