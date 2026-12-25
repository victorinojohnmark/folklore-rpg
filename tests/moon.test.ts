import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GATES } from '../src/data/text';
import { MoonPuzzle, readMoonPuzzle } from '../src/systems/MoonPuzzle';

const ROOMS = ['temple-hall', 'temple-lens', 'temple-eyes', 'temple-trial', 'cave-shrine'];
const read = (area: string, solved: boolean, smoke = false) => {
  const map = JSON.parse(readFileSync(`public/assets/maps/${area}.tmj`, 'utf8')), W = map.width as number;
  const ids = new Set(map.tilesets[0].tiles.map((t: { id: number }) => t.id + 1)), solid = map.layers[1].data as number[];
  const things = map.layers[3].objects as { type: string; name: string; x: number; y: number; width: number; height: number }[];
  const shut = things.filter((t) => t.type === 'gate' && (smoke || !GATES[t.name].smoke));
  const blocked = new Set(things.filter((t) => ['chest', 'lever', 'post', 'tidestone'].includes(t.type)).map((t) => `${Math.floor(t.x / 16)},${Math.floor(t.y / 16)}`));
  const isFree = ({ x, y }: { x: number; y: number }) => x > 0 && y > 0 && x < W && y < map.height && !ids.has(solid[y * W + x])
    && !shut.some((g) => x * 16 + 8 > g.x && x * 16 + 8 < g.x + g.width && y * 16 + 8 > g.y && y * 16 + 8 < g.y + g.height);
  return { puzzle: readMoonPuzzle(things, solved, isFree), blocked };
};

describe('moonlight', () => {
  it('bends at mirrors and stops at walls', () => {
    const p = new MoonPuzzle([{ x: 2, y: 0, dx: 0, dy: 1 }], [{ x: 2, y: 4, lean: '/' }], [{ x: 6, y: 4 }], ({ x, y }) => x >= 0 && y < 9);
    expect(p.trace(p.beams[0])).toEqual({ path: [{ x: 2, y: 0 }, { x: 2, y: 4 }, { x: 0, y: 4 }], eye: -1 });
    p.turn(0);
    expect(p.trace(p.beams[0]).eye).toBe(0);
    expect(p.solved).toBe(true);
  });
  it.each(ROOMS)('%s starts unsolved, and its solution works', (area) => {
    expect(read(area, false).puzzle.solved).toBe(false);
    const { puzzle, blocked } = read(area, true);
    expect(puzzle.solved).toBe(true);
    for (const { path } of puzzle.beams.map((b) => puzzle.trace(b))) for (const p of path) expect(blocked.has(`${p.x},${p.y}`)).toBe(false);
  });
  it('cannot pass the smoke in the Room of Four Gifts', () => {
    expect(read('temple-trial', true, true).puzzle.solved).toBe(false);
  });
});
