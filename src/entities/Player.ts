import * as Phaser from 'phaser';
import { facingFor, velocityFor, type Direction, type Facing } from '../systems/movement';

export const PLAYER_FRAME = { frameWidth: 24, frameHeight: 32 };

const WALK_SPEED = 80; // pixels per second = 5 tiles per second
const ROWS: Facing[] = ['down', 'left', 'right', 'up']; // sprite sheet row order
const FRAMES_PER_ROW = 3; // stand, step, step

export class Player extends Phaser.Physics.Arcade.Sprite {
  private facing: Facing = 'down';

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Only the feet collide, so the head can overlap walls behind the player.
    (this.body as Phaser.Physics.Arcade.Body).setSize(10, 8).setOffset(7, 23);
    this.setCollideWorldBounds(true);

    ROWS.forEach((facing, row) => {
      const key = `player-walk-${facing}`;
      if (scene.anims.exists(key)) return;
      const first = row * FRAMES_PER_ROW;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers('player', {
          frames: [first + 1, first, first + 2, first],
        }),
        frameRate: 8,
        repeat: -1,
      });
    });
  }

  move(dir: Direction) {
    const velocity = velocityFor(dir, WALK_SPEED);
    this.setVelocity(velocity.x, velocity.y);
    this.facing = facingFor(dir, this.facing);

    if (velocity.x === 0 && velocity.y === 0) {
      this.anims.stop();
      this.setFrame(ROWS.indexOf(this.facing) * FRAMES_PER_ROW);
    } else {
      this.anims.play(`player-walk-${this.facing}`, true);
    }
  }
}
