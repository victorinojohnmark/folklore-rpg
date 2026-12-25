import * as Phaser from 'phaser';
import { TILE as T } from '../data/tiles';
import { addFire, addNightLight } from './effects';

/** Large pictures from sprites/props. */
export const SCENERY_IMAGES = [
  'tree1', 'tree2', 'tree3', 'palm', 'bamboo', 'banana', 'bush', 'pot', 'well', 'mound', 'rock', 'crystal',
  'campfire', 'mangrove1', 'mangrove2', 'sign', 'boat', 'hut1', 'hut2', 'hut3', 'stall', 'counter', 'cave-mouth',
  'balete', 'silver-tree', 'lamp', 'feast', 'palace',
];

interface Piece {
  /** One is picked for each place. */
  images: string[];
  /** Moves the picture, in pixels from the middle of the tile's bottom edge. */
  dx?: number;
  dy?: number;
  /** Only draw for the first tile in a row of the same kind. */
  firstOnly?: boolean;
  /** Moves the line that decides what is in front, without moving the picture. */
  front?: number;
}

// Maps are drawn with simple tiles in Tiled. The game hides those and shows these pictures instead.
const PIECES: Record<number, Piece> = {
  [T.trunk]: { images: ['tree1', 'tree2', 'tree1', 'tree3', 'tree2'] },
  [T.mangrove]: { images: ['mangrove1', 'mangrove2'], dy: 3 },
  [T.bamboo]: { images: ['bamboo'] },
  [T.palmTrunk]: { images: ['palm'] },
  [T.banana]: { images: ['banana'] },
  [T.bush]: { images: ['bush'], dy: 1 },
  [T.pot]: { images: ['pot'] },
  [T.well]: { images: ['well'], dy: 3 },
  [T.mound]: { images: ['mound'], dy: 3 },
  [T.rock]: { images: ['rock'], dy: 1 },
  [T.crystal]: { images: ['crystal'] },
  [T.campfire]: { images: ['campfire'], dy: 2 },
  [T.sign]: { images: ['sign'] },
  [T.boatL]: { images: ['boat'], dx: 8, dy: 4 },
  [T.door]: { images: ['hut1', 'hut2', 'hut3'], dx: 8, dy: 3, front: -3 },
  [T.awning]: { images: ['stall'], dx: 32, dy: 32, front: -20, firstOnly: true },
  [T.balete]: { images: ['balete'], dy: 4 },
  [T.silverTree]: { images: ['silver-tree'] },
  [T.lamp]: { images: ['lamp'], dy: 1 },
  [T.feast]: { images: ['feast'], dy: 3 },
  [T.palace]: { images: ['palace'], dx: 8, dy: 8, front: -6 },
  [T.counter]: { images: ['counter'], dx: 32, firstOnly: true },
};
const HIDDEN = new Set<number>([
  ...Object.keys(PIECES).map(Number), T.leaves, T.bambooTop, T.palm1, T.palm2, T.palm3, T.palm4, T.palm5, T.palm6,
  T.roof, T.roofL, T.roofR, T.wall, T.window, T.boatR, T.goods,
]);

const GRASS = new Set<number>([T.grass, T.grass2, T.flowers]);
const FOREST = new Set<number>([T.forest, T.forest2, T.forestFlowers, T.tallGrass]);
const MUD = new Set<number>([T.mud, T.mud2]);
/** Each water tile and the one that comes after it. */
const WATER = new Map<number, number>([
  [T.water, T.water2], [T.water2, T.water3], [T.water3, T.water], [T.bog, T.bog2], [T.bog2, T.bog3], [T.bog3, T.bog],
]);
const SOFT = new Set<number>([T.path, T.path2, T.sand, T.rice]);
/** The cave is entered from outside only where the door meets grass or a path. */
const isOutside = (index: number) => FOREST.has(index) || index === T.path || index === T.path2;
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const CORNERS = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
const FRINGE_COLUMNS = 8;
const WATER_MS = 380;

export interface Scenery {
  /** Makes trees and roofs see-through while the player is behind them. */
  update(player: { x: number; y: number }): void;
  /** Turns house lights on. From 0 (day) to 1 (night). */
  setNight(dark: number): void;
}

type Layer = Phaser.Tilemaps.TilemapLayer;

/** Draws the scenery for a map. `x` and `y` move everything, like the layers' own position. */
export function addScenery(scene: Phaser.Scene, ground: Layer, solid: Layer, above: Layer, x = 0, y = 0): Scenery {
  const tall: Phaser.GameObjects.Image[] = [];
  const lights: Phaser.GameObjects.Image[] = [];
  const at = (layer: Layer, tx: number, ty: number) => layer.getTileAt(tx, ty)?.index ?? 0;

  for (const layer of [solid, above]) {
    layer.forEachTile((tile) => {
      if (!HIDDEN.has(tile.index)) return;
      tile.setVisible(false);
      const piece = PIECES[tile.index];
      if (!piece || (piece.firstOnly && [T.counter, T.goods, T.awning].some((t) => t === at(layer, tile.x - 1, tile.y)))) return;
      const name = piece.images[(tile.x * 7 + tile.y * 13) % piece.images.length];
      const baseX = x + tile.x * 16 + 8;
      const baseY = y + tile.y * 16 + 16;
      const depth = 10 + (tile.y * 16 + 16 + (piece.dy ?? 0) + (piece.front ?? 0)) * 0.001;
      const image = scene.add.image(baseX + (piece.dx ?? 0), baseY + (piece.dy ?? 0), name).setOrigin(0.5, 1).setDepth(depth);
      if (image.height > 40 && name !== 'stall' && name !== 'palace') tall.push(image);
      if (name.startsWith('hut')) for (const side of [-41, 33]) lights.push(addNightLight(scene, image.x + side, image.y - 27, 0.5));
      if (name === 'lamp') lights.push(addNightLight(scene, image.x, image.y - 28, 0.8));
      if (name === 'palace') lights.push(addNightLight(scene, image.x, image.y - 24, 1.3));
      if (name === 'balete') lights.push(addNightLight(scene, image.x, image.y - 16, 0.7));
      if (name === 'stall') lights.push(addNightLight(scene, image.x, image.y - 12, 0.9));
      if (name === 'campfire') addFire(scene, baseX, baseY - 9, depth + 0.0001, at(ground, tile.x, tile.y) >= T.caveFloor && at(ground, tile.x, tile.y) <= T.rock ? 1 : 0.35); // weaker in daylight
    });
  }
  ground.forEachTile((tile) => {
    const first = tile.index === T.caveDoor && at(ground, tile.x - 1, tile.y) !== T.caveDoor && at(ground, tile.x, tile.y + 1) !== T.caveDoor;
    if (first && isOutside(at(ground, tile.x, tile.y + 1))) scene.add.image(x + tile.x * 16 + 16, y + tile.y * 16 + 18, 'cave-mouth').setOrigin(0.5, 1).setDepth(2);
  });
  solid.forEachTile((tile) => { if (tile.index === T.caveWall) tile.flipX = (tile.x * 7 + tile.y * 3) % 5 < 2; });
  addFringe(scene, ground, at, x, y);
  addPlants(scene, ground, [solid, above], at, x, y);
  scene.time.addEvent({
    delay: WATER_MS, loop: true,
    callback: () => ground.forEachTile((tile) => {
      tile.index = WATER.get(tile.index) ?? tile.index;
    }),
  });

  return {
    setNight(dark) {
      for (const light of lights) light.setAlpha(dark);
    },
    update(player) {
      for (const image of tall) {
        const behind = player.y < image.y - 4 && player.y > image.y - image.height + 14 && Math.abs(player.x - image.x) < image.width / 2 - 4;
        image.alpha += ((behind ? 0.45 : 1) - image.alpha) * 0.2;
      }
    },
  };
}

/** Ferns, flowers and stones on open grass. Only for looks: the player walks over them. */
function addPlants(scene: Phaser.Scene, ground: Layer, others: Layer[], at: (l: Layer, x: number, y: number) => number, x: number, y: number) {
  ground.forEachTile((tile) => {
    const forest = FOREST.has(tile.index) && tile.index !== T.tallGrass, garden = tile.index === T.garden;
    if ((!forest && !garden && !GRASS.has(tile.index)) || others.some((l) => at(l, tile.x, tile.y))) return;
    const pick = (Math.imul(tile.x + 11, 73856093) ^ Math.imul(tile.y + 5, 19349663)) >>> 0;
    if (pick % 100 >= (forest ? 9 : 12)) return;
    const frame = garden ? [5, 5, 2][(pick >>> 8) % 3] : forest ? [4, 4, 5, 3][(pick >>> 8) % 4] : [0, 1, 2, 1, 2, 3][(pick >>> 8) % 6];
    scene.add.image(x + tile.x * 16 + 8, y + tile.y * 16 + 6, 'decor', frame).setDepth(1.5);
  });
}

/** Grass grows over the edges of paths and shores. */
function addFringe(scene: Phaser.Scene, ground: Layer, at: (l: Layer, x: number, y: number) => number, x: number, y: number) {
  const fringe = scene.add.blitter(x, y, 'fringe').setDepth(0.5);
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
    const place = (r: number, column: number) => fringe.create(tile.x * 16, tile.y * 16, r * FRINGE_COLUMNS + column);
    const sides = SIDES.map(([dx, dy]) => row(dx, dy));
    sides.forEach((r, i) => { if (r >= 0) place(r, i); });
    CORNERS.forEach(([dx, dy], i) => {
      const r = row(dx, dy);
      if (r >= 0 && sides[dy < 0 ? 0 : 2] < 0 && sides[dx > 0 ? 1 : 3] < 0) place(r, 4 + i);
    });
  });
}
