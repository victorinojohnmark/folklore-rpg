import * as Phaser from 'phaser';

export const FONT = 'PressStart2P';

/** Pixel text. This font is only sharp at 8, 16, 24... pixels. */
export function addText(scene: Phaser.Scene, x: number, y: number, text: string, color = '#ffffff', size = 8) {
  return scene.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, lineSpacing: 5 });
}

/** The dark blue panel used by all menus and boxes. */
export function addPanel(scene: Phaser.Scene, x: number, y: number, w: number, h: number) {
  const panel = scene.add.graphics();
  panel.fillStyle(0x0c1222).fillRect(x + 2, y, w - 4, h).fillRect(x, y + 2, w, h - 4); // dark edge with cut corners
  panel.fillStyle(0xb98645).fillRect(x + 2, y + 1, w - 4, h - 2).fillRect(x + 1, y + 2, w - 2, h - 4); // bamboo frame
  panel.fillStyle(0xe8c486).fillRect(x + 2, y + 1, w - 4, 1).fillRect(x + 1, y + 2, 1, h - 4);
  panel.fillStyle(0x16213a).fillRect(x + 3, y + 3, w - 6, h - 6);
  panel.fillStyle(0x24345a).fillRect(x + 4, y + 4, w - 8, 1);
  for (const cx of [x + 1, x + w - 6]) for (const cy of [y + 1, y + h - 6]) {
    panel.fillStyle(0x6b4426).fillRect(cx, cy, 5, 5); // rattan ties
    panel.fillStyle(0xf2d59b).fillRect(cx + 1, cy + 1, 1, 3).fillRect(cx + 3, cy + 1, 1, 3);
  }
  return panel;
}
