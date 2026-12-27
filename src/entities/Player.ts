import * as Phaser from 'phaser';
import type { WeaponId } from '../data/weapons';
import { facingFor, velocityFor, type Direction, type Facing } from '../systems/movement';
import type { PaintedPlace } from '../systems/painted';
import { Sailboat } from './Sailboat';
import { HERO_CELL, heroFrame, heroSheet, PEOPLE_SCALE } from './heroArt';

const WALK_SPEED = 80; // pixels per second = 5 tiles per second
export const FEET = 19; // from the middle of the body down to the feet
/** How long one round of breathing and one round of steps take. */
const BREATH_MS = 1300, STEPS_MS = 700;

export class Player extends Phaser.Physics.Arcade.Sprite {
  facing: Facing = 'down';
  private readonly shadow: Phaser.GameObjects.Image;
  /** At sea, the boat is drawn with the hero in it. */
  private boat: Sailboat | null = null;
  private lastSail = 0;
  private walkedMs = 0;
  private lastStep = 0;

  /** `weapon` is asked again all the time, because the player can change it in the bag. */
  constructor(scene: Phaser.Scene, x: number, y: number, private readonly weapon: () => WeaponId) {
    super(scene, x, y, heroSheet(weapon()), heroFrame('down', 'ready', 0).frame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setScale(PEOPLE_SCALE).setOrigin(HERO_CELL.x / HERO_CELL.size, (HERO_CELL.y - FEET / PEOPLE_SCALE) / HERO_CELL.size);

    this.shadow = scene.add.image(x, y, 'soft-shadow').setDepth(9);
    scene.events.on('postupdate', this.moveShadow, this);
    this.once('destroy', () => scene.events.off('postupdate', this.moveShadow, this));

    // Only the feet collide, so the head can overlap walls behind the player. Sizes are in dots of the picture.
    (this.body as Phaser.Physics.Arcade.Body).setSize(20, 16).setOffset(HERO_CELL.x - 10, HERO_CELL.y - 8);
    this.setCollideWorldBounds(true);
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
  sail(sea: PaintedPlace) {
    this.boat = new Sailboat(this.scene, sea);
    this.lastSail = this.scene.time.now;
    this.shadow.setVisible(false);
    this.setAlpha(0);
  }

  /** Runs after movement, so the shadow is never one frame late. */
  private moveShadow() {
    this.shadow.setPosition(Math.round(this.x), Math.round(this.y) + FEET + 1);
    if (!this.boat) return;
    const { now } = this.scene.time;
    this.boat.draw(now - this.lastSail, this.feet, 10 + this.feet.y * 0.001);
    this.lastSail = now;
  }

  /** Where the feet touch the ground. The sprite itself is drawn above this point. */
  get feet(): Direction {
    return { x: this.x, y: this.y + FEET };
  }
  placeFeet({ x, y }: Direction) {
    this.setPosition(x, y - FEET);
  }

  move(dir: Direction, speed = WALK_SPEED) {
    const { blocked, touching } = this.body as Phaser.Physics.Arcade.Body, velocity = this.boat ? this.boat.steer(this.scene.game.loop.delta, dir, !blocked.none || !touching.none) : velocityFor(dir, speed);
    this.setVelocity(velocity.x, velocity.y);
    this.facing = this.boat ? this.boat.looks : facingFor(dir, this.facing);
    this.setDepth(10 + this.feet.y * 0.001); // people lower on the screen are in front

    // The clock of the steps stands still with him, so every walk starts with the same foot.
    const { now } = this.scene.time, walking = this.moving && !this.boat;
    if (!walking) this.walkedMs = now;
    const part = ((now - this.walkedMs) / STEPS_MS) % 1;
    const { frame, flip } = heroFrame(this.facing, walking ? 'run' : 'ready', walking ? part : (now / BREATH_MS) % 1);
    this.setTexture(heroSheet(this.weapon()), frame).setFlipX(flip);
    const step = Math.floor(part * 2); // two feet
    if (this.boat) return;
    if (walking && step !== this.lastStep) this.kickDust();
    this.lastStep = step;
  }
}
