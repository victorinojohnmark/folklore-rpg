import { WORLD } from './worldgen';

/** The map remembers squares of 4 x 4 tiles. */
export const SQUARE = 4;
const COLUMNS = WORLD.w / SQUARE, ROWS = WORLD.h / SQUARE;
/** How far the player sees, in tiles. About what fits on the screen. */
const SIGHT = { x: 14, y: 9 };
const EMPTY = '0'.repeat((COLUMNS * ROWS) / 4);

/** The wild land of the current trip. A new one is made each time the player leaves the village. */
export interface WorldData {
  seed: number;
  /** Seen squares, four in each letter (hexadecimal). */
  seen: string;
  /** Places already announced, by name. */
  found: string[];
}
export const newWorld = (random: () => number = Math.random): WorldData => ({ seed: Math.floor(random() * 0x7fffffff), seen: EMPTY, found: [] });

export const isWorld = (d: Partial<WorldData> | null | undefined): d is WorldData =>
  !!d && Number.isInteger(d.seed) && typeof d.seen === 'string' && d.seen.length === EMPTY.length && /^[0-9a-f]*$/.test(d.seen) && Array.isArray(d.found);

export function hasSeen(world: WorldData, tileX: number, tileY: number): boolean {
  const [x, y] = [Math.floor(tileX / SQUARE), Math.floor(tileY / SQUARE)];
  if (x < 0 || y < 0 || x >= COLUMNS || y >= ROWS) return false;
  const i = y * COLUMNS + x;
  return (parseInt(world.seen[i >> 2], 16) & (1 << (i & 3))) > 0;
}

/** Marks everything around the player as seen. Returns true if something new was seen. */
export function look(world: WorldData, tileX: number, tileY: number): boolean {
  const letters = [...world.seen];
  let changed = false;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLUMNS; x++) {
    const [dx, dy] = [((x + 0.5) * SQUARE - tileX) / SIGHT.x, ((y + 0.5) * SQUARE - tileY) / SIGHT.y];
    if (dx * dx + dy * dy > 1) continue;
    const i = y * COLUMNS + x, old = parseInt(letters[i >> 2], 16), next = old | (1 << (i & 3));
    if (next !== old) { letters[i >> 2] = next.toString(16); changed = true; }
  }
  if (changed) world.seen = letters.join('');
  return changed;
}

const NAMES = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
/** "far to the northeast", for hints. */
export function directionTo(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const name = NAMES[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
  return `${Math.hypot(dx, dy) > 70 * 16 ? 'far to the' : 'to the'} ${name}`;
}
