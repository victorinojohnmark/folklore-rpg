import type * as Phaser from 'phaser';

/** The new art is loaded only when a place needs it. One sheet is a picture and a list of its pieces. */
export const artKey = (name: string) => `art-${name}`;

/** Call this in a scene's `preload`. Sheets that are already in memory are not loaded again. */
export function loadSheet(scene: Phaser.Scene, folder: string, ...names: string[]) {
  const before = scene.load.path;
  scene.load.setPath('assets/art');
  for (const name of new Set(names)) {
    if (scene.textures.exists(artKey(name))) continue;
    scene.load.atlas(artKey(name), `${folder}/${name}.png`, `${folder}/${name}.json`);
  }
  scene.load.path = before;
}
