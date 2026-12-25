import * as Phaser from 'phaser';
import type { Direction, Facing } from '../systems/movement';
import { FEET, FRAMES_PER_ROW, PERSON_ROWS } from './Player';

export class Npc extends Phaser.Physics.Arcade.Sprite {
  /** x and y are where the feet are. */
  constructor(scene: Phaser.Scene, x: number, y: number, texture: string) {
    super(scene, x, y - FEET, texture, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    (this.body as Phaser.Physics.Arcade.StaticBody).setSize(12, 8).setOffset(10, 32);
    scene.add.image(x, y + 4, 'shadow').setDepth(9);
    scene.time.addEvent({
      delay: Phaser.Math.Between(2200, 4200), loop: true,
      callback: () => {
        this.setFrame(Math.floor(Number(this.frame.name) / FRAMES_PER_ROW) * FRAMES_PER_ROW + 4);
        scene.time.delayedCall(130, () => this.active && this.setFrame(Math.floor(Number(this.frame.name) / FRAMES_PER_ROW) * FRAMES_PER_ROW));
      },
    });
    this.setDepth(10 + y * 0.001);
  }

  lookAt(target: Direction) {
    const dx = target.x - this.x;
    const dy = target.y - (this.y + FEET);
    const facing: Facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    this.setFrame(PERSON_ROWS.indexOf(facing) * FRAMES_PER_ROW);
  }
}
