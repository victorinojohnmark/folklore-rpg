import * as Phaser from 'phaser';
import { facingFor, velocityFor, type Direction, type Facing } from '../systems/movement';

export const PLAYER_FRAME = { frameWidth: 32, frameHeight: 44 };

const WALK_SPEED = 80; // pixels per second = 5 tiles per second
export const PERSON_ROWS: Facing[] = ['down', 'left', 'right', 'up']; // sprite sheet row order
export const FEET = 19; // from the middle of the sprite down to the feet
export const FRAMES_PER_ROW = 5; // stand, step, step, attack, blink

/** Columns of the hero-walk sheet, drawn by tools/art-fighter.mjs. */
const WALK = { perRow: 13, first: 5, steps: 8, rate: 14 };
/** Breathing and a blink, three times. Then the hero gets bored and scratches their head. */
const REST = [0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 2], BORED = [0, 3, 3, 4, 4, 3, 3, 4, 4, 0];
const IDLE = [...REST, ...REST, ...REST, ...BORED];

export class Player extends Phaser.Physics.Arcade.Sprite {
  facing: Facing = 'down';
  private readonly shadow: Phaser.GameObjects.Image;
  /** The bangka, drawn over the legs. */
  private boat: Phaser.GameObjects.Image | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'hero-walk', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.shadow = scene.add.image(x, y, 'shadow').setDepth(9);
    scene.events.on('postupdate', this.moveShadow, this);
    this.once('destroy', () => scene.events.off('postupdate', this.moveShadow, this));

    // Only the feet collide, so the head can overlap walls behind the player.
    (this.body as Phaser.Physics.Arcade.Body).setSize(10, 8).setOffset(35, 55);
    this.setCollideWorldBounds(true);

    PERSON_ROWS.forEach((facing, row) => {
      if (scene.anims.exists(`hero-walk-${facing}`)) return;
      const make = (key: string, columns: number[], frameRate: number) => scene.anims.create({
        key: `${key}-${facing}`, frameRate, repeat: -1,
        frames: scene.anims.generateFrameNumbers('hero-walk', { frames: columns.map((n) => row * WALK.perRow + n) }),
      });
      make('hero-walk', Array.from({ length: WALK.steps }, (_, n) => WALK.first + n), WALK.rate);
      make('hero-idle', IDLE, 6);
    });
    this.on('animationupdate', (_: unknown, { index }: Phaser.Animations.AnimationFrame) => {
      if (this.moving && index % (WALK.steps / 2) === 1) this.kickDust(); // a foot touches the ground
    });
  }

  private get moving() {
    const { velocity } = this.body as Phaser.Physics.Arcade.Body;
    return velocity.x !== 0 || velocity.y !== 0;
  }

  private kickDust() {
    if (!this.visible || this.boat) return;
    const { x, y } = this.feet, { velocity } = this.body as Phaser.Physics.Arcade.Body;
    for (const side of [-1, 1]) {
      const puff = this.scene.add.rectangle(Math.round(x + side * 2), Math.round(y), 2, 2, 0xf4ead0, 0.55).setDepth(this.depth - 0.0001);
      this.scene.tweens.add({ targets: puff, x: puff.x - Math.sign(velocity.x) * 5 + side * 3, y: puff.y - 3, alpha: 0, duration: 260, onComplete: () => puff.destroy() });
    }
  }

  /** Puts the player in a bangka. */
  sail() {
    this.boat = this.scene.add.image(0, 0, 'bangka-front').setOrigin(0.5, 1);
    this.shadow.setVisible(false);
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

    if (this.boat) {
      this.anims.stop();
      this.setFrame(PERSON_ROWS.indexOf(this.facing) * WALK.perRow);
    } else {
      this.anims.play(`hero-${this.moving ? 'walk' : 'idle'}-${this.facing}`, true);
    }
  }
}
