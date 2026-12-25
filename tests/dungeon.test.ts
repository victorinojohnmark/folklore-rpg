import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AREAS, type AreaId } from '../src/data/areas';
import { DUNGEONS, keysHeld } from '../src/data/dungeon';
import { CHESTS, FAN, GATES, LEVERS, LOST_ORDER, MIRROR } from '../src/data/text';
import { LostPath } from '../src/systems/LostPath';
import { EmberPuzzle } from '../src/systems/EmberPuzzle';
import { StonePuzzle } from '../src/systems/StonePuzzle';

interface Thing { type: string; name: string; x: number; y: number; properties: { name: string; value: string }[] }
const mapOf = (area: string) => JSON.parse(readFileSync(`public/assets/maps/${area}.tmj`, 'utf8'));
const things = (area: string): Thing[] => mapOf(area).layers.find((l: { name: string }) => l.name === 'things').objects;
const names = (area: string, type: string) => things(area).filter((t) => t.type === type).map((t) => t.name).sort();
const OUTSIDE = ['forest', 'mountain', 'coast', 'ruins'];
const START: Record<string, AreaId> = { cave: 'cave-entrance', tree: 'tree-roots', coral: 'coral-mouth', roots: 'roots-door', temple: 'temple-gate' };
const BOSS: Record<string, string> = { cave: 'won-tikbalang', tree: 'won-kapre', coral: 'won-siyokoy', roots: 'won-buwaya', temple: 'won-bakunawa' };
/** What a puzzle room gives, and what it needs. */
const PUZZLES: Partial<Record<AreaId, { gives: string; needs?: string }>> = {
  'cave-puzzle': { gives: 'torches-lit' }, 'cave-stones': { gives: 'stones-set' },
  'cave-shrine': { gives: 'shrine-light', needs: MIRROR }, 'cave-boss': { gives: 'won-tikbalang' }, 'tree-crown': { gives: 'won-kapre' },
  'tree-wind': { gives: 'wind-set' }, 'tree-lamps': { gives: 'lamps-lit', needs: FAN },
};
/** Chests behind a gate inside their own room. */
const BEHIND: Record<string, string> = { 'stones-chest': 'stones-set', 'wind-chest': 'wind-set', 'ash-chest': 'ash-smoke-gone', 'shrine-chest': 'shrine-light' };

/** Checked tile by tile in tide.test.ts, because the water opens and closes ways inside the rooms. */
const TIDAL = ['coral', 'roots', 'temple'];

describe.each(Object.keys(DUNGEONS))('dungeon: %s', (id) => {
  const cave = DUNGEONS[id], rooms = Object.keys(cave.rooms) as AreaId[];
  it('has every area on its map on its map, each in its own place', () => {
    expect(new Set(rooms)).toEqual(new Set(Object.keys(AREAS).filter((a) => a.startsWith(`${id}-`))));
    expect(new Set(rooms.map((r) => `${cave.rooms[r]!.x},${cave.rooms[r]!.y}`)).size).toBe(rooms.length);
  });
  it('has room names that fit on the map', () => {
    for (const room of rooms) expect(cave.rooms[room]!.label.length).toBeLessThanOrEqual(8);
  });
  it('has a map that matches the real rooms', () => {
    const doors = new Set(rooms.flatMap((from) => things(from).filter((t) => t.type === 'exit')
      .map((t) => t.properties.find((p) => p.name === 'to')!.value).filter((to) => !OUTSIDE.includes(to)).map((to) => [from, to].sort().join(' '))));
    expect(new Set(cave.links.map((l) => [...l.rooms].sort().join(' ')))).toEqual(new Set([...doors]));
    for (const { rooms: [a, b], gate, stairs } of cave.links) {
      if (gate) expect(names(a, 'gate').includes(gate) || names(b, 'gate').includes(gate), gate).toBe(true);
      const [p, q] = [cave.rooms[a]!, cave.rooms[b]!];
      if (!stairs) expect(Math.abs(p.x - q.x) + Math.abs(p.y - q.y), `${a} ${b}`).toBe(1);
    }
    for (const room of rooms) expect(names(room, 'chest')).toEqual([...(cave.rooms[room]!.chests ?? [])].sort());
  });

  /** Everything the player can do now, as flags they could get next. */
  const options = (flags: Set<string>) => {
    const has = (f: string) => flags.has(f);
    const seen = new Set<AreaId>([START[id]]);
    const closed = (gate?: string) => !!gate && !has(GATES[gate].needs);
    for (let grew = true; grew;) {
      grew = false;
      for (const { rooms: [a, b], gate } of cave.links) if (seen.has(a) !== seen.has(b) && !closed(gate)) { seen.add(a); seen.add(b); grew = true; }
    }
    const next = new Set<string>();
    for (const room of seen) {
      const puzzle = PUZZLES[room];
      if (puzzle && (!puzzle.needs || has(puzzle.needs))) next.add(puzzle.gives);
      for (const lever of names(room, 'lever')) next.add(LEVERS[lever].sets);
      for (const chest of names(room, 'chest')) if (!BEHIND[chest] || has(BEHIND[chest])) next.add(CHESTS[chest].gives);
      for (const gate of names(room, 'gate')) {
        const { key, smallKey, crack, needs } = GATES[gate];
        if (crack || (key && has(key)) || (smallKey && !has(needs) && keysHeld(cave, has) > 0)) next.add(needs);
      }
    }
    return [...next].filter((f) => !has(f));
  };
  it.skipIf(TIDAL.includes(id))('can always be finished, in whatever order the player does things', () => {
    const tried = new Set<string>();
    const play = (flags: Set<string>) => {
      const list = [...flags].sort().join();
      if (tried.has(list)) return;
      tried.add(list);
      expect(keysHeld(cave, (f) => flags.has(f)), list).toBeGreaterThanOrEqual(0);
      const next = options(flags);
      if (!next.length) return expect(list).toContain(BOSS[id]);
      for (const flag of next) play(new Set([...flags, flag]));
    };
    play(new Set());
    if (id === 'cave') play(new Set(['torches-lit', 'opened-moon-chest', 'moon-key', 'moon-gate-open'])); // a save from the small cave
    expect(tried.size).toBeGreaterThan(20);
  });
});

describe('pushing stones', () => {
  const start = (area: string) => {
    const map = mapOf(area), solid = map.layers[1].data as number[];
    const tiles = (type: string) => things(area).filter((t) => t.type === type).map((t) => ({ x: Math.floor(t.x / 16), y: Math.floor(t.y / 16) }));
    return new StonePuzzle(tiles('stone'), tiles('plate'), ({ x, y }) => !solid[y * map.width + x]);
  };
  it.each([
    ['cave-stones', [[0, -1, 0, 3], [0, 0, -1, 3], [1, -1, 0, 3], [1, 0, 1, 6], [2, -1, 0, 2], [2, 0, -1, 3]]],
    ['tree-wind', [[0, 1, 0, 2], [0, 0, -1, 2], [1, 1, 0, 3], [1, 0, -1, 1], [2, 1, 0, 1], [2, 0, -1, 4], [2, -1, 0, 1]]],
    ['lungga-bamboo', [[0, 1, 0, 5], [0, 0, -1, 3], [1, 0, 1, 3], [1, 1, 0, 3]]],
  ])('can be solved: %s', (area, moves) => {
    const p = start(area), free = (x: number, y: number) => p.at({ x, y }) < 0 && !mapOf(area).layers[1].data[y * mapOf(area).width + x];
    for (const [stone, dx, dy, times] of moves) for (let i = 0; i < times; i++) {
      expect(p.solved).toBe(false);
      const { x, y } = p.stones[stone];
      expect(free(x - dx, y - dy), `room to stand behind stone ${stone}`).toBe(true);
      expect(p.push(stone, dx, dy)).toBe(true);
    }
    expect(p.solved).toBe(true);
  });
  it('stops at walls and other stones', () => {
    const p = new StonePuzzle([{ x: 1, y: 0 }, { x: 2, y: 0 }], [], ({ x }) => x >= 0);
    expect(p.push(0, 1, 0)).toBe(false);
    expect(p.push(0, -1, 0)).toBe(true);
    expect(p.push(0, -1, 0)).toBe(false);
    expect(p.at({ x: 0, y: 0 })).toBe(0);
  });
});

it('the endless hall ends only in the right order', () => {
  const p = new LostPath(LOST_ORDER);
  expect(p.take('north')).toBe('wrong');
  expect(p.take('west')).toBe('right');
  expect(p.take('west')).toBe('wrong');
  expect(p.steps).toBe(0);
  expect(LOST_ORDER.map((side) => p.take(side)).at(-1)).toBe('out');
  expect(p.mistakes).toBe(2);
});

describe('lamps and the fan', () => {
  const start = () => {
    const map = mapOf('tree-lamps'), solid = map.layers[1].data as number[];
    const lamps = things('tree-lamps').filter((t) => t.type === 'lamp').sort((a, b) => a.name.localeCompare(b.name)).map((t) => ({ x: Math.floor(t.x / 16), y: Math.floor(t.y / 16) }));
    const free = ({ x, y }: { x: number; y: number }) => !solid[y * map.width + x];
    return { free, lamps, puzzle: new EmberPuzzle(lamps, free) };
  };
  it('can be solved, with room to stand next to each lamp', () => {
    const { puzzle, lamps, free } = start();
    const moves = [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, 1, 0], [4, 0, -1]];
    moves.forEach(([lamp, dx, dy]) => {
      expect(puzzle.solved).toBe(false);
      expect(free({ x: lamps[lamp].x - dx, y: lamps[lamp].y - dy })).toBe(true);
      expect(puzzle.blow(lamp, dx, dy).lamp).toBe(lamp + 1);
    });
    expect(puzzle.solved).toBe(true);
  });
  it('needs a burning lamp and an open way', () => {
    const { puzzle } = start();
    expect(puzzle.blow(3, 1, 0).lamp).toBeNull();
    expect(puzzle.blow(0, 1, 0).lamp).toBeNull();
    expect(puzzle.lit.size).toBe(1);
  });
});
