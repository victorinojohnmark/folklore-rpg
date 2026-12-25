import { BURROWS } from '../data/burrows';
import { TILE as T } from '../data/tiles';

/** The parts of a Tiled map that the game uses. */
export interface TiledObject {
  id: number; name: string; type: string; x: number; y: number; width: number; height: number;
  rotation: number; visible: boolean; point?: boolean; properties: { name: string; type: string; value: unknown }[];
}
export interface TiledMap {
  width: number; height: number;
  layers: { name: string; type: string; data?: number[]; objects?: TiledObject[]; [key: string]: unknown }[];
  tilesets: { tiles: { id: number }[]; [key: string]: unknown }[];
  [key: string]: unknown;
}

/** The wild land is 4 x 3 large squares. Each one holds one kind of place, and they trade squares in every new world. */
export const WORLD = { columns: 4, rows: 3, cellW: 48, cellH: 40, w: 192, h: 120 };
type Kind = 'edge' | 'cave' | 'swamp' | 'balete' | 'nuno' | 'rice' | 'bamboo' | 'lake' | 'cogon' | 'stones' | 'palms' | 'deep';
const HOME_CELL = 4; // the middle of the west side, next to the village
const OTHERS: Kind[] = ['balete', 'nuno', 'rice', 'bamboo', 'lake', 'cogon', 'stones', 'palms', 'deep'];

/** How each kind of land grows: chance of a tree in each spot, share of bamboo and palms, tall grass, and plants to pick. */
const LAND: Record<Kind, { trees: number; bamboo?: number; palms?: number; tall: number; plants: string[]; meadow?: boolean }> = {
  edge: { trees: 0.5, bamboo: 0.15, tall: 0.34, plants: ['bamboo', 'herbs', 'coconut'] },
  cave: { trees: 0.55, tall: 0.3, plants: ['herbs', 'tamarind'] },
  swamp: { trees: 0.7, tall: 0.45, plants: [] },
  balete: { trees: 0.7, tall: 0.36, plants: ['herbs', 'herbs', 'tamarind'] },
  nuno: { trees: 0.3, tall: 0.24, plants: ['herbs', 'herbs', 'tamarind'], meadow: true },
  rice: { trees: 0.25, palms: 0.3, tall: 0.3, plants: ['rice', 'rice', 'rice', 'rice'], meadow: true },
  bamboo: { trees: 0.85, bamboo: 0.85, tall: 0.32, plants: ['bamboo', 'bamboo', 'bamboo', 'herbs'] },
  lake: { trees: 0.45, palms: 0.5, tall: 0.34, plants: ['coconut', 'coconut', 'crab', 'capiz'] },
  cogon: { trees: 0.12, tall: 0.62, plants: ['herbs', 'rice', 'tamarind'] },
  stones: { trees: 0.5, tall: 0.3, plants: ['tamarind', 'herbs'] },
  palms: { trees: 0.6, palms: 0.85, tall: 0.26, plants: ['coconut', 'coconut', 'coconut', 'bamboo'], meadow: true },
  deep: { trees: 0.95, tall: 0.42, plants: ['tamarind', 'tamarind', 'herbs'] },
};

/** Random numbers that are the same for the same seed. */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Smooth hills and valleys from 0 to 1. `size` is how wide they are, in tiles. */
function hills(seed: number, size: number) {
  const corner = (x: number, y: number) => {
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2246822519);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const [i, j] = [Math.floor(x / size), Math.floor(y / size)], [u, v] = [ease(x / size - i), ease(y / size - j)];
    const top = corner(i, j) * (1 - u) + corner(i + 1, j) * u, low = corner(i, j + 1) * (1 - u) + corner(i + 1, j + 1) * u;
    return top * (1 - v) + low * v;
  };
}

/** Which place goes in which square. The cave is never close to the village. */
export function arrange(random: () => number): Kind[] {
  const cells: Kind[] = Array(WORLD.columns * WORLD.rows).fill('deep');
  const free = cells.map((_, i) => i).filter((i) => i !== HOME_CELL);
  const take = (ok: (column: number) => boolean) => {
    const choices = free.filter((i) => ok(i % WORLD.columns));
    const cell = choices[Math.floor(random() * choices.length)];
    free.splice(free.indexOf(cell), 1);
    return cell;
  };
  cells[HOME_CELL] = 'edge';
  cells[take((c) => c >= 2)] = 'cave';
  cells[take((c) => c >= 1)] = 'swamp';
  for (const kind of OTHERS) cells[take(() => true)] = kind;
  return cells;
}

/** Builds the whole wild land as a Tiled map. The same seed always gives the same land. `swamp` is the hand-made swamp map. */
export function makeWorld(seed: number, swamp: TiledMap): TiledMap {
  const { w: W, h: H, cellW, cellH, columns } = WORLD;
  const random = seededRandom(seed), cells = arrange(random);
  const between = (a: number, b: number) => a + Math.floor(random() * (b - a + 1));
  const ground: number[] = Array(W * H).fill(T.forest), solid: number[] = Array(W * H).fill(0);
  const solidIds = new Set(swamp.tilesets[0].tiles.map((t) => t.id + 1));
  /** 1: keep clear of trees. 2: also closed for roads. */
  const keep = new Uint8Array(W * H);
  const objects: TiledObject[] = [];
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
  const at = (x: number, y: number) => y * W + x;
  const fill = (layer: number[], x: number, y: number, w: number, h: number, id: number) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inside(i, j)) layer[at(i, j)] = id;
  };
  const reserve = (x: number, y: number, w: number, h: number, level = 1) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inside(i, j)) keep[at(i, j)] = Math.max(keep[at(i, j)], level);
  };
  const put = (x: number, y: number, id: number) => { fill(solid, x, y, 1, 1, id); reserve(x, y, 1, 1, 2); };
  /** x, y, w and h are in tiles. With no size it is a point. */
  const add = (type: string, name: string, x: number, y: number, w = 0, h = 0, props: Record<string, unknown> = {}) => objects.push({
    id: objects.length + 1, name, type, ...(w ? {} : { point: true }), x: x * 16, y: y * 16, width: w * 16, height: h * 16, rotation: 0, visible: true,
    properties: Object.entries(props).map(([key, value]) => ({ name: key, type: typeof value, value })),
  });

  // ---- The ground. Borders between kinds of land are wavy ----
  const bendX = hills(seed + 1, 17), bendY = hills(seed + 2, 17), rough = hills(seed + 3, 6), wide = hills(seed + 4, 13);
  const kindAt = (x: number, y: number): Kind => {
    const cx = Math.max(0, Math.min(columns - 1, Math.floor((x + (bendX(x, y) - 0.5) * 26) / cellW)));
    const cy = Math.max(0, Math.min(WORLD.rows - 1, Math.floor((y + (bendY(x, y) - 0.5) * 24) / cellH)));
    return cells[cy * columns + cx];
  };
  const kinds = Array.from({ length: W * H }, (_, i) => kindAt(i % W, Math.floor(i / W)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const land = LAND[kinds[at(x, y)]], n = random();
    if (land.meadow) ground[at(x, y)] = n < 0.05 ? T.flowers : n < 0.35 ? T.grass2 : T.grass;
    else ground[at(x, y)] = n < 0.28 ? T.forest2 : n < 0.31 ? T.forestFlowers : T.forest;
    if (rough(x, y) * 0.6 + wide(x, y) * 0.4 < land.tall && n < 0.7 && !land.meadow) ground[at(x, y)] = T.tallGrass;
  }

  // ---- The swamp: the hand-made map, with a ragged shore around it ----
  const hubs: { x: number; y: number }[] = [];
  const swampCell = cells.indexOf('swamp');
  const sx = (swampCell % columns) * cellW, sy = [4, 43, 82][Math.floor(swampCell / columns)];
  const layerOf = (name: string) => swamp.layers.find((l) => l.name === name)!;
  for (let y = sy; y < sy + swamp.height + 4; y++) for (let x = sx - 5; x < sx + swamp.width + 5; x++) {
    const out = Math.max(sx - x, x - (sx + swamp.width - 1), y - (sy + swamp.height - 1));
    if (!inside(x, y) || out > rough(x, y) * 6 - 0.5) continue;
    ground[at(x, y)] = T.bog;
    keep[at(x, y)] = 2;
  }
  for (let y = 0; y < swamp.height; y++) for (let x = 0; x < swamp.width; x++) {
    ground[at(sx + x, sy + y)] = layerOf('ground').data![y * swamp.width + x];
    solid[at(sx + x, sy + y)] = layerOf('solid').data![y * swamp.width + x];
    keep[at(sx + x, sy + y)] = 2;
  }
  for (const o of layerOf('things').objects!) if ((o.type !== 'point' && o.type !== 'exit') || o.name.startsWith('from-roots') || o.name === 'to-roots') objects.push({ ...o, id: objects.length + 1, x: o.x + sx * 16, y: o.y + sy * 16 });
  for (let x = 17; x < 32; x++) if (x !== 23 && x !== 24) solid[at(sx + x, sy)] = T.bush; // one way in, between the bushes
  add('gate', 'root-gate', sx + 23, sy, 2, 1);
  add('region', 'swamp', sx, sy + 1, swamp.width, swamp.height - 1);
  put(sx + 20, sy - 1, T.sign); // low enough to leave room for a road above it
  add('look', 'swamp-sign', sx + 20.5, sy - 0.5);
  add('place', 'swamp', sx + 24, sy + 0.5);
  add('point', 'swamp-edge', sx + 24, sy - 1.4); // the kalesa stops here
  reserve(sx + 17, sy - 3, 15, 3);
  hubs[swampCell] = { x: sx + 23, y: sy - 2 };

  // ---- A river from north to south. It never runs through the swamp ----
  const riverColumn = [1, 2, 3].filter((c) => cells[c] !== undefined)[Math.floor(random() * 3)];
  for (let y = 0; y < H; y++) {
    const middle = riverColumn * cellW + (wide(3, y) - 0.5) * 22 + (rough(9, y) - 0.5) * 5;
    for (let x = Math.round(middle - 2); x < middle + 1.6 + rough(40, y); x++) if (inside(x, y) && keep[at(x, y)] < 2) { ground[at(x, y)] = T.water; keep[at(x, y)] = 1; }
  }

  // ---- One special place in each square ----
  /** Clears a round space and makes it dry. */
  const clearing = (x: number, y: number, rx: number, ry: number) => {
    for (let j = Math.floor(y - ry); j <= y + ry; j++) for (let i = Math.floor(x - rx); i <= x + rx; i++) {
      if (!inside(i, j) || ((i - x) / rx) ** 2 + ((j - y) / ry) ** 2 > 1 || keep[at(i, j)] === 2) continue;
      if (ground[at(i, j)] === T.water) ground[at(i, j)] = T.forest;
      keep[at(i, j)] = 1;
    }
  };
  cells.forEach((kind, cell) => {
    if (kind === 'swamp') return;
    const x = (cell % columns) * cellW + cellW / 2 + between(-7, 7), y = Math.floor(cell / columns) * cellH + cellH / 2 + between(-5, 5);
    hubs[cell] = { x, y };
    if (kind === 'edge') {
      hubs[cell] = { x: 6, y: 60 };
      clearing(5, 60, 6, 4);
      put(5, 57, T.sign);
      add('look', 'forest-sign', 5.5, 57.5);
    } else if (kind === 'cave') {
      clearing(x, y, 12, 9);
      // A hill of dark rock with the mouth of the cave in front.
      for (let j = -9; j < 0; j++) for (let i = -9; i <= 9; i++) {
        const edge = 7.4 - Math.max(0, -j - 5) ** 1.6; // the same shape as the picture "cave-hill"
        if (Math.abs(i) > edge) continue;
        put(x + i, y + j, j >= -3 ? T.caveWall : T.caveTop);
      }
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { solid[at(x + i, y - 2 + j)] = 0; ground[at(x + i, y - 2 + j)] = T.caveDoor; }
      add('exit', 'to-cave', x, y - 2, 2, 1.5, { to: 'cave-entrance', at: 'from-forest' });
      add('point', 'from-cave', x + 1, y + 2);
      put(x + 4, y + 1, T.sign); add('look', 'cave-sign', x + 4.5, y + 1.5);
      put(x - 4, y + 2, T.campfire); add('look', 'campfire', x - 3.5, y + 2.5);
      add('place', 'cave', x + 1, y);
      hubs[cell] = { x, y: y + 3 };
    } else if (kind === 'balete') {
      clearing(x, y + 1, 8, 6);
      put(x, y, T.balete); put(x - 1, y, T.wall); put(x + 1, y, T.wall);
      add('look', 'old-balete', x + 0.5, y + 0.5); add('point', 'from-balete', x + 0.5, y + 2.2);
      add('place', 'balete', x + 0.5, y + 0.5);
      hubs[cell] = { x, y: y + 3 };
    } else if (kind === 'nuno') {
      clearing(x, y, 7, 5);
      put(x, y - 1, T.mound);
      for (const [i, j] of [[-2, -2], [2, -2], [-3, 1], [3, 1]]) put(x + i, y + j, T.bush);
      fill(ground, x - 1, y, 3, 2, T.flowers);
      add('look', 'nuno', x + 0.5, y - 0.5); add('place', 'nuno', x + 0.5, y - 0.5);
      hubs[cell] = { x, y: y + 3 };
    } else if (kind === 'rice') {
      clearing(x, y, 15, 9);
      for (const [i, j] of [[-12, -7], [2, -7], [-12, 3], [2, 3]]) { fill(ground, x + i, y + j, 10, 5, T.rice); reserve(x + i, y + j, 10, 5); }
      add('event', 'tikbalang-sighting', x - 13, y - 8, 26, 17, { showX: (x + 7) * 16, showY: (y - 4) * 16 });
      add('place', 'rice', x, y);
    } else if (kind === 'lake') {
      clearing(x, y, 14, 9);
      for (let j = -8; j <= 8; j++) for (let i = -13; i <= 13; i++) {
        const d = (i / 11) ** 2 + (j / 6) ** 2 + (rough(x + i, y + j) - 0.5) * 0.5;
        if (d < 1.35) ground[at(x + i, y + j)] = d < 1 ? T.water : T.sand;
        if (d < 1) keep[at(x + i, y + j)] = 2;
      }
      add('place', 'lake', x, y + 8);
      hubs[cell] = { x, y: y + 9 };
    } else if (kind === 'stones') {
      clearing(x, y, 8, 6);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.35; put(Math.round(x + Math.cos(a) * 6), Math.round(y + Math.sin(a) * 4), T.rock); }
      put(x, y - 1, T.crystal); put(x - 1, y - 1, T.rock); put(x + 1, y - 1, T.rock);
      add('look', 'stone-circle', x + 0.5, y - 0.5); add('point', 'from-ruins', x + 0.5, y + 2.2); add('place', 'stones', x + 0.5, y);
      hubs[cell] = { x, y: y + 1 };
    } else if (kind === 'bamboo' || kind === 'palms' || kind === 'deep') {
      clearing(x, y, 6, 4);
      put(x, y - 1, T.campfire); add('look', 'campfire', x + 0.5, y - 0.5);
      add('prop', 'leaf-pot', x + 3.5, y); put(x + 3, y - 1, T.wall);
      add('place', kind, x + 0.5, y - 0.5);
      hubs[cell] = { x, y: y + 1 };
    } else {
      clearing(x, y, 5, 4);
      add('place', kind, x, y);
    }
    const burrow = BURROWS.find(({ land }) => land === kind);
    if (!burrow) return;
    // A small rocky hill north of the place. Its door is two tiles wide.
    clearing(x + 0.5, y - 5, 7, 5);
    for (let j = -8; j <= -5; j++) for (let i = -2; i <= 3; i++) if (j < -5 || i < 0 || i > 1) put(x + i, y + j, T.wall);
    fill(ground, x, y - 5, 2, 1, T.path); reserve(x, y - 5, 2, 1, 2);
    add('prop', 'burrow', x + 1, y - 4);
    add('exit', `to-${burrow.area}`, x, y - 5, 2, 0.7, { to: burrow.area, at: 'from-forest' });
    add('point', `from-${burrow.area}`, x + 1, y - 2.6);
  });

  // ---- Roads. Every square is joined to the others, and bridges are made where a road meets the river ----
  const road = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const cost = new Float64Array(W * H).fill(Infinity), before = new Int32Array(W * H).fill(-1), queue = new MinQueue();
    const start = at(from.x, from.y), end = at(to.x, to.y);
    cost[start] = 0;
    queue.push(start, 0);
    while (queue.size) {
      const here = queue.pop();
      if (here === end) break;
      const [x, y] = [here % W, Math.floor(here / W)];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [nx, ny] = [x + dx, y + dy];
        if (nx < 2 || ny < 1 || nx > W - 4 || ny > H - 4) continue;
        // Roads are two tiles wide, so all four tiles must be free.
        const four = [at(nx, ny), at(nx + 1, ny), at(nx, ny + 1), at(nx + 1, ny + 1)];
        if (four.some((i) => keep[i] === 2 || solid[i])) continue;
        const next = four[0], g = ground[next];
        const step = g === T.path || g === T.bridge ? 0.35 : four.some((i) => ground[i] === T.water) ? 7 : g === T.rice ? 6 : 1 + rough(nx, ny) * 3.5;
        if (cost[here] + step >= cost[next]) continue;
        cost[next] = cost[here] + step;
        before[next] = here;
        queue.push(next, cost[next]);
      }
    }
    if (before[end] < 0) return false;
    for (let here = end; here >= 0; here = before[here]) for (const i of [here, here + 1, here + W, here + W + 1]) {
      ground[i] = ground[i] === T.water || ground[i] === T.bridge ? T.bridge : T.path;
      keep[i] = Math.max(keep[i], 1);
    }
    return true;
  };
  const links: [number, number][] = [];
  cells.forEach((_, i) => {
    if (i === swampCell) return;
    if (i % columns < columns - 1 && i + 1 !== swampCell) links.push([i, i + 1]);
    if (i + columns < cells.length && i + columns !== swampCell) links.push([i, i + columns]);
  });
  for (let i = links.length - 1; i > 0; i--) { const j = between(0, i); [links[i], links[j]] = [links[j], links[i]]; }
  const group = cells.map((_, i) => i);
  let extra = 2; // a few more roads, so there is more than one way around
  for (const [a, b] of links) {
    if (group[a] === group[b] && extra-- <= 0) continue;
    if (!road(hubs[a], hubs[b])) continue;
    const old = group[b];
    group.forEach((g, i) => { if (g === old) group[i] = group[a]; });
  }
  const besideSwamp = [swampCell - columns, swampCell % columns ? swampCell - 1 : -1, swampCell % columns < columns - 1 ? swampCell + 1 : -1].filter((i) => i >= 0);
  if (!besideSwamp.some((i) => road(hubs[i], hubs[swampCell]))) road(hubs[HOME_CELL], hubs[swampCell]);

  // The first fight teaches the controls. It waits on the way out of the home square.
  add('fight', 'first-fight', 24, 45, 1, 32);

  // ---- The way home ----
  fill(ground, 0, 60, 8, 2, T.path);
  reserve(0, 59, 8, 4);
  add('point', 'spawn', 2.5, 61); add('point', 'from-village', 2.5, 61);
  add('exit', 'to-village', 0, 60, 1, 2, { to: 'village', at: 'from-forest' });
  add('place', 'village', 1, 61);

  // ---- Trees ----
  const nearKept = (x: number, y: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => inside(x + i, y + j) && keep[at(x + i, y + j)]);
  for (let y = 3; y < H - 2; y += 3) for (let x = 2; x < W - 2; x += 3) {
    const [tx, ty] = [x + between(0, 1), y + between(0, 1)], land = LAND[kinds[at(tx, ty)]];
    const chance = land.trees * (0.45 + wide(tx + 50, ty + 50) * 1.1), n = random();
    if (random() > chance || nearKept(tx, ty) || solid[at(tx, ty)]) continue;
    solid[at(tx, ty)] = n < (land.bamboo ?? 0.12) ? T.bamboo : n < (land.bamboo ?? 0.12) + (land.palms ?? 0) ? T.palmTrunk : n > 0.96 ? T.rock : T.trunk;
  }
  for (let x = 0; x < W; x++) for (const y of [0, H - 1]) if (ground[at(x, y)] !== T.water) solid[at(x, y)] = x % 2 ? T.wall : T.trunk;
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) if (x || y < 59 || y > 62) solid[at(x, y)] = y % 2 ? T.wall : T.trunk;

  // ---- Plants and treasure, only where the player can walk ----
  const open = (i: number) => !solidIds.has(ground[i]) && !solidIds.has(solid[i]);
  const reached = new Uint8Array(W * H), todo = [at(2, 61)];
  while (todo.length) {
    const i = todo.pop()!;
    if (reached[i] || !open(i) || (i >= at(0, sy) && keep[i] === 2 && i % W >= sx && i % W < sx + swamp.width && Math.floor(i / W) >= sy && Math.floor(i / W) < sy + swamp.height)) continue;
    reached[i] = 1;
    if (i % W) todo.push(i - 1);
    if (i % W < W - 1) todo.push(i + 1);
    todo.push(i - W, i + W);
  }
  const taken: [number, number][] = objects.filter((o) => !['region', 'event', 'fight'].includes(o.type)).map((o) => [o.x / 16, o.y / 16]);
  const scatter = (kind: Kind, cell: number, ok: (ground: number) => boolean) => {
    for (let tries = 0; tries < 400; tries++) {
      const x = (cell % columns) * cellW + between(2, cellW - 3), y = Math.floor(cell / columns) * cellH + between(3, cellH - 4), i = at(x, y);
      if (!reached[i] || kinds[i] !== kind || !ok(ground[i]) || taken.some(([a, b]) => Math.hypot(a - x, b - y) < 5)) continue;
      taken.push([x, y]);
      return { x: x + 0.5, y: y + 0.5 };
    }
    return null;
  };
  const offRoad = (g: number) => g !== T.path && g !== T.bridge;
  cells.forEach((kind, cell) => {
    for (const item of LAND[kind].plants) {
      const spot = scatter(kind, cell, (g) => (item === 'rice' && kind === 'rice' ? g === T.rice : item === 'crab' || item === 'capiz' ? g === T.sand : offRoad(g)));
      if (spot) add('gather', item, spot.x, spot.y);
    }
  });
  for (const kind of ['deep', 'cogon', 'stones', 'lake', 'bamboo'] as const) {
    const spot = random() < 0.8 ? scatter(kind, cells.indexOf(kind), offRoad) : null;
    if (spot) add('treasure', 'old-chest', spot.x, spot.y, 0, 0, { coins: between(8, 20) });
  }

  for (let i = 0; i < W * H; i++) if (ground[i] === T.path && (i * 37) % 5 === 0) ground[i] = T.path2;
  const layer = (id: number, name: string, data: number[]) => ({ id, name, type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible: true, data });
  return {
    ...swamp, width: W, height: H, nextobjectid: objects.length + 1,
    layers: [layer(1, 'ground', ground), layer(2, 'solid', solid), layer(3, 'above', Array(W * H).fill(0)),
      { id: 4, name: 'things', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects }],
  };
}

/** Gives back the entry with the smallest cost first. */
class MinQueue {
  private readonly ids: number[] = [];
  private readonly costs: number[] = [];

  get size() {
    return this.ids.length;
  }
  push(id: number, cost: number) {
    let i = this.ids.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (this.costs[up] <= cost) break;
      this.ids[i] = this.ids[up];
      this.costs[i] = this.costs[up];
      i = up;
    }
    this.ids[i] = id;
    this.costs[i] = cost;
  }
  pop(): number {
    const first = this.ids[0], id = this.ids.pop()!, cost = this.costs.pop()!, n = this.ids.length;
    if (!n) return first;
    let i = 0;
    for (let next = 1; next < n; next = i * 2 + 1) {
      if (next + 1 < n && this.costs[next + 1] < this.costs[next]) next++;
      if (this.costs[next] >= cost) break;
      this.ids[i] = this.ids[next];
      this.costs[i] = this.costs[next];
      i = next;
    }
    this.ids[i] = id;
    this.costs[i] = cost;
    return first;
  }
}
