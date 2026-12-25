import * as Phaser from 'phaser';
import { facingFor, velocityFor, type Direction, type Facing } from '../systems/movement';

export const PLAYER_FRAME = { frameWidth: 32, frameHeight: 44 };

const WALK_SPEED = 80; // pixels per second = 5 tiles per second
export const PERSON_ROWS: Facing[] = ['down', 'left', 'right', 'up']; // sprite sheet row order
export const FEET = 19; // from the middle of the sprite down to the feet
export const FRAMES_PER_ROW = 5; // stand, step, step, attack, blink

export class Player extends Phaser.Physics.Arcade.Sprite {
  facing: Facing = 'down';
  private readonly shadow: Phaser.GameObjects.Image;
  /** The bangka, drawn over the legs. */
  private boat: Phaser.GameObjects.Image | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.shadow = scene.add.image(x, y, 'shadow').setDepth(9);
    scene.events.on('postupdate', this.moveShadow, this);
    this.once('destroy', () => scene.events.off('postupdate', this.moveShadow, this));

    // Only the feet collide, so the head can overlap walls behind the player.
    (this.body as Phaser.Physics.Arcade.Body).setSize(10, 8).setOffset(11, 37);
    this.setCollideWorldBounds(true);

    PERSON_ROWS.forEach((facing, row) => {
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

  /** Puts the player in a bangka. */
  sail() {
    this.boat = this.scene.add.image(0, 0, 'bangka-front').setOrigin(0.5, 1);
    this.shadow.setVisible(false);
    (this.body as Phaser.Physics.Arcade.Body).setSize(14, 8).setOffset(9, 37); // small, so reefs feel fair
  }

  /** Runs after movement, so the shadow is never one frame late. */
  private moveShadow() {
    this.shadow.setPosition(Math.round(this.x), Math.round(this.y) + FEET + 1);
    if (!this.boat) return;
    const side = this.facing === 'left' || this.facing === 'right';
    const bob = Math.round(Math.sin(this.scene.time.now / 420));
    this.boat.setTexture(side ? 'bangka-side' : 'bangka-front').setFlipX(this.facing === 'left');
    this.boat.setPosition(Math.round(this.x), Math.round(this.y) + FEET + 7 + bob).setDepth(this.depth + 0.0005);
  }

  /** Where the feet touch the ground. The sprite itself is drawn above this point. */
  get feet(): Direction {
    return { x: this.x, y: this.y + FEET };
  }
  placeFeet({ x, y }: Direction) {
    this.setPosition(x, y - FEET);
  }

  move(dir: Direction, speed = WALK_SPEED) {
    const velocity = velocityFor(dir, speed);
    this.setVelocity(velocity.x, velocity.y);
    this.facing = facingFor(dir, this.facing);
    this.setDepth(10 + this.feet.y * 0.001); // people lower on the screen are in front

    if (this.boat || (velocity.x === 0 && velocity.y === 0)) {
      this.anims.stop();
      this.setFrame(PERSON_ROWS.indexOf(this.facing) * FRAMES_PER_ROW);
    } else {
      this.anims.play(`player-walk-${this.facing}`, true);
    }
  }
}
