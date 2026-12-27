import type * as Phaser from 'phaser';

/**
 * The game is measured in units: the screen is 480 x 270 of them, and a tile is 16. Each unit is drawn with
 * DETAIL x DETAIL dots, so pictures can have more detail than the units. No other code needs to know about dots.
 */
export const VIEW = { w: 480, h: 270 };
export const DETAIL = 2;
/** The camera grows things from the middle of the screen. This moves the corner back to its place. */
const SHIFT = { x: (VIEW.w * (DETAIL - 1)) / 2, y: (VIEW.h * (DETAIL - 1)) / 2 };

/** For scenes that do not scroll: 0, 0 is the upper left corner of the screen. */
export function fixCamera(scene: Phaser.Scene) {
  scene.cameras.main.setZoom(DETAIL).setScroll(-SHIFT.x, -SHIFT.y);
}
/** For scenes that follow the player. */
export function growCamera(scene: Phaser.Scene) {
  return scene.cameras.main.setZoom(DETAIL);
}

/** Where something must be to stay at one height on the screen while the camera moves. */
export const pinnedY = (y: number) => y + SHIFT.y;
type Pinnable = Phaser.GameObjects.Components.Transform & Phaser.GameObjects.Components.ScrollFactor;
/** Keeps a thing at its place on the screen while the camera moves. Set its position before. */
export function pin<T extends Pinnable>(thing: T): T {
  thing.setScrollFactor(0);
  thing.setPosition(thing.x + SHIFT.x, thing.y + SHIFT.y);
  return thing;
}

/** Where a tap was, in units. */
export const tapped = (pointer: { x: number; y: number }) => ({ x: pointer.x / DETAIL, y: pointer.y / DETAIL });

/** Shakes the screen. The engine counts the zoom twice, for the screen size and for the way it moves. */
export function shake(scene: Phaser.Scene, ms: number, power: number, force = false) {
  scene.cameras.main.shake(ms, power / DETAIL ** 2, force);
}

/** The upper left corner of what the camera shows, in the world. */
export const cornerOf = ({ scrollX, scrollY }: Phaser.Cameras.Scene2D.Camera) => ({ x: scrollX + SHIFT.x, y: scrollY + SHIFT.y });
/** Moves the camera, so this place in the world is in the upper left corner. */
export const lookFrom = (camera: Phaser.Cameras.Scene2D.Camera, x: number, y: number) => camera.setScroll(x - SHIFT.x, y - SHIFT.y);
