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
  m.prop('boat-brown', 2.6, 19.4); m.prop('boat-red', 4.6, 25.6);
  // Roads.
  m.fill('ground', 22, 2, 3, 32, 'path'); m.fill('ground', 7, 20, 41, 3, 'path'); m.fill('ground', 20, 18, 7, 6, 'path');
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
  m.prop('notice', 26.6, 17.6, [26, 17, 1, 1]);
  m.prop('leaf-pot', 11, 18.6, [10, 18, 1, 1]); m.prop('leaf-pot', 19, 18.6, [18, 18, 1, 1]); m.prop('leaf-pot', 36, 18.4, [35, 18, 1, 1]);
  m.prop('leaf-pot', 44.8, 17.4, [44, 17, 1, 1]);
  // Fences, in pieces about two tiles wide.
  for (const [x, y] of [[9, 19], [28, 24.6], [30, 24.6], [33, 24.6], [35, 24.6], [12, 25], [14, 25], [18, 25], [26, 11], [26, 8], [37, 18.6], [19, 12], [10, 14]]) m.prop('wood-fence', x, y, [Math.floor(x - 0.8), Math.ceil(y) - 1, 2, 1]);
  // Rice field.
  m.fill('ground', 28, 28, 9, 5, 'rice'); m.fill('solid', 28, 33, 9, 1, 'fence');
  for (const [x, y] of [[19, 31], [27, 14], [36, 9], [45, 25], [10, 6], [45, 11]]) m.prop('big-palm', x + 0.5, y + 1, [x, y, 1, 1]);
  for (const [x, y] of [[8, 16], [21, 8], [26, 31], [37, 26], [20, 27], [38, 33], [12, 33]]) m.prop('small-palm', x + 0.5, y + 1, [x, y, 1, 1]);
  for (const [x, y] of [[13, 23], [32, 26]]) m.put(x, y, 'banana');
  for (let x = 6; x < 48; x++) { m.tree(x, 1); if (x > 11) m.tree(x, 35); }
  for (let y = 2; y < 35; y++) if (y < 19 || y > 23) m.tree(47, y);
  m.put(45, 19, 'sign');
  m.add('point', 'spawn', 15, 19.4); m.add('point', 'home', 15, 19.2);
  m.add('point', 'from-forest', 45.5, 21.5);
  m.add('exit', 'to-forest', 47, 20, { w: 1, h: 3, to: 'forest', at: 'from-village' });
  m.add('npc', 'aling-rosa', 38.5, 18.8); m.add('npc', 'aling-nena', 31.5, 16.95);
  m.add('npc', 'mang-tomas', 31.5, 27.5); m.add('npc', 'totoy', 25.5, 23.5);
  m.add('look', 'home', 15, 17.4); m.add('look', 'well', 28.5, 25.6); m.add('look', 'village-sign', 45.5, 19.5); m.add('look', 'boat', 2.8, 19.5);
  m.save('village');
}

// ---- Forest ----
{
  const m = new MapBuilder(56, 40, 'forest');
  const roads = [[35, 27, 2, 13], [0, 20, 19, 2], [17, 8, 2, 13], [17, 8, 20, 2], [35, 8, 2, 19], [35, 25, 14, 2], [47, 6, 2, 20]];
  for (let i = 0; i < 56 * 40; i++) if ((i * 7919) % 11 === 0) m.ground[i] = T.tallGrass;
  for (let i = 0; i < 56 * 40; i++) if (m.ground[i] === T.forest) { if ((i * 31) % 7 < 2) m.ground[i] = T.forest2; else if ((i * 17) % 29 === 0) m.ground[i] = T.forestFlowers; }
  for (const [x, y, w, h] of [[4, 25, 8, 4], [21, 14, 4, 8], [39, 29, 9, 5], [5, 7, 7, 5]]) m.fill('ground', x, y, w, h, 'tallGrass');
  m.fill('ground', 26, 0, 3, 40, 'water');
  for (const [x, y, w, h] of roads) m.fill('ground', x, y, w, h, 'path');
  m.fill('ground', 26, 8, 3, 2, 'bridge');
  m.fill('ground', 38, 12, 7, 7, 'rice');
  // Rock face with the cave mouth.
  m.fill('solid', 41, 0, 15, 3, 'caveTop');
  m.fill('solid', 41, 3, 15, 3, 'caveWall');
  m.fill('solid', 47, 4, 2, 2, null);
  m.fill('ground', 47, 4, 2, 2, 'caveDoor');
  // Things to keep clear of trees: [x, y, w, h].
  const clear = [...roads, [25, 0, 5, 40], [37, 11, 9, 9], [41, 0, 15, 9], [9, 31, 7, 6], [43, 9, 5, 4], [47, 27, 7, 10]];
  const isClear = (x, y) => clear.some(([a, b, w, h]) => x >= a - 1 && x <= a + w && y >= b - 1 && y <= b + h);
  for (let y = 3; y < 38; y += 3) for (let x = 2; x < 54; x += 3) {
    const tx = x + ((x * 7 + y * 5) % 2), ty = y + ((x * 3 + y * 11) % 2);
    if ((x * 13 + y * 7) % 5 === 0 || isClear(tx, ty)) continue;
    if ((x + y) % 4 === 0) m.bamboo(tx, ty); else m.tree(tx, ty);
  }
  for (let x = 0; x < 56; x++) { if (x < 26 || x > 28) { if (x < 41) m.tree(x, 1); m.tree(x, 39); } }
  for (let y = 2; y < 39; y++) { if (y < 19 || y > 22) m.tree(0, y); if (y > 5) m.tree(55, y); }
  // Plants to pick. If the tile is taken, the next free one to the right is used.
  const plants = {
    bamboo: [[8, 13], [22, 31], [38, 33]],
    coconut: [[14, 27], [31, 20], [44, 30]],
    herbs: [[6, 27], [23, 17], [41, 31], [9, 10]],
    tamarind: [[20, 25], [32, 5], [51, 15]],
    rice: [[39, 13], [43, 13], [39, 17], [43, 17]],
  };
  for (const [name, spots] of Object.entries(plants)) for (const [x, y] of spots) {
    let free = x;
    while (!m.isFree(free, y)) free++;
    m.add('gather', name, free + 0.5, y + 0.5);
  }
  // Way to the swamp, closed by living roots.
  m.fill('solid', 35, 38, 2, 2, null); m.fill('above', 34, 37, 4, 3, null); m.fill('solid', 34, 35, 1, 4, 'bush'); m.fill('solid', 37, 35, 1, 4, 'bush');
  m.put(33, 33, 'sign'); m.add('look', 'swamp-sign', 33.5, 33.5);
  m.add('gate', 'root-gate', 35, 35, { w: 2, h: 1 });
  m.add('point', 'from-swamp', 36, 34);
  m.add('exit', 'to-swamp', 35, 39.3, { w: 2, h: 0.7, to: 'swamp', at: 'from-forest' });
  // Nuno's clearing in the south.
  m.put(12, 33, 'mound');
  for (const [x, y] of [[10, 32], [14, 32], [10, 35], [14, 35]]) m.put(x, y, 'bush');
  m.fill('ground', 11, 34, 3, 2, 'flowers');
  m.put(45, 9, 'campfire'); m.put(50, 8, 'sign'); m.put(3, 19, 'sign');
  m.add('point', 'spawn', 2.5, 21);
  m.add('point', 'from-village', 2.5, 21);
  m.add('point', 'from-cave', 48, 8);
  m.add('exit', 'to-village', 0, 20, { w: 1, h: 2, to: 'village', at: 'from-forest' });
  m.add('exit', 'to-cave', 47, 4, { w: 2, h: 1.5, to: 'cave-entrance', at: 'from-forest' });
  m.add('look', 'forest-sign', 3.5, 19.5);
  m.add('look', 'cave-sign', 50.5, 8.5);
  m.add('look', 'nuno', 12.5, 33.5);
  m.add('look', 'campfire', 45.5, 9.5);
  m.add('fight', 'first-fight', 25, 7, { w: 1, h: 4 });
  m.add('event', 'tikbalang-sighting', 32, 15, { w: 9, h: 1, showX: 41 * 16, showY: 15 * 16 });
  // The old balete in the southeast: the door to the hidden city.
  m.put(50, 33, 'balete'); m.put(49, 33, 'wall'); m.put(51, 33, 'wall');
  m.add('look', 'old-balete', 50.5, 33.5); m.add('point', 'from-balete', 50.5, 35.2);
  m.save('forest');
}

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
  m.add('exit', 'to-forest', 23, 0, { w: 2, h: 0.8, to: 'forest', at: 'from-swamp' });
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

// ---- Dungeon: five rooms, each about one screen ----
function room(openings) {
  const m = new MapBuilder(30, 17, 'caveFloor');
  for (let i = 0; i < 30 * 17; i++) if ((i * 7919) % 17 === 0) m.ground[i] = T.rubble; else if ((i * 31) % 9 === 0) m.ground[i] = T.cave2;
  m.fill('solid', 0, 0, 30, 1, 'caveTop'); m.fill('solid', 0, 1, 30, 1, 'caveWall');
  m.fill('solid', 0, 16, 30, 1, 'caveTop');
  m.fill('solid', 0, 0, 1, 17, 'caveTop'); m.fill('solid', 29, 0, 1, 17, 'caveTop');
  const sides = {
    north: { hole: [14, 0, 2, 2], exit: [14, 0, 2, 1], point: [15, 3.2] },
    south: { hole: [14, 16, 2, 1], exit: [14, 16.4, 2, 0.6], point: [15, 14.8] },
    west: { hole: [0, 8, 1, 2], exit: [0, 8, 0.7, 2], point: [2.2, 9] },
    east: { hole: [29, 8, 1, 2], exit: [29.3, 8, 0.7, 2], point: [27, 9] },
  };
  for (const [side, [to, at]] of Object.entries(openings)) {
    const { hole, exit, point } = sides[side];
    m.fill('solid', ...hole, null);
    m.fill('ground', ...hole, 'path');
    m.add('exit', side, exit[0], exit[1], { w: exit[2], h: exit[3], to, at });
    m.add('point', `from-${to}`, ...point);
  }
  return m;
}
{
  const m = room({ south: ['forest', 'from-cave'], north: ['cave-hall', 'from-cave-entrance'] });
  m.put(10, 1, 'mural'); m.put(19, 1, 'mural');
  m.put(6, 8, 'campfire');
  for (const [x, y] of [[3, 3], [25, 4], [26, 13], [4, 13]]) m.put(x, y, 'crystal');
  for (const [x, y] of [[9, 12], [21, 6], [22, 12], [23, 6]]) m.put(x, y, 'rock');
  m.add('look', 'mural-story', 10.5, 1.6);
  m.add('look', 'mural-order', 19.5, 1.6);
  m.add('look', 'cave-campfire', 6.5, 8.5);
  m.add('gather', 'iron', 24.5, 11.5); m.add('gather', 'iron', 3.5, 5.5);
  m.save('cave-entrance');
}
{
  const m = room({
    south: ['cave-entrance', 'from-cave-hall'], west: ['cave-puzzle', 'from-cave-hall'],
    east: ['cave-treasure', 'from-cave-hall'], north: ['cave-boss', 'from-cave-hall'],
  });
  for (const [x, y] of [[8, 5], [21, 5], [8, 12], [21, 12]]) m.put(x, y, 'rock');
  for (const [x, y] of [[2, 3], [27, 14]]) m.put(x, y, 'crystal');
  m.add('fight', 'hall-fight', 8, 7.5, { w: 14, h: 4 });
  m.add('gate', 'stone-gate', 28, 8, { w: 1, h: 2 });
  m.add('gate', 'moon-gate', 14, 1, { w: 2, h: 1 });
  m.save('cave-hall');
}
{
  const m = room({ east: ['cave-hall', 'from-cave-puzzle'] });
  for (const [x, y] of [[3, 3], [3, 13], [15, 13]]) m.put(x, y, 'crystal');
  for (const [x, y] of [[11, 8], [18, 5], [18, 12]]) m.put(x, y, 'rock');
  m.put(7, 1, 'mural'); m.put(14, 1, 'mural'); m.put(21, 1, 'mural');
  m.add('torch', 'mountain', 7.5, 4.5);
  m.add('torch', 'bamboo', 14.5, 4.5);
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
  const m = room({ south: ['cave-hall', 'from-cave-boss'], north: ['forest', 'from-cave'] });
  for (const [x, y] of [[4, 4], [25, 4], [4, 12], [25, 12]]) m.put(x, y, 'crystal');
  m.add('fight', 'tikbalang', 1, 8, { w: 28, h: 1.5 });
  m.add('gate', 'forest-gate', 14, 1, { w: 2, h: 1 });
  m.save('cave-boss');
}
