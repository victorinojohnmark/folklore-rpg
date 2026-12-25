import * as Phaser from 'phaser';

export const FONT = 'PressStart2P';

/** Pixel text. This font is only sharp at 8, 16, 24... pixels. */
export function addText(scene: Phaser.Scene, x: number, y: number, text: string, color = '#ffffff', size = 8) {
  return scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, lineSpacing: 5 });
}

/** Draws a navy panel: dark edge, steel rim and a thin inner line. `warm` gives the bronze rim of the bag. */
export function drawPanel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, { warm = false, inner = true } = {}) {
  const [rim, line] = warm ? [0x6e4c36, 0x9a704e] : [0x33466e, 0x4c628f];
  g.fillStyle(0x0b1020).fillRect(x + 2, y, w - 4, h).fillRect(x, y + 2, w, h - 4).fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle(rim).fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle(0x1b2947).fillRect(x + 3, y + 3, w - 6, h - 6);
  if (!inner) return;
  g.fillStyle(line).fillRect(x + 7, y + 6, w - 14, 1).fillRect(x + 7, y + h - 7, w - 14, 1).fillRect(x + 6, y + 7, 1, h - 14).fillRect(x + w - 7, y + 7, 1, h - 14);
}

export function addPanel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, options = {}) {
  const panel = scene.add.graphics();
  drawPanel(panel, x, y, w, h, options);
  return panel;
}

/** A label with cut corners and a pale rim, as used for area names. */
export function drawLabel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number) {
  for (const [grow, color] of [[0, 0x0b1020], [-1, 0x9fb2d4], [-2, 0x14213d]]) {
    const [a, b, c, d] = [x - grow, y - grow, w + grow * 2, h + grow * 2];
    g.fillStyle(color).fillRect(a + 3, b, c - 6, d).fillRect(a, b + 3, c, d - 6).fillRect(a + 1, b + 1, c - 2, d - 2);
  }
}
