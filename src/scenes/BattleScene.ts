import * as Phaser from 'phaser';
import { BATTLES, type BattleConfig } from '../data/battles';
import { ENEMIES } from '../data/enemies';
import { WEAPONS } from '../data/weapons';
import { Enemy } from '../entities/Enemy';
import { Player } from '../entities/Player';
import { audio } from '../systems/audio';
import { wear } from '../systems/gear';
import { InputController } from '../systems/InputController';
import { velocityFor, type Direction, type Facing } from '../systems/movement';
import { session } from '../systems/SaveManager';
import { addText } from '../ui/text';
import type { UIScene } from './UIScene';

export interface BattleResult {
  id: string;
  outcome: 'win' | 'escape' | 'faint';
}

const ARENA = new Phaser.Geom.Rectangle(32, 48, 416, 190);
const STRONG_COLOR = 0xf9dc5c;
const EXIT = { left: 208, right: 272 };
const RUN_SPEED = 95;
const SWING = { ms: 150, bufferMs: 160 };
const DODGE = { ms: 260, cooldown: 620, speed: 240 };
const SAFE_AFTER_HIT_MS = 1000;
const ROCK_FALL_MS = 850;
const ANGLE: Record<Facing, number> = { right: 0, down: 90, left: 180, up: 270 };

/** One real-time fight. Exploration sleeps while this runs, then wakes with the result. */
export class BattleScene extends Phaser.Scene {
  private id = '';
  private config!: BattleConfig;
  private player!: Player;
  private controls!: InputController;
  private enemies: Enemy[] = [];
  private slash!: Phaser.GameObjects.Image;
  private marks!: Phaser.GameObjects.Graphics;
  private over = false;
  private now = 0;
  private swingAt = -Infinity;
  private wantSwingAt = -Infinity;
  private dodgeAt = -Infinity;
  private dodgeDirection: Direction = { x: 0, y: 1 };
  private safeUntil = 0;
  private hitThisSwing = new Set<Enemy>();

  constructor() {
    super('Battle');
  }

  private get ui() {
    return this.scene.get('UI') as UIScene;
  }

  create({ id }: { id: string }) {
    this.id = id;
    this.config = BATTLES[id];
    this.over = false;
    this.now = 0;
    this.swingAt = this.wantSwingAt = this.dodgeAt = -Infinity;
    this.safeUntil = 0;
    this.hitThisSwing.clear();

    this.drawArena();
    this.physics.world.setBounds(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
    this.controls = new InputController(this);
    this.marks = this.add.graphics().setDepth(2);
    this.player = new Player(this, 240, 200);
    this.player.facing = 'up';
    this.slash = this.add.image(0, 0, 'slash').setDepth(15).setVisible(false);
    if (session.state.data.strong) this.slash.setTint(STRONG_COLOR);

    const count = this.config.enemies.length;
    this.enemies = this.config.enemies.map((enemy, i) =>
      new Enemy(this, 240 + (i - (count - 1) / 2) * 110, 100, enemy));

    this.cameras.main.fadeIn(200);
    audio.music(this.config.music);
    const names = [...new Set(this.config.enemies.map((e) => ENEMIES[e].name))].join(' & ');
    this.ui.showAreaName(names);
    if (this.config.intro) {
      this.ui.say(names, this.config.intro);
    }
  }

  update(_time: number, delta: number) {
    const ms = Math.min(delta, 50); // a slow frame must not skip a whole warning
    const action = this.controls.actionPressed();
    const dodge = this.controls.dodgePressed();
    if (this.ui.talking) {
      if (action) this.ui.advance();
      this.player.move({ x: 0, y: 0 });
      return;
    }
    if (this.over) return;

    this.now += ms;
    this.updatePlayer(action, dodge);
    this.updateEnemies(ms);
    this.drawMarks();
    this.checkEscape();
  }

  // ---- Player ----

  private get dodging() {
    return this.now < this.dodgeAt + DODGE.ms;
  }

  private get weapon() {
    return WEAPONS[session.state.data.weapon];
  }

  private updatePlayer(action: boolean, dodge: boolean) {
    const direction = this.controls.direction();
    if (dodge && this.now >= this.dodgeAt + DODGE.cooldown) {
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
    this.player.setAlpha(this.dodging ? 0.5 : this.now < this.safeUntil && Math.floor(this.now / 80) % 2 ? 0.3 : 1);
    this.updateSwing(swinging && !this.dodging);
  }

  private startSwing() {
    this.swingAt = this.now;
    this.wantSwingAt = -Infinity;
    this.hitThisSwing.clear();
    audio.sfx.swing();
  }

  private updateSwing(active: boolean) {
    this.slash.setVisible(active);
    if (!active) return;
    const { reach, radius, damage } = this.weapon;
    const rad = Phaser.Math.DegToRad(ANGLE[this.player.facing]);
    const x = this.player.x + Math.cos(rad) * reach;
    const y = this.player.y + 4 + Math.sin(rad) * reach;
    this.slash.setPosition(x, y).setAngle(ANGLE[this.player.facing]).setScale(reach / 20, radius / 19);
    for (const enemy of this.enemies) {
      if (this.hitThisSwing.has(enemy)) continue;
      if (Math.hypot(enemy.x - x, enemy.y - y) > radius + enemy.config.radius) continue;
      this.hitThisSwing.add(enemy);
      if (!enemy.takeHit(this.player, session.state.data.strong ? damage * 2 : damage)) {
        audio.sfx.block();
        continue;
      }
      audio.sfx.hit();
      if (wear(session.state.data)) {
        audio.sfx.wrong();
        this.ui.showAreaName('Your weapon broke!');
      }
      if (enemy.hp <= 0) this.driveAway(enemy);
    }
  }

  private hurtPlayer(damage: number) {
    if (this.over || this.dodging || this.now < this.safeUntil) return;
    this.safeUntil = this.now + SAFE_AFTER_HIT_MS;
    session.state.hurt(damage);
    audio.sfx.hurt();
    this.cameras.main.shake(120, 0.008);
    if (session.state.data.hp <= 0) this.finish('faint');
  }

  // ---- Enemies ----

  private updateEnemies(ms: number) {
    for (const enemy of [...this.enemies]) {
      const before = enemy.brain.mode;
      enemy.think(ms, this.player);
      if (before !== 'windup' && enemy.brain.mode === 'windup') audio.sfx.warn();
      if (enemy.brain.crashed && enemy.config.enraged) this.crash(enemy);
      const distance = Math.hypot(enemy.x - this.player.x, enemy.y - (this.player.y + 4));
      if (enemy.brain.mode === 'dash' && distance < enemy.config.radius + 8) this.hurtPlayer(enemy.config.damage);
    }
  }

  /** The boss hits a wall. When it is angry, rocks fall near the player. */
  private crash(enemy: Enemy) {
    audio.sfx.crash();
    this.cameras.main.shake(200, 0.01);
    if (enemy.hp > enemy.config.hp / 2) return;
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
    Phaser.Utils.Array.Remove(this.enemies, enemy);
    enemy.disableBody(false, false);
    enemy.setFrame(3);
    this.tweens.add({ targets: enemy, alpha: 0, y: enemy.y - 20, duration: 500, onComplete: () => enemy.destroy() });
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
        this.marks.lineStyle(config.radius, 0xff5a4a, 0.3);
        this.marks.lineBetween(enemy.x, enemy.y + 6, enemy.x + brain.aim.x * length, enemy.y + 6 + brain.aim.y * length);
      }
      if (config.enraged) {
        this.marks.fillStyle(0x14101c, 0.9).fillRect(138, 252, 204, 10);
        this.marks.fillStyle(0xe8505b).fillRect(140, 254, (200 * enemy.hp) / config.hp, 6);
      }
    }
  }

  private drawArena() {
    const cave = this.config.arena === 'cave';
    const frame = (name: 'floor' | 'edge' | 'top') => // tile numbers from tools/tiles.mjs, minus one
      cave ? { floor: 40, edge: 41, top: 42 }[name] : { floor: 36, edge: 4, top: 5 }[name];
    this.add.tileSprite(0, 0, 480, 272, 'tile', frame('floor')).setOrigin(0);
    for (let i = 0; i < 26; i++) { // scattered grass or rubble
      const x = ARENA.x + 8 + Phaser.Math.Between(0, 25) * 16;
      const y = ARENA.y + 8 + Phaser.Math.Between(0, 10) * 16;
      this.add.image(x, y, 'tile', cave ? 46 : 37);
    }
    if (cave) {
      this.add.tileSprite(0, 0, 480, 32, 'tile', frame('top')).setOrigin(0);
      this.add.tileSprite(0, 32, 480, 16, 'tile', frame('edge')).setOrigin(0);
      this.add.tileSprite(0, 0, 32, 272, 'tile', frame('top')).setOrigin(0);
      this.add.tileSprite(448, 0, 32, 272, 'tile', frame('top')).setOrigin(0);
      this.add.tileSprite(0, 240, 480, 32, 'tile', frame('top')).setOrigin(0);
    } else {
      const tree = (x: number, y: number) => {
        if (this.config.canEscape && y > 200 && x > EXIT.left - 16 && x < EXIT.right) return;
        this.add.image(x, y, 'tile', frame('edge')).setOrigin(0);
        this.add.image(x, y - 16, 'tile', frame('top')).setOrigin(0);
      };
      for (let y = 16; y < 272; y += 16) for (const x of [0, 16, 448, 464]) tree(x, y);
      for (let x = 32; x < 448; x += 16) for (const y of [16, 32, 256]) tree(x, y);
    }
    if (this.config.canEscape) {
      this.add.tileSprite(EXIT.left, 238, EXIT.right - EXIT.left, 34, 'tile', 2).setOrigin(0);
      addText(this, 240, 256, 'RUN v', '#5a3a24').setOrigin(0.5);
    }
  }

  // ---- Ending ----

  private checkEscape() {
    if (this.over || !this.config.canEscape || this.controls.direction().y <= 0) return;
    const { x, y } = this.player.feet;
    if (y >= ARENA.bottom - 6 && x > EXIT.left && x < EXIT.right) this.finish('escape');
  }

  private finish(outcome: BattleResult['outcome']) {
    this.over = true;
    session.state.data.strong = false;
    this.player.setVelocity(0, 0).setAlpha(1);
    this.player.anims.stop();
    this.slash.setVisible(false);
    this.marks.clear();
    for (const enemy of this.enemies) enemy.setVelocity(0, 0);
    if (outcome === 'win') {
      const coins = this.config.enemies.reduce((sum, id) => sum + ENEMIES[id].coins, 0);
      session.state.data.coins += coins;
      session.state.heal(2);
      audio.music('');
      audio.sfx.win();
      this.ui.showAreaName(`Victory! +${coins} coins`);
    } else if (outcome === 'faint') {
      audio.music('');
      audio.sfx.faint();
      this.ui.showAreaName('You fainted...');
      this.tweens.add({ targets: this.player, angle: 90, duration: 400 });
    }
    this.time.delayedCall(outcome === 'escape' ? 0 : 1300, () => {
      this.cameras.main.fadeOut(250);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.wake('Exploration', { id: this.id, outcome } satisfies BattleResult);
        this.scene.stop();
      });
    });
  }
}
