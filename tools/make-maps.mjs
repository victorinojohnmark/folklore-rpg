// Writes the first version of each Tiled map. Run with: npm run maps
// Existing maps are kept, so work done in Tiled is safe. Use --force to overwrite them.
import { existsSync, writeFileSync } from 'node:fs';
import { COLS, ROWS, SOLID, T } from './tiles.mjs';

const force = process.argv.includes('--force');

class MapBuilder {
  objects = [];
  constructor(w, h, base) {
    Object.assign(this, { w, h });
    const blank = (id = 0) => Array(w * h).fill(id);
    this.ground = blank(T[base]);
    this.solid = blank();
    this.above = blank();
  }
  fill(layer, x, y, w, h, name) {
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this[layer][j * this.w + i] = name ? T[name] : 0;
  }
  put(x, y, name) { this.fill('solid', x, y, 1, 1, name); }
  isFree(x, y) { return !this.solid[y * this.w + x]; }
  tree(x, y) { this.put(x, y, 'trunk'); if (y > 0) this.fill('above', x, y - 1, 1, 1, 'leaves'); }
  bamboo(x, y) { this.put(x, y, 'bamboo'); if (y > 0) this.fill('above', x, y - 1, 1, 1, 'bambooTop'); }
  palm(x, y) {
    this.put(x, y, 'palmTrunk');
    [1, 2, 3].forEach((n, i) => {
      this.fill('above', x - 1 + i, y - 2, 1, 1, `palm${n}`);
      this.fill('above', x - 1 + i, y - 1, 1, 1, `palm${n + 3}`);
    });
  }
  /** A bahay kubo, 8 tiles wide with the door on the 4th tile. The game draws one large picture over it. */
  hut(x, y, w, doorX) {
    for (let j = 0; j < 3; j++) {
      const layer = 'solid';
      this.fill(layer, x, y + j, w, 1, 'roof');
      this.fill(layer, x, y + j, 1, 1, 'roofL');
      this.fill(layer, x + w - 1, y + j, 1, 1, 'roofR');
    }
    this.fill('solid', x, y + 3, w, 1, 'wall');
    this.put(x + 1, y + 3, 'window');
    this.put(x + w - 2, y + 3, 'window');
    this.put(doorX, y + 3, 'door');
  }
  /** Adds an object. x, y, w and h are in tiles; with no size it is a point. */
  add(type, name, x, y, { w = 0, h = 0, ...props } = {}) {
    this.objects.push({
      id: this.objects.length + 1, name, type, ...(w ? {} : { point: true }),
      x: x * 16, y: y * 16, width: w * 16, height: h * 16, rotation: 0, visible: true,
      properties: Object.entries(props).map(([key, value]) => ({ name: key, type: typeof value === 'string' ? 'string' : typeof value, value })),
    });
  }
  /** A large picture. x and y are the middle of its bottom edge; `solid` is the part that blocks the player. */
  prop(name, x, y, ...solid) {
    this.add('prop', name, x, y);
    for (const area of solid) this.fill('solid', ...area, 'wall');
  }
  save(name) {
    this.ground = this.ground.map((id, i) => (id === T.path && (i * 37) % 5 === 0 ? T.path2 : id));
    const path = new URL(`../public/assets/maps/${name}.tmj`, import.meta.url);
    if (existsSync(path) && !force) return console.log(`Kept ${name}`);
    const { w, h } = this;
    const layer = (id, key) => ({ id, name: key, type: 'tilelayer', x: 0, y: 0, width: w, height: h, opacity: 1, visible: true, data: this[key] });
    writeFileSync(path, JSON.stringify({
      type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down',
      infinite: false, compressionlevel: -1, width: w, height: h, tilewidth: 16, tileheight: 16,
      nextlayerid: 5, nextobjectid: this.objects.length + 1,
      layers: [layer(1, 'ground'), layer(2, 'solid'), layer(3, 'above'),
        { id: 4, name: 'things', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: this.objects }],
      tilesets: [{
        firstgid: 1, name: 'placeholder', image: '../tiles/placeholder.png', imagewidth: COLS * 16, imageheight: ROWS * 16,
        tilewidth: 16, tileheight: 16, columns: COLS, tilecount: COLS * ROWS, margin: 0, spacing: 0,
        tiles: [...SOLID].sort((a, b) => a - b).map((id) => ({ id: id - 1, properties: [{ name: 'collides', type: 'bool', value: true }] })),
      }],
    }));
    console.log(`Wrote ${name}`);
  }
}

// ---- Village ----
{
  const m = new MapBuilder(48, 36, 'grass');
  for (let i = 0; i < 48 * 36; i++) if ((i * 7919) % 19 === 0) m.ground[i] = T.flowers;
  for (let i = 0; i < 48 * 36; i++) if (m.ground[i] === T.grass && (i * 31) % 7 < 2) m.ground[i] = T.grass2;
  // The shore steps east as it goes south.
  for (let y = 0; y < 36; y++) { const e = 4 + Math.max(0, Math.floor((y - 13) / 3)); m.fill('ground', 0, y, Math.min(e, 10), 1, 'water'); m.fill('ground', Math.min(e, 10), y, 2, 1, 'sand'); }
  m.fill('ground', 2, 20, 5, 2, 'dock');
  m.prop('boat-brown', 2.6, 19.4); m.prop('boat-red', 4.2, 27.6);
  // Roads.
  m.fill('ground', 22, 0, 3, 34, 'path'); m.fill('ground', 7, 20, 41, 3, 'path'); m.fill('ground', 20, 18, 7, 6, 'path');
  m.fill('ground', 14, 18, 2, 3, 'path'); m.fill('ground', 40, 17, 2, 4, 'path'); m.fill('ground', 31, 18, 3, 3, 'path');
  // Homes and the store.
  m.prop('kubo', 15, 18, [12, 13, 6, 4], [12, 17, 2, 1], [16, 17, 2, 1]);
  m.prop('long-hut', 41, 16.5, [38, 11, 6, 5]);
  m.prop('long-hut', 16.5, 9.5, [14, 4, 6, 5]);
  m.prop('store', 31, 18, [27, 12, 8, 4], [27, 16, 2, 2], [34, 16, 1, 2]);
  m.prop('store-counter', 31.7, 18.6, [29, 17, 5, 1]);
  m.prop('long-hut', 42, 33, [39, 27, 6, 5]);
  // Gardens, wells and signs.
  m.prop('garden-bush', 9.5, 11, [8, 8, 4, 3]); m.prop('garden-bush', 29.5, 9, [28, 6, 4, 3]); m.prop('garden-bush', 14.5, 31, [13, 28, 4, 3]);
  m.prop('stone-well', 28.5, 26.4, [27, 25, 3, 1]);
  m.prop('notice', 25.8, 17.6, [25, 17, 2, 1]);
  m.prop('leaf-pot', 11, 18.6, [10, 18, 1, 1]); m.prop('leaf-pot', 19, 18.6, [18, 18, 1, 1]); m.prop('leaf-pot', 36, 18.4, [35, 18, 1, 1]);
  m.prop('leaf-pot', 44.8, 17.4, [44, 17, 1, 1]);
  // Fences, in pieces about two tiles wide.
  for (const [x, y] of [[9, 19], [28, 24.6], [30, 24.6], [33, 24.6], [35, 24.6], [12, 25], [14, 25], [18, 25], [26, 11], [26, 8], [37, 18.6], [19, 12], [10, 14]]) m.prop('wood-fence', x, y, [Math.floor(x - 0.8), Math.ceil(y) - 1, 2, 1]);
  // Rice field.
  m.fill('ground', 28, 28, 9, 5, 'rice'); m.fill('solid', 28, 33, 9, 1, 'fence');
  for (const [x, y] of [[19, 31], [27, 14], [36, 9], [45, 25], [10, 6], [45, 11]]) m.prop('big-palm', x + 0.5, y + 1, [x, y, 1, 1]);
  for (const [x, y] of [[8, 16], [21, 8], [26, 31], [37, 26], [20, 27], [38, 33], [12, 33]]) m.prop('small-palm', x + 0.5, y + 1, [x, y, 1, 1]);
  for (const [x, y] of [[13, 23], [32, 26]]) m.put(x, y, 'banana');
  for (let x = 6; x < 48; x++) { if (x < 22 || x > 24) m.tree(x, 1); if (x > 11) m.tree(x, 35); }
  for (let y = 2; y < 35; y++) if (y < 19 || y > 23) m.tree(47, y);
  m.put(45, 19, 'sign');
  m.add('point', 'spawn', 15, 19.4); m.add('point', 'home', 15, 19.2);
  m.add('gate', 'north-rocks', 22, 2, { w: 3, h: 1 });
  m.add('exit', 'to-mountain', 22, 0, { w: 3, h: 0.8, to: 'mountain', at: 'from-village' }); m.add('point', 'from-mountain', 23.5, 4.5);
  m.add('point', 'from-forest', 45.5, 21.5);
  m.add('exit', 'to-forest', 47, 20, { w: 1, h: 3, to: 'forest', at: 'from-village' });
  m.add('npc', 'aling-rosa', 38.5, 18.8); m.add('npc', 'aling-nena', 31.5, 16.95);
  m.add('npc', 'mang-tomas', 31.5, 27.5); m.add('npc', 'totoy', 25.5, 23.5);
  m.add('look', 'home', 15, 17.4); m.add('look', 'well', 28.5, 25.6); m.add('look', 'village-sign', 45.5, 19.5); m.add('look', 'boat', 2.8, 19.5);
  m.save('village');
}

// The forest is made by the game on every trip: src/systems/worldgen.ts. It puts this swamp inside.

// ---- Swamp: muddy islands joined by wooden walkways ----
{
  const m = new MapBuilder(48, 36, 'bog');
  const islands = [[24, 5, 7.5, 5], [24, 17.5, 8, 4.8], [6, 18, 5, 6], [41, 17.5, 5.5, 7], [23, 30, 10, 4.5]];
  const island = (x, y, grow = 0) => islands.some(([cx, cy, rx, ry]) =>
    ((x + 0.5 - cx) / (rx + grow)) ** 2 + ((y + 0.5 - cy) / (ry + grow)) ** 2 <= 1 + (((x * 7 + y * 11) % 5) - 2) * 0.03);
  for (let y = 0; y < 36; y++) for (let x = 0; x < 48; x++) if (island(x, y)) m.fill('ground', x, y, 1, 1, (x * 31 + y * 17) % 7 < 2 ? 'mud2' : 'mud');
  const walks = [[23, 0, 2, 3], [23, 8, 2, 7], [9, 17, 9, 2], [30, 17, 8, 2], [23, 20, 2, 7], [40, 22, 2, 8], [31, 29, 11, 2]];
  for (const w of walks) m.fill('ground', ...w, 'dock');
  const nearWalk = (x, y) => walks.some(([a, b, w, h]) => x >= a - 1 && x <= a + w && y >= b - 1 && y <= b + h + 1);
  const keep = [[24, 17], [5, 15], [42, 14], [18, 31], [27, 5], [20, 4]];
  for (let y = 2; y < 36; y++) for (let x = 0; x < 48; x++) {
    const n = Math.floor(Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 * 100);
    if (nearWalk(x, y) || keep.some(([a, b]) => Math.hypot(x - a, y - b) < 3)) continue;
    if (!island(x, y)) { if (n < 7) m.put(x, y, 'mangrove'); else if (n < 15) m.put(x, y, 'lily'); else if (n < 21 && island(x, y, 1.5)) m.put(x, y, 'reeds'); }
    else if (n < 6) m.put(x, y, 'mangrove');
  }
  m.put(27, 4, 'campfire'); m.put(20, 3, 'sign'); m.put(26, 15, 'rock'); m.put(21, 15, 'rock');
  m.add('point', 'spawn', 24, 4); m.add('point', 'from-forest', 24, 3);
  m.add('look', 'swamp-campfire', 27.5, 4.5); m.add('look', 'swamp-post', 20.5, 3.5);
  m.add('npc', 'white-lady', 24.5, 16.8);
  m.add('fight', 'light-1', 3, 16, { w: 5, h: 2 }); m.add('fight', 'light-2', 39, 15, { w: 5, h: 2 }); m.add('fight', 'light-3', 16, 31, { w: 4, h: 2 });
  for (const [item, spots] of Object.entries({ capiz: [[7, 21], [43, 20], [27, 31], [20, 6]], crab: [[4, 20], [38, 19], [29, 29], [21, 28]] }))
    for (const [x, y] of spots) { m.put(x, y, null); m.add('gather', item, x + 0.5, y + 0.5); }
  m.save('swamp');
}

// ---- The hidden city of the engkanto ----
{
  const m = new MapBuilder(36, 28, 'garden');
  m.fill('ground', 10, 11, 16, 8, 'marble');
  for (const [x, y, w, h] of [[17, 19, 2, 9], [4, 13, 6, 2], [26, 13, 6, 2], [4, 13, 2, 9], [30, 13, 2, 9]]) m.fill('ground', x, y, w, h, 'marble');
  for (let y = 12; y < 19; y += 2) for (let x = 11; x < 26; x += 2) m.fill('ground', x, y, 1, 1, 'marble2');
  m.fill('solid', 13, 7, 10, 3, 'wall'); m.put(17, 9, 'palace');
  for (const [x, y] of [[10, 11], [25, 11], [10, 18], [25, 18], [16, 22], [19, 22], [3, 16], [32, 16]]) m.put(x, y, 'lamp');
  m.put(22, 15, 'feast'); m.put(21, 15, 'wall'); m.put(23, 15, 'wall');
  for (let x = 0; x < 36; x += 2) { m.put(x, 1, 'silverTree'); if (x < 16 || x > 19) m.put(x, 27, 'silverTree'); m.fill('solid', x + 1, 0, 1, 1, 'wall'); m.fill('solid', x + 1, 1, 1, 1, 'wall'); if (x < 16 || x > 19) m.fill('solid', x + 1, 27, 1, 1, 'wall'); }
  for (let y = 3; y < 27; y += 2) for (const x of [0, 35]) { m.put(x, y, 'silverTree'); m.put(x, y - 1, 'wall'); }
  for (const x of [0, 35]) m.put(x, 26, 'wall');
  m.put(16, 27, 'wall'); m.put(19, 27, 'wall');
  for (const [x, y] of [[4, 5], [8, 8], [28, 6], [31, 9], [8, 22], [13, 24], [23, 24], [27, 21], [7, 17], [28, 17]]) m.put(x, y, 'silverTree');
  m.add('point', 'spawn', 18, 24.5); m.add('point', 'from-balete', 18, 24.5);
  m.add('exit', 'to-forest', 17, 27.2, { w: 2, h: 0.8, to: 'forest', at: 'from-balete' });
  m.add('npc', 'engkantada', 18, 12.4);
  m.add('npc', 'totoy-west', 5.5, 10.6); m.add('npc', 'totoy-south', 5.5, 23.4); m.add('npc', 'totoy-east', 30.5, 23.4);
  m.add('look', 'feast', 22.5, 15.5);
  m.save('hidden-city');
}

// ---- Dungeon rooms. Most are about one screen. Their places are in src/data/dungeon.ts ----
const CAVE = { floor: 'caveFloor', other: 'cave2', some: 'rubble', top: 'caveTop', wall: 'caveWall', way: 'path' };
const TREE = { floor: 'woodFloor', other: 'woodFloor2', some: 'woodFloor', top: 'barkTop', wall: 'barkWall', way: 'woodFloor2' };
const BRANCH = { floor: 'leafFloor', other: 'leafFloor', some: 'leafFloor', top: 'sky', wall: 'sky', way: 'woodFloor' };
/** `closed` are the ways out of the endless hall: they look like exits, but the game decides where they lead. */
function room(openings, { w = 30, h = 17, closed = [], look = CAVE } = {}) {
  const m = new MapBuilder(w, h, look.floor);
  const [cx, cy] = [Math.floor(w / 2) - 1, Math.floor(h / 2)]; // the middle of each side
  for (let i = 0; i < w * h; i++) if ((i * 7919) % 17 === 0) m.ground[i] = T[look.some]; else if ((i * 31) % 9 === 0) m.ground[i] = T[look.other];
  m.fill('solid', 0, 0, w, 1, look.top); m.fill('solid', 0, 1, w, 1, look.wall);
  m.fill('solid', 0, h - 1, w, 1, look.top);
  m.fill('solid', 0, 0, 1, h, look.top); m.fill('solid', w - 1, 0, 1, h, look.top);
  const sides = {
    north: { hole: [cx, 0, 2, 2], exit: [cx, 0, 2, 1], point: [cx + 1, 3.2] },
    south: { hole: [cx, h - 1, 2, 1], exit: [cx, h - 0.6, 2, 0.6], point: [cx + 1, h - 2.2] },
    west: { hole: [0, cy, 1, 2], exit: [0, cy, 0.7, 2], point: [2.2, cy + 1] },
    east: { hole: [w - 1, cy, 1, 2], exit: [w - 0.7, cy, 0.7, 2], point: [w - 3, cy + 1] },
  };
  for (const [side, [to, at]] of Object.entries(openings)) {
    const { hole, exit, point } = sides[side];
    m.fill('solid', ...hole, null);
    m.fill('ground', ...hole, look.way);
    m.add('exit', side, exit[0], exit[1], { w: exit[2], h: exit[3], to, at });
    m.add('point', `from-${to}`, ...point);
  }
  for (const side of closed) {
    const { hole, exit, point } = sides[side];
    m.fill('solid', ...hole, null);
    m.fill('ground', ...hole, 'path');
    m.add('lost', side, exit[0], exit[1], { w: exit[2], h: exit[3] });
    m.add('point', `at-${side}`, ...point);
  }
  return m;
}
{
  const m = room({ south: ['forest', 'from-cave'], north: ['cave-hall', 'from-cave-entrance'], east: ['cave-shrine', 'from-cave-entrance'] });
  m.add('gate', 'stairs-gate', 28, 8, { w: 1, h: 2 });
  // A corner full of the Kapre's old smoke. It opens with the fan, much later.
  m.fill('solid', 23, 11, 6, 1, 'caveTop'); m.fill('solid', 23, 12, 1, 1, 'caveTop'); m.fill('solid', 23, 15, 1, 1, 'caveTop');
  m.add('gate', 'ash-smoke', 23, 13, { w: 1, h: 2 }); m.add('chest', 'ash-chest', 26.5, 13.5);
  m.put(10, 1, 'mural'); m.put(19, 1, 'mural');
  m.put(6, 8, 'campfire');
  for (const [x, y] of [[3, 3], [25, 4], [4, 13]]) m.put(x, y, 'crystal');
  for (const [x, y] of [[9, 12], [21, 6], [20, 12], [23, 6]]) m.put(x, y, 'rock');
  m.add('look', 'mural-story', 10.5, 1.6);
  m.add('look', 'mural-order', 19.5, 1.6);
  m.add('look', 'cave-campfire', 6.5, 8.5);
  m.add('gather', 'iron', 21.5, 4.5); m.add('gather', 'iron', 3.5, 5.5);
  m.save('cave-entrance');
}
{
  const m = room({
    south: ['cave-entrance', 'from-cave-hall'], west: ['cave-puzzle', 'from-cave-hall'],
    east: ['cave-treasure', 'from-cave-hall'], north: ['cave-cross', 'from-cave-hall'],
  });
  for (const [x, y] of [[8, 5], [21, 5], [8, 12], [21, 12]]) m.put(x, y, 'rock');
  for (const [x, y] of [[2, 3], [27, 14]]) m.put(x, y, 'crystal');
  m.add('fight', 'hall-fight', 8, 7.5, { w: 14, h: 4 });
  m.add('gate', 'stone-gate', 28, 8, { w: 1, h: 2 });
  m.add('gate', 'moon-gate', 14, 1, { w: 2, h: 1 });
  m.save('cave-hall');
}
{
  const m = room({ east: ['cave-hall', 'from-cave-puzzle'], north: ['cave-stones', 'from-cave-puzzle'] });
  m.add('gate', 'lever-gate', 14, 1, { w: 2, h: 1 });
  for (const [x, y] of [[3, 3], [3, 13], [15, 13]]) m.put(x, y, 'crystal');
  for (const [x, y] of [[11, 8], [18, 5], [18, 12]]) m.put(x, y, 'rock');
  m.put(7, 1, 'mural'); m.put(11, 1, 'mural'); m.put(21, 1, 'mural');
  m.add('torch', 'mountain', 7.5, 4.5);
  m.add('torch', 'bamboo', 11.5, 4.5);
  m.add('torch', 'moon', 21.5, 4.5);
  m.add('gather', 'iron', 6.5, 12.5); m.add('gather', 'iron', 21.5, 13.5);
  m.save('cave-puzzle');
}
{
  const m = room({ west: ['cave-hall', 'from-cave-treasure'] });
  for (const [x, y] of [[26, 3], [26, 13], [5, 3], [5, 13], [22, 4], [22, 12]]) m.put(x, y, 'crystal');
  for (const [x, y] of [[10, 4], [10, 13], [16, 4], [16, 13]]) m.put(x, y, 'rock');
  m.add('fight', 'treasure-fight', 11, 2, { w: 1, h: 14 });
  m.add('chest', 'moon-chest', 23.5, 8.5);
  m.add('gather', 'iron', 24.5, 13.5); m.add('gather', 'iron', 24.5, 3.5);
  m.save('cave-treasure');
}
{
  const m = room({ south: ['cave-shrine', 'from-cave-boss'], north: ['forest', 'from-cave'] });
  for (const [x, y] of [[4, 4], [25, 4], [4, 12], [25, 12]]) m.put(x, y, 'crystal');
  m.add('fight', 'tikbalang', 1, 8, { w: 28, h: 1.5 });
  m.add('gate', 'forest-gate', 14, 1, { w: 2, h: 1 });
  m.save('cave-boss');
}
// ---- The deeper half ----
{
  const m = room({
    south: ['cave-hall', 'from-cave-cross'], west: ['cave-stones', 'from-cave-cross'],
    east: ['cave-nest', 'from-cave-cross'], north: ['cave-lost', 'from-cave-cross'],
  }, { w: 36, h: 24 });
  for (const [x, y] of [[10, 7], [11, 7], [10, 8], [25, 7], [24, 7], [25, 8], [10, 16], [11, 17], [10, 17], [25, 16], [24, 17], [25, 17]]) m.put(x, y, 'rock');
  for (const [x, y] of [[3, 3], [32, 3], [3, 20], [32, 20], [17, 11]]) m.put(x, y, 'crystal');
  m.put(12, 1, 'mural'); m.add('look', 'mural-lost', 12.5, 1.6);
  m.add('fight', 'cross-fight', 12, 13, { w: 12, h: 5 });
  m.add('gate', 'cross-lock', 17, 1, { w: 2, h: 1 });
  m.add('gather', 'iron', 4.5, 5.5); m.add('gather', 'iron', 31.5, 18.5);
  m.save('cave-cross');
}
{
  const m = room({ east: ['cave-cross', 'from-cave-stones'], south: ['cave-puzzle', 'from-cave-stones'], north: ['cave-secret', 'from-cave-stones'] });
  // A corner closed by bars, with the chest inside.
  m.fill('solid', 1, 11, 6, 1, 'caveTop'); m.fill('solid', 6, 12, 1, 1, 'caveTop'); m.fill('solid', 6, 15, 1, 1, 'caveTop');
  m.add('gate', 'plate-gate', 6, 13, { w: 1, h: 2 });
  m.add('chest', 'stones-chest', 2.5, 13.5);
  for (const [x, y] of [[9, 6], [14, 8], [21, 8], [16, 12]]) m.put(x, y, 'rock');
  for (const [x, y] of [[2, 9], [26, 4], [27, 14]]) m.put(x, y, 'crystal');
  for (const [x, y] of [[6, 5], [12, 11], [18, 8]]) m.add('plate', 'plate', x + 0.5, y + 0.5);
  for (const [x, y] of [[9, 8], [15, 5], [20, 11]]) m.add('stone', 'stone', x + 0.5, y + 0.5);
  m.put(19, 1, 'mural'); m.add('look', 'mural-stones', 19.5, 1.6);
  m.add('gate', 'cracked-wall', 14, 0, { w: 2, h: 2 });
  m.add('gate', 'lever-gate', 14, 15, { w: 2, h: 1 }); m.add('lever', 'lever-stones', 18.5, 14.5);
  m.save('cave-stones');
}
{
  const m = room({ west: ['cave-cross', 'from-cave-nest'] });
  for (const [x, y] of [[9, 3], [9, 13], [18, 3], [18, 13], [25, 4], [25, 12], [20, 12]]) m.put(x, y, 'rock');
  for (const [x, y] of [[27, 3], [27, 14]]) m.put(x, y, 'crystal');
  m.add('fight', 'nest-fight', 13, 2, { w: 1, h: 14 });
  m.add('chest', 'nest-chest', 25.5, 8.5);
  m.add('gather', 'iron', 22.5, 14.5);
  m.save('cave-nest');
}
{
  const m = room({ south: ['cave-stones', 'from-cave-secret'] });
  for (const [x, y] of [[3, 3], [26, 3], [3, 13], [26, 13], [11, 5], [18, 5], [9, 9], [20, 9]]) m.put(x, y, 'crystal');
  m.put(10, 1, 'mural'); m.add('look', 'old-bones', 10.5, 1.6);
  m.add('chest', 'heart-chest', 14.5, 6.5);
  for (const [x, y] of [[6.5, 6.5], [23.5, 6.5], [23.5, 11.5]]) m.add('gather', 'iron', x, y);
  m.save('cave-secret');
}
{
  const m = room({ south: ['cave-cross', 'from-cave-lost'] }, { closed: ['north', 'west', 'east'] });
  for (const [x, y] of [[4, 3], [25, 3], [4, 13], [25, 13]]) m.put(x, y, 'rock');
  // One flame is lit for each right turn. The game places them in this order.
  for (const [i, x] of [8.5, 12.5, 17.5, 21.5].entries()) m.add('step', `step-${i}`, x, 6.5);
  m.add('point', 'from-cave-shrine', 15, 3.2);
  m.save('cave-lost');
}
{
  const m = room({ south: ['cave-lost', 'from-cave-shrine'], north: ['cave-boss', 'from-cave-shrine'], east: ['cave-entrance', 'from-cave-shrine'] });
  m.prop('horse-shrine', 8, 9, [6, 7, 4, 2]); m.add('look', 'broken-shrine', 8, 8.2);
  for (const [x, y] of [[4, 5], [3, 11], [11, 5], [11, 11], [20, 4], [21, 13]]) m.put(x, y, 'rock');
  for (const [x, y] of [[2, 3], [27, 3], [2, 14], [27, 14]]) m.put(x, y, 'crystal');
  m.add('gate', 'shrine-lock', 14, 1, { w: 2, h: 1 });
  m.add('gate', 'stairs-gate', 28, 8, { w: 1, h: 2 }); m.add('lever', 'lever-shrine', 23.5, 8.5);
  m.add('gather', 'iron', 23.5, 12.5);
  m.save('cave-shrine');
}

// ---- The mountain: rice terraces, the house of Apo Ines, and the giant balete at the top ----
{
  const m = new MapBuilder(48, 64, 'grass');
  for (let i = 0; i < 48 * 64; i++) if ((i * 7919) % 23 === 0) m.ground[i] = T.flowers; else if ((i * 31) % 7 < 2) m.ground[i] = T.grass2;
  m.fill('ground', 0, 0, 48, 16, 'forest');
  for (let i = 0; i < 48 * 16; i++) if ((i * 31) % 7 < 2) m.ground[i] = T.forest2; else if ((i * 7919) % 9 === 0) m.ground[i] = T.tallGrass;
  // Three terrace walls, each with stairs in another place, and one below the tree.
  for (const [y, stairs] of [[52, 23], [42, 10], [34, 36], [16, 23]]) {
    m.fill('solid', 0, y, 48, 2, 'terrace');
    m.fill('solid', stairs, y, 2, 2, null); m.fill('ground', stairs, y, 2, 2, 'stairs');
  }
  for (const [x, y, w, h] of [[23, 54, 2, 10], [10, 47, 15, 2], [23, 47, 2, 5], [10, 44, 2, 5], [10, 38, 2, 4], [10, 38, 28, 2], [36, 36, 2, 4], [36, 25, 2, 9], [8, 24, 30, 2], [23, 18, 2, 8], [23, 8, 2, 8]]) m.fill('ground', x, y, w, h, 'path');
  for (const [x, y, w, h] of [[3, 55, 17, 6], [28, 55, 17, 6], [27, 45, 18, 6], [2, 45, 6, 6], [13, 44, 8, 2], [13, 50, 9, 2], [2, 37, 6, 4], [13, 40, 32, 2], [13, 36, 21, 2], [40, 36, 6, 4]]) m.fill('ground', x, y, w, h, 'rice');
  // The houses.
  m.prop('long-hut', 9.5, 23.5, [7, 18, 6, 5]); m.prop('long-hut', 32.5, 23.5, [30, 18, 6, 5]); m.prop('kubo', 41, 31.5, [38, 27, 6, 4]);
  for (const [x, y] of [[15, 19], [27, 19], [5, 28], [19, 31]]) m.prop('garden-bush', x + 0.5, y + 3, [x - 1, y, 4, 3]);
  m.prop('leaf-pot', 14.5, 24, [14, 23, 1, 1]); m.prop('leaf-pot', 37.5, 23.6, [37, 23, 1, 1]);
  m.put(20, 27, 'campfire'); m.put(26, 22, 'sign'); m.put(26, 60, 'sign');
  // The Kapre's tree.
  m.prop('giant-tree', 24, 8, [19, 3, 4, 5], [25, 3, 4, 5], [23, 3, 2, 3]);
  m.fill('ground', 23, 6, 2, 2, 'woodFloor');
  m.put(28, 9, 'bush'); m.put(19, 9, 'bush'); m.put(27, 11, 'pot');
  m.add('look', 'tree-sign', 27.5, 11.5);
  // A corner closed by bushes and smoke.
  for (let x = 2; x < 9; x++) { m.put(x, 8, 'bush'); m.put(x, 14, 'bush'); }
  for (let y = 9; y < 14; y++) { m.put(2, y, 'bush'); if (y !== 11 && y !== 12) m.put(8, y, 'bush'); }
  m.add('gate', 'terrace-smoke', 8, 11, { w: 1, h: 2 }); m.add('chest', 'terrace-chest', 4.5, 11.5);
  // Trees around the edges and in the upper woods.
  for (let x = 0; x < 48; x += 2) { m.tree(x, 1); if (x < 22 || x > 25) { m.tree(x, 63); m.put(x + 1, 63, 'wall'); } m.put(x + 1, 1, 'wall'); }
  for (let y = 2; y < 63; y += 2) for (const x of [0, 47]) if (![16, 34, 42, 52].includes(y)) { m.tree(x, y); m.put(x, y + 1, 'wall'); }
  for (const [x, y] of [[12, 4], [15, 7], [12, 11], [16, 13], [33, 5], [37, 8], [41, 5], [34, 12], [40, 12], [44, 9], [5, 5], [30, 14]]) m.tree(x, y);
  for (const [x, y] of [[3, 20], [44, 20], [43, 24], [3, 31], [15, 32], [27, 32]]) m.put(x, y, 'palmTrunk');
  for (const [x, y] of [[5, 47 + 6], [44, 53]]) if (m.isFree(x, y)) m.tree(x, y);
  m.add('point', 'spawn', 24, 60.5); m.add('point', 'from-village', 24, 60.5); m.add('point', 'from-tree-roots', 24, 10.5);
  m.add('exit', 'to-village', 23, 63.2, { w: 2, h: 0.8, to: 'village', at: 'from-mountain' });
  m.add('exit', 'to-tree', 23, 6, { w: 2, h: 1.3, to: 'tree-roots', at: 'from-mountain' });
  m.add('npc', 'apo-ines', 16.5, 23.8); m.add('npc', 'dalisay', 28.5, 27.5);
  m.add('look', 'mountain-sign', 26.5, 60.5); m.add('look', 'campfire', 20.5, 27.5);
  for (const [item, spots] of Object.entries({ rice: [[6, 57], [16, 59], [32, 57], [41, 59], [31, 47], [40, 49], [4, 47], [20, 41], [33, 41], [26, 37]], herbs: [[13, 14], [38, 14], [43, 31]], tamarind: [[36, 5], [10, 30]], bamboo: [[31, 11], [44, 14]] }))
    for (const [x, y] of spots) { m.put(x, y, null); m.add('gather', item, x + 0.5, y + 0.5); }
  m.add('place', 'terraces', 24, 48); m.add('place', 'hamlet', 20, 24); m.add('place', 'tree', 24, 9);
  m.save('mountain');
}

// ---- The giant balete, from the roots up to the crown ----
/** Glowing mushrooms and hard knots of wood. Knots stop stones and flames. */
const grow = (m, mushrooms, knots = []) => {
  for (const [x, y] of mushrooms) m.prop('mushrooms', x + 0.5, y + 1, [x, y, 1, 1]);
  for (const [x, y] of knots) m.prop('knot', x + 0.5, y + 1, [x, y, 1, 1]);
};
{
  const m = room({ south: ['mountain', 'from-tree-roots'], north: ['tree-heart', 'from-tree-roots'], east: ['tree-branch', 'from-tree-roots'] }, { look: TREE });
  grow(m, [[3, 4], [26, 13], [4, 13]], [[10, 12], [20, 5], [21, 12]]);
  m.put(7, 8, 'campfire'); m.add('look', 'cave-campfire', 7.5, 8.5);
  m.add('gate', 'rope-gate', 28, 8, { w: 1, h: 2 });
  m.save('tree-roots');
}
{
  const m = room({ south: ['tree-roots', 'from-tree-heart'], west: ['tree-hollow', 'from-tree-heart'], east: ['tree-store', 'from-tree-heart'], north: ['tree-lamps', 'from-tree-heart'] }, { w: 36, h: 24, look: TREE });
  grow(m, [[3, 4], [32, 4], [3, 20], [32, 20]], [[11, 7], [24, 7], [11, 17], [24, 17], [12, 7], [23, 17]]);
  m.put(12, 1, 'mural'); m.add('look', 'tree-carving', 12.5, 1.6);
  m.add('fight', 'heart-fight', 12, 14, { w: 12, h: 4 });
  m.add('gate', 'heart-smoke', 17, 1, { w: 2, h: 1 });
  m.save('tree-heart');
}
{
  const m = room({ east: ['tree-heart', 'from-tree-hollow'], north: ['tree-wind', 'from-tree-hollow'] }, { look: TREE });
  grow(m, [[3, 5], [3, 13], [25, 13]], [[9, 5], [19, 5], [9, 12], [19, 12]]);
  m.add('fight', 'hollow-fight', 17, 2, { w: 1, h: 14 });
  m.add('chest', 'hollow-chest', 4.5, 8.5);
  m.add('gate', 'hollow-gate', 14, 1, { w: 2, h: 1 });
  m.add('gather', 'bamboo', 6.5, 13.5);
  m.save('tree-hollow');
}
{
  const m = room({ west: ['tree-heart', 'from-tree-store'] }, { look: TREE });
  grow(m, [[25, 13], [9, 3], [9, 13]], [[17, 4], [17, 12]]);
  for (const [x, y] of [[21, 12], [22, 12], [21, 5]]) m.put(x, y, 'pot');
  m.add('fight', 'store-fight', 12, 2, { w: 1, h: 14 });
  m.add('chest', 'fan-chest', 24.5, 8.5);
  m.add('gather', 'tamarind', 19.5, 13.5); m.add('gather', 'herbs', 15.5, 3.5);
  m.save('tree-store');
}
{
  const m = room({ south: ['tree-heart', 'from-tree-lamps'], north: ['tree-branch', 'from-tree-lamps'], west: ['tree-wind', 'from-tree-lamps'], east: ['tree-fireflies', 'from-tree-lamps'] }, { look: TREE });
  // From lamp 0 the flame goes up, right, down, right, and up again.
  [[7, 13], [7, 5], [12, 5], [12, 10], [21, 10], [21, 5]].forEach(([x, y], i) => m.add('lamp', `lamp-${i}`, x + 0.5, y + 0.5));
  grow(m, [[26, 13], [2, 5]], [[10, 13], [17, 5], [24, 5]]);
  m.add('gate', 'lamps-gate', 14, 1, { w: 2, h: 1 }); m.add('gate', 'lamps-smoke', 1, 8, { w: 1, h: 2 });
  m.add('gate', 'cracked-bark', 29, 8, { w: 1, h: 2 });
  m.save('tree-lamps');
}
{
  const m = room({ east: ['tree-lamps', 'from-tree-wind'], south: ['tree-hollow', 'from-tree-wind'] }, { look: TREE });
  m.fill('solid', 23, 11, 6, 1, 'barkTop'); m.fill('solid', 23, 12, 1, 1, 'barkTop'); m.fill('solid', 23, 15, 1, 1, 'barkTop');
  m.add('gate', 'wind-gate', 23, 13, { w: 1, h: 2 }); m.add('chest', 'wind-chest', 26.5, 13.5);
  grow(m, [[2, 13], [2, 6]], [[8, 7], [14, 6], [18, 9]]);
  for (const [x, y] of [[20, 5], [8, 5], [14, 8]]) m.add('plate', 'plate', x + 0.5, y + 0.5);
  for (const [x, y] of [[12, 10], [17, 6], [8, 9]]) m.add('stone', 'stone', x + 0.5, y + 0.5);
  m.add('gate', 'hollow-gate', 14, 15, { w: 2, h: 1 }); m.add('lever', 'lever-wind', 11.5, 14.5);
  m.save('tree-wind');
}
{
  const m = room({ west: ['tree-lamps', 'from-tree-fireflies'] }, { look: TREE });
  grow(m, [[6, 4], [6, 12], [12, 3], [12, 13], [18, 4], [18, 12], [23, 6], [23, 11]]);
  m.prop('silver-tree', 25.5, 14.2, [25, 13, 1, 1]);
  m.add('chest', 'firefly-chest', 20.5, 8.5);
  m.save('tree-fireflies');
}
{
  const m = room({ south: ['tree-lamps', 'from-tree-branch'], north: ['tree-crown', 'from-tree-branch'], east: ['tree-roots', 'from-tree-branch'] }, { look: BRANCH });
  // The branch gets thin on both sides, with only sky below.
  for (const [x, y, w, h] of [[1, 2, 5, 4], [1, 12, 6, 4], [21, 2, 8, 4], [22, 12, 7, 4], [1, 6, 2, 6]]) m.fill('solid', x, y, w, h, 'sky');
  m.prop('knot', 9.5, 5, [9, 4, 1, 1]); m.prop('knot', 19.5, 13, [19, 12, 1, 1]);
  m.prop('mushrooms', 18.5, 4, [18, 3, 1, 1]); m.prop('mushrooms', 9.5, 14, [9, 13, 1, 1]);
  m.add('look', 'big-bed', 5.5, 9.6); m.prop('garden-bush', 5.5, 10, [4, 7, 4, 3]);
  m.add('fight', 'branch-fight', 10, 9.5, { w: 11, h: 2 });
  m.add('gate', 'crown-lock', 14, 1, { w: 2, h: 1 });
  m.add('gate', 'rope-gate', 28, 8, { w: 1, h: 2 }); m.add('lever', 'lever-branch', 25.5, 7.5);
  m.save('tree-branch');
}
{
  const m = room({ south: ['tree-branch', 'from-tree-crown'], north: ['mountain', 'from-tree-roots'] }, { look: TREE });
  grow(m, [[4, 4], [25, 4], [4, 12], [25, 12]]);
  m.add('fight', 'kapre', 1, 9, { w: 28, h: 1.5 });
  m.add('gate', 'crown-gate', 14, 1, { w: 2, h: 1 });
  m.save('tree-crown');
}
