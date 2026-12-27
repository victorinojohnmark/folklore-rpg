import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AREAS } from '../src/data/areas';
import { THICK } from '../src/data/roomLooks';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../public/assets/${path}`, import.meta.url), 'utf8'));
type Thing = { type: string; name: string; x: number; y: number; width: number; height: number };
const rooms = Object.keys(AREAS).filter((id) => /^(cave|tree|coral|roots|temple|lungga)-/.test(id));

/** Every place that the feet can reach from one point, on a grid of 4 units. Gates are open, and water can be crossed. */
function reach(id: string, thick: boolean) {
  const map = read(`maps/${id}.tmj`), name = id.split('-')[0], data = read(`art/rooms/${name}.data.json`).rooms[id], w = map.width * 16, h = map.height * 16;
  const layer = (n: string) => map.layers.find((l: { name: string }) => l.name === n), things: Thing[] = layer('things').objects, walls = new Set(map.tilesets[0].tiles.filter((t: { properties?: { name: string; value: boolean }[] }) => t.properties?.some((p) => p.name === 'collides' && p.value)).map((t: { id: number }) => t.id + 1));
  const posts = things.filter((o) => ['chest', 'torch', 'step', 'lever', 'mirror', 'eye', 'lamp', 'wheel', 'post', 'tidestone'].includes(o.type)).map((o) => ({ x: o.x - 8, y: o.y - 7, w: 16, h: 14 }));
  const blocks = [...posts, ...(thick ? data.stands.filter(([k]: [string]) => THICK[name][k]).map(([k, , x, y]: [string, number, number, number]) => ({ x: x - THICK[name][k], y: y - 9, w: THICK[name][k] * 2, h: 13 })) : [])];
  const free = (x: number, y: number) => {
    for (const [dx, dy] of [[-5, -4], [4.9, -4], [-5, 3.9], [4.9, 3.9]]) { const i = Math.floor((y + dy) / 16) * map.width + Math.floor((x + dx) / 16); if (x + dx < 0 || y + dy < 0 || x + dx >= w || y + dy >= h || walls.has(layer('solid').data[i]) || walls.has(layer('ground').data[i])) return false; }
    return !blocks.some((b) => x + 5 > b.x && x - 5 < b.x + b.w && y + 4 > b.y && y - 4 < b.y + b.h);
  };
  const points = things.filter((o) => o.type === 'point'), seen = new Set<string>(), todo = points.map((p) => [Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4]);
  for (let at = todo.pop(); at; at = todo.pop()) { const [x, y] = at, key = `${x},${y}`; if (seen.has(key) || !free(x, y)) continue; seen.add(key); todo.push([x + 4, y], [x - 4, y], [x, y + 4], [x, y - 4]); }
  const near = (x: number, y: number, far: number) => [...seen].some((k) => { const [a, b] = k.split(',').map(Number); return Math.hypot(a - x, b - y) < far; });
  return { points: points.filter((p) => !free(p.x, p.y)).map((p) => p.name), uses: things.filter((o) => ['chest', 'look', 'gather', 'lever', 'torch', 'mirror', 'lamp', 'wheel', 'post', 'tidestone'].includes(o.type) && near(o.x, o.y, 24)).map((o) => `${o.type} ${o.name} ${o.x},${o.y}`), exits: things.filter((o) => ['exit', 'lost', 'gate'].includes(o.type) && near(o.x + o.width / 2, o.y + o.height / 2, 24)).map((o) => `${o.type} ${o.name}`) };
}

describe('painted dungeon rooms', () => {
  it('has a painting for every room', () => {
    for (const id of rooms) expect(read(`art/rooms/${id.split('-')[0]}.data.json`).rooms[id], id).toBeTruthy();
  });
  // The new big things on the floor must never close a way that was open before.
  it.each(rooms)('%s: everything can still be reached', (id) => {
    expect(reach(id, true)).toEqual(reach(id, false));
  });
});
