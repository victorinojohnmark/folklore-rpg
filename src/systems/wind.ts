import type * as Phaser from 'phaser';
import { TILE as T } from '../data/tiles';

/** `stiff`: how much of the picture, from the bottom, never moves. `reach`: how far the top moves, in pixels. */
interface Plant { stiff: number; reach: number }
const TREE = { stiff: 0.34, reach: 1.5 }, PALM = { stiff: 0.3, reach: 2.2 }, SMALL = { stiff: 0.2, reach: 1.5 };
const PLANTS: Record<string, Plant> = {
  tree1: TREE, tree2: TREE, tree3: TREE, 'tree-small': TREE, balete: { stiff: 0.45, reach: 1 }, 'silver-tree': TREE, 'giant-tree': { stiff: 0.55, reach: 1 },
  mangrove1: { stiff: 0.45, reach: 1.1 }, mangrove2: { stiff: 0.45, reach: 1.1 },
  pine: TREE, pine2: TREE, 'big-palm': PALM, 'small-palm': PALM, banana: PALM, bamboo: PALM, bush: SMALL, 'garden-bush': { stiff: 0.4, reach: 1 }, 'leaf-pot': { stiff: 0.5, reach: 1.2 },
  fern: SMALL, fern2: SMALL, leafy: SMALL, spiky: SMALL, 'flowers-red': SMALL, 'flowers-orange': SMALL, 'flowers-blue': SMALL, 'flowers-mix': SMALL,
};
/** Plants that are part of the ground. They all move together. */
const GROUND: number[] = [T.flowers, T.forestFlowers, T.tallGrass, T.reeds];
const FRAMES = 12;
/** One slow breath of wind takes FRAMES x FRAME_MS, a bit more than three seconds. */
const FRAME_MS = 280;
/** Room at the sides for leaves that move out of the picture. */
const PAD = 3;

/** How many pixels a spot moves to the side. `high` is 0 where the plant is stiff and 1 at the top. */
export function push(frame: number, x: number, y: number, high: number, reach: number) {
  if (high <= 0) return 0;
  const turn = (frame / FRAMES) * Math.PI * 2;
  return Math.round(high * reach * Math.sin(turn) + Math.min(1, high * 3) * 0.55 * Math.sin(turn + x * 0.16 + y * 0.22));
}

/** The wind moves from left to right, so plants do not all move at the same time. */
export const frameAt = (time: number, x: number, y: number) => {
  const step = Math.floor(time / FRAME_MS - x * 0.045 - y * 0.02) % FRAMES;
  return step < 0 ? step + FRAMES : step;
};

const read = (source: CanvasImageSource, w: number, h: number) => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.drawImage(source, 0, 0);
  return new Uint32Array(pen.getImageData(0, 0, w, h).data.buffer);
};

let still: Uint32Array;
let groundFrame = -1;

/** Makes the moving pictures once, when the game loads. Whole pixels only, so it stays pixel art. */
export function prepareWind(scene: Phaser.Scene) {
  for (const [name, { stiff, reach }] of Object.entries(PLANTS)) {
    const image = scene.textures.get(name).getSourceImage() as HTMLImageElement, [w, h] = [image.width, image.height], wide = w + PAD * 2;
    const from = read(image, w, h), sheet = scene.textures.createCanvas(`${name}-wind`, wide * FRAMES, h)!;
    const data = sheet.context.createImageData(wide * FRAMES, h), to = new Uint32Array(data.data.buffer);
    for (let f = 0; f < FRAMES; f++) for (let y = 0; y < h; y++) {
      const high = ((h - y) / h - stiff) / (1 - stiff);
      for (let x = 0; x < wide; x++) {
        const at = x - PAD - push(f, x, y, high, reach);
        if (at >= 0 && at < w) to[y * wide * FRAMES + f * wide + x] = from[y * w + at];
      }
    }
    sheet.context.putImageData(data, 0, 0);
    sheet.refresh();
    // The extra room is not counted in the size, so everything stays in the same place.
    for (let f = 0; f < FRAMES; f++) sheet.add(f, 0, f * wide, 0, wide, h)!.setTrim(w, h, -PAD, 0, wide, h);
  }
  const image = scene.textures.get('tiles').getSourceImage() as HTMLImageElement;
  still = read(image, image.width, image.height);
  scene.textures.remove('tiles');
  const tiles = scene.textures.createCanvas('tiles', image.width, image.height)!;
  tiles.context.drawImage(image, 0, 0);
  tiles.refresh();
}

function moveGround(scene: Phaser.Scene, frame: number) {
  if (frame === groundFrame) return;
  groundFrame = frame;
  const tiles = scene.textures.get('tiles') as Phaser.Textures.CanvasTexture, columns = tiles.width / 16;
  for (const tile of GROUND) {
    const [left, top] = [((tile - 1) % columns) * 16, Math.floor((tile - 1) / columns) * 16];
    const data = tiles.context.createImageData(16, 16), to = new Uint32Array(data.data.buffer);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const at = Math.max(0, Math.min(15, x - push(frame, x * 2, y * 2, 0.5, 1)));
      to[y * 16 + x] = still[(top + y) * tiles.width + left + at];
    }
    tiles.context.putImageData(data, left, top);
  }
  tiles.refresh();
}

/** Trees, flowers and grass in this scene move slowly in the wind. Only pictures near the screen cost time. */
export function addWind(scene: Phaser.Scene) {
  const blow = () => {
    const time = scene.time.now;
    moveGround(scene, frameAt(time, 0, 0));
    for (const child of scene.children.list) {
      if (child.type !== 'Image') continue;
      const image = child as Phaser.GameObjects.Image, key = image.texture.key;
      if (PLANTS[key]) image.setTexture(`${key}-wind`, frameAt(time, image.x, image.y));
      else if (key.endsWith('-wind')) {
        const frame = frameAt(time, image.x, image.y);
        if (Number(image.frame.name) !== frame) image.setFrame(frame, false, false);
      }
    }
  };
  blow();
  scene.time.addEvent({ delay: FRAME_MS / 4, loop: true, callback: blow });
}
