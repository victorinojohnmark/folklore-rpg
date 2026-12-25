import type { Facing } from './movement';
import type { Tile } from './StonePuzzle';

/** How far the rope hook flies, in tiles. */
const REACH = 8;
const STEP: Record<Facing, [number, number]> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

/**
 * Looks along a straight line for a post. Gives the tile next to the post where the player lands, or null.
 * The hook flies over water and sky, but not through walls (`stops`).
 */
export function hookLanding(from: Tile, facing: Facing, posts: Tile[], stops: (tile: Tile) => boolean, canStand: (tile: Tile) => boolean): Tile | null {
  const [dx, dy] = STEP[facing];
  for (let i = 1; i <= REACH; i++) {
    const tile = { x: from.x + dx * i, y: from.y + dy * i };
    if (posts.some((p) => p.x === tile.x && p.y === tile.y)) {
      const landing = { x: tile.x - dx, y: tile.y - dy };
      return i > 2 && canStand(landing) ? landing : null;
    }
    if (stops(tile)) return null;
  }
  return null;
}
