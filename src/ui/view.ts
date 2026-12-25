import * as Phaser from 'phaser';

/** All positions in the game use this size. The real screen has twice as many pixels, for sharper art. */
export const VIEW = { w: 480, h: 270 };
export const DETAIL = 2;

/** Where the top left of the screen is for things that do not scroll. Zoom works from the middle of the camera. */
export const SCREEN = { x: (VIEW.w * (DETAIL - 1)) / 2, y: (VIEW.h * (DETAIL - 1)) / 2 };

/** Call in every scene's create(). Scenes that follow the player can still move the camera after this. */
export function setView(scene: Phaser.Scene) {
  scene.cameras.main.setZoom(DETAIL).centerOn(VIEW.w / 2, VIEW.h / 2);
}

/** Pictures have double detail but count as their normal size, so no other code has to think about it. */
export function useDetail(scene: Phaser.Scene) {
  for (const key of scene.textures.getTextureKeys()) {
    const texture = scene.textures.get(key);
    for (const frame of Object.values(texture.frames as Record<string, Phaser.Textures.Frame>)) {
      const w = frame.width / DETAIL, h = frame.height / DETAIL;
      Object.assign(frame, { width: w, height: h, halfWidth: w / 2, halfHeight: h / 2, centerX: w / 2, centerY: h / 2, cutWidth: w, cutHeight: h });
      Object.assign((frame as unknown as { data: { sourceSize: object } }).data.sourceSize, { w, h });
    }
  }
  // Map tiles are looked up by the size of the whole picture.
  const tiles = scene.textures.get('tiles').source[0].glTexture as unknown as { width: number; height: number };
  tiles.width /= DETAIL;
  tiles.height /= DETAIL;
}
