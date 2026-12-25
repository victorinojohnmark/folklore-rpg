export interface Tile { x: number; y: number }
const same = (a: Tile, b: Tile) => a.x === b.x && a.y === b.y;

/** Heavy stones that the player pushes onto floor plates, one tile at a time. Any stone fits any plate. */
export class StonePuzzle {
  constructor(readonly stones: Tile[], readonly plates: Tile[], private readonly isFree: (tile: Tile) => boolean) {}

  /** Moves a stone, if nothing is in its way. */
  push(index: number, dx: number, dy: number): boolean {
    const next = { x: this.stones[index].x + dx, y: this.stones[index].y + dy };
    if (!this.isFree(next) || this.stones.some((s) => same(s, next))) return false;
    this.stones[index] = next;
    return true;
  }
  at(tile: Tile) {
    return this.stones.findIndex((s) => same(s, tile));
  }
  covered(plate: Tile) {
    return this.at(plate) >= 0;
  }
  get solved() {
    return this.plates.length > 0 && this.plates.every((p) => this.covered(p));
  }
}
