import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AREAS, type AreaId } from '../src/data/areas';
import { DUNGEONS, keysHeld } from '../src/data/dungeon';
import { CHESTS, GATES, LEVERS, LOST_ORDER } from '../src/data/text';
import { LostPath } from '../src/systems/LostPath';
import { StonePuzzle } from '../src/systems/StonePuzzle';

interface Thing { type: string; name: string; x: number; y: number; properties: { name: string; value: string }[] }
const mapOf = (area: string) => JSON.parse(readFileSync(`public/assets/maps/${area}.tmj`, 'utf8'));
const things = (area: string): Thing[] => mapOf(area).layers.find((l: { name: string }) => l.name === 'things').objects;
const names = (area: string, type: string) => things(area).filter((t) => t.type === type).map((t) => t.name).sort();
const { cave } = DUNGEONS;
const rooms = Object.keys(cave.rooms) as AreaId[];

describe('the cave', () => {
  it('has every cave area on its map, each in its own place', () => {
    expect(new Set(rooms)).toEqual(new Set(Object.keys(AREAS).filter((a) => a.startsWith('cave-'))));
    expect(new Set(rooms.map((r) => `${cave.rooms[r]!.x},${cave.rooms[r]!.y}`)).size).toBe(rooms.length);
  });
  it('has room names that fit on the map', () => {
    for (const room of rooms) expect(cave.rooms[room]!.label.length).toBeLessThanOrEqual(8);
  });
  it('has a map that matches the real rooms', () => {
    const doors = new Set(rooms.flatMap((from) => things(from).filter((t) => t.type === 'exit')
      .map((t) => t.properties.find((p) => p.name === 'to')!.value).filter((to) => to !== 'forest').map((to) => [from, to].sort().join(' '))));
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
    const seen = new Set<AreaId>(['cave-entrance']);
    const closed = (gate?: string) => !!gate && !has(GATES[gate].needs);
    for (let grew = true; grew;) {
      grew = false;
      for (const { rooms: [a, b], gate } of cave.links) if (seen.has(a) !== seen.has(b) && !closed(gate)) { seen.add(a); seen.add(b); grew = true; }
    }
    const next = new Set<string>();
    for (const room of seen) {
      if (room === 'cave-puzzle') next.add('torches-lit');
      if (room === 'cave-stones') next.add('stones-set');
      if (room === 'cave-boss') next.add('won-tikbalang');
      for (const lever of names(room, 'lever')) next.add(LEVERS[lever].sets);
      for (const chest of names(room, 'chest')) if (chest !== 'stones-chest' || has('stones-set')) next.add(CHESTS[chest].gives);
      for (const gate of names(room, 'gate')) {
        const { key, smallKey, crack, needs } = GATES[gate];
        if (crack || (key && has(key)) || (smallKey && !has(needs) && keysHeld(cave, has) > 0)) next.add(needs);
      }
    }
    return [...next].filter((f) => !has(f));
  };
  it('can always be finished, in whatever order the player does things', () => {
    const tried = new Set<string>();
    const play = (flags: Set<string>) => {
      const id = [...flags].sort().join();
      if (tried.has(id)) return;
      tried.add(id);
      expect(keysHeld(cave, (f) => flags.has(f)), id).toBeGreaterThanOrEqual(0);
      const next = options(flags);
      if (!next.length) return expect(id).toContain('won-tikbalang');
      for (const flag of next) play(new Set([...flags, flag]));
    };
    play(new Set());
    play(new Set(['torches-lit', 'opened-moon-chest', 'moon-key', 'moon-gate-open'])); // a save from the small cave
    expect(tried.size).toBeGreaterThan(20);
  });
});

describe('pushing stones', () => {
  const start = () => {
    const map = mapOf('cave-stones'), solid = map.layers[1].data as number[];
    const tiles = (type: string) => things('cave-stones').filter((t) => t.type === type).map((t) => ({ x: Math.floor(t.x / 16), y: Math.floor(t.y / 16) }));
    return new StonePuzzle(tiles('stone'), tiles('plate'), ({ x, y }) => !solid[y * map.width + x]);
  };
  it('can be solved', () => {
    const p = start();
    const moves: [number, number, number, number][] = [[0, -1, 0, 3], [0, 0, -1, 3], [1, -1, 0, 3], [1, 0, 1, 6], [2, -1, 0, 2], [2, 0, -1, 3]];
    for (const [stone, dx, dy, times] of moves) for (let i = 0; i < times; i++) {
      expect(p.solved).toBe(false);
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
