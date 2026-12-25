import type { Tile } from './StonePuzzle';

/** How far the wind of the fan carries a flame, in tiles. */
const REACH = 11;

/** Lamps that are lit by fanning a flame from one to the next, in a straight line. */
export class EmberPuzzle {
  readonly lit: Set<number>;

  /** The first lamp always burns. */
  constructor(readonly lamps: Tile[], private readonly isFree: (tile: Tile) => boolean) {
    this.lit = new Set([0]);
  }

  /** Fans the flame of a lamp. Gives the lamp it reaches, or null with the place where the wind stops. */
  blow(from: number, dx: number, dy: number): { lamp: number | null; end: Tile } {
    let end = this.lamps[from];
    if (!this.lit.has(from)) return { lamp: null, end };
    for (let i = 1; i <= REACH; i++) {
      const next = { x: this.lamps[from].x + dx * i, y: this.lamps[from].y + dy * i };
      const lamp = this.lamps.findIndex((l) => l.x === next.x && l.y === next.y);
      if (lamp >= 0) {
        this.lit.add(lamp);
        return { lamp, end: next };
      }
      if (!this.isFree(next)) break;
      end = next;
    }
    return { lamp: null, end };
  }
  get solved() {
    return this.lit.size === this.lamps.length;
  }
}
