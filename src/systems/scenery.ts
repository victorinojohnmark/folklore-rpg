import * as Phaser from 'phaser';
import { TILE as T } from '../data/tiles';
import { addFire, addNightLight } from './effects';
import { addWind } from './wind';

/** Large pictures from sprites/props. */
export const SCENERY_IMAGES = [
  'store', 'store-counter', 'long-hut', 'kubo', 'big-palm', 'small-palm', 'garden-bush', 'stone-well', 'stone-face', 'boat-brown', 'boat-red',
  'wood-fence', 'notice', 'leaf-pot', 'fern', 'fern2', 'leafy', 'spiky', 'flowers-red', 'flowers-orange', 'flowers-blue', 'flowers-mix',
  'tree1', 'tree2', 'tree3', 'tree-small', 'bamboo', 'banana', 'bush', 'pot', 'rock', 'crystal',
  'horse-shrine', 'mushrooms', 'knot', 'giant-tree',
  'coral-red', 'coral-gold', 'coral-violet', 'tide-shell', 'coral-mouth', 'wreck', 'bangka-side', 'bangka-front',
  'mirror-a', 'mirror-b', 'moon-eye', 'moon-window', 'gong', 'pillar', 'broken-pillar', 'moon-altar', 'moon-temple', 'big-moon', 'moon-stone',
  'hook-post', 'dry-fish', 'old-roots', 'water-wheel', 'root-door', 'campfire', 'mangrove1', 'mangrove2', 'sign', 'cave-mouth', 'cave-hill', 'forge', 'stall-charms', 'stall-weaver',
  'burrow', 'road-lamp', 'road-lamp-old', 'garden-bed', 'garden-bed-old', 'kalesa', 'kalesa-old', 'banderitas', 'banderitas-old',
  'sky-house', 'pine', 'pine2', 'cloth-line', 'old-loom', 'loom-light', 'omen-tree', 'omen-bird', 'cloud-bank', 'echo-stone', 'small-mound', 'small-mound-open',
  'balete', 'silver-tree', 'lamp', 'feast', 'palace',
];

interface Piece {
  /** One is picked for each place. */
  images: string[];
  /** Moves the picture, in pixels from the middle of the tile's bottom edge. */
  dx?: number;
  dy?: number;
  /** Moves the line that decides what is in front, without moving the picture. */
  front?: number;
}

// Maps are drawn with simple tiles in Tiled. The game hides those and shows these pictures instead.
const PIECES: Record<number, Piece> = {
  [T.trunk]: { images: ['tree1', 'tree2', 'tree1', 'tree3', 'tree2'] },
  [T.pine]: { images: ['pine', 'pine2'] },
  [T.mangrove]: { images: ['mangrove1', 'mangrove2'], dy: 3 },
  [T.bamboo]: { images: ['bamboo'] },
  [T.palmTrunk]: { images: ['big-palm', 'small-palm'] },
  [T.banana]: { images: ['banana'] },
  [T.bush]: { images: ['bush'], dy: 1 },
  [T.pot]: { images: ['pot'] },
  [T.mound]: { images: ['stone-face'], dy: 3 },
  [T.rock]: { images: ['rock'], dy: 1 },
  [T.crystal]: { images: ['crystal'] },
  [T.campfire]: { images: ['campfire'], dy: 2 },
  [T.sign]: { images: ['sign'] },
  [T.balete]: { images: ['balete'], dy: 4 },
  [T.silverTree]: { images: ['silver-tree'] },
  [T.lamp]: { images: ['lamp'], dy: 1 },
  [T.feast]: { images: ['feast'], dy: 3 },
  [T.palace]: { images: ['palace'], dx: 8, dy: 8, front: -6 },
};
const HIDDEN = new Set<number>([
  ...Object.keys(PIECES).map(Number), T.leaves, T.bambooTop, T.palm1, T.palm2, T.palm3, T.palm4, T.palm5, T.palm6,
  T.wall,
]);

/** Warm light at night: x and y from the bottom middle of the picture, and size. */
const WINDOWS: Record<string, [number, number, number][]> = {
  'long-hut': [[2, -46, 0.6]], 'sky-house': [[0, -40, 0.7]], forge: [[-20, -20, 0.9]], 'stall-charms': [[-20, -36, 0.5], [19, -36, 0.5]], 'stall-weaver': [[-20, -36, 0.5], [19, -36, 0.5]], kubo: [[2, -34, 0.7]], store: [[6, -26, 1]],
};

const GRASS = new Set<number>([T.grass, T.grass2, T.flowers]);
const FOREST = new Set<number>([T.forest, T.forest2, T.forestFlowers, T.tallGrass]);
const MUD = new Set<number>([T.mud, T.mud2]);
/** Each water tile and the one that comes after it. */
const WATER = new Map<number, number>([
  [T.water, T.water2], [T.water2, T.water3], [T.water3, T.water], [T.bog, T.bog2], [T.bog2, T.bog3], [T.bog3, T.bog],
  [T.sea, T.sea2], [T.sea2, T.sea3], [T.sea3, T.sea],
]);
const SOFT = new Set<number>([T.path, T.path2, T.sand, T.rice, T.cloud]);
/** The cave is entered from outside only where the door meets grass or a path. */
const isOutside = (index: number) => FOREST.has(index) || index === T.path || index === T.path2;
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const CORNERS = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
const FRINGE_COLUMNS = 8;
const WATER_MS = 380;

export interface Scenery {
  /** Draws only what is near the player, and makes trees and roofs see-through while the player is behind them. */
  update(player: { x: number; y: number }, ms: number): void;
  /** Turns house lights on. From 0 (day) to 1 (night). */
  setNight(dark: number): void;
}

type Layer = Phaser.Tilemaps.TilemapLayer;

/** Pictures with an odd width have their middle between two pixels. This puts them on whole pixels, so they never shake. */
const onPixels = (image: Phaser.GameObjects.Image) => image.setX(Math.round(image.x - image.width / 2) + image.width / 2);

/** Everything placed on the map except pictures: people, signs, exits, plants to pick. */
const peopleIn = (ground: Layer) => (ground.tilemap.getObjectLayer('things')?.objects ?? []).filter((o) => o.type !== 'prop');

/** Draws the scenery for a map. `x` and `y` move everything, like the layers' own position. */
export function addScenery(scene: Phaser.Scene, ground: Layer, solid: Layer, above: Layer, x = 0, y = 0): Scenery {
  const before = new Set(scene.children.list);
  const tall: Phaser.GameObjects.Image[] = [];
  const lights: Phaser.GameObjects.Image[] = [];
  const at = (layer: Layer, tx: number, ty: number) => layer.getTileAt(tx, ty)?.index ?? 0;

  const people = peopleIn(ground);
  /** True when a big tree here would cover a sign, a plant to pick or a person. */
  const hidesSomething = (tx: number, ty: number) => people.some((o) => ['look', 'gather', 'npc'].includes(o.type) && Math.abs(o.x! - tx * 16 - 8) < 38 && o.y! < ty * 16 + 2 && o.y! > ty * 16 - 58);

  // In the forest the cave is inside a hill, which is one picture. Rock walls are for the inside of caves.
  let wild = false;
  ground.forEachTile((tile) => { wild ||= FOREST.has(tile.index); });

  // Rock walls use one large picture, so the stones do not repeat in every tile.
  solid.forEachTile((tile) => {
    if (wild && (tile.index === T.caveWall || tile.index === T.caveTop)) tile.setVisible(false);
    if (wild || tile.index !== T.caveWall) return;
    const wall = scene.add.image(x + tile.x * 16, y + tile.y * 16, 'cliff', (tile.y % 3) * 6 + (tile.x % 6)).setOrigin(0).setDepth(solid.depth + 0.1);
    if (at(solid, tile.x, tile.y - 1) !== T.caveWall) wall.setTint(0xffffff, 0xffffff, 0xd8d4e8, 0xd8d4e8);
    if (GRASS.has(at(ground, tile.x, tile.y - 1))) scene.add.image(wall.x, wall.y, 'fringe', 0).setOrigin(0).setDepth(wall.depth + 0.01); // a cliff with grass on top
    if (at(solid, tile.x, tile.y + 1) !== T.caveWall) scene.add.rectangle(wall.x, wall.y + 13, 16, 3, 0x120d1c, 0.55).setOrigin(0).setDepth(wall.depth + 0.01);
  });

  for (const layer of [solid, above]) {
    layer.forEachTile((tile) => {
      if (!HIDDEN.has(tile.index)) return;
      tile.setVisible(false);
      const piece = PIECES[tile.index];
      if (!piece) return;
      let name = piece.images[(tile.x * 7 + tile.y * 13) % piece.images.length];
      if (/^tree\d/.test(name) && hidesSomething(tile.x, tile.y)) name = 'tree-small';
      const baseX = x + tile.x * 16 + 8;
      const baseY = y + tile.y * 16 + 16;
      const depth = 10 + (tile.y * 16 + 16 + (piece.dy ?? 0) + (piece.front ?? 0)) * 0.001;
      const image = scene.add.image(baseX + (piece.dx ?? 0), baseY + (piece.dy ?? 0), name).setOrigin(0.5, 1).setDepth(depth);
      onPixels(image);
      if (image.height > 40 && name !== 'palace') tall.push(image);
      if (name === 'lamp') lights.push(addNightLight(scene, image.x, image.y - 28, 0.8));
      if (name === 'palace') lights.push(addNightLight(scene, image.x, image.y - 24, 1.3));
      if (name === 'balete') lights.push(addNightLight(scene, image.x, image.y - 16, 0.7));
      if (name === 'campfire') addFire(scene, baseX, baseY - 9, depth + 0.0001, at(ground, tile.x, tile.y) >= T.caveFloor && at(ground, tile.x, tile.y) <= T.rock ? 1 : 0.35); // weaker in daylight
    });
  }
  // Large things placed as objects of type "prop". Their point is the middle of the bottom edge.
  for (const { type, name, x: px = 0, y: py = 0 } of ground.tilemap.getObjectLayer('things')?.objects ?? []) {
    if (type !== 'prop') continue;
    const image = scene.add.image(Math.round(x + px), Math.round(y + py), name).setOrigin(0.5, 1).setDepth(10 + (py - (name === 'store' ? 24 : 4)) * 0.001); // the seller stands inside the store
    onPixels(image);
    if (image.height > 60 && name !== 'store') tall.push(image);
    for (const [dx, dy, size] of WINDOWS[name] ?? []) lights.push(addNightLight(scene, image.x + dx, image.y + dy, size));
  }
  ground.forEachTile((tile) => {
    const first = tile.index === T.caveDoor && at(ground, tile.x - 1, tile.y) !== T.caveDoor && at(ground, tile.x, tile.y + 1) !== T.caveDoor;
    if (first && wild) scene.add.image(x + tile.x * 16 + 8, y + tile.y * 16 + 20, 'cave-hill').setOrigin(0.5, 1).setDepth(1.9);
    if (first && isOutside(at(ground, tile.x, tile.y + 1))) scene.add.image(x + tile.x * 16 + 16, y + tile.y * 16 + 18, 'cave-mouth').setOrigin(0.5, 1).setDepth(2);
  });
  solid.forEachTile((tile) => { if (tile.index === T.caveWall) tile.flipX = (tile.x * 7 + tile.y * 3) % 5 < 2; });
  addFringe(scene, ground, at, x, y);
  addPlants(scene, ground, [solid, above], at, x, y);
  const water: Phaser.Tilemaps.Tile[] = [];
  ground.forEachTile((tile) => { if (WATER.has(tile.index)) water.push(tile); });
  scene.time.addEvent({
    delay: WATER_MS, loop: true,
    callback: () => { for (const tile of water) tile.index = WATER.get(tile.index) ?? tile.index; },
  });
  addWind(scene);
  const near = showNear(scene, scene.children.list.filter((one) => !before.has(one)) as Picture[], ground.width, ground.height);

  return {
    setNight(dark) {
      for (const light of lights) light.setAlpha(dark);
    },
    update(player, ms) {
      near(player);
      for (const image of tall) {
        if (!image.displayList) continue; // far away
        // Once faded it stays faded a little longer, so walking along the edge does not make it blink.
        const more = image.getData('faded') ? 7 : 0;
        const behind = player.y < image.y - 8 + more && player.y > image.y - image.height + 22 - more && Math.abs(player.x - image.x) < image.width / 2 - 12 + more;
        image.setData('faded', behind);
        const goal = behind ? 0.5 : 1, step = ms / 260;
        image.alpha = Math.abs(goal - image.alpha) <= step ? goal : image.alpha + Math.sign(goal - image.alpha) * step;
      }
    },
  };
}

type Picture = Phaser.GameObjects.Image;
/** Pictures are grouped in squares of this many pixels. */
const SQUARE = 128;
/** Half the screen, and room for the largest picture. */
const NEAR = { x: 240 + 120, y: 135 + 150 };

/**
 * A forest has thousands of pictures, and phones are too slow to go through all of them for every frame.
 * This takes pictures far from the screen out of the scene, and puts them back in time.
 */
function showNear(scene: Phaser.Scene, pictures: Picture[], width: number, height: number) {
  const squares = new Map<string, { x: number; y: number; shown: boolean; pictures: Picture[] }>();
  pictures.forEach((picture, i) => {
    picture.setDepth(picture.depth + i * 1e-9); // the same order again after coming back
    const [x, y] = [Math.floor(picture.x / SQUARE), Math.floor(picture.y / SQUARE)], key = `${x},${y}`;
    if (!squares.has(key)) squares.set(key, { x, y, shown: true, pictures: [] });
    squares.get(key)!.pictures.push(picture);
  });
  // The scene only cleans up what it can see.
  scene.events.once('shutdown', () => { for (const s of squares.values()) if (!s.shown) for (const picture of s.pictures) picture.destroy(); });
  const middle = (at: number, half: number, size: number) => (size < half * 2 ? size / 2 : Math.max(half, Math.min(at, size - half)));
  let last = '';
  return (player: { x: number; y: number }) => {
    // The same place as the camera, which stops at the edges of the map.
    const [cx, cy] = [middle(player.x, 240, width), middle(player.y, 135, height)];
    const range = [cx - NEAR.x, cx + NEAR.x, cy - NEAR.y, cy + NEAR.y].map((v) => Math.floor(v / SQUARE)), key = range.join();
    if (key === last) return;
    last = key;
    for (const square of squares.values()) {
      const show = square.x >= range[0] && square.x <= range[1] && square.y >= range[2] && square.y <= range[3];
      if (show === square.shown) continue;
      square.shown = show;
      for (const picture of square.pictures) {
        if (show) picture.addToDisplayList();
        else picture.removeFromDisplayList();
      }
    }
  };
}

/** Ferns, flowers and stones on open grass. Only for looks: the player walks over them. */
function addPlants(scene: Phaser.Scene, ground: Layer, others: Layer[], at: (l: Layer, x: number, y: number) => number, x: number, y: number) {
  const people = peopleIn(ground);
  ground.forEachTile((tile) => {
    const forest = FOREST.has(tile.index) && tile.index !== T.tallGrass, garden = tile.index === T.garden;
    if ((!forest && !garden && !GRASS.has(tile.index)) || others.some((l) => at(l, tile.x, tile.y))) return;
    // Keep people, doors and the front of buildings clear.
    if (others.some((l) => at(l, tile.x, tile.y - 1) === T.wall || at(l, tile.x, tile.y + 1) === T.wall)) return;
    if (people.some((o) => Math.abs(o.x! - tile.x * 16 - 8) < 26 && Math.abs(o.y! - tile.y * 16 - 8) < 26)) return;
    const pick = (Math.imul(tile.x + 11, 73856093) ^ Math.imul(tile.y + 5, 19349663)) >>> 0;
    if (pick % 100 >= (forest ? 12 : 15)) return;
    const px = x + tile.x * 16 + 8, py = y + tile.y * 16 + 14;
    if (garden) return void scene.add.image(px, py - 8, 'decor', [5, 5, 2][(pick >>> 8) % 3]).setDepth(1.5);
    const kinds = forest ? ['fern', 'fern2', 'leafy', 'spiky', 'fern', 'leafy', 'flowers-orange'] : ['fern', 'fern2', 'flowers-red', 'flowers-orange', 'flowers-blue', 'flowers-mix'];
    onPixels(scene.add.image(px, py, kinds[(pick >>> 8) % kinds.length]).setOrigin(0.5, 1).setDepth(10 + (tile.y * 16 + 8) * 0.001));
  });
}

/** Grass grows over the edges of paths and shores. */
function addFringe(scene: Phaser.Scene, ground: Layer, at: (l: Layer, x: number, y: number) => number, x: number, y: number) {
  // One for each square, so far ones can be left out too.
  const parts = new Map<string, Phaser.GameObjects.Blitter>();
  const partAt = (tx: number, ty: number) => {
    const [sx, sy] = [Math.floor(tx * 16 / SQUARE) * SQUARE, Math.floor(ty * 16 / SQUARE) * SQUARE], key = `${sx},${sy}`;
    if (!parts.has(key)) parts.set(key, scene.add.blitter(x + sx, y + sy, 'fringe').setDepth(0.5));
    return parts.get(key)!;
  };
  ground.forEachTile((tile) => {
    const wet = WATER.has(tile.index);
    if (!wet && !SOFT.has(tile.index)) return;
    const row = (dx: number, dy: number) => {
      const next = at(ground, tile.x + dx, tile.y + dy);
      if (GRASS.has(next)) return wet ? 2 : 0;
      if (FOREST.has(next)) return wet ? 3 : 1;
      if (wet && MUD.has(next)) return 5;
      return wet && next === T.sand ? 4 : -1;
    };
    const place = (r: number, column: number) => {
      const part = partAt(tile.x, tile.y);
      part.create(x + tile.x * 16 - part.x, y + tile.y * 16 - part.y, r * FRINGE_COLUMNS + column);
    };
    const sides = SIDES.map(([dx, dy]) => row(dx, dy));
    sides.forEach((r, i) => { if (r >= 0) place(r, i); });
    CORNERS.forEach(([dx, dy], i) => {
      const r = row(dx, dy);
      if (r >= 0 && sides[dy < 0 ? 0 : 2] < 0 && sides[dx > 0 ? 1 : 3] < 0) place(r, 4 + i);
    });
  });
}
