import type { AttackConfig, EnemyConfig } from '../data/enemies';
import { velocityFor, type Direction } from './movement';

export type EnemyMode = 'approach' | 'windup' | 'dash' | 'tired';

const CIRCLE_DISTANCE = 85;
const LURE_DISTANCE = 60;
const LURE_MAX_MS = 3500;
/** The enemy stops aiming this long before it dashes, so a late sidestep works. */
const AIM_LOCK_MS = 200;
/** A diving enemy comes this close, then waits for its moment. */
const DIVE_DISTANCE = 75;
const CRASH_REST = 1.3;

/** Decides how an enemy moves: approach, warn, dash, rest. Knows nothing about drawing. */
export class EnemyBrain {
  mode: EnemyMode = 'approach';
  aim: Direction = { x: 1, y: 0 };
  /** True for one update when a dash ends at a wall. */
  crashed = false;
  /** The lullaby worked. It lies still until it wakes up, or until something hits it. */
  asleep = false;
  private attack: AttackConfig;
  private attacks = 0;
  private time = 0;
  private wait: number;
  private rest = 0;
  private dashesLeft = 0;
  private turn = 1;

  /** `patience` above 1 makes it wait longer between attacks. */
  constructor(private readonly config: EnemyConfig, private readonly random: () => number = Math.random, private readonly patience = 1) {
    this.attack = config;
    this.wait = this.nextWait();
    if (random() < 0.5) this.turn = -1;
  }

  /** A Tiyanak pretending to be a baby, or a crocodile under the water. It cannot be hit until it shows itself. */
  get disguised() {
    return (this.config.approach === 'lure' || this.config.approach === 'dive') && this.mode === 'approach';
  }
  /** True when the next or current attack is thrown, not a jump. */
  get shooting() {
    return !!this.config.shots && (!this.config.mixed || this.attacks % 2 === 0);
  }
  enrage() {
    this.attack = { ...this.config, ...this.config.enraged };
  }

  /** Stops whatever it is doing and leaves it open to attack. */
  startle(ms: number) {
    this.rest = ms;
    this.setMode('tired');
  }

  sleep(ms: number) {
    this.startle(ms);
    this.asleep = true;
  }
  /** Something hit it. It needs a moment to understand where it is. */
  wake(ms: number) {
    if (!this.asleep) return;
    this.asleep = false;
    this.rest = this.time + ms;
  }

  /** Returns the velocity to move with. */
  update(ms: number, self: Direction, target: Direction, atWall: boolean): Direction {
    this.time += ms;
    this.crashed = false;
    const toTarget = { x: target.x - self.x, y: target.y - self.y };
    const distance = Math.hypot(toTarget.x, toTarget.y);

    switch (this.mode) {
      case 'approach': {
        const lured = this.config.approach === 'lure' && distance > LURE_DISTANCE && this.time < LURE_MAX_MS;
        if (this.time >= this.wait && !lured) {
          this.dashesLeft = this.attack.dashes;
          this.setMode('windup');
          return STILL;
        }
        return this.approach(toTarget, distance, atWall);
      }
      case 'windup':
        if (distance > 0 && this.time < this.attack.windupMs - AIM_LOCK_MS) this.aim = velocityFor(toTarget, 1);
        if (this.time >= this.attack.windupMs) this.setMode('dash');
        return STILL;
      case 'dash': {
        const hitWall = atWall && this.time > 80;
        if (!hitWall && this.time < this.attack.dashMs) return this.shooting ? STILL : velocityFor(this.aim, this.attack.dashSpeed);
        this.attacks++;
        this.crashed = hitWall;
        this.dashesLeft--;
        this.rest = this.attack.tiredMs * (hitWall ? CRASH_REST : 1);
        this.setMode(this.dashesLeft > 0 ? 'windup' : 'tired');
        return STILL;
      }
      case 'tired':
        if (this.time >= this.rest) {
          this.wait = this.nextWait();
          this.setMode('approach');
        }
        return STILL;
    }
  }

  private approach(toTarget: Direction, distance: number, atWall: boolean): Direction {
    if (this.config.approach === 'lure' || distance === 0) return STILL;
    if (this.config.approach === 'dive' && distance < DIVE_DISTANCE) return STILL;
    if (this.config.approach === 'stalk' || this.config.approach === 'dive') return velocityFor(toTarget, this.attack.speed);
    // Circle around the player, moving in or out to keep the distance.
    if (atWall && this.time > 300 && this.random() < 0.05) this.turn *= -1;
    const pull = Math.max(-1, Math.min(1, (distance - CIRCLE_DISTANCE) / 30));
    const nx = toTarget.x / distance;
    const ny = toTarget.y / distance;
    return velocityFor({ x: nx * pull - ny * this.turn, y: ny * pull + nx * this.turn }, this.attack.speed);
  }
  private nextWait() {
    return this.config.approachMs * this.patience * (1 + this.random() * 0.5);
  }
  private setMode(mode: EnemyMode) {
    this.mode = mode;
    this.time = 0;
    this.asleep = false;
  }
}

const STILL: Direction = { x: 0, y: 0 };
