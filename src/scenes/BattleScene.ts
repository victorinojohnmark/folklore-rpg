import * as Phaser from 'phaser';
import { calm } from '../systems/calm';
import { cornerOf, DETAIL, growCamera, lookFrom, pin, shake, VIEW } from '../systems/screen';
import { BATTLES, type BattleConfig } from '../data/battles';
import { CLOTH_HEAL, DIZZY } from '../data/cloths';
import { ENEMIES, type ShotLook } from '../data/enemies';
import { FIGHT_SONGS, LULLABY, SPIRIT, songFlag, type Song, type SongId } from '../data/songs';
import { AMULET } from '../data/text';
import { Foe, loadFoes, type Fight } from '../entities/Foe';
import { Serpent } from '../entities/Serpent';
import { loadSheet } from '../systems/art';
import { Fighter, WEAPON_SHEET } from '../entities/Fighter';
import { Player } from '../entities/Player';
import { takeOne } from '../systems/bag';
import { audio } from '../systems/audio';
import { between, FightEffects, SHOT_COLORS } from '../systems/fightEffects';
import { FightPlace, loadFightPlace, WORLD } from '../systems/fightPlace';
import { SWING } from '../systems/fightPose';
import { wear, weaponOf } from '../systems/gear';
import { songsKnown } from '../systems/flute';
import { InputController } from '../systems/InputController';
import { touch } from '../systems/touch';
import { facingFor, velocityFor, type Direction, type Facing } from '../systems/movement';
import { session } from '../systems/SaveManager';
import { drawBossBar, drawExit } from '../ui/screens';
import { Sheet } from '../ui/brush';
import { addText } from '../ui/text';
import { FluteStage } from './FluteStage';
import type { UIScene } from './UIScene';

export interface BattleResult {
  id: string;
  outcome: 'win' | 'escape' | 'faint';
}

const STRONG_COLOR = 0xf9dc5c;
/** Running away takes a moment of holding down, so a dodge or a slip near the exit never ends the fight. */
const EXIT = { wide: 32, holdMs: 900 };
const RUN_SPEED = 95;
const DODGE = { ms: 260, cooldown: 620, speed: 240, /* with the Tagaliwas charm */ longMs: 340, fastCooldown: 560 };
const LEGS = { radius: 13, panicMs: 2000, againMs: 5500 };
const SAFE_AFTER_HIT_MS = 1000;
/** After a strike that gong is silent for `restMs`, and the others for `echoMs`, so the boss gets its turn. */
const GONG = { radius: 14, restMs: 15000, echoMs: 7000, fallMs: 3400, midwayMs: 5500 };
/** How hard things feel: how long everything stops, and how far the screen shakes, in units. */
const IMPACT = {
  hit: { stopMs: 45, shakeMs: 90, units: 2.4 },
  last: { stopMs: 110, shakeMs: 260, units: 5 },
  hurt: { stopMs: 70, shakeMs: 240, units: 6 },
};
/** The camera leans toward a monster that is near, and an arrow shows the ones outside the screen. */
const LEAN = { far: 330, power: 0.28 };
const EMBER = { radius: 8, lifeMs: 3500 };
const ANGLE: Record<Facing, number> = { right: 0, down: 90, left: 180, up: 270 };

/** One real-time fight. Exploration sleeps while this runs, then wakes with the result. */
export class BattleScene extends Phaser.Scene {
  private id = '';
  private config!: BattleConfig;
  private player!: Player;
  private controls!: InputController;
  private enemies: Foe[] = [];
  private place!: FightPlace;
  private fx!: FightEffects;
  private fight!: Fight;
  private eye = { x: 0, y: 0 };
  private bossBar: Sheet | null = null;
  private exit: Sheet | null = null;
  /** The hero, shown a little through a big monster that stands in front of him. */
  private peek!: Phaser.GameObjects.Image;
  private hero!: Fighter;
  private marks!: Phaser.GameObjects.Graphics;
  /** The Manananggal's lower half, if she is here. */
  private legs: Phaser.GameObjects.Sprite | null = null;
  private legsReadyAt = 0;
  private gongs: { image: Phaser.GameObjects.Image; x: number; y: number; readyAt: number }[] = [];
  private midwayDone = false;
  /** Everything stands still for this many milliseconds after a hit. */
  private stopFor = 0;
  private held = false;
  private wantDodge = false;
  /** The anting-anting blocks one hit in each fight. */
  private protected = false;
  private embers: { look: ShotLook; image: Phaser.GameObjects.Image; vx: number; vy: number; damage: number; until: number }[] = [];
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
  private hitThisSwing = new Set<Foe>();
  /** Not null while the player holds the flute. Everything else waits. */
  private flute: FluteStage | null = null;
  private sang = new Set<SongId>();
  private nextSnore = 0;
  private quietUntil = 0;

  constructor() {
    super('Battle');
  }

  private get ui() {
    return this.scene.get('UI') as UIScene;
  }

  preload() {
    const { place, enemies } = BATTLES[this.id];
    loadFightPlace(this, place);
    loadFoes(this, enemies.map((id) => ENEMIES[id].sprite));
    loadSheet(this, 'people', `hero-${session.state.data.weapon}`, WEAPON_SHEET);
  }

  init({ id }: { id: string }) {
    this.id = id;
  }

  create() {
    const { id } = this;
    this.config = BATTLES[id];
    this.over = false;
    this.now = 0;
    this.swingAt = this.wantSwingAt = this.dodgeAt = this.hurtAt = -Infinity;
    this.swings = 0;
    this.safeUntil = this.leaving = this.nextSnore = this.quietUntil = 0;
    this.flute = null;
    this.sang.clear();
    this.hitThisSwing.clear();

    growCamera(this);
    this.place = new FightPlace(this, this.config.place);
    const { bounds, start } = this.place;
    this.physics.world.setBounds(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
    this.controls = new InputController(this);
    this.marks = pin(this.add.graphics().setDepth(29));
    this.player = new Player(this, start.x, start.y, () => session.state.data.weapon);
    // After the engine moved him, and before he is drawn.
    const stayOut = () => { const { x, y } = this.player.feet, [a, b] = this.place.block(x, y, 7); if (a !== x || b !== y) this.player.placeFeet({ x: a, y: b }); };
    this.events.on('postupdate', stayOut);
    this.events.once('shutdown', () => this.events.off('postupdate', stayOut));
    this.fight = this.makeFight();
    this.player.facing = 'up';
    this.hero = new Fighter(this, this.player, session.state.data.strong ? STRONG_COLOR : undefined);
    this.showHero();

    const legsOwner = this.config.enemies.some((enemy) => ENEMIES[enemy].legs), [lx, ly] = this.freeSpot(start.x + (Phaser.Math.Between(0, 1) ? 130 : -130), start.y - 40);
    this.legs = legsOwner ? this.add.sprite(lx, ly, 'manananggal-legs', 0).setDepth(10 + (ly + 20) * 0.001) : null;
    this.legsReadyAt = 0;
    this.protected = session.state.has(AMULET);
    this.embers = [];
    this.midwayDone = false;
    this.stopFor = 0;
    this.held = false;
    this.wantDodge = false;
    this.gongs = this.config.gongs ? this.place.all('gong').map((gong) => ({ ...gong, readyAt: 0 })) : [];
    this.moveCamera(0);
    this.enemies = this.config.enemies.map((enemy, i, { length }) => {
      if (ENEMIES[enemy].sprite === 'bakunawa') return new Serpent(this.fight, enemy);
      const [x, y] = this.freeSpot(start.x + (i - (length - 1) / 2) * 120, Math.max(bounds.top + 40, start.y - 125 + (i % 2) * 20));
      return new Foe(this.fight, x, y, enemy, session.state.data.cloth === 'binakol' ? DIZZY : 1);
    });
    this.peek = this.add.image(0, 0, this.hero.texture.key).setVisible(false);
    this.bossBar = this.config.enemies.some((enemy) => ENEMIES[enemy].enraged) ? new Sheet(this, 'boss-bar', 270, 424, 420, 116) : null;
    if (this.bossBar) pin(this.bossBar.image.setDepth(28));
    this.exit = this.config.canEscape ? new Sheet(this, 'exit', 0, 0, 176, 84) : null;
    this.exit?.image.setOrigin(0.5, 1).setDepth(28);
    this.moveCamera(0);
    this.showAll(0);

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

  /** What the monsters can see and do. */
  private makeFight(): Fight {
    const scene = this, { player, place } = this;
    const fight = {
      scene, place, hero: player as Direction, get feet() { return player.feet; }, get corner() { return cornerOf(scene.cameras.main); },
      hurt: (damage: number) => this.hurtPlayer(damage),
      shake: (ms: number, units: number) => this.shake(ms, units),
      stop: (ms: number) => { this.stopFor = Math.max(this.stopFor, ms); this.physics.world.pause(); },
      rumble: () => { if (this.now > this.quietUntil) { this.quietUntil = this.now + 90; audio.sfx.block(); } },
      shoot: (x: number, y: number, angle: number, { config: { shots, damage } }: Foe) => this.shoot(x, y, angle, shots!.speed, shots!.image ?? 'ember', damage),
    };
    this.fx = new FightEffects(this, place, fight);
    return Object.defineProperty(fight, 'fx', { value: this.fx }) as typeof fight & { fx: FightEffects };
  }
  /** The free place that is closest to a point. */
  private freeSpot(x: number, y: number): [number, number] {
    const { place, place: { bounds } } = this;
    for (let i = 0; i < 60; i++) {
      const a = i * 2.4, far = i * 5, px = between(x + Math.cos(a) * far, bounds.left + 30, bounds.right - 30), py = between(y + Math.sin(a) * far * 0.6, bounds.top + 30, bounds.bottom - 40);
      if (place.free(px, py + 20)) return [px, py];
    }
    return [x, y];
  }

  /** The Berberoka is scared of crabs. One from the bag gives the player a good start. */
  private scareEnemies() {
    for (const enemy of this.enemies) {
      const { fears } = enemy.config;
      if (!fears || !takeOne(session.state.data.bag, fears)) continue;
      enemy.hp -= 4;
      enemy.startle(4000);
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
      return this.showAll(ms);
    }
    if (this.over) return this.showAll(ms);
    if (this.stopFor > 0) {
      this.stopFor -= delta;
      this.showAll(ms, 0);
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
    this.fx.attack(ms);
    for (const { image, readyAt } of this.gongs) image.setTint(this.now < readyAt ? 0x6a6284 : 0xffffff); // dark until it can ring again
    this.moveCamera(ms);
    this.showAll(ms);
    if (this.over) return;
    this.showHero();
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
    for (const baby of babies) baby.sleep(LULLABY.sleepMs);
    this.ui.showAreaName('It falls asleep...');
  }
  /** The nearest Santelmo stops fighting and goes home. */
  private greetSpirit() {
    const { x, y } = this.player, far = (e: Foe) => Math.hypot(e.x - x, e.y - y);
    const [spirit] = this.enemies.filter((enemy) => enemy.config.sprite === SPIRIT).sort((a, b) => far(a) - far(b));
    if (!spirit) return this.ui.showAreaName('Only a Santelmo listens');
    this.sang.add('respect');
    this.ui.showAreaName('It bows, and goes home');
    this.fx.spray(spirit.x, spirit.y, 24, SHOT_COLORS.ember, 0, -40, 40, -40);
    spirit.leave(70, 1500);
    this.sendOff(spirit);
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
        this.fx.spray(ember.image.x, ember.image.y, 8, SHOT_COLORS[ember.look], 0, -20, 60, 120);
        this.removeEmber(ember);
      }
    }
    for (const enemy of this.enemies) {
      if (this.hitThisSwing.has(enemy)) continue;
      if (!enemy.reached(x, y, radius)) continue;
      this.hitThisSwing.add(enemy);
      if (!enemy.hit(session.state.data.strong ? damage * 2 : damage)) {
        audio.sfx.block();
        continue;
      }
      audio.sfx.hit();
      this.impact(enemy.hp <= 0 ? 'last' : 'hit');
      const { heart } = enemy, [sx, sy] = [(heart.x * 2 + x) / 3, (heart.y * 2 + y) / 3];
      this.addSpark(sx, sy);
      this.fx.spray(sx, sy, 8, enemy.colors, 0, -30, 90, 260);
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
    for (const enemy of this.enemies) if (enemy.config.legs) enemy.startle(LEGS.panicMs);
  }

  private hitGongs(x: number, y: number, radius: number) {
    for (const gong of this.gongs) {
      if (this.now < gong.readyAt || Math.hypot(gong.x - x, gong.y - 24 - y) > radius + GONG.radius) continue;
      this.ring(gong);
      for (const other of this.gongs) other.readyAt = Math.max(other.readyAt, this.now + (other === gong ? GONG.restMs : GONG.echoMs));
      for (const enemy of this.enemies) enemy.startle(GONG.fallMs);
    }
  }
  private ring({ image, x, y }: { image: Phaser.GameObjects.Image; x: number; y: number }) {
    audio.sfx.gong();
    this.shake(220, 3);
    const still = image.x;
    this.tweens.add({ targets: image, x: { from: still - 2, to: still + 2 }, duration: 60, yoyo: true, repeat: 4, onComplete: () => image.setX(still) });
    const wave = this.add.image(x, y - 44, 'glow').setDepth(21).setScale(0.3).setTint(0xffe08a);
    this.tweens.add({ targets: wave, scale: 3.2, alpha: 0, duration: 650, onComplete: () => wave.destroy() });
  }

  /** At half health: the moon is gone, but the whole village makes noise. */
  private midway() {
    this.midwayDone = true;
    this.fx.calmDown();
    for (const ember of [...this.embers]) this.removeEmber(ember);
    const dark = this.add.rectangle(0, 0, WORLD.w, WORLD.h, 0x060a24, 0).setOrigin(0).setDepth(9);
    this.tweens.add({ targets: dark, fillAlpha: 0.5, duration: 900 });
    audio.sfx.gate();
    this.ui.say('...', this.config.midway!, {
      onDone: () => {
        this.gongs.forEach((gong, i) => this.time.delayedCall(i * 170, () => {
          this.ring(gong);
          gong.readyAt = 0;
        }));
        for (const enemy of this.enemies) enemy.startle(GONG.midwayMs);
        this.ui.showAreaName('RETURN OUR MOON!');
      },
    });
  }

  /** Stops everything for a blink and shakes the screen, so a hit feels heavy. */
  private impact(kind: keyof typeof IMPACT) {
    const { stopMs, shakeMs, units } = IMPACT[kind];
    this.stopFor = Math.max(this.stopFor, stopMs);
    this.physics.world.pause();
    this.shake(shakeMs, units);
  }
  private shake(ms: number, units: number) {
    if (!calm()) shake(this, ms, units / VIEW.w, true);
  }
  private flashRed() {
    const red = pin(this.add.rectangle(-8, -8, VIEW.w + 16, VIEW.h + 16, 0xe8303a, calm() ? 0.12 : 0.3).setOrigin(0).setDepth(40));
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
    for (const enemy of [...this.enemies]) if (!this.over) enemy.update(ms);
  }

  private shoot(x: number, y: number, angle: number, speed: number, look: ShotLook, damage: number) {
    this.embers.push({ look, image: this.add.image(x, y, look).setDepth(23), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, damage, until: this.now + EMBER.lifeMs });
  }

  private updateEmbers(ms: number) {
    const { bounds } = this.place;
    for (const ember of [...this.embers]) {
      const { image } = ember;
      image.x += (ember.vx * ms) / 1000;
      image.y += (ember.vy * ms) / 1000;
      image.angle += ms * 0.4;
      this.fx.tail(image.x, image.y, ember.look);
      if (Math.hypot(image.x - this.player.x, image.y - (this.player.y + 4)) < EMBER.radius + 6) {
        if (!this.dodging) this.removeEmber(ember);
        this.hurtPlayer(ember.damage);
      } else if (this.now > ember.until || image.x < bounds.left || image.x > bounds.right || image.y < bounds.top - 90 || image.y > bounds.bottom) {
        this.removeEmber(ember);
      }
    }
  }

  private removeEmber(ember: (typeof this.embers)[number]) {
    Phaser.Utils.Array.Remove(this.embers, ember);
    this.tweens.add({ targets: ember.image, alpha: 0, scale: 0.3, duration: 120, onComplete: () => ember.image.destroy() });
  }

  private driveAway(enemy: Foe) {
    enemy.burst();
    if (enemy.config.legs && this.legs) this.tweens.add({ targets: this.legs, alpha: 0, duration: 500 });
    this.sendOff(enemy);
  }
  /** Out of the fight. The last one ends it. */
  private sendOff(enemy: Foe) {
    Phaser.Utils.Array.Remove(this.enemies, enemy);
    if (this.enemies.length === 0) this.finish('win');
  }

  // ---- Drawing ----

  /** The camera follows the hero, and leans toward the nearest monster. */
  private moveCamera(ms: number) {
    const { x, y } = this.player, far = (e: Foe) => Math.hypot(e.x - x, e.y - y), [near] = [...this.enemies].sort((a, b) => far(a) - far(b));
    const lean = near && !(near instanceof Serpent) && far(near) < LEAN.far ? LEAN.power : 0, k = ms ? 1 - Math.exp(-ms * 0.006) : 1;
    const to = { x: between(x + (lean && (near.x - x) * lean) - VIEW.w / 2, 0, WORLD.w - VIEW.w), y: between(y + (lean && (near.y - y) * lean) - VIEW.h / 2, 0, WORLD.h - VIEW.h) };
    this.eye.x += (to.x - this.eye.x) * k; this.eye.y += (to.y - this.eye.y) * k;
    lookFrom(this.cameras.main, Math.round(this.eye.x * DETAIL) / DETAIL, Math.round(this.eye.y * DETAIL) / DETAIL);
  }

  /** Draws the place, the effects and the monsters. `moved` is 0 while a hit stops everybody. */
  private showAll(ms: number, moved = ms) {
    const { feet } = this.player, { velocity } = this.player.body!;
    this.place.update(moved, [{ ...feet, fast: moved > 0 && (velocity.x !== 0 || velocity.y !== 0) }, ...this.enemies.map((e) => ({ x: e.x, y: e.ground, fast: moved > 0 && e.fast }))]);
    this.fx.draw(ms);
    for (const enemy of this.enemies) enemy.draw(ms);
    this.showPeek();
    this.showSigns();
  }
  private showPeek() {
    const { hero, player: { feet } } = this, front = this.enemies.filter((e) => e.big && e.ground > feet.y && e.ground - feet.y < 130 && Math.abs(e.x - feet.x) < 80).sort((a, b) => b.ground - a.ground)[0];
    this.peek.setVisible(!!front);
    if (front) this.peek.setTexture(hero.texture.key, hero.frame.name).setPosition(hero.x, hero.y).setOrigin(hero.originX, hero.originY).setScale(hero.scaleX, hero.scaleY).setFlipX(hero.flipX).setAngle(hero.angle).setAlpha(0.6 * hero.alpha).setDepth(front.depth + 0.0001);
  }
  /** The health of a boss, the way out, and arrows to monsters outside the screen. */
  private showSigns() {
    const { w, h } = VIEW, camera = cornerOf(this.cameras.main);
    this.marks.clear();
    const boss = this.enemies.find((e) => e.config.enraged);
    if (boss) { const part = boss.hp / boss.config.hp; this.bossBar?.paint(`${boss.hp}`, (b) => drawBossBar(b, boss.config.name, part)); } else this.bossBar?.hide();
    if (this.exit) {
      const { bounds, start } = this.place, x = between(start.x, camera.x + 50, camera.x + w - 50), side = start.x < x - 30 ? -1 : start.x > x + 30 ? 1 : 0, held = Math.min(20, Math.ceil((this.leaving / EXIT.holdMs) * 20));
      this.exit.paint([side, held].join(), (b) => drawExit(b, side, held / 20));
      this.exit.image.setPosition(x, Math.min(bounds.bottom + 46, camera.y + h - 2)).setAlpha(this.over ? 0 : side || bounds.bottom + 46 > camera.y + h + 60 ? 0.7 : 1);
    }
    for (const { x, y } of this.enemies) {
      const u = x - camera.x, v = y - camera.y;
      if (this.over || (u > -8 && u < w + 8 && v > -14 && v < h + 14)) continue;
      const ax = Math.round(between(u, 12, w - 12)), ay = Math.round(between(v, 14, h - 14)), a = Math.atan2(v - h / 2, u - w / 2), co = Math.cos(a), si = Math.sin(a);
      for (let i = 0; i < 9; i++) for (let k = -(i >> 1); k <= i >> 1; k++) this.marks.fillStyle(i > 6 ? 0x5c1424 : 0xff6a4a, 1).fillRect(Math.round(ax + co * (7 - i) - si * k), Math.round(ay + si * (7 - i) + co * k), 2, 2);
    }
  }

  // ---- Ending ----

  private checkEscape(ms: number) {
    if (this.over || !this.config.canEscape) return;
    const { x, y } = this.player.feet, { bounds, start } = this.place;
    const direction = this.controls.direction();
    const atExit = y >= bounds.bottom - 6 && Math.abs(x - start.x) < EXIT.wide;
    const busy = this.dodging || this.now < this.swingAt + SWING.ms;
    this.leaving = atExit && !busy && direction.y > 0 && direction.x === 0 ? this.leaving + ms : 0;
    if (this.leaving >= EXIT.holdMs) this.finish('escape');
  }

  private celebrate() {
    this.hero.celebrate(session.state.data.weapon, Phaser.Math.Between(0, 2), () => {
      this.shake(90, 1.4);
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
    this.fx.calmDown();
    for (const ember of [...this.embers]) this.removeEmber(ember);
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
