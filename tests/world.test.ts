import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BATTLES } from '../src/data/battles';
import { ITEMS } from '../src/data/items';
import { EVENTS, GATES, GOALS, LANDMARKS, PLACES, VILLAGERS } from '../src/data/text';
import { directionTo, hasSeen, isWorld, look, newWorld } from '../src/systems/exploration';
import { load } from '../src/systems/SaveManager';
import { newGame } from '../src/systems/GameState';
import { hookWays, postsOf } from './hook';
import { makeWorld, WORLD, type TiledMap, type TiledObject } from '../src/systems/worldgen';

const swamp = JSON.parse(readFileSync('public/assets/maps/swamp.tmj', 'utf8')) as TiledMap;
const solidIds = new Set(swamp.tilesets[0].tiles.map((t) => t.id + 1));
const parts = (map: TiledMap) => ({
  ground: map.layers[0].data!, solid: map.layers[1].data!, things: map.layers[3].objects!,
});
const DATA: Record<string, object> = { npc: VILLAGERS, look: PLACES, gate: GATES, event: EVENTS, fight: BATTLES, gather: ITEMS, place: LANDMARKS };

/** Distance in pixels from each thing to the closest tile the player can walk to. `closed` keeps the swamp gate shut. */
function distances(map: TiledMap, closed: boolean) {
  const { ground, solid, things } = parts(map);
  const W = map.width, H = map.height, gate = things.find((o) => o.name === 'root-gate')!;
  const shut = new Set(closed ? [0, 1].map((i) => (gate.y / 16) * W + gate.x / 16 + i) : []);
  const open = (i: number) => !solidIds.has(ground[i]) && !solidIds.has(solid[i]) && !shut.has(i);
  // Chests block their own tile.
  for (const o of things) if (o.type === 'treasure') shut.add(Math.floor(o.y / 16) * W + Math.floor(o.x / 16));
  const start = things.find((o) => o.name === 'from-village' && o.type === 'point')!;
  const posts = postsOf(things), postAt = new Set(posts.map((p) => p.y * W + p.x));
  const seen = new Uint8Array(W * H), todo = [Math.floor(start.y / 16) * W + Math.floor(start.x / 16)];
  while (todo.length) {
    const i = todo.pop()!;
    if (i < 0 || i >= W * H || seen[i] || !open(i) || postAt.has(i)) continue;
    seen[i] = 1;
    if (i % W) todo.push(i - 1);
    if (i % W < W - 1) todo.push(i + 1);
    todo.push(i - W, i + W);
    for (const t of hookWays(i % W, Math.floor(i / W), posts, (x, y) => solidIds.has(solid[y * W + x]), (x, y) => open(y * W + x))) todo.push(t.y * W + t.x);
  }
  return (o: TiledObject) => {
    const [x, y] = [o.x + o.width / 2, o.y + o.height / 2];
    let best = Infinity;
    for (let j = Math.floor(y / 16) - 3; j <= y / 16 + 3; j++) for (let i = Math.floor(x / 16) - 3; i <= x / 16 + 3; i++) {
      if (i >= 0 && j >= 0 && i < W && j < H && seen[j * W + i]) best = Math.min(best, Math.hypot(i * 16 + 8 - x, j * 16 + 8 - y));
    }
    return best;
  };
}

const SEEDS = Number(process.env.SEEDS ?? 40);
describe('the wild land', () => {
  it('is the same for the same seed, and different for another', () => {
    expect(makeWorld(5, swamp)).toEqual(makeWorld(5, swamp));
    const cave = (seed: number) => { const c = parts(makeWorld(seed, swamp)).things.find((o) => o.name === 'to-cave')!; return `${c.x},${c.y}`; };
    expect(new Set([1, 2, 3, 4, 5, 6].map(cave)).size).toBeGreaterThan(3);
  });
  it('always lets the player reach everything', { timeout: 600_000 }, () => {
    for (let n = 0; n < SEEDS; n++) {
      const seed = Math.imul(n + 1, 48271) >>> 1, map = makeWorld(seed, swamp), { things } = parts(map);
      const [shut, open] = [distances(map, true), distances(map, false)];
      const area = things.find((o) => o.type === 'region')!;
      const inSwamp = (o: TiledObject) => o.x >= area.x && o.x < area.x + area.width && o.y >= area.y && o.y < area.y + area.height;
      for (const name of ['to-cave', 'to-village', 'from-cave', 'from-balete', 'old-balete', 'nuno', 'root-gate', 'forest-sign', 'swamp-sign', 'cave-sign', 'white-lady', 'light-1', 'light-2', 'light-3']) {
        expect(things.some((o) => o.name === name), `seed ${seed} has ${name}`).toBe(true);
      }
      for (const o of things) {
        if (DATA[o.type]) expect(DATA[o.type], o.name).toHaveProperty([o.name]);
        if (['prop', 'region', 'event', 'fight', 'place'].includes(o.type) && !inSwamp(o)) continue;
        expect((inSwamp(o) ? open : shut)(o), `seed ${seed}: ${o.type} ${o.name}`).toBeLessThan(28);
        if (inSwamp(o) && o.type !== 'region') expect(shut(o), `seed ${seed}: ${o.name} behind the gate`).toBeGreaterThan(28);
      }
    }
  });
  it('puts places where every goal leads', () => {
    const names = parts(makeWorld(3, swamp)).things.filter((o) => o.type === 'place').map((o) => o.name);
    const others = ['mountain', 'sea', 'coast'].flatMap((area) => (JSON.parse(readFileSync(`public/assets/maps/${area}.tmj`, 'utf8')) as TiledMap).layers[3].objects!.filter((o) => o.type === 'place').map((o) => o.name));
    const all = new Set([...names, ...others]);
    expect([...all].sort()).toEqual(Object.keys(LANDMARKS).sort());
    for (const { at } of GOALS) if (at) expect(all).toContain(at);
  });
});

describe('exploring', () => {
  it('starts dark, and remembers what was seen', () => {
    const world = newWorld(() => 0.5);
    expect(isWorld(world)).toBe(true);
    expect(hasSeen(world, 60, 60)).toBe(false);
    expect(look(world, 60, 60)).toBe(true);
    expect(look(world, 60, 60)).toBe(false);
    expect(hasSeen(world, 60, 60)).toBe(true);
    expect(hasSeen(world, 100, 60)).toBe(false);
    look(world, 0, 0);
    look(world, WORLD.w - 1, WORLD.h - 1);
    expect(isWorld(world)).toBe(true);
    expect(hasSeen(world, WORLD.w - 1, WORLD.h - 1)).toBe(true);
    expect(hasSeen(world, 60, 60)).toBe(true);
  });
  it('gives directions', () => {
    expect(directionTo({ x: 0, y: 0 }, { x: 2000, y: 0 })).toBe('far to the east');
    expect(directionTo({ x: 0, y: 0 }, { x: 100, y: -100 })).toBe('to the northeast');
    expect(directionTo({ x: 100, y: 0 }, { x: 0, y: 0 })).toBe('to the west');
  });
  it('opens saves from before the large forest', () => {
    const { world, mountain, sea, coast, ...old } = newGame();
    for (const land of [mountain, sea, coast]) expect(land).toBeNull();
    const from = (save: object) => load({ getItem: () => JSON.stringify(save), setItem: () => {} });
    expect(world).toBeNull();
    for (const area of ['forest', 'swamp']) expect(from({ ...old, area, position: { x: 50, y: 50 } })).toMatchObject({ area: 'forest', position: null, world: null });
    expect(from({ ...old, position: { x: 50, y: 50 } })).toMatchObject({ area: 'village', position: { x: 50, y: 50 } });
    expect(from({ ...old, world: { seed: 1, seen: 'zz', found: [] } })).toBeNull();
  });
});
