// Draws the land as an old map on paper. It only needs the tile numbers, so it works for every new world.
import { TILE as T } from '../../src/data/tiles';
import type { TiledMap } from '../../src/systems/worldgen';
type Ctx = CanvasRenderingContext2D;
export const DOTS = 4; // dots for one tile
const of = (...t: number[]) => new Set(t);
const SEA = of(T.sea, T.sea2, T.sea3), WATER = of(T.water, T.water2, T.water3), BOG = of(T.bog, T.bog2, T.bog3, T.shallow, T.lily, T.reeds), MUD = of(T.mud, T.mud2, T.dryMud), ROAD = of(T.path, T.path2, T.bridge, T.dock), SAND = of(T.sand, T.wetSand), RICE = of(T.rice), TALL = of(T.tallGrass), WOODS = of(T.forest, T.forest2, T.forestFlowers);
const TREE = of(T.trunk, T.wall), PALM = of(T.palmTrunk), BAMBOO = of(T.bamboo), MANGROVE = of(T.mangrove), ROCK = of(T.caveWall, T.caveTop, T.rock, T.rubble), CAVE = of(T.caveDoor);
const hash = (x: number, y: number) => { let k = Math.imul(x, 374761393) + Math.imul(y, 668265263); k = Math.imul(k ^ (k >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
const cloud = (x: number, y: number, s: number) => { const u = x / s, v = y / s, a = Math.floor(u), b = Math.floor(v), f = (t: number) => t * t * (3 - 2 * t), p = f(u - a), q = f(v - b); return (hash(a, b) * (1 - p) + hash(a + 1, b) * p) * (1 - q) + (hash(a, b + 1) * (1 - p) + hash(a + 1, b + 1) * p) * q; };
const INK = '#4a2c28', rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const LAND = { grass: '#c8b478', woods: '#a8a464', tall: '#bcb05c', rice: '#d0b84c', road: '#ecd49c', sand: '#ecd8a4', water: '#84b0b0', sea: '#6c9cac', bog: '#8ca08c', mud: '#a88c64', rock: '#a08c80', blank: '#dcc494' }, COLOR = Object.fromEntries(Object.entries(LAND).map(([k, v]) => [k, rgb(v)]));
export function paper(tiles: TiledMap, seen: (x: number, y: number) => boolean) {
  const { width: w, height: h, layers } = tiles, data = (name: string) => layers.find((l) => l.name === name)!.data!, ground = data('ground'), solid = data('solid'), s = document.createElement('canvas'); s.width = w * DOTS; s.height = h * DOTS; const c = s.getContext('2d') as Ctx;
  const kind = (x: number, y: number) => { x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y)); if (!seen(x, y)) return 'blank'; const i = y * w + x, g = ground[i], o = solid[i]; return ROCK.has(o) || CAVE.has(o) ? 'rock' : SEA.has(g) || SEA.has(o) ? 'sea' : WATER.has(g) || WATER.has(o) ? 'water' : BOG.has(g) || BOG.has(o) ? 'bog' : MUD.has(g) ? 'mud' : ROAD.has(g) ? 'road' : SAND.has(g) ? 'sand' : RICE.has(g) || RICE.has(o) ? 'rice' : TALL.has(g) || TALL.has(o) ? 'tall' : WOODS.has(g) || TREE.has(o) ? 'woods' : 'grass'; };
  const kinds = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => kind(x, y))), at = (x: number, y: number) => kinds[Math.max(0, Math.min(h - 1, y))][Math.max(0, Math.min(w - 1, x))], wet = (k: string) => k === 'water' || k === 'sea' || k === 'bog';
  const pic = c.createImageData(s.width, s.height), d = pic.data;
  for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) { // soft edges: every dot looks a little to the side
    const bend = (n: number) => (cloud(x + n, y - n, 9) - 0.5) * 7 + (hash(x + n, y) - 0.5) * 1.6, k = at(Math.floor((x + bend(3)) / DOTS), Math.floor((y + bend(91)) / DOTS)), v = (cloud(x, y, 60) - 0.5) * 26 + (cloud(x, y, 7) - 0.5) * 13 + (hash(x, y) > 0.93 ? -12 : 0) + (wet(k) && (y + Math.round(cloud(x, 7, 12) * 4)) % 6 === 0 && hash(x >> 3, y) > 0.45 ? 26 : 0) + (k === 'rice' && (x + y) % 6 < 1 ? -26 : 0) - (k === 'blank' && (x + y) % 22 === 0 ? 9 : 0), edge = Math.min(x, y, s.width - 1 - x, s.height - 1 - y) + (cloud(x, y, 14) - 0.5) * 12, burn = edge < 12 ? (12 - edge) * 5 : 0;
    COLOR[k].forEach((q, i) => { d[(y * s.width + x) * 4 + i] = Math.round((q + v - burn * (0.8 + i * 0.25)) / 5) * 5; }); d[(y * s.width + x) * 4 + 3] = 255; }
  // a dark line where water meets land
  const wetAt = new Uint8Array(s.width * s.height); for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) { const bend = (n: number) => (cloud(x + n, y - n, 9) - 0.5) * 7; const k = at(Math.floor((x + bend(3)) / DOTS), Math.floor((y + bend(91)) / DOTS)); wetAt[y * s.width + x] = k === 'blank' ? 2 : wet(k) ? 1 : 0; }
  for (let y = 1; y < s.height; y++) for (let x = 1; x < s.width; x++) { const i = y * s.width + x, a = wetAt[i]; if ((a !== wetAt[i - 1] && a + wetAt[i - 1] === 1) || (a !== wetAt[i - s.width] && a + wetAt[i - s.width] === 1)) d.set([98, 72, 66], i * 4); }
  c.putImageData(pic, 0, 0);
  const dot = (x: number, y: number, a: number, b: number, color: string) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), a, b); };
  const mark: Record<string, (x: number, y: number) => void> = {
    tree(x, y) { dot(x - 1, y - 2, 2, 5, INK); dot(x - 5, y - 9, 10, 7, INK); dot(x - 3, y - 11, 6, 11, INK); dot(x - 4, y - 8, 8, 5, '#5c7848'); dot(x - 2, y - 10, 4, 8, '#5c7848'); dot(x - 3, y - 8, 3, 3, '#8ca45c'); },
    palm(x, y) { dot(x, y - 7, 1, 9, INK); for (const [a, b] of [[-5, -6], [-4, -8], [-3, -9], [-2, -9], [-1, -8], [1, -9], [2, -10], [3, -9], [4, -8], [5, -6], [0, -11], [0, -10]]) dot(x + a, y + b, 2, 2, '#4c7044'); },
    bamboo(x, y) { for (const [a, b] of [[-3, 9], [0, 12], [3, 8]]) { dot(x + a, y - b, 2, b + 2, INK); dot(x + a, y - b, 1, b + 1, '#94a448'); } dot(x - 5, y - 9, 3, 1, INK); dot(x + 4, y - 7, 3, 1, INK); },
    mangrove(x, y) { for (const a of [-4, -1, 2]) dot(x + a, y - 2, 1, 4, INK); dot(x - 4, y - 8, 8, 6, INK); dot(x - 3, y - 7, 6, 4, '#4c705c'); dot(x - 2, y - 7, 3, 2, '#7c9c74'); },
    rock(x, y) { dot(x - 5, y - 3, 11, 4, INK); dot(x - 3, y - 7, 7, 8, INK); dot(x - 3, y - 4, 7, 4, '#b8a494'); dot(x - 1, y - 6, 3, 4, '#d4c0a8'); },
    cave(x, y) { dot(x - 7, y - 7, 15, 9, INK); dot(x - 5, y - 10, 11, 12, INK); dot(x - 5, y - 6, 11, 7, '#8c786c'); dot(x - 2, y - 5, 5, 7, '#1c1220'); }, grass(x, y) { dot(x - 2, y - 2, 1, 3, '#7c7440'); dot(x, y - 3, 1, 4, '#7c7440'); dot(x + 2, y - 2, 1, 3, '#7c7440'); },
  };
  const taken = new Set<number>(); // not every tree, only enough to see a forest
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!seen(x, y)) continue; const o = solid[y * w + x], g = ground[y * w + x], name = CAVE.has(o) ? 'cave' : PALM.has(o) ? 'palm' : BAMBOO.has(o) ? 'bamboo' : MANGROVE.has(o) ? 'mangrove' : TREE.has(o) ? 'tree' : ROCK.has(o) ? 'rock' : (TALL.has(g) || TALL.has(o)) && hash(x, y) > 0.8 ? 'grass' : ''; if (!name) continue; const cell = (y >> 1) * 500 + Math.floor((x + (y >> 1) % 2) / 3); if (name !== 'cave' && name !== 'grass') { if (taken.has(cell)) continue; taken.add(cell); } mark[name](x * DOTS + 2 + Math.round((hash(x, y) - 0.5) * 4), y * DOTS + 3); }
  return s;
}
