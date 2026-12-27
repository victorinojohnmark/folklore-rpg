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
  m.fill('ground', 1, 20, 6, 2, 'dock');
  m.prop('boat-red', 2.6, 19.4); m.prop('boat-brown', 4.2, 27.6);
  m.add('gate', 'dock-jars', 2, 20, { w: 1, h: 2 });
  m.add('exit', 'to-sea', 1, 20, { w: 0.8, h: 2, to: 'sea', at: 'from-village' }); m.add('point', 'from-sea', 4.5, 21);
  // A sand bank that only shows at low tide. The horn from the Coral Cave opens it.
  m.fill('ground', 0, 8, 2, 2, 'sand'); m.fill('ground', 2, 8, 2, 2, 'wetSand');
  m.add('tide', 'low', 2, 8, { w: 2, h: 2 }); m.add('chest', 'shore-chest', 0.5, 8.5); m.add('tidestone', 'shell', 5.5, 5.5);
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
  m.fill('ground', 18, 29, 4, 2, 'path'); m.prop('forge', 19, 29, [17, 27, 5, 2]); m.add('npc', 'mang-berting', 18.4, 30.2);
  // Things to fix. src/data/repairs.ts has their prices. Each has two pictures: before and after.
  const fix = (repair, picture, x, y, ...solid) => { m.add('repair', picture, x, y, { repair }); for (const area of solid) m.fill('solid', ...area, 'wall'); };
  for (const [x, y] of [[9, 23], [17, 23], [30, 23], [36, 23], [21, 14], [25, 6], [25, 27]]) fix('lamps', 'road-lamp', x + 0.5, y + 1, [x, y, 1, 1]);
  fix('garden', 'garden-bed', 34.5, 5.6);
  for (const [item, x] of [['herbs', 32.8], ['tamarind', 34.5], ['herbs', 36.2]]) m.add('crop', item, x, 4.6);
  m.add('find', 'tsinelas', 31.2, 4.6); // the dog brings it here: src/data/promises.ts
  fix('kalesa', 'kalesa', 40.9, 25.1, [39, 24, 4, 1]); m.add('look', 'kalesa', 41, 24.5); m.add('point', 'kalesa', 41, 23.4);
  fix('fiesta', 'banderitas', 23.5, 25, [20, 24, 1, 1], [26, 24, 1, 1]);
  m.add('look', 'village-board', 26, 17.5);
  // Fences, in pieces about two tiles wide.
  for (const [x, y] of [[9, 19], [28, 24.6], [30, 24.6], [33, 24.6], [35, 24.6], [12, 25], [14, 25], [18, 25], [26, 11], [26, 8], [37, 18.6], [19, 12], [10, 14]]) m.prop('wood-fence', x, y, [Math.floor(x - 0.8), Math.ceil(y) - 1, 2, 1]);
  // Rice field.
  m.fill('ground', 28, 28, 9, 5, 'rice'); m.fill('solid', 28, 33, 9, 1, 'fence');
  for (const [x, y] of [[27, 14], [36, 9], [45, 25], [10, 6], [45, 11]]) m.prop('big-palm', x + 0.5, y + 1, [x, y, 1, 1]);
  for (const [x, y] of [[8, 16], [21, 8], [26, 31], [37, 30], [38, 33], [12, 33]]) m.prop('small-palm', x + 0.5, y + 1, [x, y, 1, 1]);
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
  m.add('npc', 'mang-tomas', 31.5, 27.5); m.add('npc', 'totoy', 28.4, 22.8);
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
  // The door to the Sunken Roots, under the oldest roots of the south island.
  m.fill('solid', 14, 25, 9, 6, null); m.fill('ground', 14, 27, 9, 4, 'mud'); m.fill('ground', 18, 27, 2, 2, 'woodFloor');
  m.prop('root-door', 19, 29, [16, 26, 2, 3], [20, 26, 2, 3], [18, 26, 2, 1]);
  m.add('gate', 'sunken-gate', 18, 28, { w: 2, h: 1 }); m.add('exit', 'to-roots', 18, 27, { w: 2, h: 0.9, to: 'roots-door', at: 'from-forest' });
  m.add('point', 'from-roots-door', 19, 30.4); m.add('point', 'from-roots-den', 19, 30.4); m.add('place', 'roots', 19, 28);
  // A small island for the rope hook.
  m.fill('solid', 16, 22, 7, 3, null); m.fill('ground', 16, 22, 3, 3, 'mud'); m.put(25, 23, null);
  m.add('post', 'islet', 17.5, 23.5); m.add('post', 'islet', 25.5, 23.5); m.add('chest', 'islet-chest', 16.5, 23.5);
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
  // The night market, along the marble roads.
  m.prop('stall-charms', 7.5, 12.9, [6, 11, 4, 2]); m.add('npc', 'ambo', 7.5, 13.7); m.prop('stall-weaver', 28.5, 12.9, [27, 11, 4, 2]); m.add('npc', 'lira', 28.5, 13.7);
  m.add('npc', 'totoy-west', 4.125, 7.625); m.add('npc', 'totoy-south', 5.5, 23.4); m.add('npc', 'totoy-east', 30.5, 23.4);
  m.add('look', 'feast', 22.5, 15.5);
  m.save('hidden-city');
}

// ---- Dungeon rooms. Most are about one screen. Their places are in src/data/dungeon.ts ----
const CAVE = { floor: 'caveFloor', other: 'cave2', some: 'rubble', top: 'caveTop', wall: 'caveWall', way: 'path' };
const TREE = { floor: 'woodFloor', other: 'woodFloor2', some: 'woodFloor', top: 'barkTop', wall: 'barkWall', way: 'woodFloor2' };
const CORAL = { floor: 'coralFloor', other: 'coralFloor2', some: 'coralFloor', top: 'coralTop', wall: 'coralWall', way: 'wetSand' };
const ROOTS = { floor: 'mud', other: 'mud2', some: 'mud', top: 'barkTop', wall: 'barkWall', way: 'dock' };
const TEMPLE = { floor: 'moonFloor', other: 'moonFloor', some: 'moonFloor2', top: 'moonTop', wall: 'moonWall', way: 'moonFloor2' };
/** Moonlight: `beam` starts at a window, `mirror-ab` leans like / at first and like \\ when solved, `eye` sets a flag. */
const moonlight = (m, flag, beams, mirrors, eyes) => {
  for (const [x, y, way] of beams) m.add('beam', way, x + 0.5, y + 0.5);
  for (const [x, y, name] of mirrors) m.add('mirror', `mirror-${name}`, x + 0.5, y + 0.5);
  for (const [x, y] of eyes) m.add('eye', flag, x + 0.5, y + 0.5);
};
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
  // Something the Tikbalang hid. It opens with moonlight, at the very end of the story.
  moonlight(m, 'shrine-light', [[18, 1, 'down']], [[18, 10, 'ab'], [22, 10, 'ab']], [[22, 14]]);
  m.fill('solid', 24, 11, 5, 1, 'caveTop'); m.put(24, 12, 'caveTop'); m.put(24, 15, 'caveTop'); m.put(27, 14, null);
  m.add('gate', 'shrine-bars', 24, 13, { w: 1, h: 2 }); m.add('chest', 'shrine-chest', 26.5, 13.5);
  m.save('cave-shrine');
}

// ---- Small burrows in the forest: one room, one idea, one piece of star iron ----
{
  const burrow = (id, build) => {
    const m = room({ south: ['forest', `from-lungga-${id}`] });
    build(m);
    m.save(`lungga-${id}`);
  };
  /** The corner in the southeast, closed except for a door of two tiles on its west side. */
  const corner = (m) => { m.fill('solid', 23, 11, 6, 1, 'caveTop'); m.fill('solid', 23, 12, 1, 1, 'caveTop'); m.fill('solid', 23, 15, 1, 1, 'caveTop'); };
  const rocks = (m, ...list) => { for (const [x, y] of list) m.put(x, y, 'rock'); };
  const crystals = (m, ...list) => { for (const [x, y] of list) m.put(x, y, 'crystal'); };
  burrow('bamboo', (m) => {
    corner(m); m.add('gate', 'burrow-stones', 23, 13, { w: 1, h: 2 }); m.add('chest', 'burrow-bamboo-chest', 26.5, 13.5);
    for (const [x, y] of [[12, 4], [19, 11]]) m.add('plate', 'plate', x + 0.5, y + 0.5);
    for (const [x, y] of [[7, 7], [16, 8]]) m.add('stone', 'stone', x + 0.5, y + 0.5);
    rocks(m, [13, 7], [16, 12], [21, 6], [9, 10], [12, 2]); crystals(m, [3, 3], [26, 4], [4, 13]);
    m.add('gather', 'wild-honey', 25.5, 6.5);
  });
  burrow('cogon', (m) => {
    rocks(m, [5, 4], [9, 6], [20, 6], [24, 4], [7, 12], [22, 12]); crystals(m, [2, 3], [27, 3], [2, 14]);
    m.add('fight', 'burrow-fight', 1, 8, { w: 28, h: 1.5 }); m.add('chest', 'burrow-cogon-chest', 14.5, 3.5);
    m.add('gather', 'wild-honey', 17.5, 3.5);
  });
  burrow('palms', (m) => {
    corner(m); m.add('gate', 'burrow-smoke', 23, 13, { w: 1, h: 2 }); m.add('chest', 'burrow-palms-chest', 26.5, 13.5);
    rocks(m, [6, 5], [10, 11], [18, 4], [20, 9]); crystals(m, [3, 13], [14, 3], [26, 3]);
    m.add('gather', 'wild-honey', 4.5, 6.5);
  });
  burrow('deep', (m) => { // the back wall is false
    m.fill('solid', 1, 5, 28, 1, 'caveTop'); m.fill('solid', 1, 6, 28, 1, 'caveWall'); m.fill('solid', 8, 5, 2, 2, null);
    m.add('gate', 'burrow-crack', 8, 5, { w: 2, h: 2 }); m.add('chest', 'burrow-deep-chest', 20.5, 3.5);
    m.add('cover', 'burrow-crack', 1, 1, { w: 28, h: 5 });
    m.put(20, 6, 'mural'); m.add('look', 'burrow-marks', 20.5, 6.6);
    rocks(m, [5, 10], [23, 11], [12, 13]); crystals(m, [26, 13], [2, 2], [27, 2]);
    m.add('gather', 'wild-honey', 23.5, 3.5); m.add('gather', 'wild-honey', 13.5, 3.5);
  });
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
  for (const [x, y, w, h] of [[23, 54, 2, 10], [10, 47, 15, 2], [23, 47, 2, 5], [10, 44, 2, 5], [10, 38, 2, 4], [10, 38, 28, 2], [36, 36, 2, 4], [36, 25, 2, 9], [8, 24, 40, 2], [23, 18, 2, 8], [23, 8, 2, 8]]) m.fill('ground', x, y, w, h, 'path');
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
  for (const [x, y] of [[3, 20], [44, 20], [3, 31], [15, 32], [27, 32]]) m.put(x, y, 'palmTrunk');
  for (const [x, y] of [[5, 47 + 6], [44, 53]]) if (m.isFree(x, y)) m.tree(x, y);
  m.add('point', 'spawn', 24, 60.5); m.add('point', 'from-village', 24, 60.5); m.add('point', 'from-tree-roots', 24, 10.5);
  m.add('exit', 'to-village', 23, 63.2, { w: 2, h: 0.8, to: 'village', at: 'from-mountain' });
  m.add('exit', 'to-tree', 23, 6, { w: 2, h: 1.3, to: 'tree-roots', at: 'from-mountain' });
  m.add('npc', 'apo-ines', 16.5, 23.8); m.add('npc', 'dalisay', 28.5, 27.5);
  m.add('look', 'mountain-sign', 26.5, 60.5); m.add('look', 'campfire', 20.5, 27.5); m.add('point', 'kalesa-stop', 22.5, 28.5);
  for (const [item, spots] of Object.entries({ rice: [[6, 57], [16, 59], [32, 57], [41, 59], [31, 47], [40, 49], [4, 47], [20, 41], [33, 41], [26, 37]], herbs: [[13, 14], [38, 14], [43, 31]], tamarind: [[36, 5], [10, 30]], bamboo: [[31, 11], [44, 14]] }))
    for (const [x, y] of spots) { m.put(x, y, null); m.add('gather', item, x + 0.5, y + 0.5); }
  // The east road to the cloud village, behind the last of the smoke.
  m.fill('solid', 47, 24, 1, 2, null); m.put(46, 23, 'bush'); m.put(46, 26, 'bush'); m.put(44, 22, 'sign'); m.add('look', 'ulap-sign', 44.5, 22.5);
  m.add('gate', 'ulap-smoke', 46, 24, { w: 1, h: 2 }); m.add('exit', 'to-ulap', 47.3, 24, { w: 0.7, h: 2, to: 'ulap', at: 'from-mountain' }); m.add('point', 'from-ulap', 44.5, 25);
  for (const [x, y] of [[41, 20], [44, 29], [31, 9]]) { m.put(x, y, null); m.add('gather', 'abaca', x + 0.5, y + 0.5); }
  m.add('place', 'terraces', 24, 48); m.add('place', 'hamlet', 20, 24); m.add('place', 'tree', 24, 9);
  m.put(40, 46, null); m.add('mound', 'mound-mountain', 40.5, 46.5); // two hidden mounds more: in Baryo Ulap and on Shell Island
  m.save('mountain');
}

// ---- Baryo Ulap: the weaving village above the clouds ----
{
  const m = new MapBuilder(44, 36, 'grass');
  for (let i = 0; i < 44 * 36; i++) if ((i * 7919) % 21 === 0) m.ground[i] = T.flowers; else if ((i * 31) % 7 < 2) m.ground[i] = T.grass2;
  // The land ends in the east and in the south. Only clouds are below.
  for (let y = 0; y < 36; y++) { const x = 41 - [0, 0, 1, 1, 0, 0, -1, -1][Math.floor(y / 2) % 8]; m.fill('ground', x, y, 44 - x, 1, 'cloud'); }
  m.fill('ground', 0, 33, 44, 3, 'cloud'); m.fill('solid', 0, 31, 44, 2, 'terrace'); m.fill('solid', 40, 31, 4, 2, null); m.fill('ground', 40, 31, 4, 2, 'cloud');
  // Roads, the plaza and the terraces below it.
  for (const [x, y, w, h] of [[0, 17, 38, 2], [16, 15, 13, 6], [21, 21, 2, 10], [8, 14, 2, 3], [34, 13, 2, 4], [21, 12, 2, 3]]) m.fill('ground', x, y, w, h, 'path');
  m.fill('solid', 0, 23, 42, 2, 'terrace'); m.fill('solid', 21, 23, 2, 2, null); m.fill('ground', 21, 23, 2, 2, 'stairs');
  for (const [x, y, w, h] of [[3, 26, 16, 4], [25, 26, 13, 4]]) m.fill('ground', x, y, w, h, 'rice');
  // Houses on four posts.
  for (const [x, y] of [[9, 14], [22, 12], [35, 13]]) m.prop('sky-house', x, y, [x - 3, y - 3, 6, 3]);
  m.prop('old-loom', 22, 15.4, [20, 14, 4, 1]); m.add('look', 'old-loom', 22, 15); m.add('guest', 'loom-light', 22, 14.4, { who: 'old-loom', up: 14, glows: true });
  m.prop('cloth-line', 13, 21.6, [10, 21, 1, 1], [15, 21, 1, 1]); m.prop('cloth-line', 30.5, 21.6, [27, 21, 1, 1], [33, 21, 1, 1]); m.prop('cloth-line', 28.5, 10.6, [25, 10, 1, 1], [31, 10, 1, 1]);
  m.prop('leaf-pot', 5.5, 14, [5, 13, 1, 1]); m.prop('leaf-pot', 18.5, 12, [18, 11, 1, 1]); m.prop('leaf-pot', 31.5, 13, [31, 12, 1, 1]);
  m.prop('stone-well', 6.5, 21.4, [5, 20, 3, 1]); m.add('look', 'well', 6.5, 20.6);
  m.prop('omen-tree', 23.5, 30.2, [23, 29, 1, 1]); m.add('look', 'omen-tree', 23.5, 29.5); m.add('guest', 'omen-bird', 23.6, 29.5, { who: 'omen-tree', up: 84 });
  for (const [x, y] of [[42, 9], [43, 16.5], [42.5, 24], [5, 35.4], [14, 36.2], [24, 35.5], [33, 36.1], [41, 34.6]]) m.prop('cloud-bank', x, y);
  m.put(26, 19, 'campfire'); m.add('look', 'campfire', 26.5, 19.5); m.add('point', 'kalesa-stop', 24.5, 19.8);
  m.add('look', 'cloud-view', 39.2, 17.5);
  for (const [x, y] of [[36, 19.6], [38, 19.6]]) m.prop('wood-fence', x, y, [x - 1, 19, 2, 1]);
  // Pines around the village.
  for (let x = 0; x < 40; x += 2) m.put(x + (x % 4 ? 1 : 0), 2 + (x % 6 ? 0 : 1), 'pine');
  for (let x = 0; x < 42; x++) m.put(x, 0, 'pine');
  for (let y = 3; y < 31; y++) if (![17, 18, 23, 24].includes(y)) m.put(0, y, 'pine');
  for (const [x, y] of [[13, 7], [15, 10], [17, 6], [27, 6], [30, 5], [37, 7], [38, 10], [18, 22]]) m.put(x, y, 'pine');
  // A corner closed by bushes and rocks. The stone next to it opens it.
  for (let x = 1; x < 7; x++) { m.put(x, 5, 'bush'); m.put(x, 9, 'bush'); }
  for (const y of [6, 8]) m.put(6, y, 'bush');
  m.add('gate', 'echo-rocks', 6, 7, { w: 1, h: 1 }); m.add('chest', 'echo-chest', 2.5, 7.5);
  m.prop('echo-stone', 9, 5.8, [8, 5, 2, 1]); m.add('look', 'echo-stone', 9, 5.5);
  for (const [x, y] of [[12, 9], [14, 5], [19, 8], [25, 4], [33, 7], [36, 5], [2, 27], [39, 28]]) { m.put(x, y, null); m.add('gather', 'abaca', x + 0.5, y + 0.5); }
  for (const [item, x, y] of [['rice', 7, 28], ['rice', 14, 27], ['rice', 31, 28], ['herbs', 20, 26], ['herbs', 38, 26]]) m.add('gather', item, x + 0.5, y + 0.5);
  m.add('point', 'spawn', 3, 18.2); m.add('point', 'from-mountain', 3, 18.2);
  m.add('exit', 'to-mountain', 0, 17, { w: 0.7, h: 2, to: 'mountain', at: 'from-ulap' });
  m.add('npc', 'lola-sinag', 19.2, 16.2); m.add('npc', 'banog', 36.5, 17.8); m.add('npc', 'tala', 24.6, 22.4);
  m.put(28, 29, null); m.add('mound', 'mound-ulap', 28.5, 29.5);
  m.save('ulap');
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
  m.prop('mushrooms', 18.5, 4, [18, 3, 1, 1]); m.add('post', 'post', 9.5, 13.5);
  // Another branch across the sky, only for the rope hook.
  m.fill('solid', 2, 13, 2, 2, null); m.add('post', 'post', 2.5, 13.5); m.add('chest', 'branch-chest', 2.5, 14.5);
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

// ---- The open sea. The player sails here, so `sea` is open and everything else blocks ----
/** Coral in three colors. */
const reef = (m, spots) => { for (const [i, [x, y]] of spots.entries()) m.prop(['coral-red', 'coral-gold', 'coral-violet'][(i + x) % 3], x + 0.5, y + 1, [x, y, 1, 1]); };
{
  const m = new MapBuilder(64, 44, 'sea');
  for (let i = 0; i < 64 * 44; i++) if ((i * 7919) % 5 === 0) m.ground[i] = T.sea2;
  // Reefs from top to bottom, each with two gaps.
  for (const [x0, gaps, k] of [[46, [[7, 12], [32, 36]], 0.4], [33, [[20, 25], [2, 5]], 0.7], [20, [[9, 13], [34, 39]], 0.5]]) {
    const spots = [];
    for (let y = 0; y < 44; y++) {
      if (gaps.some(([a, b]) => y >= a && y <= b)) continue;
      const x = x0 + Math.round(Math.sin(y * k) * 2);
      if (y % 3 === 1) spots.push([x + 1, y]); else m.put(x + 1, y, 'rock');
      m.put(x, y, y % 4 === 0 ? 'rock' : 'wall');
    }
    reef(m, spots);
  }
  for (const [x, y] of [[55, 8], [51, 33], [40, 7], [38, 18], [27, 30], [26, 8], [13, 32], [12, 9]]) m.put(x, y, 'rock');
  // The village shore in the east, and Shell Island in the west.
  for (let y = 0; y < 44; y++) {
    const east = 60 + Math.round(Math.sin(y * 0.5)), west = 4 + Math.round(3 * Math.sin((y / 44) * Math.PI) + Math.sin(y * 0.8));
    m.fill('ground', east, y, 64 - east, 1, 'sand'); m.fill('solid', east, y, 64 - east, 1, 'wall');
    if (y > 4 && y < 39) { m.fill('ground', 0, y, west, 1, 'sand'); m.fill('solid', 0, y, west, 1, 'wall'); }
  }
  for (const [x, y] of [[62, 6], [61, 13], [62, 29], [62, 38], [2, 10], [4, 17], [3, 28], [2, 35]]) m.put(x, y, 'palmTrunk');
  m.fill('ground', 57, 21, 7, 2, 'dock'); m.fill('solid', 57, 21, 7, 2, 'wall');
  m.fill('ground', 0, 21, 10, 2, 'dock'); m.fill('solid', 0, 21, 10, 2, 'wall');
  m.add('exit', 'to-village', 56, 20.5, { w: 1, h: 3, to: 'village', at: 'from-sea' }); m.add('point', 'from-village', 53.5, 22.5);
  m.add('exit', 'to-coast', 10, 20.5, { w: 1, h: 3, to: 'coast', at: 'from-sea' }); m.add('point', 'from-coast', 13.5, 22.5);
  m.add('point', 'spawn', 53.5, 22.5);
  // The smallest island, with a chest on its north side.
  m.fill('ground', 37, 36, 5, 4, 'sand'); m.fill('solid', 37, 37, 5, 3, 'wall'); m.fill('solid', 37, 36, 2, 1, 'wall'); m.fill('solid', 40, 36, 2, 1, 'wall');
  m.put(37, 39, 'palmTrunk'); m.add('chest', 'isle-chest', 39.5, 36.5);
  m.prop('wreck', 27.5, 15, [25, 13, 5, 2]); m.add('look', 'wreck', 27.5, 15.2);
  m.add('place', 'village', 57, 22); m.add('place', 'island', 11, 22); m.add('place', 'wreck', 27, 15);
  m.save('sea');
}

// ---- Shell Island ----
{
  const m = new MapBuilder(54, 50, 'sand');
  for (let y = 7; y < 34; y++) for (let x = 0; x < 54; x++) { // grass in the middle of the island
    const d = ((x - 25) / 19) ** 2 + ((y - 18) / 10) ** 2 + Math.sin(x * 0.7 + y * 0.4) * 0.06;
    if (d < 1) m.ground[y * 54 + x] = (x * 7919 + y * 31) % 19 === 0 ? T.flowers : (x * 31 + y * 7) % 7 < 2 ? T.grass2 : T.grass;
  }
  for (let y = 0; y < 42; y++) { // the shore
    const west = 3 + Math.round(Math.sin(y * 0.45)), east = 48 + Math.round(Math.sin(y * 0.4 + 1));
    m.fill('ground', 0, y, west, 1, 'water'); m.fill('ground', east, y, 54 - east, 1, 'water');
  }
  for (let x = 0; x < 54; x++) { const s = 37 + Math.round(Math.sin(x * 0.35)); m.fill('ground', x, s, 1, 50 - s, 'water'); }
  // Cliffs in the north, with the cave.
  m.fill('ground', 0, 0, 54, 6, 'sand'); m.fill('ground', 0, 0, 54, 4, 'grass'); m.fill('solid', 0, 0, 54, 4, 'wall'); m.fill('solid', 0, 4, 54, 2, 'caveWall');
  for (let x = 1; x < 54; x += 2) m.put(x, x % 4 === 1 ? 1 : 2, 'trunk');
  m.fill('ground', 15, 4, 2, 2, 'wetSand'); m.fill('solid', 15, 5, 2, 1, null);
  m.prop('coral-mouth', 16, 6.6);
  m.add('exit', 'to-cave', 15, 5, { w: 2, h: 0.8, to: 'coral-mouth', at: 'from-coast' }); m.add('point', 'from-coral-mouth', 16, 8.4);
  m.add('point', 'from-coral-throne', 16, 8.4);
  // Paths and the dock.
  m.fill('ground', 44, 22, 9, 2, 'dock'); m.fill('ground', 8, 22, 36, 2, 'path'); m.fill('ground', 15, 6, 2, 16, 'path'); m.fill('ground', 10, 24, 2, 5, 'path');
  m.add('exit', 'to-sea', 52, 22, { w: 1, h: 2, to: 'sea', at: 'from-coast' }); m.add('point', 'from-sea', 49.5, 23); m.add('point', 'spawn', 49.5, 23);
  m.prop('boat-red', 50.6, 21.6); m.prop('boat-brown', 45.5, 30);
  // Homes.
  m.prop('kubo', 24, 20, [21, 15, 6, 4], [21, 19, 2, 1], [25, 19, 2, 1]); m.prop('long-hut', 35, 20.5, [32, 15, 6, 5]);
  m.prop('garden-bush', 29.5, 20, [28, 17, 4, 3]); m.prop('leaf-pot', 20, 20.6, [19, 20, 1, 1]); m.prop('leaf-pot', 39, 20.4, [38, 20, 1, 1]);
  for (const [x, y] of [[27, 27], [29, 27], [31, 27]]) m.prop('wood-fence', x, y, [Math.floor(x - 0.8), y - 1, 2, 1]);
  m.put(33, 26, 'campfire'); m.add('look', 'campfire', 33.5, 26.5); m.put(18, 20, 'sign'); m.add('look', 'coast-sign', 18.5, 20.5);
  // The lagoon.
  for (let y = 26; y < 36; y++) for (let x = 3; x < 20; x++) { const d = ((x - 10.5) / 6) ** 2 + ((y - 32) / 3) ** 2; if (d < 1) m.ground[y * 54 + x] = T.water; }
  m.add('npc', 'sirena', 11, 31); reef(m, [[6, 28], [16, 29], [17, 33], [4, 33]]);
  // A sand bank in the south-east, open at low tide.
  m.fill('ground', 37, 29, 11, 6, 'water'); m.fill('ground', 42, 30, 3, 3, 'sand'); m.fill('ground', 37, 31, 5, 2, 'wetSand');
  m.add('tide', 'low', 37, 31, { w: 5, h: 2 }); m.add('chest', 'beach-chest', 43.5, 31.5); m.add('tidestone', 'shell', 34.5, 32.5);
  for (const [x, y] of [[6, 10], [9, 14], [6, 20], [12, 10], [21, 9], [28, 9], [34, 11], [41, 9], [45, 14], [43, 18], [21, 33], [27, 34], [41, 26], [6, 25], [24, 30]]) m.put(x, y, 'palmTrunk');
  for (const [x, y] of [[26, 12], [38, 13], [30, 31]]) m.put(x, y, 'banana');
  for (const [x, y] of [[19, 8], [30, 7], [44, 8], [33, 7], [8, 7], [46, 26]]) m.put(x, y, 'rock');
  reef(m, [[12, 7], [20, 7], [23, 7], [38, 7], [45, 11], [29, 35], [22, 36]]);
  // Two small islands in the south: the first at low tide, the second at high tide. No giant shell, so only the song helps.
  m.fill('ground', 23, 38, 2, 4, 'wetSand'); m.add('tide', 'low', 23, 38, { w: 2, h: 4 });
  m.fill('ground', 21, 42, 7, 4, 'sand'); m.fill('ground', 31, 42, 6, 4, 'sand');
  for (const [x, y] of [[21, 42], [21, 45], [27, 45], [36, 42], [36, 45], [31, 45]]) m.fill('ground', x, y, 1, 1, 'water');
  m.fill('ground', 28, 43, 3, 2, 'sea'); m.add('tide', 'high', 28, 43, { w: 3, h: 2 });
  m.put(22, 43, 'sign'); m.add('look', 'tide-sign', 22.5, 43.5); m.put(26, 42, 'palmTrunk'); m.put(33, 42, 'palmTrunk');
  m.add('chest', 'tide-chest', 34.5, 43.5); reef(m, [[23, 45], [35, 45]]);
  m.add('npc', 'lolo-isko', 29.5, 21.6); m.add('npc', 'maya', 36.5, 26.5);
  for (const [item, spots] of Object.entries({ crab: [[8, 12], [44, 28], [25, 35], [40, 11]], capiz: [[6, 16], [32, 34], [46, 17], [18, 35]], coconut: [[23, 10], [42, 16], [13, 18]], herbs: [[31, 12], [20, 26]] }))
    for (const [x, y] of spots) { m.put(x, y, null); m.fill('ground', x, y, 1, 1, 'sand'); m.add('gather', item, x + 0.5, y + 0.5); }
  m.add('place', 'fishers', 30, 22); m.add('place', 'lagoon', 11, 29); m.add('place', 'coral', 16, 7);
  m.put(11, 15, null); m.add('mound', 'mound-coast', 11.5, 15.5);
  m.save('coast');
}

// ---- The Coral Cave. `tide low` can be crossed at low tide, `tide high` is a raft for high tide ----
/** A pool that dries at low tide. */
const pool = (m, x, y, w, h) => { m.fill('ground', x, y, w, h, 'wetSand'); m.add('tide', 'low', x, y, { w, h }); };
/** Deep water with a raft in one part of it. */
const deep = (m, x, y, w, h, raft) => { m.fill('ground', x, y, w, h, 'water'); m.fill('ground', ...raft, 'sea'); m.add('tide', 'high', raft[0], raft[1], { w: raft[2], h: raft[3] }); };
const shellAt = (m, x, y) => m.add('tidestone', 'shell', x + 0.5, y + 0.5);
{
  const m = room({ south: ['coast', 'from-coral-mouth'], north: ['coral-hall', 'from-coral-mouth'], east: ['coral-deep', 'from-coral-mouth'] }, { look: CORAL });
  reef(m, [[3, 4], [26, 4], [4, 13], [25, 13], [10, 5], [20, 12]]);
  m.put(7, 8, 'campfire'); m.add('look', 'coral-campfire', 7.5, 8.5);
  m.put(10, 1, 'mural'); m.add('look', 'mural-tide', 10.5, 1.6); m.put(19, 1, 'mural'); m.add('look', 'mural-crab', 19.5, 1.6);
  m.add('gate', 'current-gate', 28, 8, { w: 1, h: 2 });
  m.save('coral-mouth');
}
{
  const m = room({ south: ['coral-mouth', 'from-coral-hall'], west: ['coral-nets', 'from-coral-hall'], east: ['coral-shell', 'from-coral-hall'], north: ['coral-cross', 'from-coral-hall'] }, { w: 36, h: 24, look: CORAL });
  pool(m, 1, 5, 34, 3);
  reef(m, [[4, 3], [31, 3], [9, 10], [26, 10], [4, 19], [31, 19], [12, 17], [23, 17]]);
  shellAt(m, 13, 11);
  m.add('fight', 'tide-fight', 1, 15, { w: 34, h: 1 });
  m.save('coral-hall');
}
{
  const m = room({ west: ['coral-hall', 'from-coral-shell'] }, { look: CORAL });
  reef(m, [[8, 4], [8, 13], [18, 3], [18, 13], [26, 4], [26, 13]]);
  m.add('fight', 'shell-fight', 12, 2, { w: 1, h: 14 });
  m.add('chest', 'horn-chest', 24.5, 8.5); m.add('gather', 'capiz', 21.5, 13.5);
  m.save('coral-shell');
}
{
  const m = room({ east: ['coral-hall', 'from-coral-nets'] }, { look: CORAL });
  deep(m, 8, 2, 4, 14, [8, 8, 4, 2]);
  reef(m, [[3, 4], [3, 13], [22, 4], [21, 13], [15, 3]]);
  m.put(25, 4, 'pot'); m.put(26, 4, 'pot'); m.add('look', 'nets-look', 25.5, 4.7);
  m.add('fight', 'nets-fight', 18, 2, { w: 1, h: 14 });
  m.add('chest', 'nets-chest', 4.5, 8.5); m.add('gather', 'crab', 24.5, 12.5);
  m.save('coral-nets');
}
{
  const m = room({ south: ['coral-hall', 'from-coral-cross'], west: ['coral-wreck', 'from-coral-cross'], east: ['coral-garden', 'from-coral-cross'], north: ['coral-deep', 'from-coral-cross'] }, { look: CORAL });
  pool(m, 5, 2, 3, 14);
  deep(m, 21, 2, 3, 14, [21, 8, 3, 2]);
  reef(m, [[2, 4], [2, 13], [26, 4], [26, 13], [18, 12]]);
  shellAt(m, 11, 6);
  m.add('gate', 'deep-lock', 14, 1, { w: 2, h: 1 });
  m.save('coral-cross');
}
{
  // Four turns of the tide lead to the chest, and back.
  const m = room({ east: ['coral-cross', 'from-coral-wreck'] }, { look: CORAL });
  pool(m, 19, 2, 3, 14);
  deep(m, 9, 2, 3, 14, [9, 8, 3, 2]);
  pool(m, 1, 6, 8, 2);
  shellAt(m, 15, 12); shellAt(m, 5, 13);
  reef(m, [[25, 4], [25, 13], [14, 4], [17, 3], [2, 10]]);
  m.add('chest', 'wreck-chest', 4.5, 3.5);
  m.save('coral-wreck');
}
{
  const m = room({ west: ['coral-cross', 'from-coral-garden'], north: ['coral-pearl', 'from-coral-garden'] }, { look: CORAL });
  reef(m, [[7, 4], [10, 4], [8, 12], [11, 13], [19, 4], [22, 5], [20, 12], [23, 13], [26, 9], [13, 10], [17, 8]]);
  m.add('fight', 'garden-fight', 5, 2, { w: 1, h: 14 });
  m.add('chest', 'garden-chest', 24.5, 3.5); m.add('gate', 'cracked-coral', 14, 0, { w: 2, h: 2 });
  m.add('gather', 'capiz', 9.5, 5.5); m.add('gather', 'crab', 21.5, 13.5); m.add('gather', 'capiz', 26.5, 12.5);
  m.save('coral-garden');
}
{
  const m = room({ south: ['coral-garden', 'from-coral-pearl'] }, { look: CORAL });
  for (const [x, y] of [[4, 4], [20, 4], [4, 11], [20, 11]]) m.fill('ground', x, y, 6, 2, 'water');
  reef(m, [[11, 4], [18, 4], [11, 11], [18, 11], [2, 8], [27, 8]]);
  m.add('chest', 'pearl-chest', 14.5, 7.5);
  m.save('coral-pearl');
}
{
  const m = room({ south: ['coral-cross', 'from-coral-deep'], north: ['coral-throne', 'from-coral-deep'], east: ['coral-mouth', 'from-coral-deep'] }, { look: CORAL });
  pool(m, 1, 5, 19, 2);
  deep(m, 20, 2, 3, 14, [20, 8, 3, 2]);
  shellAt(m, 7, 11);
  reef(m, [[3, 3], [17, 3], [3, 14], [25, 4], [25, 13]]);
  m.add('fight', 'deep-fight', 1, 12.5, { w: 19, h: 0.7 });
  m.add('gate', 'throne-lock', 14, 1, { w: 2, h: 1 });
  m.add('gate', 'current-gate', 28, 8, { w: 1, h: 2 }); m.add('lever', 'lever-deep', 25.5, 7.5);
  m.save('coral-deep');
}
{
  const m = room({ south: ['coral-deep', 'from-coral-throne'], north: ['coast', 'from-coral-throne'] }, { look: CORAL });
  m.fill('ground', 1, 2, 3, 13, 'water'); m.fill('ground', 26, 2, 3, 13, 'water');
  reef(m, [[5, 3], [24, 3], [5, 12], [24, 12], [9, 3], [20, 3]]);
  m.add('fight', 'siyokoy', 4, 9, { w: 22, h: 1.5 });
  m.add('gate', 'throne-gate', 14, 1, { w: 2, h: 1 });
  m.save('coral-throne');
}

// ---- The Sunken Roots. `pool-N` is empty when the water is lower than N, `log-N` can be crossed only at N ----
{
  const pool = (m, level, x, y, w, h) => { m.fill('ground', x, y, w, h, 'dryMud'); m.add('water', `pool-${level}`, x, y, { w, h }); };
  /** Deep water, with a log across one part of it. */
  const deep = (m, x, y, w, h, level, log) => { m.fill('ground', x, y, w, h, 'bog'); if (log) { m.fill('ground', ...log, 'shallow'); m.add('water', `log-${level}`, log[0], log[1], { w: log[2], h: log[3] }); } };
  const wheel = (m, level, x, y) => m.add('wheel', `wheel-${level}`, x + 0.5, y + 0.5);
  const post = (m, x, y) => m.add('post', 'post', x + 0.5, y + 0.5);
  const look = { look: ROOTS };
  /** Old roots along the walls, and puddles on the floor. */
  const wild = (m, roots, puddles = []) => {
    for (const [x, y, w, h] of puddles) { m.fill('ground', x + 1, y, w - 2, h, 'shallow'); m.fill('ground', x, y + 1, w, h - 2, 'shallow'); m.put(x + 1, y + 1, 'lily'); }
    for (const [x, y] of roots) m.prop('old-roots', x + 1, y + 1, [x, y, 2, 1]);
  };
  {
    const m = room({ south: ['forest', 'from-roots-door'], north: ['roots-hub', 'from-roots-door'], east: ['roots-deep', 'from-roots-door'] }, look);
    grow(m, [[3, 4], [25, 4], [4, 13], [24, 13]], [[10, 11], [20, 6], [19, 12]]);
    m.put(7, 8, 'campfire'); m.add('look', 'roots-campfire', 7.5, 8.5);
    m.put(10, 1, 'mural'); m.add('look', 'mural-croc', 10.5, 1.6); m.put(19, 1, 'mural'); m.add('look', 'mural-levels', 19.5, 1.6);
    wild(m, [[4, 3], [22, 4], [26, 12], [2, 11]], [[20, 8, 6, 4], [5, 11, 4, 4]]);
    m.add('gate', 'drain-gate', 28, 8, { w: 1, h: 2 });
    m.save('roots-door');
  }
  {
    const m = room({ south: ['roots-door', 'from-roots-hub'], west: ['roots-well', 'from-roots-hub'], east: ['roots-pond', 'from-roots-hub'], north: ['roots-sluice', 'from-roots-hub'] }, { w: 36, h: 24, ...look });
    pool(m, 2, 1, 5, 34, 3);
    m.fill('solid', 1, 8, 7, 1, 'barkTop'); // the west side can only be reached over the log
    deep(m, 5, 9, 3, 14, 2, [5, 12, 3, 2]);
    wheel(m, 2, 12, 12); wheel(m, 1, 23, 12);
    m.put(12, 1, 'mural'); m.add('look', 'mural-ogre', 12.5, 1.6);
    grow(m, [[4, 3], [31, 3], [31, 19], [2, 19], [11, 18]], [[24, 17], [10, 16], [28, 10]]);
    wild(m, [[8, 3], [25, 3], [32, 9], [2, 16], [9, 21], [27, 21]], [[27, 17, 6, 4], [10, 9, 4, 3], [22, 18, 4, 3]]);
    m.add('fight', 'wheel-fight', 8, 16, { w: 27, h: 1 }); m.add('gather', 'crab', 30.5, 15.5);
    m.save('roots-hub');
  }
  {
    const m = room({ west: ['roots-hub', 'from-roots-pond'] }, look);
    for (const [x, y] of [[9, 3], [20, 3], [9, 13], [20, 13]]) m.fill('ground', x, y, 4, 2, 'dryMud');
    grow(m, [[6, 4], [6, 13], [26, 4], [26, 13]]);
    for (const [x, y] of [[10, 4], [21.6, 4.2], [10.4, 14], [22, 14.2], [7, 11.5], [8, 6]]) m.prop('dry-fish', x, y);
    wild(m, [[2, 4], [23, 5], [15, 14]]);
    m.add('fight', 'berberoka', 12, 2, { w: 1, h: 14 });
    m.add('chest', 'hook-chest', 25.5, 8.5); m.add('gather', 'crab', 4.5, 13.5);
    m.save('roots-pond');
  }
  {
    const m = room({ east: ['roots-hub', 'from-roots-well'] }, look);
    deep(m, 8, 2, 5, 14);
    post(m, 6, 8); post(m, 15, 9);
    grow(m, [[3, 4], [3, 13], [25, 4], [24, 13]], [[19, 5], [19, 12]]);
    wild(m, [[4, 5], [17, 4], [22, 13]], [[23, 5, 5, 3]]);
    m.add('fight', 'well-fight', 21, 2, { w: 1, h: 14 });
    m.add('chest', 'well-chest', 3.5, 8.5); m.add('gather', 'herbs', 26.5, 12.5);
    m.save('roots-well');
  }
  {
    const m = room({ south: ['roots-hub', 'from-roots-sluice'], west: ['roots-posts', 'from-roots-sluice'], east: ['roots-moss', 'from-roots-sluice'], north: ['roots-deep', 'from-roots-sluice'] }, look);
    pool(m, 1, 5, 2, 3, 14);
    deep(m, 21, 2, 3, 14, 1, [21, 8, 3, 2]);
    wheel(m, 0, 11, 6); wheel(m, 1, 18, 6);
    grow(m, [[2, 5], [2, 13], [26, 13], [18, 13]], [[11, 12]]);
    wild(m, [[9, 3], [19, 12], [25, 4], [2, 11]], [[16, 10, 4, 3]]);
    m.add('gate', 'road-lock', 14, 1, { w: 2, h: 1 });
    m.save('roots-sluice');
  }
  {
    const m = room({ east: ['roots-sluice', 'from-roots-posts'] }, look);
    deep(m, 18, 2, 4, 14);
    post(m, 15, 8); post(m, 24, 9);
    deep(m, 8, 2, 3, 14, 2, [8, 8, 3, 2]);
    wheel(m, 2, 13, 4); wheel(m, 0, 13, 13); wheel(m, 0, 5, 13); wheel(m, 2, 2, 13);
    pool(m, 1, 1, 6, 7, 2);
    grow(m, [[26, 13], [6, 3], [16, 13]], [[25, 5], [16, 3]]);
    wild(m, [[25, 13], [14, 11]], [[23, 3, 4, 3], [2, 10, 5, 3]]);
    m.add('chest', 'posts-chest', 3.5, 3.5);
    m.save('roots-posts');
  }
  {
    const m = room({ west: ['roots-sluice', 'from-roots-moss'], north: ['roots-spring', 'from-roots-moss'] }, look);
    grow(m, [[7, 4], [8, 13], [19, 3], [26, 5], [21, 13], [26, 13]], [[11, 6], [18, 10], [22, 6]]);
    wild(m, [[4, 5], [16, 13], [22, 4]], [[4, 10, 5, 3], [17, 7, 6, 3]]);
    m.add('fight', 'moss-fight', 9, 2, { w: 1, h: 14 });
    m.add('chest', 'moss-chest', 24.5, 9.5); m.add('gate', 'cracked-root', 14, 0, { w: 2, h: 2 });
    m.add('gather', 'herbs', 13.5, 13.5); m.add('gather', 'herbs', 17.5, 5.5);
    m.save('roots-moss');
  }
  {
    const m = room({ south: ['roots-moss', 'from-roots-spring'] }, look);
    m.fill('ground', 9, 4, 12, 3, 'bog'); m.fill('ground', 13, 5, 4, 2, 'mud');
    grow(m, [[5, 5], [23, 5], [7, 11], [21, 11], [11, 9], [18, 9]]);
    wild(m, [[2, 8], [25, 9]], [[8, 11, 13, 3]]);
    m.add('chest', 'spring-chest', 14.5, 5.5);
    m.save('roots-spring');
  }
  {
    const m = room({ south: ['roots-sluice', 'from-roots-deep'], north: ['roots-den', 'from-roots-deep'], east: ['roots-door', 'from-roots-deep'] }, look);
    deep(m, 1, 6, 19, 4); // over it with the hook, north and south
    post(m, 8, 4); post(m, 11, 12);
    deep(m, 20, 2, 3, 14, 0, [20, 12, 3, 2]);
    wheel(m, 0, 5, 12); post(m, 17, 11);
    grow(m, [[3, 14], [3, 3], [25, 4], [25, 14]], [[16, 4]]);
    wild(m, [[24, 5], [6, 14]], [[24, 10, 4, 3]]);
    m.add('fight', 'road-fight', 1, 14, { w: 18, h: 0.8 });
    m.add('gate', 'den-lock', 14, 1, { w: 2, h: 1 });
    m.add('gate', 'drain-gate', 28, 8, { w: 1, h: 2 }); m.add('lever', 'lever-road', 25.5, 7.5);
    m.save('roots-deep');
  }
  {
    const m = room({ south: ['roots-deep', 'from-roots-den'], north: ['forest', 'from-roots-den'] }, look);
    m.fill('ground', 1, 2, 4, 13, 'bog'); m.fill('ground', 25, 2, 4, 13, 'bog');
    grow(m, [[6, 4], [23, 4], [6, 13], [23, 13]]);
    wild(m, [[5, 6], [22, 6], [9, 14], [19, 14]], [[7, 3, 16, 9]]);
    m.add('fight', 'buwaya', 5, 9, { w: 20, h: 1.5 });
    m.add('gate', 'den-gate', 14, 1, { w: 2, h: 1 });
    m.save('roots-den');
  }
}

// ---- The ruins: a road of light through a quiet wood, up to the Moon Temple ----
{
  const W = 40, H = 44, m = new MapBuilder(W, H, 'forest');
  for (let i = 0; i < W * H; i++) if ((i * 31) % 7 < 2) m.ground[i] = T.forest2; else if ((i * 7919) % 29 === 0) m.ground[i] = T.forestFlowers;
  for (const [x, y, w, h] of [[18, 34, 4, 10], [18, 30, 14, 4], [28, 22, 4, 12], [18, 20, 14, 4], [18, 11, 4, 12], [11, 11, 18, 5]]) m.fill('ground', x, y, w, h, 'moonFloor');
  for (const [x, y] of [[20, 40], [24, 31], [29, 26], [22, 21], [19, 17], [15, 13], [25, 13], [20, 12]]) m.fill('ground', x, y, 1, 1, 'moonFloor2');
  for (const [x, y] of [[21, 36], [18, 38], [30, 23], [27, 32], [18, 14], [24, 22], [12, 15]]) m.fill('ground', x, y, 1, 1, 'forest2'); // grass grows through the stones
  m.prop('moon-temple', 20, 11, [15, 3, 4, 8], [21, 3, 4, 8], [19, 3, 2, 7]); m.fill('ground', 19, 10, 2, 1, 'moonFloor2');
  for (const [x, y] of [[16, 36], [23, 36], [16, 41], [23, 41], [26, 24], [33, 24], [16, 18], [23, 18]]) m.prop('pillar', x + 0.5, y + 1, [x, y, 1, 1]);
  for (const [x, y] of [[16, 32], [33, 29], [25, 27], [15, 21], [10, 13], [29, 13]]) m.prop('broken-pillar', x + 1, y + 1, [x, y, 2, 1]);
  m.prop('horse-shrine', 8, 24, [6, 22, 4, 2]);
  // A pond with a small island, for the hook.
  m.fill('ground', 4, 28, 10, 8, 'water'); m.fill('ground', 7, 30, 3, 3, 'forest');
  m.add('post', 'pond', 8.5, 30.5); m.add('chest', 'ruins-chest', 7.5, 31.5); m.add('post', 'pond', 15.5, 33.5);
  m.fill('ground', 10, 33, 1, 1, 'water'); m.fill('ground', 7, 33, 3, 1, 'forest');
  m.put(24, 34, 'campfire'); m.add('look', 'campfire', 24.5, 34.5);
  m.put(22, 28, 'mural'); m.put(22, 27, null); m.add('look', 'ruins-stone', 22.5, 28.5);
  const busy = [[14, 2, 12, 14], [3, 27, 14, 10], [14, 30, 19, 14], [24, 19, 12, 13], [14, 9, 18, 15], [20, 26, 6, 4], [5, 20, 7, 6]];
  for (let y = 1; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const edge = x < 3 || x > W - 4 || y < 3 || y > H - 3;
    if ((!edge && (x * 7 + y * 13) % 5 > 1) || (busy.some(([a, b, w, h]) => x >= a - 1 && x < a + w && y >= b && y <= b + h) && !(edge && (x < 16 || x > 24)))) continue;
    if (m.isFree(x, y) && m.ground[y * W + x] !== T.water && m.ground[y * W + x] !== T.moonFloor) m.tree(x, y);
  }
  for (let x = 0; x < W; x++) { m.put(x, 0, 'wall'); if (x < 18 || x > 21) m.put(x, H - 1, 'wall'); }
  for (let y = 0; y < H; y++) { m.put(0, y, 'wall'); m.put(W - 1, y, 'wall'); }
  m.add('point', 'spawn', 20, 41); m.add('point', 'from-forest', 20, 41); m.add('point', 'from-temple-gate', 20, 13);
  m.add('exit', 'to-forest', 18, 43.2, { w: 4, h: 0.8, to: 'forest', at: 'from-ruins' });
  m.add('exit', 'to-temple', 19, 10, { w: 2, h: 0.8, to: 'temple-gate', at: 'from-ruins' });
  for (const [item, x, y] of [['herbs', 12, 26], ['herbs', 35, 34], ['tamarind', 33, 17], ['herbs', 8, 17]]) { m.put(x, y, null); m.add('gather', item, x + 0.5, y + 0.5); }
  m.save('ruins');
}

// ---- The Moon Temple ----
{
  const look = { look: TEMPLE };
  const post = (m, x, y) => m.add('post', 'post', x + 0.5, y + 0.5);
  const pillars = (m, spots) => { for (const [x, y] of spots) m.prop('pillar', x + 0.5, y + 1, [x, y, 1, 1]); };
  const broken = (m, spots) => { for (const [x, y] of spots) m.prop('broken-pillar', x + 1, y + 1, [x, y, 2, 1]); };
  /** A small closed corner with a chest. The gate is on its left side, or on its right side. */
  const corner = (m, gate, chest, left = false) => {
    if (left) { m.fill('solid', 1, 11, 5, 1, 'moonTop'); m.put(5, 12, 'moonTop'); m.put(5, 15, 'moonTop'); m.add('gate', gate, 5, 13, { w: 1, h: 2 }); m.add('chest', chest, 2.5, 13.5); }
    else { m.fill('solid', 22, 11, 7, 1, 'moonTop'); m.put(22, 12, 'moonTop'); m.put(22, 15, 'moonTop'); m.add('gate', gate, 22, 13, { w: 1, h: 2 }); m.add('chest', chest, 26.5, 13.5); }
  };
  {
    const m = room({ south: ['ruins', 'from-temple-gate'], north: ['temple-hall', 'from-temple-gate'], east: ['temple-stair', 'from-temple-gate'] }, look);
    pillars(m, [[10, 5], [19, 5], [10, 12], [19, 12]]); broken(m, [[3, 13], [24, 4]]);
    m.put(6, 8, 'campfire'); m.add('look', 'temple-campfire', 6.5, 8.5);
    m.put(8, 1, 'mural'); m.add('look', 'mural-seven', 8.5, 1.6); m.put(21, 1, 'mural'); m.add('look', 'mural-noise', 21.5, 1.6);
    m.add('gate', 'temple-bars', 28, 8, { w: 1, h: 2 });
    m.save('temple-gate');
  }
  {
    const m = room({ south: ['temple-gate', 'from-temple-hall'], north: ['temple-trial', 'from-temple-hall'], west: ['temple-mirror', 'from-temple-hall'], east: ['temple-lens', 'from-temple-hall'] }, { w: 36, h: 24, ...look });
    moonlight(m, 'hall-light', [[8, 1, 'down']], [[8, 9, 'ab'], [14, 9, 'ba']], [[14, 3]]);
    pillars(m, [[4, 5], [31, 5], [4, 19], [31, 19], [12, 17], [23, 17], [23, 7]]); broken(m, [[26, 20], [27, 9]]);
    m.put(22, 1, 'mural'); m.add('look', 'mural-mirror', 22.5, 1.6);
    m.add('gate', 'hall-gate', 17, 1, { w: 2, h: 1 });
    m.add('fight', 'pale-fight', 13, 15, { w: 10, h: 2 });
    m.save('temple-hall');
  }
  {
    const m = room({ east: ['temple-hall', 'from-temple-mirror'] }, look);
    pillars(m, [[7, 4], [7, 13], [13, 4], [13, 13], [22, 4], [22, 13]]);
    m.add('fight', 'silent-shadow', 18, 2, { w: 1, h: 14 });
    m.add('chest', 'mirror-chest', 3.5, 8.5);
    m.save('temple-mirror');
  }
  {
    const m = room({ west: ['temple-hall', 'from-temple-lens'] }, look);
    moonlight(m, 'lens-light', [[5, 1, 'down']], [[5, 12, 'ab'], [14, 12, 'ba'], [14, 5, 'ba']], [[24, 5]]);
    corner(m, 'lens-gate', 'lens-chest');
    pillars(m, [[9, 6], [19, 9]]); broken(m, [[25, 8], [9, 14]]);
    m.add('gather', 'iron', 18.5, 14.5);
    m.save('temple-lens');
  }
  {
    const m = room({ east: ['temple-trial', 'from-temple-eyes'] }, look);
    moonlight(m, 'eyes-light', [[7, 1, 'down'], [21, 1, 'down']], [[7, 10, 'ab'], [12, 10, 'ba'], [12, 4, 'ab'], [21, 7, 'ba'], [16, 7, 'ba']], [[2, 4], [16, 13]]);
    corner(m, 'eyes-gate', 'eyes-chest', true);
    pillars(m, [[24, 4], [24, 13], [9, 13]]); broken(m, [[2, 8]]);
    m.add('fight', 'eyes-fight', 25, 2, { w: 1, h: 14 });
    m.save('temple-eyes');
  }
  {
    // The four gifts: the fan clears the smoke, the tide opens the first mirror, the hook reaches the second.
    const m = room({ south: ['temple-hall', 'from-temple-trial'], west: ['temple-eyes', 'from-temple-trial'], east: ['temple-pools', 'from-temple-trial'], north: ['temple-stair', 'from-temple-trial'] }, look);
    for (const [x, y, w, h] of [[18, 10, 5, 1], [18, 14, 5, 1], [18, 11, 1, 3], [22, 11, 1, 3]]) pool(m, x, y, w, h);
    m.fill('ground', 17, 2, 7, 5, 'water'); m.fill('ground', 19, 3, 3, 3, 'moonFloor');
    moonlight(m, 'trial-light', [[4, 1, 'down']], [[4, 12, 'ab'], [20, 12, 'ba'], [20, 4, 'ab']], [[16, 4]]);
    m.add('gate', 'trial-smoke', 8, 11, { w: 1, h: 3 });
    shellAt(m, 12, 14); post(m, 19, 3); post(m, 21, 9);
    m.put(9, 1, 'mural'); m.add('look', 'mural-gifts', 9.5, 1.6);
    pillars(m, [[10, 5], [26, 13]]); broken(m, [[2, 14]]);
    m.add('gate', 'eyes-lock', 1, 8, { w: 1, h: 2 }); m.add('gate', 'trial-gate', 14, 1, { w: 2, h: 1 });
    m.save('temple-trial');
  }
  {
    const m = room({ west: ['temple-trial', 'from-temple-pools'], north: ['temple-secret', 'from-temple-pools'] }, look);
    pool(m, 8, 2, 3, 14); shellAt(m, 4, 5);
    m.fill('ground', 19, 2, 4, 14, 'water'); post(m, 25, 7); post(m, 16, 10);
    m.add('gate', 'cracked-moon', 14, 0, { w: 2, h: 2 }); m.add('chest', 'pools-chest', 26.5, 12.5);
    pillars(m, [[4, 13], [13, 13], [27, 4]]);
    m.add('gather', 'capiz', 12.5, 5.5); m.add('gather', 'capiz', 24.5, 14.5);
    m.save('temple-pools');
  }
  {
    const m = room({ south: ['temple-pools', 'from-temple-secret'] }, look);
    m.fill('ground', 8, 4, 14, 6, 'sand'); pillars(m, [[6, 4], [23, 4], [6, 11], [23, 11]]);
    m.add('chest', 'quiet-chest', 14.5, 6.5);
    m.save('temple-secret');
  }
  {
    const m = room({ south: ['temple-trial', 'from-temple-stair'], north: ['temple-top', 'from-temple-stair'], east: ['temple-gate', 'from-temple-stair'] }, look);
    pillars(m, [[11, 4], [18, 4], [11, 8], [18, 8], [11, 12], [18, 12]]); broken(m, [[4, 5], [5, 12]]);
    m.add('fight', 'stair-fight', 12, 9, { w: 6, h: 2 });
    m.add('lever', 'lever-temple', 24.5, 6.5); m.add('gate', 'temple-bars', 28, 8, { w: 1, h: 2 });
    m.add('gate', 'top-lock', 14, 1, { w: 2, h: 1 });
    m.save('temple-stair');
  }
  {
    const m = room({ south: ['temple-stair', 'from-temple-top'] }, look);
    m.prop('big-moon', 15, 7, [12, 2, 6, 4]); m.prop('moon-altar', 15, 9, [13, 7, 4, 2]);
    m.add('look', 'moon-altar', 15, 8.6);
    for (const [x, y] of [[5, 6], [23, 6]]) m.prop('gong', x + 1, y + 1, [x, y, 2, 1]);
    pillars(m, [[3, 13], [8, 13], [21, 13], [26, 13], [9, 4], [20, 4]]);
    m.add('fight', 'bakunawa', 9, 8, { w: 12, h: 4 });
    m.save('temple-top');
  }
}
