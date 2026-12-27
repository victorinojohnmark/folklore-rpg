import * as Phaser from 'phaser';
import { PEOPLE } from '../data/people';
import { artKey } from '../systems/art';
import type { Direction } from '../systems/movement';
import { PEOPLE_SCALE } from './heroArt';
import { FEET } from './Player';

/** The size of one picture and the place of the feet in it, in dots. */
const CELL = { size: 160, x: 80, y: 140 };
/** Each move has 8 pictures. How many rounds per second. */
const RATE = { idle: 0.55, walk: 1.2, act: 0.9 }, CHILD_WALK = 1.8;
const SPEED = 24, CHILD_SPEED = 52;
type Move = keyof typeof RATE;

export class Npc extends Phaser.Physics.Arcade.Sprite {
  private readonly shadow: Phaser.GameObjects.Image | null;
  private readonly look;
  private readonly home: Direction;
  private at: Direction;
  private move: Move = 'idle';
  private back = false;
  private since: number;
  private wait = 1500;
  private goal: Direction | null = null;

  /** x and y are where the feet are. */
  constructor(scene: Phaser.Scene, x: number, y: number, who: string) {
    super(scene, x, y - FEET, artKey(who), 'front-idle-0');
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setScale(PEOPLE_SCALE).setOrigin(CELL.x / CELL.size, (CELL.y - FEET / PEOPLE_SCALE) / CELL.size);
    this.look = PEOPLE[who] ?? {};
    this.home = { x, y };
    this.at = { x, y };
    this.since = x * 7; // so two people never move together
    this.setFlipX(!!this.look.flip);
    this.shadow = this.look.still ? null : scene.add.image(x, y, 'soft-shadow').setDepth(9).setScale(this.look.small ? 0.6 : 0.85);
    (this.body as Phaser.Physics.Arcade.StaticBody).setSize(12, 8);
    this.placeFeet(x, y);
  }

  get feet(): Direction {
    return this.at;
  }
  /** How far the head is over the feet. */
  get tall() {
    return this.look.small ? 40 : 54;
  }

  private placeFeet(x: number, y: number) {
    this.at = { x, y };
    this.setPosition(x, y - FEET).setDepth(10 + y * 0.001);
    this.shadow?.setPosition(x, y);
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.position.set(x - 6, y - 4);
    body.updateCenter();
    this.scene.physics.world.staticTree.remove(body);
    this.scene.physics.world.staticTree.insert(body);
  }

  /** Lives a little: works, looks around, and walks near home. `free` says if someone can stand there. */
  live(ms: number, player: Direction, talking: boolean, free: (x: number, y: number) => boolean) {
    this.since += ms;
    this.wait -= ms;
    const { x, y } = this.feet, dx = player.x - x, near = Math.hypot(dx, (player.y - y) * 1.5) < 46;
    if (near) {
      this.goal = null;
      this.wait = 800;
      if (!talking) this.turnTo(player);
      this.move = talking && !this.look.busy ? 'act' : 'idle';
    } else if (this.goal) {
      this.walk(ms, free);
    } else if (this.wait < 0) {
      this.back = false;
      this.choose();
    }
    const rate = this.move === 'walk' && this.look.small ? CHILD_WALK : this.move === 'act' ? this.look.tempo ?? RATE.act : RATE[this.move];
    this.setFrame(`${this.back ? 'back' : 'front'}-${this.move}-${Math.floor((this.since / 1000) * rate * 8) % 8}`);
    if (this.look.float) this.setY(Math.round((y - FEET - 4 - Math.sin(this.since / 700) * 1.5) * 2) / 2);
  }

  private choose() {
    const { roam = 0 } = this.look;
    if (roam && Math.random() < 0.6) {
      this.goal = { x: this.home.x + (Math.random() - 0.5) * 2 * roam, y: this.home.y + (Math.random() - 0.5) * roam };
      return;
    }
    this.move = this.move === 'act' ? 'idle' : 'act';
    this.wait = this.move === 'act' ? 4000 + Math.random() * 3000 : 1500 + Math.random() * 2000;
  }

  private walk(ms: number, free: (x: number, y: number) => boolean) {
    const { x, y } = this.feet, dx = this.goal!.x - x, dy = this.goal!.y - y, far = Math.hypot(dx, dy), step = ((this.look.small ? CHILD_SPEED : SPEED) * ms) / 1000;
    const to = { x: x + (dx / far) * step, y: y + (dy / far) * step };
    if (far < 2 || !free(to.x, to.y)) {
      this.goal = null;
      this.move = 'idle';
      this.wait = 1000 + Math.random() * 2000;
      return;
    }
    this.move = 'walk';
    if (Math.abs(dx) > 1) this.setFlipX(dx < 0);
    this.back = dy < 0 && Math.abs(dy) > Math.abs(dx);
    this.placeFeet(to.x, to.y);
  }

  private turnTo({ x, y }: Direction) {
    if (this.look.still) return;
    const feet = this.feet;
    this.back = y < feet.y - 14 && Math.abs(x - feet.x) < 20;
    if (Math.abs(x - feet.x) > 5) this.setFlipX(x < feet.x);
  }

  lookAt(target: Direction) {
    this.turnTo(target);
  }
}
