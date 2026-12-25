import * as Phaser from 'phaser';

export const FONT = 'PressStart2P';

/** Pixel text. This font is only sharp at 8, 16, 24... pixels. */
export function addText(scene: Phaser.Scene, x: number, y: number, text: string, color = '#ffffff', size = 8) {
  return scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, lineSpacing: 5 });
}

/** The dark blue panel used by all menus and boxes. */
export function addPanel(scene: Phaser.Scene, x: number, y: number, w: number, h: number) {
  return scene.add.rectangle(x, y, w, h, 0x16213a, 0.94).setOrigin(0).setStrokeStyle(2, 0x5b6f9c);
}
