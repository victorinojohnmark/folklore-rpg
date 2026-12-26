import * as Phaser from 'phaser';
import { ENEMIES, type EnemyConfig } from '../data/enemies';
import { LULLABY } from '../data/songs';
import { EnemyBrain, type EnemyMode } from '../systems/EnemyBrain';
import type { Direction } from '../systems/movement';

const FRAME: Record<EnemyMode, number> = { approach: 0, windup: 1, dash: 2, tired: 3 };
const FLAP_MS = 260;
const KNOCKBACK = 140;
const KNOCKBACK_MS = 120;

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  readonly config: EnemyConfig;
  readonly brain: EnemyBrain;
  hp: number;
  private knockedFor = 0;
  private age = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, id: string, patience = 1) {
    const config = ENEMIES[id];
    super(scene, x, y, config.sprite, 0);
    this.config = config;
    this.hp = config.hp;
    this.brain = new EnemyBrain(config, Math.random, patience);
    scene.add.existing(this);
    this.showColor();
    scene.physics.add.existing(this);
    const middle = this.width / 2 - config.radius;
    this.setCircle(config.radius, middle, middle).setCollideWorldBounds(true);
  }

  think(ms: number, target: Direction) {
    const atWall = !(this.body as Phaser.Physics.Arcade.Body).blocked.none;
    if (this.knockedFor > 0) {
      this.knockedFor -= ms;
      return;
    }
    const velocity = this.brain.update(ms, this, target, atWall);
    this.setVelocity(velocity.x, velocity.y);
    this.age += ms;
    const secondPose = this.brain.mode === 'approach' && Math.floor(this.age / FLAP_MS) % 2;
    this.setFrame(secondPose ? 4 : FRAME[this.brain.mode]);
    const look = this.brain.mode === 'approach' ? target.x - this.x : this.brain.aim.x;
    if (this.brain.mode !== 'tired') this.setFlipX(look < 0 !== (!!this.config.backward && this.brain.mode === 'approach'));
    this.setDepth(10 + this.y * 0.001);
  }

  private showColor() {
    this.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    if (this.config.tint) this.setTint(this.config.tint);
  }

  /** Returns false if the hit did nothing. */
  takeHit(from: Direction, damage = 1): boolean {
    if (this.brain.disguised || this.hp <= 0 || (this.config.shell && this.brain.mode !== 'tired')) return false;
    this.hp = Math.max(0, this.hp - damage);
    this.brain.wake(LULLABY.wakeMs);
    if (this.config.enraged && this.hp <= this.config.hp / 2) {
      this.brain.enrage();
      if (this.config.swells) this.setScale(1.2);
    }
    this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(80, () => this.showColor());
    // Heavy enemies and dashing enemies are not pushed.
    if (!this.config.enraged && this.brain.mode !== 'dash') {
      const angle = Math.atan2(this.y - from.y, this.x - from.x);
      this.setVelocity(Math.cos(angle) * KNOCKBACK, Math.sin(angle) * KNOCKBACK);
      this.knockedFor = KNOCKBACK_MS;
    }
    return true;
  }
}
