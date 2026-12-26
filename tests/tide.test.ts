import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AreaId } from '../src/data/areas';
import { DUNGEONS, keysHeld } from '../src/data/dungeon';
import { CHESTS, FAN, GATES, HOOK, HORN, LEVELS, LEVERS, LOW_TIDE, MIRROR, waterLevel } from '../src/data/text';
import { TILE } from '../src/data/tiles';
import { readMoonPuzzle } from '../src/systems/MoonPuzzle';
import { hookWays, postsOf } from './hook';

interface Thing { id: number; type: string; name: string; x: number; y: number; width: number; height: number; properties: { name: string; value: string }[] }
const covers = (t: Thing, x: number, y: number) => x * 16 < t.x + t.width && x * 16 + 16 > t.x && y * 16 < t.y + t.height && y * 16 + 16 > t.y;
const read = (area: string) => {
  const map = JSON.parse(readFileSync(`public/assets/maps/${area}.tmj`, 'utf8')), W = map.width as number, H = map.height as number;
  const ids = new Set(map.tilesets[0].tiles.map((t: { id: number }) => t.id + 1));
  const [ground, solid] = [map.layers[0].data, map.layers[1].data], things = map.layers[3].objects as Thing[];
  const standing = new Set(things.filter((t) => ['chest', 'lever', 'tidestone', 'wheel', 'post', 'mirror', 'eye'].includes(t.type)).map((t) => Math.floor(t.y / 16) * W + Math.floor(t.x / 16)));
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && !ids.has(ground[y * W + x]) && !ids.has(solid[y * W + x]) && !standing.has(y * W + x);
  const inside = (x: number, y: number) => x > 0 && y > 0 && x < W && y < H;
  const of = (type: string) => things.filter((t) => t.type === type);
  const point = (name: string) => { const p = of('point').find((t) => t.name === name)!; return [Math.floor(p.x / 16), Math.floor(p.y / 16)] as const; };
  const wall = (x: number, y: number) => { const id = solid[y * W + x]; return id !== TILE.sky && ids.has(id); };
  return { W, H, things, inside, free, of, point, wall, posts: postsOf(things) };
};
const TIDAL: Record<string, { start: string; from: string; boss: string; flags: string[][]; lever: string }> = {
  coral: { start: 'coral-mouth', from: 'from-coast', boss: 'coral-throne', flags: [[], [LOW_TIDE]], lever: 'lever-deep' },
  roots: { start: 'roots-door', from: 'from-forest', boss: 'roots-den', flags: [[]], lever: 'lever-road' },
  temple: { start: 'temple-gate', from: 'from-ruins', boss: 'temple-top', flags: [[HOOK, HORN, FAN], [HOOK, HORN, FAN, LOW_TIDE]], lever: 'lever-temple' },
};
const maps = Object.fromEntries(Object.keys(TIDAL).flatMap((id) => Object.keys(DUNGEONS[id].rooms)).map((id) => [id, read(id)]));
const prop = (t: Thing, name: string) => t.properties.find((p) => p.name === name)!.value;

type Place = readonly [area: string, x: number, y: number];
/** Every tile the player can walk to now, through all rooms. */
function walk(from: Place, has: (flag: string) => boolean): Map<string, Place> {
  const seen = new Map<string, Place>(), todo: Place[] = [from];
  while (todo.length) {
    const place = todo.pop()!, [area, x, y] = place, key = place.join(), map = maps[area];
    const shut = (a: number, b: number) => map.of('gate').some((g) => !has(GATES[g.name].needs) && covers(g, a, b));
    const open = (a: number, b: number) => map.free(a, b) && !shut(a, b)
      && !map.of('tide').some((t) => (t.name === 'low') !== has(LOW_TIDE) && covers(t, a, b))
      && !map.of('water').some((t) => { const [kind, n] = t.name.split('-'), now = waterLevel(has); return !(kind === 'pool' ? now < +n : now === +n) && covers(t, a, b); });
    if (seen.has(key) || !open(x, y)) continue;
    if (has(HOOK)) for (const t of hookWays(x, y, map.posts, (a, b) => map.wall(a, b) || shut(a, b), open)) todo.push([area, t.x, t.y]);
    seen.set(key, place);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) todo.push([area, x + dx, y + dy]);
    for (const exit of map.of('exit')) if (covers(exit, x, y) && maps[prop(exit, 'to')]) todo.push([prop(exit, 'to'), ...maps[prop(exit, 'to')].point(prop(exit, 'at'))]);
  }
  return seen;
}

describe('the tide', () => {
  it('never turns while the player stands in a pool or on a raft', () => {
    for (const area of [...Object.keys(maps), 'coast', 'village']) {
      const { of } = read(area);
      const water = [...of('tide'), ...of('water')];
      for (const shell of [...of('tidestone'), ...of('wheel')]) for (const t of water) {
        const dx = Math.max(t.x - shell.x, 0, shell.x - t.x - t.width), dy = Math.max(t.y - shell.y, 0, shell.y - t.y - t.height);
        expect(Math.hypot(dx, dy), `${area}: ${shell.x / 16},${shell.y / 16}`).toBeGreaterThan(32);
      }
      for (const p of of('point')) for (const t of water) expect(covers(t, Math.floor(p.x / 16), Math.floor(p.y / 16)), `${area} ${p.name}`).toBe(false);
    }
  });

  it('needs the song to reach the second small island, and always lets the player go back', () => {
    const { free, of, point } = read('coast'), chest = of('chest').find((c) => c.name === 'tide-chest')!;
    const reach = (from: readonly [number, number], low: boolean) => {
      const seen = new Set<string>(), todo = [from];
      while (todo.length) {
        const [x, y] = todo.pop()!;
        if (seen.has(`${x},${y}`) || !free(x, y) || of('tide').some((t) => (t.name === 'low') !== low && covers(t, x, y))) continue;
        seen.add(`${x},${y}`);
        todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      return seen;
    };
    const beside = `${Math.floor(chest.x / 16) - 1},${Math.floor(chest.y / 16)}`, shore = point('from-sea'), first = [24, 43] as const;
    for (const low of [true, false]) expect(reach(shore, low).has(beside)).toBe(false);
    expect(reach(shore, true).has(first.join())).toBe(true);
    expect(reach(first, false).has(beside)).toBe(true);
    for (const shell of of('tidestone')) expect(reach(first, false).has(`${Math.floor(shell.x / 16) - 1},${Math.floor(shell.y / 16)}`)).toBe(false);
    expect(reach([32, 43], false).has(first.join())).toBe(true);
    expect(reach(first, true).has(shore.join())).toBe(true);
  });

  it.each(Object.entries(TIDAL))('can never trap the player: from everywhere, there is a way to the boss without fainting: %s', { timeout: 120_000 }, (id, { start: door, from: entry, boss, flags: begin, lever }) => {
    const dungeon = DUNGEONS[id];
    const back = new Map<string, Set<string>>(), won = new Set<string>(), done = new Set<string>();
    const start: Place = [door, ...maps[door].point(entry)];
    const todo: { flags: string[]; from: Place; before?: string }[] = begin.map((flags) => ({ flags, from: start }));
    const opened = new Set<string>();
    while (todo.length) {
      const { flags, from, before } = todo.pop()!, has = (f: string) => flags.includes(f);
      const reach = walk(from, has), places = [...reach.values()];
      const key = `${[...flags].sort().join()}|${reach.size}|${[...reach.keys()].sort()[0]}`;
      expect(reach.size, key).toBeGreaterThan(8);
      if (before) back.set(key, (back.get(key) ?? new Set()).add(before));
      if (done.has(key)) continue;
      done.add(key);
      flags.forEach((f) => opened.add(f));
      if (places.some(([area]) => area === boss)) { won.add(key); }
      const near = (area: string, t: Thing) => places.find(([a, x, y]) => a === area && Math.hypot(x * 16 + 8 - t.x - t.width / 2, y * 16 + 8 - t.y - t.height / 2) < 28);
      const go = (next: string[], at: Place) => todo.push({ flags: next, from: at, before: key });
      go(flags, start); // after fainting
      for (const area of new Set(places.map(([a]) => a))) {
        const map = maps[area];
        for (const c of map.of('chest')) { const at = near(area, c), { gives: f, coins, heart } = CHESTS[c.name]; if (at && (coins || heart)) opened.add(f); else if (at && !has(f)) go([...flags, f], at); }
        for (const l of map.of('lever')) { const at = near(area, l), f = LEVERS[l.name].sets; if (at && !has(f)) go([...flags, f], at); }
        for (const g of map.of('gate')) {
          const { needs, key: opener, crack, smallKey } = GATES[g.name], at = near(area, g);
          if (at && !has(needs) && (crack || (opener && has(opener)) || (smallKey && keysHeld(dungeon, has) > 0))) go([...flags, needs], at);
        }
        const eyes = map.of('eye'), mirrors = map.of('mirror'), wrong = (t: Thing) => t.name.at(-1) !== t.name.at(-2);
        if (eyes.length && has(MIRROR) && !has(eyes[0].name)) {
          const turned = mirrors.filter((t) => wrong(t) && near(area, t)).map((t) => `turned ${area} ${t.id}`).filter((f) => !has(f));
          if (turned.length) go([...flags, ...turned], places.find(([a]) => a === area)!);
          const puzzle = readMoonPuzzle(map.things, true, ({ x, y }) => map.inside(x, y) && !map.wall(x, y) && !map.of('gate').some((g) => !has(GATES[g.name].needs) && covers(g, x, y)));
          if (puzzle.solved && mirrors.every((t) => !wrong(t) || has(`turned ${area} ${t.id}`))) go([...flags, eyes[0].name], places.find(([a]) => a === area)!);
        }
        for (const s of map.of('tidestone')) { const at = near(area, s); if (at && has(HORN)) go(has(LOW_TIDE) ? flags.filter((f) => f !== LOW_TIDE) : [...flags, LOW_TIDE], at); }
        for (const w of map.of('wheel')) {
          const at = near(area, w), { flag } = LEVELS[+w.name.split('-')[1]], other = flags.filter((f) => !LEVELS.some((l) => l.flag === f));
          if (at) go(flag ? [...other, flag] : other, at);
        }
      }
    }
    expect(won.size).toBeGreaterThan(0);
    const good = new Set<string>(), queue = [...won];
    while (queue.length) { const key = queue.pop()!; if (good.has(key)) continue; good.add(key); queue.push(...(back.get(key) ?? [])); }
    expect([...done].filter((key) => !good.has(key))).toEqual([]);
    // Everything in the cave can be found.
    for (const room of Object.keys(dungeon.rooms) as AreaId[]) for (const chest of dungeon.rooms[room]!.chests ?? []) expect(opened).toContain(CHESTS[chest].gives);
    expect(opened).toContain(lever);
  });
});
