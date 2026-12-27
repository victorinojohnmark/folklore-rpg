/** The land as an old map on paper. It only needs the tile numbers, so it works for every new world. */
import { TILE as T } from '../data/tiles';
import type { TiledMap } from '../systems/worldgen';
type Ctx = CanvasRenderingContext2D;
export const DOTS = 4; // dots for one tile
const of = (...t: number[]) => new Set(t);
const SEA = of(T.sea, T.sea2, T.sea3), WATER = of(T.water, T.water2, T.water3), BOG = of(T.bog, T.bog2, T.bog3, T.shallow, T.lily, T.reeds), MUD = of(T.mud, T.mud2, T.dryMud), ROAD = of(T.path, T.path2, T.bridge, T.dock), SAND = of(T.sand, T.wetSand), RICE = of(T.rice), TALL = of(T.tallGrass), WOODS = of(T.forest, T.forest2, T.forestFlowers);
const TREE = of(T.trunk, T.wall), PALM = of(T.palmTrunk), BAMBOO = of(T.bamboo), MANGROVE = of(T.mangrove), ROCK = of(T.caveWall, T.caveTop, T.rock, T.rubble), CAVE = of(T.caveDoor);
const hash = (x: number, y: number) => { let k = Math.imul(x, 374761393) + Math.imul(y, 668265263); k = Math.imul(k ^ (k >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
const cloud = (x: number, y: number, s: number) => { const u = x / s, v = y / s, a = Math.floor(u), b = Math.floor(v), f = (t: number) => t * t * (3 - 2 * t), p = f(u - a), q = f(v - b); return (hash(a, b) * (1 - p) + hash(a + 1, b) * p) * (1 - q) + (hash(a, b + 1) * (1 - p) + hash(a + 1, b + 1) * p) * q; };
const INK = '#4a2c28', rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const LAND = { grass: '#c8b478', woods: '#a8a464', tall: '#bcb05c', rice: '#d0b84c', road: '#ecd49c', sand: '#ecd8a4', water: '#84b0b0', sea: '#6c9cac', bog: '#8ca08c', mud: '#a88c64', rock: '#a08c80', blank: '#dcc494' }, COLOR = Object.fromEntries(Object.entries(LAND).map(([k, v]) => [k, rgb(v)]));
type Dot = (x: number, y: number, a: number, b: number, color: string) => void;
const MARKS: Record<string, (dot: Dot, x: number, y: number) => void> = {
  tree(dot, x, y) { dot(x - 1, y - 2, 2, 5, INK); dot(x - 5, y - 9, 10, 7, INK); dot(x - 3, y - 11, 6, 11, INK); dot(x - 4, y - 8, 8, 5, '#5c7848'); dot(x - 2, y - 10, 4, 8, '#5c7848'); dot(x - 3, y - 8, 3, 3, '#8ca45c'); },
  palm(dot, x, y) { dot(x, y - 7, 1, 9, INK); for (const [a, b] of [[-5, -6], [-4, -8], [-3, -9], [-2, -9], [-1, -8], [1, -9], [2, -10], [3, -9], [4, -8], [5, -6], [0, -11], [0, -10]]) dot(x + a, y + b, 2, 2, '#4c7044'); },
  bamboo(dot, x, y) { for (const [a, b] of [[-3, 9], [0, 12], [3, 8]]) { dot(x + a, y - b, 2, b + 2, INK); dot(x + a, y - b, 1, b + 1, '#94a448'); } dot(x - 5, y - 9, 3, 1, INK); dot(x + 4, y - 7, 3, 1, INK); },
  mangrove(dot, x, y) { for (const a of [-4, -1, 2]) dot(x + a, y - 2, 1, 4, INK); dot(x - 4, y - 8, 8, 6, INK); dot(x - 3, y - 7, 6, 4, '#4c705c'); dot(x - 2, y - 7, 3, 2, '#7c9c74'); },
  rock(dot, x, y) { dot(x - 5, y - 3, 11, 4, INK); dot(x - 3, y - 7, 7, 8, INK); dot(x - 3, y - 4, 7, 4, '#b8a494'); dot(x - 1, y - 6, 3, 4, '#d4c0a8'); },
  cave(dot, x, y) { dot(x - 7, y - 7, 15, 9, INK); dot(x - 5, y - 10, 11, 12, INK); dot(x - 5, y - 6, 11, 7, '#8c786c'); dot(x - 2, y - 5, 5, 7, '#1c1220'); }, grass(dot, x, y) { dot(x - 2, y - 2, 1, 3, '#7c7440'); dot(x, y - 3, 1, 4, '#7c7440'); dot(x + 2, y - 2, 1, 3, '#7c7440'); },
  };

interface Hut { x: number; y: number; w: number; h: number }
/** Walls that make a block are a house. Smaller ones are only fences and pots. */
function findHuts(solid: number[], w: number, h: number): Hut[] {
  const done = new Set<number>(), huts: Hut[] = [];
  solid.forEach((tile, start) => {
    if (tile !== T.wall || done.has(start)) return;
    const todo = [start];
    let [left, right, top, low] = [w, 0, h, 0];
    done.add(start);
    for (let i = todo.pop(); i !== undefined; i = todo.pop()) {
      const x = i % w, y = Math.floor(i / w);
      [left, right, top, low] = [Math.min(left, x), Math.max(right, x), Math.min(top, y), Math.max(low, y)];
      for (const [n, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, y > 0], [i + w, y < h - 1]] as const) if (ok && solid[n] === T.wall && !done.has(n)) { done.add(n); todo.push(n); }
    }
    if (right - left >= 3 && low - top >= 2) huts.push({ x: left, y: top, w: right - left + 1, h: low - top + 1 });
  });
  return huts;
}
/** A nipa hut: a wide roof, a wall and a dark door. */
function hut(dot: Dot, { x, y, w, h }: Hut) {
  const wide = Math.min(w * DOTS, 28), tall = Math.min(h * DOTS, 20), roof = Math.round(tall * 0.6), left = Math.round((x + w / 2) * DOTS - wide / 2), low = (y + h) * DOTS, top = low - tall;
  dot(left + 2, top + roof - 1, wide - 4, tall - roof + 1, INK); dot(left + 3, top + roof, wide - 6, tall - roof - 1, '#d8b478'); dot(left + wide / 2 - 2, top + roof + 1, 4, tall - roof - 1, '#4a2c28');
  for (let i = 0; i < roof; i++) { const n = Math.round(((roof - i) * wide) / roof / 4); dot(left + n, top + i, wide - n * 2, 1, INK); if (i && i < roof - 1) dot(left + n + 1, top + i, wide - n * 2 - 2, 1, i % 3 ? '#b8743c' : '#90542c'); }
}

/** Dots on one side of a square. Only a few squares are painted in each frame, because the whole map takes long. */
const SQUARE = 32, TILES = SQUARE / DOTS;
export class PaperMap {
  readonly canvas = document.createElement('canvas');
  private readonly c: Ctx;
  private readonly w: number;
  private readonly h: number;
  private readonly ground: number[];
  private readonly solid: number[];
  private readonly known: Uint8Array;
  private readonly marks: string[];
  private readonly huts: Hut[];
  private readonly todo = new Set<number>();

  /** `seen` is null for a place that the player knows well. Only such places have houses. */
  constructor(tiles: TiledMap, private readonly seen: ((x: number, y: number) => boolean) | null) {
    const data = (name: string) => tiles.layers.find((l) => l.name === name)!.data!, { width: w, height: h } = tiles;
    [this.w, this.h, this.ground, this.solid] = [w, h, data('ground'), data('solid')];
    this.canvas.width = w * DOTS; this.canvas.height = h * DOTS;
    this.c = this.canvas.getContext('2d')!;
    this.known = new Uint8Array(w * h);
    this.huts = seen ? [] : findHuts(this.solid, w, h);
    // Not every tree, only enough to see a forest.
    const taken = new Set<number>(), marks: string[] = this.marks = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = this.solid[y * w + x], g = this.ground[y * w + x];
      let name = CAVE.has(o) || CAVE.has(g) ? 'cave' : PALM.has(o) ? 'palm' : BAMBOO.has(o) ? 'bamboo' : MANGROVE.has(o) ? 'mangrove' : !seen && o === T.wall ? '' : TREE.has(o) ? 'tree' : ROCK.has(o) ? 'rock' : (TALL.has(g) || TALL.has(o)) && hash(x, y) > 0.8 ? 'grass' : '';
      if (name && name !== 'cave' && name !== 'grass') { const cell = (y >> 1) * 500 + Math.floor((x + (y >> 1) % 2) / 3); if (taken.has(cell)) name = ''; else taken.add(cell); }
      marks.push(name);
    }
    for (let i = 0; i < Math.ceil(w / TILES) * Math.ceil(h / TILES); i++) this.todo.add(i);
    this.look();
  }

  /** Call after the player has seen something new. */
  look() {
    const across = Math.ceil(this.w / TILES), down = Math.ceil(this.h / TILES);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x;
      if (this.known[i] || (this.seen && !this.seen(x, y))) continue;
      this.known[i] = 1;
      // Soft edges and trees reach a little into the squares around it.
      for (const [a, b] of [[-2, -1], [2, -1], [-2, 4], [2, 4]]) { const u = Math.floor((x + a) / TILES), v = Math.floor((y - b) / TILES); if (u >= 0 && v >= 0 && u < across && v < down) this.todo.add(v * across + u); }
    }
  }
  /** Paints for a few milliseconds, first what is closest to a tile. Returns true if something changed. */
  work(ms: number, near: { x: number; y: number }) {
    if (!this.todo.size) return false;
    const end = performance.now() + ms, across = Math.ceil(this.w / TILES), far = (i: number) => Math.hypot((i % across + 0.5) * TILES - near.x, (Math.floor(i / across) + 0.5) * TILES - near.y);
    for (const i of [...this.todo].sort((a, b) => far(a) - far(b))) { this.todo.delete(i); this.square(i % across, Math.floor(i / across)); if (performance.now() > end) break; }
    return true;
  }
  /** Squares close to the player are ready. */
  ready(near: { x: number; y: number }, reach: number) {
    const across = Math.ceil(this.w / TILES);
    return ![...this.todo].some((i) => Math.abs((i % across + 0.5) * TILES - near.x) < reach && Math.abs((Math.floor(i / across) + 0.5) * TILES - near.y) < reach);
  }

  private kind(x: number, y: number) {
    x = Math.max(0, Math.min(this.w - 1, x)); y = Math.max(0, Math.min(this.h - 1, y));
    const i = y * this.w + x;
    if (!this.known[i]) return 'blank';
    const g = this.ground[i], o = this.solid[i];
    return ROCK.has(o) || CAVE.has(o) || CAVE.has(g) ? 'rock' : SEA.has(g) || SEA.has(o) ? 'sea' : WATER.has(g) || WATER.has(o) ? 'water' : BOG.has(g) || BOG.has(o) ? 'bog' : MUD.has(g) ? 'mud' : ROAD.has(g) ? 'road' : SAND.has(g) ? 'sand' : RICE.has(g) || RICE.has(o) ? 'rice' : TALL.has(g) || TALL.has(o) ? 'tall' : WOODS.has(g) || (this.seen ? TREE.has(o) : o === T.trunk) ? 'woods' : 'grass';
  }
  private square(cx: number, cy: number) {
    const { c } = this, [W, H] = [this.canvas.width, this.canvas.height], [X, Y] = [cx * SQUARE, cy * SQUARE], n = SQUARE + 1, pic = c.createImageData(SQUARE, SQUARE), d = pic.data, wet = (k: string) => k === 'water' || k === 'sea' || k === 'bog', wetAt = new Uint8Array(n * n);
    // One dot more on the left and above, to find where water meets land.
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = X + i - 1, y = Y + j - 1, bend = (q: number) => (cloud(x + q, y - q, 9) - 0.5) * 7, [b3, b91] = [bend(3), bend(91)], line = this.kind(Math.floor((x + b3) / DOTS), Math.floor((y + b91) / DOTS));
      wetAt[j * n + i] = line === 'blank' ? 2 : wet(line) ? 1 : 0;
      if (!i || !j) continue;
      // soft edges: every dot looks a little to the side
      const k = this.kind(Math.floor((x + b3 + (hash(x + 3, y) - 0.5) * 1.6) / DOTS), Math.floor((y + b91 + (hash(x + 91, y) - 0.5) * 1.6) / DOTS)), edge = Math.min(x, y, W - 1 - x, H - 1 - y) + (cloud(x, y, 14) - 0.5) * 12, burn = edge < 12 ? (12 - edge) * 5 : 0;
      const v = (cloud(x, y, 60) - 0.5) * 26 + (cloud(x, y, 7) - 0.5) * 13 + (hash(x, y) > 0.93 ? -12 : 0) + (wet(k) && (y + Math.round(cloud(x, 7, 12) * 4)) % 6 === 0 && hash(x >> 3, y) > 0.45 ? 26 : 0) + (k === 'rice' && (x + y) % 6 < 1 ? -26 : 0) - (k === 'blank' && (x + y) % 22 === 0 ? 9 : 0);
      const at = ((j - 1) * SQUARE + i - 1) * 4;
      COLOR[k].forEach((q, e) => { d[at + e] = Math.round((q + v - burn * (0.8 + e * 0.25)) / 5) * 5; }); d[at + 3] = 255;
      const a = wetAt[j * n + i], [l, u] = [wetAt[j * n + i - 1], wetAt[(j - 1) * n + i]];
      if (x > 0 && y > 0 && ((a !== l && a + l === 1) || (a !== u && a + u === 1))) d.set([98, 72, 66], at);
    }
    c.putImageData(pic, X, Y);
    c.save(); c.beginPath(); c.rect(X, Y, SQUARE, SQUARE); c.clip();
    const dot: Dot = (x, y, a, b, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), a, b); };
    for (let y = Math.max(0, cy * TILES - 1); y < Math.min(this.h, (cy + 1) * TILES + 4); y++) for (let x = Math.max(0, cx * TILES - 2); x < Math.min(this.w, (cx + 1) * TILES + 2); x++) {
      const name = this.marks[y * this.w + x];
      if (name && this.known[y * this.w + x]) MARKS[name](dot, x * DOTS + 2 + Math.round((hash(x, y) - 0.5) * 4), y * DOTS + 3);
    }
    for (const one of this.huts) hut(dot, one);
    c.restore();
  }
}
