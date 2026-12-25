import type { Tile } from './StonePuzzle';

export type Lean = '/' | '\\';
export interface Mirror extends Tile { lean: Lean }
export interface Beam extends Tile { dx: number; dy: number }

const FAR = 200;

/** Moonlight goes straight until a mirror bends it. All eyes in the room must see it. */
export class MoonPuzzle {
  constructor(readonly beams: Beam[], readonly mirrors: Mirror[], readonly eyes: Tile[], private readonly isFree: (tile: Tile) => boolean) {}

  /** The corners of a beam, from its window to its end, and the eye it reaches. */
  trace({ x, y, dx, dy }: Beam): { path: Tile[]; eye: number } {
    const path: Tile[] = [{ x, y }];
    for (let i = 0; i < FAR; i++) {
      const next = { x: x + dx, y: y + dy };
      const is = (t: Tile) => t.x === next.x && t.y === next.y;
      const eye = this.eyes.findIndex(is), mirror = this.mirrors.find(is);
      if (eye < 0 && !mirror && !this.isFree(next)) break;
      ({ x, y } = next);
      if (eye >= 0) return { path: [...path, next], eye };
      if (!mirror) continue;
      path.push(next);
      [dx, dy] = mirror.lean === '/' ? [-dy, -dx] : [dy, dx];
    }
    return { path: [...path, { x, y }], eye: -1 };
  }
  turn(index: number) {
    const mirror = this.mirrors[index];
    mirror.lean = mirror.lean === '/' ? '\\' : '/';
  }
  get lit() {
    return new Set(this.beams.map((beam) => this.trace(beam).eye).filter((eye) => eye >= 0));
  }
  get solved() {
    return this.lit.size === this.eyes.length;
  }
}

const LEANS: Record<string, Lean> = { a: '/', b: '\\' };
const WAYS: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
interface Thing { type: string; name: string; x?: number; y?: number }

/**
 * Reads a puzzle from map objects: `beam` (named after its direction), `eye` (named after the flag it sets),
 * and `mirror-ab`: how it leans at first and when solved. a is /, b is \.
 */
export function readMoonPuzzle(things: Thing[], solved: boolean, isFree: (tile: Tile) => boolean): MoonPuzzle {
  const of = (type: string) => things.filter((t) => t.type === type).map((t) => ({ name: t.name, x: Math.floor(t.x! / 16), y: Math.floor(t.y! / 16) }));
  return new MoonPuzzle(
    of('beam').map(({ name, x, y }) => ({ x, y, dx: WAYS[name][0], dy: WAYS[name][1] })),
    of('mirror').map(({ name, x, y }) => ({ x, y, lean: LEANS[name.at(solved ? -1 : -2)!] })),
    of('eye').map(({ x, y }) => ({ x, y })), isFree,
  );
}
