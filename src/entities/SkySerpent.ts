import type * as Phaser from 'phaser';
import { calm } from '../systems/calm';
import { VIEW } from '../systems/screen';
import { drawGlow, drawPools, drawShadow, Painter, Snake } from './serpentBody';

/** Bakunawa, before the fight: he only flies around the moon over the altar. */
export class SkySerpent {
  private readonly snake = new Snake(-60, 60, 90);
  private readonly painter = new Painter(VIEW.w, VIEW.h);
  private readonly layers: Phaser.Textures.CanvasTexture[];
  private readonly images: Phaser.GameObjects.Image[] = [];
  private turn = 0;
  private odd = false;

  /** `roar`: how long he screams when he comes, in seconds. */
  constructor(scene: Phaser.Scene, private roar: number) {
    this.layers = [[2.5, 'floor'], [20, 'front']].map(([depth, name]) => {
      const key = `sky-serpent-${name}`;
      if (scene.textures.exists(key)) scene.textures.remove(key);
      const texture = scene.textures.createCanvas(key, VIEW.w, VIEW.h)!;
      this.images.push(scene.add.image(0, 0, key).setOrigin(0).setDepth(depth as number));
      return texture;
    });
    for (let i = 0; i < 90; i++) this.soar(16);
  }

  private soar(ms: number) {
    this.turn += ms * 0.00125;
    this.snake.fly(ms, 240 + Math.sin(this.turn) * 176, 112 + Math.sin(this.turn * 2 + 0.6) * 46, 62 + Math.sin(this.turn * 1.7) * 18, 172, 3);
  }

  update(ms: number) {
    const s = Math.min(ms, 50) / 1000, { snake, painter } = this, [floor, front] = this.layers;
    this.roar = Math.max(0, this.roar - s);
    if (!calm()) this.soar(s * 1000);
    snake.jaw += ((this.roar > 0 ? 1 : 0.25) - snake.jaw) * s * 5;
    snake.glow += ((this.roar > 0 ? 1.2 : 0.3) - snake.glow) * s * 4;
    snake.sag(s * 1000, false);
    this.odd = !this.odd;
    if (this.odd) return; // painting him takes time, and he is slow here
    snake.shape();
    painter.paint(snake, this.roar > 0 ? 'hot' : 'calm');
    painter.split(-1e9);
    const f = floor.getContext(), c = front.getContext();
    f.clearRect(0, 0, VIEW.w, VIEW.h); drawPools(f, snake); drawShadow(f, snake, VIEW.w, VIEW.h); floor.refresh();
    c.clearRect(0, 0, VIEW.w, VIEW.h); drawGlow(c, painter, snake.glow); c.globalAlpha = 1; c.drawImage(painter.front, 0, 0); front.refresh();
  }

  destroy() {
    for (const image of this.images) image.destroy();
  }
}
