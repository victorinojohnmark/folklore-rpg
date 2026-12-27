import * as Phaser from 'phaser';
import { fixCamera, shake } from '../systems/screen';
import { BATTLES, type BattleConfig } from '../data/battles';
import { CLOTH_HEAL, DIZZY } from '../data/cloths';
import { ENEMIES } from '../data/enemies';
import { FIGHT_SONGS, LULLABY, SPIRIT, songFlag, type Song, type SongId } from '../data/songs';
import { AMULET } from '../data/text';
import { TILE } from '../data/tiles';
import { Enemy } from '../entities/Enemy';
import { loadSheet } from '../systems/art';
import { Fighter, WEAPON_SHEET } from '../entities/Fighter';
import { Player } from '../entities/Player';
import { takeOne } from '../systems/bag';
import { audio } from '../systems/audio';
import { darknessAt } from '../systems/clock';
import { addAir, addFire, addFog, addSky } from '../systems/effects';
import { SWING } from '../systems/fightPose';
import { wear, weaponOf } from '../systems/gear';
import { songsKnown } from '../systems/flute';
import { InputController } from '../systems/InputController';
import { touch } from '../systems/touch';
import { facingFor, velocityFor, type Direction, type Facing } from '../systems/movement';
import { session } from '../systems/SaveManager';
import { addText } from '../ui/text';
import { addWind } from '../systems/wind';
import { FluteStage } from './FluteStage';
import type { UIScene } from './UIScene';

export interface BattleResult {
  id: string;
  outcome: 'win' | 'escape' | 'faint';
}

const ARENA = new Phaser.Geom.Rectangle(32, 48, 416, 190);
const STRONG_COLOR = 0xf9dc5c;
/** Running away takes a moment of holding down, so a dodge or a slip near the exit never ends the fight. */
const EXIT = { left: 208, right: 272, holdMs: 900 };
const RUN_SPEED = 95;
const DODGE = { ms: 260, cooldown: 620, speed: 240, /* with the Tagaliwas charm */ longMs: 340, fastCooldown: 560 };
const LEGS = { radius: 13, panicMs: 2000, againMs: 5500 };
const SAFE_AFTER_HIT_MS = 1000;
const ROCK_FALL_MS = 850;
/** After a strike that gong is silent for `restMs`, and the others for `echoMs`, so the boss gets its turn. */
const GONG = { radius: 14, restMs: 15000, echoMs: 7000, fallMs: 3400, midwayMs: 5500 };
/** How hard things feel: how long everything stops, and how far the screen shakes. */
const IMPACT = {
  hit: { stopMs: 45, shakeMs: 90, power: 0.005 },
  last: { stopMs: 110, shakeMs: 260, power: 0.012 },
  hurt: { stopMs: 70, shakeMs: 240, power: 0.014 },
};
/** Some people feel sick from shaking. Their device tells us. */
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EMBER = { radius: 8, lifeMs: 3500 };
const ANGLE: Record<Facing, number> = { right: 0, down: 90, left: 180, up: 270 };

/** One real-time fight. Exploration sleeps while this runs, then wakes with the result. */
export class BattleScene extends Phaser.Scene {
  private id = '';
  private config!: BattleConfig;
  private player!: Player;
  private controls!: InputController;
  private enemies: Enemy[] = [];
  private hero!: Fighter;
  private marks!: Phaser.GameObjects.Graphics;
  /** The Manananggal's lower half, if she is here. */
  private legs: Phaser.GameObjects.Sprite | null = null;
  private legsReadyAt = 0;
  private gongs: { image: Phaser.GameObjects.Image; readyAt: number }[] = [];
  private midwayDone = false;
  /** Everything stands still for this many milliseconds after a hit. */
  private stopFor = 0;
  private held = false;
  private wantDodge = false;
  /** The anting-anting blocks one hit in each fight. */
  private protected = false;
  private embers: { image: Phaser.GameObjects.Image; vx: number; vy: number; damage: number; until: number }[] = [];
  private over = false;
  private now = 0;
  private swingAt = -Infinity;
  private wantSwingAt = -Infinity;
  private swings = 0;
  private swingFacing: Facing = 'up';
  private hurtAt = -Infinity;
  private dodgeAt = -Infinity;
  private dodgeDirection: Direction = { x: 0, y: 1 };
  private safeUntil = 0;
  private leaving = 0;
  private hitThisSwing = new Set<Enemy>();
  /** Not null while the player holds the flute. Everything else waits. */
  private flute: FluteStage | null = null;
  private sang = new Set<SongId>();
  private nextSnore = 0;

  constructor() {
    super('Battle');
  }

  private get ui() {
    return this.scene.get('UI') as UIScene;
  }

  preload() {
    loadSheet(this, 'people', `hero-${session.state.data.weapon}`, WEAPON_SHEET);
  }

  create({ id }: { id: string }) {
    this.id = id;
    this.config = BATTLES[id];
    this.over = false;
    this.now = 0;
    this.swingAt = this.wantSwingAt = this.dodgeAt = this.hurtAt = -Infinity;
    this.swings = 0;
    this.safeUntil = this.leaving = this.nextSnore = 0;
    this.flute = null;
    this.sang.clear();
    this.hitThisSwing.clear();

    fixCamera(this);
    this.drawArena();
    this.physics.world.setBounds(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
    this.controls = new InputController(this);
    this.marks = this.add.graphics().setDepth(2);
    this.player = new Player(this, 240, 200, () => session.state.data.weapon);
    this.player.facing = 'up';
    this.hero = new Fighter(this, this.player, session.state.data.strong ? STRONG_COLOR : undefined);
    this.showHero();

    const legsOwner = this.config.enemies.some((enemy) => ENEMIES[enemy].legs);
    this.legs = legsOwner ? this.add.sprite(Phaser.Math.Between(0, 1) ? 110 : 370, 150, 'manananggal-legs', 0).setDepth(10.15) : null;
    this.legsReadyAt = 0;
    this.protected = session.state.has(AMULET);
    this.embers = [];
    this.midwayDone = false;
    this.stopFor = 0;
    this.held = false;
    this.wantDodge = false;
    this.gongs = !this.config.gongs ? [] : [[84, 108], [396, 108], [84, 222], [396, 222]].map(([x, y]) => ({ image: this.add.image(x, y, 'gong').setOrigin(0.5, 1).setDepth(10 + y * 0.001), readyAt: 0 }));
    const count = this.config.enemies.length;
    this.enemies = this.config.enemies.map((enemy, i) =>
      new Enemy(this, 240 + (i - (count - 1) / 2) * 110, 100, enemy, session.state.data.cloth === 'binakol' ? DIZZY : 1));

    this.cameras.main.fadeIn(200);
    audio.music(this.config.music);
    const names = [...new Set(this.config.enemies.map((e) => ENEMIES[e].name))].join(' & ');
    this.ui.showAreaName(names);
    this.scareEnemies();
    const seen = `seen-${id}`;
    if (this.config.intro && !(this.config.introOnce && session.state.has(seen))) {
      if (this.config.introOnce) session.state.set(seen);
      this.ui.say(names, this.config.intro, { portrait: this.config.portrait });
    }
  }

  /** The Berberoka is scared of crabs. One from the bag gives the player a good start. */
  private scareEnemies() {
    for (const enemy of this.enemies) {
      const { fears } = enemy.config;
      if (!fears || !takeOne(session.state.data.bag, fears)) continue;
      enemy.hp -= 4;
      enemy.brain.startle(4000);
      this.ui.showAreaName('Your crab pinches it!');
    }
  }

  /** Everything in the fight waits while the pause menu is open. */
  private hold(paused: boolean) {
    this.held = paused;
    this.time.paused = paused;
    if (paused) {
      this.physics.world.pause();
      this.tweens.pauseAll();
      this.anims.pauseAll();
    } else {
      if (this.stopFor <= 0) this.physics.world.resume();
      this.tweens.resumeAll();
      this.anims.resumeAll();
    }
  }

  update(_time: number, delta: number) {
    if (this.flute) {
      const [note, put, cancel] = [this.controls.notePressed(), this.controls.flutePressed(), this.controls.cancelPressed()];
      return this.flute.update(Math.min(delta, 100), note, this.controls.actionPressed(), put || cancel);
    }
    if (this.ui.menuOpen) {
      this.ui.menuInput(this.controls.verticalPressed(), this.controls.actionPressed(), this.controls.cancelPressed(), this.controls.horizontalPressed());
      return;
    }
    if (this.held) this.hold(false);
    if (!this.ui.talking && !this.over && this.controls.pausePressed()) {
      this.hold(true);
      return this.ui.openPause();
    }
    const ms = Math.min(delta, 50); // a slow frame must not skip a whole warning
    const action = this.controls.actionPressed();
    const dodge = this.controls.dodgePressed();
    const flute = this.controls.flutePressed() && FIGHT_SONGS.some((id) => session.state.has(songFlag(id)));
    if (this.ui.talking) {
      if (action) this.ui.advance();
      this.player.move({ x: 0, y: 0 });
      this.showHero();
      return;
    }
    if (this.over) return;
    if (this.stopFor > 0) {
      this.stopFor -= delta;
      if (action) this.wantSwingAt = this.now; // a press in this moment still counts
      if (dodge) this.wantDodge = true;
      if (this.stopFor <= 0) this.physics.world.resume();
      return;
    }

    if (flute) return this.takeFlute();

    this.now += ms;
    this.updatePlayer(action, dodge || this.wantDodge);
    this.wantDodge = false;
    this.updateEnemies(ms);
    if (!this.over && this.config.midway && !this.midwayDone && this.enemies.some((e) => e.hp <= e.config.hp / 2)) return this.midway();
    this.updateEmbers(ms);
    for (const { image, readyAt } of this.gongs) image.setTint(this.now < readyAt ? 0x6a6284 : 0xffffff); // dark until it can ring again
    if (this.over) return;
    this.showHero();
    this.drawMarks();
    this.snore();
    this.checkEscape(ms);
  }

  // ---- The flute ----

  private takeFlute() {
    if (FIGHT_SONGS.every((id) => this.sang.has(id) || !session.state.has(songFlag(id)))) return this.ui.showAreaName('They know that song now');
    this.hold(true); // the next update after the flute lets everything go on
    this.flute = new FluteStage(this.ui, {
      title: 'Bamboo flute', songs: songsKnown(session.state), onNote: () => {},
      onSong: (song) => this.sing(song),
      onClose: () => { this.flute = null; audio.music(this.config.music); },
    });
  }
  private sing({ id }: Song) {
    if (!FIGHT_SONGS.includes(id)) return this.ui.showAreaName('Not in a fight!');
    if (this.sang.has(id)) return this.ui.showAreaName('They know that song now');
    if (id === 'respect') return this.greetSpirit();
    const babies = this.enemies.filter((enemy) => enemy.config.sprite === LULLABY.sprite);
    if (!babies.length) return this.ui.showAreaName('Only a Tiyanak listens');
    this.sang.add('lullaby');
    for (const { brain } of babies) brain.sleep(LULLABY.sleepMs);
    this.ui.showAreaName('It falls asleep...');
  }
  /** The nearest Santelmo stops fighting and goes home. */
  private greetSpirit() {
    const { x, y } = this.player, far = (e: Enemy) => Math.hypot(e.x - x, e.y - y);
    const [spirit] = this.enemies.filter((enemy) => enemy.config.sprite === SPIRIT).sort((a, b) => far(a) - far(b));
    if (!spirit) return this.ui.showAreaName('Only a Santelmo listens');
    this.sang.add('respect');
    this.ui.showAreaName('It bows, and goes home');
    spirit.setFrame(0);
    this.tweens.add({ targets: spirit, scaleY: { from: 0.7, to: 1 }, duration: 500 });
    this.sendOff(spirit, 70, 1500);
  }
  private snore() {
    if (this.now < this.nextSnore) return;
    this.nextSnore = this.now + 550;
    for (const { x, y, brain } of this.enemies) {
      if (!brain.asleep) continue;
      const z = addText(this, Math.round(x + 8), Math.round(y - 14), 'z', '#cfe4ff').setStroke('#14141f', 4).setDepth(28);
      this.tweens.add({ targets: z, x: z.x + 9, y: z.y - 20, alpha: 0, duration: 1100, onComplete: () => z.destroy() });
    }
  }

  // ---- Player ----

  private get dodging() {
    return this.now < this.dodgeAt + (this.slips ? DODGE.longMs : DODGE.ms);
  }

  private get slips() {
    return session.state.data.charm === 'tagaliwas';
  }

  private get weapon() {
    return weaponOf(session.state.data);
  }

  /** Shows the hero's pose for this moment. */
  private showHero(outcome?: BattleResult['outcome']) {
    const { now, swingAt, swings, hurtAt, dodging } = this;
    const roll = dodging ? (now - this.dodgeAt) / (this.slips ? DODGE.longMs : DODGE.ms) : null;
    const { x, y } = this.player.body!.velocity;
    let { facing } = this.player;
    if (outcome === 'win') facing = 'down';
    else if (dodging) facing = facingFor(this.dodgeDirection, facing);
    else if (now < swingAt + SWING.ms + SWING.followMs) facing = this.swingFacing;
    this.hero.show({ now, clock: this.time.now, swingAt, swings, hurtAt, roll, moving: x !== 0 || y !== 0, outcome }, session.state.data.weapon, facing);
  }

  private updatePlayer(action: boolean, dodge: boolean) {
    const direction = this.controls.direction();
    if (dodge && this.now >= this.dodgeAt + (this.slips ? DODGE.fastCooldown : DODGE.cooldown)) {
      const { facing } = this.player;
      const rad = Phaser.Math.DegToRad(ANGLE[facing]);
      this.dodgeDirection = direction.x || direction.y ? direction : { x: Math.cos(rad), y: Math.sin(rad) };
      this.dodgeAt = this.now;
      audio.sfx.dodge();
    }
    if (action) this.wantSwingAt = this.now;

    const swinging = this.now < this.swingAt + SWING.ms;
    if (this.dodging) {
      const v = velocityFor(this.dodgeDirection, DODGE.speed);
      this.player.setVelocity(v.x, v.y);
    } else {
      // A press slightly too early still counts.
      if (this.now - this.wantSwingAt < SWING.bufferMs && this.now >= this.swingAt + this.weapon.cooldownMs) this.startSwing();
      const facing = this.player.facing;
      this.player.move(direction, swinging ? RUN_SPEED * 0.4 : RUN_SPEED);
      if (swinging) this.player.facing = facing;
    }
    this.hero.setAlpha(!this.dodging && this.now < this.safeUntil && Math.floor(this.now / 80) % 2 ? 0.3 : 1);
    this.updateSwing(swinging && !this.dodging);
  }

  private startSwing() {
    this.swingAt = this.now;
    this.wantSwingAt = -Infinity;
    this.swings++;
    this.swingFacing = this.player.facing;
    this.hitThisSwing.clear();
    audio.sfx.swing();
  }

  private updateSwing(active: boolean) {
    if (!active) return;
    const { reach, radius, damage } = this.weapon;
    const rad = Phaser.Math.DegToRad(ANGLE[this.player.facing]);
    const x = this.player.x + Math.cos(rad) * reach;
    const y = this.player.y + 4 + Math.sin(rad) * reach;
    this.hitLegs(x, y, radius);
    this.hitGongs(x, y, radius);
    for (const ember of [...this.embers]) {
      if (Math.hypot(ember.image.x - x, ember.image.y - y) < radius + EMBER.radius) {
        audio.sfx.block();
        this.removeEmber(ember);
      }
    }
    for (const enemy of this.enemies) {
      if (this.hitThisSwing.has(enemy)) continue;
      if (Math.hypot(enemy.x - x, enemy.y - y) > radius + enemy.config.radius) continue;
      this.hitThisSwing.add(enemy);
      if (!enemy.takeHit(this.player, session.state.data.strong ? damage * 2 : damage)) {
        audio.sfx.block();
        continue;
      }
      audio.sfx.hit();
      this.impact(enemy.hp <= 0 ? 'last' : 'hit');
      this.jolt(enemy);
      this.addSpark((enemy.x * 2 + x) / 3, (enemy.y * 2 + y) / 3);
      if (wear(session.state.data)) {
        audio.sfx.wrong();
        this.ui.showAreaName('Your weapon broke!');
      }
      if (enemy.hp <= 0) this.driveAway(enemy);
    }
  }

  private addSpark(x: number, y: number) {
    const spark = this.add.sprite(Math.round(x), Math.round(y), 'spark').setDepth(27).play('spark');
    spark.once('animationcomplete', () => spark.destroy());
  }

  private hitLegs(x: number, y: number, radius: number) {
    const { legs } = this;
    if (!legs || this.now < this.legsReadyAt || Math.hypot(legs.x - x, legs.y - y) > radius + LEGS.radius) return;
    this.legsReadyAt = this.now + LEGS.againMs;
    audio.sfx.hit();
    this.addSpark(legs.x, legs.y);
    legs.setFrame(1);
    this.time.delayedCall(LEGS.panicMs, () => legs.setFrame(0));
    for (const enemy of this.enemies) if (enemy.config.legs) enemy.brain.startle(LEGS.panicMs);
  }

  private hitGongs(x: number, y: number, radius: number) {
    for (const gong of this.gongs) {
      const { image } = gong;
      if (this.now < gong.readyAt || Math.hypot(image.x - x, image.y - 20 - y) > radius + GONG.radius) continue;
      this.ring(image);
      for (const other of this.gongs) other.readyAt = Math.max(other.readyAt, this.now + (other === gong ? GONG.restMs : GONG.echoMs));
      for (const enemy of this.enemies) enemy.brain.startle(GONG.fallMs);
    }
  }
  private ring(gong: Phaser.GameObjects.Image) {
    audio.sfx.gong();
    this.shake(220, 0.006);
    this.tweens.add({ targets: gong, angle: { from: -5, to: 5 }, duration: 70, yoyo: true, repeat: 4, onComplete: () => gong.setAngle(0) });
    const wave = this.add.image(gong.x, gong.y - 20, 'glow').setDepth(16).setScale(0.3).setTint(0xffe08a);
    this.tweens.add({ targets: wave, scale: 3.2, alpha: 0, duration: 650, onComplete: () => wave.destroy() });
  }

  /** At half health: the moon is gone, but the whole village makes noise. */
  private midway() {
    this.midwayDone = true;
    for (const enemy of this.enemies) enemy.setVelocity(0, 0);
    for (const ember of [...this.embers]) this.removeEmber(ember);
    const dark = this.add.rectangle(0, 0, 480, 272, 0x060a24, 0).setOrigin(0).setDepth(9);
    this.tweens.add({ targets: dark, fillAlpha: 0.6, duration: 900 });
    audio.sfx.gate();
    this.ui.say('...', this.config.midway!, {
      onDone: () => {
        this.gongs.forEach((gong, i) => this.time.delayedCall(i * 170, () => {
          this.ring(gong.image);
          gong.readyAt = 0;
        }));
        for (const enemy of this.enemies) enemy.brain.startle(GONG.midwayMs);
        this.ui.showAreaName('RETURN OUR MOON!');
      },
    });
  }

  /** Stops everything for a blink and shakes the screen, so a hit feels heavy. */
  private impact(kind: keyof typeof IMPACT) {
    const { stopMs, shakeMs, power } = IMPACT[kind];
    this.stopFor = Math.max(this.stopFor, stopMs);
    this.physics.world.pause();
    this.shake(shakeMs, power);
  }
  private shake(ms: number, power: number) {
    if (!calm()) shake(this, ms, power, true);
  }
  /** The enemy squeezes together and trembles. */
  private jolt(enemy: Enemy) {
    if (this.tweens.isTweening(enemy)) return;
    const size = enemy.scale; // the Berberoka stays swollen
    this.tweens.add({ targets: enemy, scaleX: { from: 1.14 * size, to: size }, scaleY: { from: 0.88 * size, to: size }, duration: 150, ease: 'Back.easeOut' });
  }
  private flashRed() {
    const red = this.add.rectangle(-8, -8, 496, 288, 0xe8303a, calm() ? 0.12 : 0.3).setOrigin(0).setDepth(40);
    this.tweens.add({ targets: red, alpha: 0, duration: 260, onComplete: () => red.destroy() });
  }

  private hurtPlayer(damage: number) {
    if (this.over || this.dodging || this.now < this.safeUntil) return;
    this.safeUntil = this.now + SAFE_AFTER_HIT_MS;
    this.leaving = 0;
    if (this.protected) {
      this.protected = false;
      audio.sfx.rest();
      const ring = this.add.image(this.player.x, this.player.y, 'glow').setDepth(16).setScale(0.3);
      this.tweens.add({ targets: ring, scale: 1.2, alpha: 0, duration: 500, onComplete: () => ring.destroy() });
      return;
    }
    this.hurtAt = this.now;
    session.state.hurt(session.state.data.charm === 'kabal' ? Math.max(1, damage - 1) : damage);
    audio.sfx.hurt();
    this.impact('hurt');
    this.flashRed();
    if (touch.on) navigator.vibrate?.(60);
    if (session.state.data.hp <= 0) this.finish('faint');
  }

  // ---- Enemies ----

  private updateEnemies(ms: number) {
    for (const enemy of [...this.enemies]) {
      const before = enemy.brain.mode;
      enemy.think(ms, this.player);
      if (before !== 'windup' && enemy.brain.mode === 'windup') audio.sfx.warn();
      if (before !== 'dash' && enemy.brain.mode === 'dash') {
        if (enemy.config.enraged) this.shake(120, 0.005); // the ground feels a boss coming
        this.shoot(enemy);
      }
      if (enemy.brain.crashed && enemy.config.enraged) this.crash(enemy);
      const distance = Math.hypot(enemy.x - this.player.x, enemy.y - (this.player.y + 4));
      if (enemy.brain.mode === 'dash' && distance < enemy.config.radius + 8) this.hurtPlayer(enemy.config.damage);
    }
  }

  private shotAngles(enemy: Enemy): number[] {
    const { shots } = enemy.config;
    if (!shots || !enemy.brain.shooting) return [];
    const middle = Math.atan2(enemy.brain.aim.y, enemy.brain.aim.x);
    return Array.from({ length: shots.count }, (_, i) =>
      middle + Phaser.Math.DegToRad((i - (shots.count - 1) / 2) * shots.spread));
  }

  private shoot(enemy: Enemy) {
    const { shots, damage } = enemy.config;
    if (!shots || !enemy.brain.shooting) return;
    if (enemy.config.enraged) this.crash(enemy); // an angry Kapre shakes the whole tree
    const image = shots.image ?? 'ember';
    if (image === 'drop') audio.sfx.dodge();
    else audio.sfx.flame();
    for (const angle of this.shotAngles(enemy)) {
      this.embers.push({
        image: this.add.image(enemy.x, enemy.y, image).setDepth(26),
        vx: Math.cos(angle) * shots.speed, vy: Math.sin(angle) * shots.speed, damage, until: this.now + EMBER.lifeMs,
      });
    }
  }

  private updateEmbers(ms: number) {
    for (const ember of [...this.embers]) {
      const { image } = ember;
      image.x += (ember.vx * ms) / 1000;
      image.y += (ember.vy * ms) / 1000;
      image.angle += ms * 0.4;
      if (Math.hypot(image.x - this.player.x, image.y - (this.player.y + 4)) < EMBER.radius + 6) {
        if (!this.dodging) this.removeEmber(ember);
        this.hurtPlayer(ember.damage);
      } else if (this.now > ember.until || !ARENA.contains(image.x, image.y)) {
        this.removeEmber(ember);
      }
    }
  }

  private removeEmber(ember: (typeof this.embers)[number]) {
    Phaser.Utils.Array.Remove(this.embers, ember);
    this.tweens.add({ targets: ember.image, alpha: 0, scale: 0.3, duration: 120, onComplete: () => ember.image.destroy() });
  }

  /** The boss hits a wall. When it is angry, rocks fall near the player. */
  private crash(enemy: Enemy) {
    if (!enemy.config.shots || enemy.config.mixed) {
      audio.sfx.crash();
      this.shake(200, 0.01);
    }
    if (enemy.hp > enemy.config.hp / 2) return;
    this.shake(200, 0.01);
    for (let i = 0; i < enemy.config.enraged!.rocks; i++) {
      const spread = i === 0 ? 0 : 80;
      const x = Phaser.Math.Clamp(this.player.x + Phaser.Math.Between(-spread, spread), ARENA.left + 10, ARENA.right - 10);
      const y = Phaser.Math.Clamp(this.player.y + 8 + Phaser.Math.Between(-spread, spread), ARENA.top + 10, ARENA.bottom - 10);
      this.dropRock(x, y);
    }
  }

  private dropRock(x: number, y: number) {
    const shadow = this.add.image(x, y, 'things', 10).setDepth(3).setScale(0.4);
    this.tweens.add({ targets: shadow, scale: 1.6, duration: ROCK_FALL_MS });
    const rock = this.add.image(x, y - 220, 'things', 9).setDepth(18).setScale(1.5);
    this.tweens.add({
      targets: rock, y: y - 4, duration: ROCK_FALL_MS, ease: 'Quad.easeIn',
      onComplete: () => {
        if (Math.hypot(this.player.x - x, this.player.y + 8 - y) < 17) this.hurtPlayer(1);
        shadow.destroy();
        this.tweens.add({ targets: rock, alpha: 0, duration: 250, onComplete: () => rock.destroy() });
      },
    });
  }

  private driveAway(enemy: Enemy) {
    enemy.setFrame(3);
    this.sendOff(enemy, 20, 500);
    if (enemy.config.legs && this.legs) this.tweens.add({ targets: this.legs, alpha: 0, duration: 500 });
  }
  /** Out of the fight. The last one ends it. */
  private sendOff(enemy: Enemy, up: number, duration: number) {
    Phaser.Utils.Array.Remove(this.enemies, enemy);
    enemy.disableBody(false, false);
    this.tweens.add({ targets: enemy, alpha: 0, y: enemy.y - up, duration, onComplete: () => enemy.destroy() });
    if (this.enemies.length === 0) this.finish('win');
  }

  // ---- Drawing ----

  /** Red lines show where a dash will go. The boss also has a health bar. */
  private drawMarks() {
    this.marks.clear();
    for (const enemy of this.enemies) {
      const { brain, config } = enemy;
      this.marks.fillStyle(0x000000, 0.25).fillEllipse(enemy.x, enemy.y + enemy.height / 2 - 2, config.radius * 2, 7);
      if (brain.mode === 'windup') {
        const length = Math.min(120, (config.dashSpeed * config.dashMs) / 1000);
        const night = ['cave', 'tree', 'coral', 'roots', 'temple'].includes(this.config.arena) ? 0 : darknessAt(session.state.data.time);
        this.marks.lineStyle(config.radius, 0xff5a4a, 0.3 + night * 0.4); // stronger in the dark
        if (!brain.shooting) this.marks.lineBetween(enemy.x, enemy.y + 6, enemy.x + brain.aim.x * length, enemy.y + 6 + brain.aim.y * length);
        for (const a of this.shotAngles(enemy)) this.marks.lineBetween(enemy.x, enemy.y, enemy.x + Math.cos(a) * 90, enemy.y + Math.sin(a) * 90);
      }
      if (config.enraged) {
        this.marks.fillStyle(0x14101c, 0.9).fillRect(138, 252, 204, 10);
        this.marks.fillStyle(0xe8505b).fillRect(140, 254, (200 * enemy.hp) / config.hp, 6);
      }
    }
  }

  private drawArena() {
    const inTree = this.config.arena === 'tree', inCoral = this.config.arena === 'coral', inRoots = this.config.arena === 'roots', inTemple = this.config.arena === 'temple', cave = this.config.arena === 'cave' || inTree || inCoral || inRoots || inTemple;
    const beach = this.config.arena === 'coast';
    const frame = (tile: number) => tile - 1; // pictures count from zero
    const swamp = this.config.arena === 'swamp';
    const [plain, other, special] = this.config.flooded ? [TILE.shallow, TILE.shallow, TILE.lily] : inTemple ? [TILE.moonFloor, TILE.moonFloor, TILE.moonFloor2] : inTree ? [TILE.woodFloor, TILE.woodFloor2, TILE.woodFloor] : inCoral ? [TILE.coralFloor, TILE.coralFloor2, TILE.coralFloor] : inRoots ? [TILE.mud, TILE.mud2, TILE.mud2] : beach ? [TILE.sand, TILE.sand, TILE.wetSand] : cave ? [TILE.caveFloor, TILE.cave2, TILE.rubble]
      : swamp ? [TILE.mud, TILE.mud2, TILE.mud2] : [TILE.forest, TILE.forest2, TILE.tallGrass];
    const trees = beach ? ['small-palm', 'big-palm', 'bush'] : swamp ? ['mangrove1', 'mangrove2'] : ['tree1', 'tree2', 'tree3'];
    this.add.tileSprite(0, 0, 480, 272, 'tile', frame(plain)).setOrigin(0);
    for (let i = 0; i < 90; i++) {
      this.add.image(Phaser.Math.Between(0, 29) * 16 + 8, Phaser.Math.Between(2, 16) * 16 + 8, 'tile', frame(i % 3 ? other : special));
    }
    if (this.config.flooded) this.add.rectangle(0, 0, 480, 272, 0x0c2a34, 0.25).setOrigin(0);
    if (cave) {
      const block = (x: number, y: number, w: number, h: number, tile: number) =>
        this.add.tileSprite(x, y, w, h, 'tile', frame(tile)).setOrigin(0);
      const [top, wall] = inTemple ? [TILE.moonTop, TILE.moonWall] : inTree || inRoots ? [TILE.barkTop, TILE.barkWall] : inCoral ? [TILE.coralTop, TILE.coralWall] : [TILE.caveTop, TILE.caveWall];
      block(0, 0, 480, 32, top);
      block(0, 32, 480, 16, wall);
      block(0, 0, 32, 272, top);
      block(448, 0, 32, 272, top);
      block(0, 240, 480, 32, top);
      for (const [i, [x, y]] of [[44, 66], [436, 66], [44, 238], [436, 238]].entries()) if (!this.config.gongs) this.add.image(x, y, inTemple ? 'pillar' : inTree || inRoots ? 'mushrooms' : inCoral ? ['coral-red', 'coral-gold', 'coral-violet'][i % 3] : 'crystal').setOrigin(0.5, 1).setDepth(3);
      for (const x of [120, 360]) addFire(this, x, 34, 3);
    } else {
      const tree = (x: number, y: number, i: number) =>
        this.add.image(x, y, trees[i % trees.length]).setOrigin(0.5, 1).setDepth(y > 230 ? 19 : 2 + y * 0.001);
      for (let i = 0; i < 17; i++) tree(i * 30, 50 + (i % 2) * 4, i);
      for (let i = 0; i < 7; i++) for (const x of [2, 478]) tree(x + (i % 2 ? 7 : -5) * (x < 240 ? 1 : -1), 82 + i * 28, i + (x < 240 ? 0 : 1));
      for (let i = 0; i < 17; i++) {
        const x = i * 30;
        if (this.config.canEscape && x >= EXIT.left - 14 && x <= EXIT.right + 14) continue;
        const front = tree(x, 292, i + 1); // only the top shows, below the fight, so nobody can hide behind it
        front.setY(ARENA.bottom - 3 + (i % 2) * 5 + front.height);
      }
    }
    addWind(this);
    if (this.config.canEscape) {
      this.add.tileSprite(EXIT.left, 238, EXIT.right - EXIT.left, 34, 'tile', frame(TILE.path)).setOrigin(0);
      addText(this, 240, 247, 'RUN', '#5a3a24').setOrigin(0.5);
      addText(this, 240, 258, 'Hold v', '#5a3a24').setOrigin(0.5);
    }
    if (!cave) addSky(this).set(darknessAt(session.state.data.time), 0.6); // lighter than outside, so attacks stay clear
    if (swamp) addFog(this, 0.35);
    addAir(this, this.config.arena);
  }

  // ---- Ending ----

  private checkEscape(ms: number) {
    if (this.over || !this.config.canEscape) return;
    const { x, y } = this.player.feet;
    const direction = this.controls.direction();
    const atExit = y >= ARENA.bottom - 6 && x > EXIT.left && x < EXIT.right;
    const busy = this.dodging || this.now < this.swingAt + SWING.ms;
    this.leaving = atExit && !busy && direction.y > 0 && direction.x === 0 ? this.leaving + ms : 0;
    if (!this.leaving) return;
    this.marks.fillStyle(0x5a3a24).fillRect(EXIT.left + 6, 264, 52, 6);
    this.marks.fillStyle(0xf9dc5c).fillRect(EXIT.left + 7, 265, Math.min(50, (50 * this.leaving) / EXIT.holdMs), 4);
    if (this.leaving >= EXIT.holdMs) this.finish('escape');
  }

  private celebrate() {
    this.hero.celebrate(session.state.data.weapon, Phaser.Math.Between(0, 2), () => {
      this.shake(90, 0.003);
      const { x, y } = this.player.feet;
      for (let i = 0; i < 10; i++) {
        const side = i % 2 ? 1 : -1, bit = this.add.rectangle(x + side * 4, y, 2, 2, i % 3 ? 0xf4ead0 : 0xffe08a).setDepth(9.5);
        this.tweens.add({ targets: bit, x: x + side * (10 + i * 2), y: y - 3 - (i % 4) * 3, alpha: 0, duration: 380, ease: 'Quad.easeOut', onComplete: () => bit.destroy() });
      }
    });
  }

  private finish(outcome: BattleResult['outcome']) {
    this.over = true;
    session.state.data.strong = false;
    this.player.setVelocity(0, 0);
    this.hero.setAlpha(1);
    this.showHero(outcome);
    this.marks.clear();
    for (const ember of [...this.embers]) this.removeEmber(ember);
    for (const enemy of this.enemies) enemy.setVelocity(0, 0);
    if (outcome === 'win') {
      const coins = this.config.enemies.reduce((sum, id) => sum + ENEMIES[id].coins, 0);
      session.state.data.coins += coins;
      session.state.heal(2 + (session.state.data.cloth === 'cloud' ? CLOTH_HEAL : 0));
      audio.music('');
      audio.sfx.win();
      this.ui.showAreaName(`Victory! +${coins} coins`);
      if (!calm()) this.celebrate();
    } else if (outcome === 'faint') {
      audio.music('');
      audio.sfx.faint();
      this.ui.showAreaName('You fainted...');
    }
    this.time.delayedCall(outcome === 'escape' ? 0 : outcome === 'win' ? 1700 : 1300, () => {
      this.cameras.main.fadeOut(250);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.wake('Exploration', { id: this.id, outcome } satisfies BattleResult);
        this.scene.stop();
      });
    });
  }
}
