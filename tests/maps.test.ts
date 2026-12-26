import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TILE } from '../src/data/tiles';
import { hookWays, postsOf } from './hook';
import { makeWorld, type TiledMap } from '../src/systems/worldgen';
import { AREAS } from '../src/data/areas';
import { BATTLES } from '../src/data/battles';
import { ITEMS } from '../src/data/items';
import { CHESTS, EVENTS, GATES, LEVERS, MOUNDS, OUTCOMES, PLACES, TORCHES, VILLAGERS } from '../src/data/text';

interface Thing { type: string; name: string; x: number; y: number; width: number; height: number; properties: { name: string; value: unknown }[] }
const DATA: Record<string, object> = { npc: VILLAGERS, look: PLACES, chest: CHESTS, mound: MOUNDS, gate: GATES, torch: TORCHES, lever: LEVERS, event: EVENTS, fight: BATTLES, gather: ITEMS };

const file = (area: string) => JSON.parse(readFileSync(`public/assets/maps/${area}.tmj`, 'utf8'));
const read = (area: string, seed = 1) => {
  const map = area === 'forest' ? makeWorld(seed, file('swamp') as TiledMap) as any : file(area);
  const layer = (name: string) => map.layers.find((l: { name: string }) => l.name === name);
  const solidIds = new Set(map.tilesets[0].tiles.map((t: { id: number }) => t.id + 1));
  const [ground, solid] = [layer('ground').data, layer('solid').data];
  const things: Thing[] = layer('things').objects;
  const open = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < map.width && y < map.height &&
    !solidIds.has(ground[y * map.width + x]) && !solidIds.has(solid[y * map.width + x]);
  const posts = postsOf(things), stands = [...posts, ...['mirror', 'eye'].flatMap((type) => postsOf(things.map((t) => ({ ...t, type: t.type === type ? 'post' : '' }))))];
  const post = (x: number, y: number) => stands.some((p) => p.x === x && p.y === y);
  const wall = (x: number, y: number) => { const id = solid[y * map.width + x]; return id !== TILE.sky && solidIds.has(id); };
  /** Every tile that can be reached from a point, also with the rope hook. */
  const reach = (from: Thing) => {
    const seen = new Set<string>();
    const todo = [[Math.floor(from.x / 16), Math.floor(from.y / 16)]];
    while (todo.length) {
      const [x, y] = todo.pop()!;
      if (seen.has(`${x},${y}`) || !open(x, y) || post(x, y)) continue;
      seen.add(`${x},${y}`);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1], ...hookWays(x, y, posts, wall, open).map((t) => [t.x, t.y]));
    }
    return seen;
  };
  return { things, points: things.filter((t) => t.type === 'point'), reach };
};
const prop = (t: Thing, name: string) => t.properties.find((p) => p.name === name)?.value as string;

const FIXED = Object.keys(AREAS).filter((area) => area !== 'forest');
describe.each(FIXED)('map: %s', (area) => {
  const { things, points, reach } = read(area);

  it('has text data for every object', () => {
    for (const t of things) if (DATA[t.type]) expect(DATA[t.type], t.name).toHaveProperty([t.name]);
  });
  it('has exits that lead to real places', () => {
    for (const exit of things.filter((t) => t.type === 'exit')) {
      const target = read(prop(exit, 'to'));
      expect(target.points.map((p) => p.name)).toContain(prop(exit, 'at'));
    }
  });
  it('never drops the player on an exit or in a wall', () => {
    for (const p of points) {
      expect(reach(p).size, p.name).toBeGreaterThan(20);
      for (const e of things.filter((t) => t.type === 'exit')) {
        expect(p.x >= e.x && p.x <= e.x + e.width && p.y >= e.y && p.y <= e.y + e.height, p.name).toBe(false);
      }
    }
  });
  it('lets the player reach everything', () => {
    for (const p of points) {
      const tiles = [...reach(p)].map((key) => key.split(',').map((n) => Number(n) * 16 + 8));
      for (const t of things.filter((thing) => thing.type !== 'prop')) {
        const [x, y] = [t.x + t.width / 2, t.y + t.height / 2];
        const nearest = Math.min(...tiles.map(([tx, ty]) => Math.hypot(tx - x, ty - y)));
        expect(nearest, `${t.name} from ${p.name}`).toBeLessThan(28);
      }
    }
  });
});

it('keeps every page of text short enough for the dialogue box', () => {
  const speakers = [...Object.values(VILLAGERS), ...Object.values(PLACES)];
  for (const { pages } of Object.values(OUTCOMES)) for (const page of pages) expect(page.length, page).toBeLessThan(150);
  for (const s of speakers) for (const t of s.talks) for (const page of t.pages) expect(page.length, page).toBeLessThan(150);
});

it('hides every sleeping mound once, with a text that fits', () => {
  const found = FIXED.flatMap((area) => read(area).things.filter((t) => t.type === 'mound').map((t) => t.name));
  expect(found.sort()).toEqual(Object.keys(MOUNDS).sort());
  for (const { pages } of Object.values(MOUNDS)) for (const page of pages) expect(page.length, page).toBeLessThan(150);
});

it('has one real Totoy, and every choice leads to a real place', () => {
  const results = [...Object.values(VILLAGERS), ...Object.values(PLACES)].flatMap((s) => s.talks).flatMap((t) => t.choices ?? []).flatMap((c) => c.result ?? []);
  for (const result of results) {
    const { goes } = OUTCOMES[result];
    expect(read(goes.to).points.map((p) => p.name)).toContain(goes.at);
  }
  expect(results.filter((r) => OUTCOMES[r].sets === 'totoy-home')).toHaveLength(1);
});
