import * as Phaser from 'phaser';
import { ENEMIES, type AttackConfig, type EnemyConfig } from '../data/enemies';
import FACTS from '../data/foeArt.json';
import { LULLABY } from '../data/songs';
import { artKey, loadSheet } from '../systems/art';
import { audio } from '../systems/audio';
import { EnemyBrain, type EnemyMode } from '../systems/EnemyBrain';
import { between, FLAT, LOOK, random, SHOT_COLORS, SLAM, type FightEffects } from '../systems/fightEffects';
import type { FightPlace } from '../systems/fightPlace';
import { velocityFor, type Direction } from '../systems/movement';

type Clip = 'move' | 'warn' | 'attack' | 'settle' | 'tired' | 'rise' | 'hurt' | 'cast' | 'raise' | 'area';
/** What the painter knows about each monster: preview/monsters/monsters.mjs writes this. */
interface Facts { size: number; before: number; zoom: number; flying: boolean; water: boolean; walkPx: number; loopMs: number; again: number; charge: number; slam: { jump: number; ground: number } | null; clips: Partial<Record<Clip, number>> }
const factsOf = (sprite: string) => (FACTS as unknown as Record<string, Facts>)[sprite];
export const foeSheet = (sprite: string) => `${sprite}-foe`;
/** Bakunawa is painted while he moves, so he has no sheet. */
export const loadFoes = (scene: Phaser.Scene, sprites: string[]) => loadSheet(scene, 'fights', ...sprites.filter((s) => s !== 'bakunawa').map(foeSheet));

const SETTLE_MS = 260, RISE_MS = 340, TIRED_MS = 950, HURT_MS = 230, FLASH_MS = 80, JOLT_MS = 150, GHOST_MS = 45;
const KNOCK = { speed: 140, ms: 120 };
/** The Old One waits this long under the hero before he comes up. */
const BURST_MS = 450;
const CLAWS: Record<string, number[]> = {
  aswang: [0xfff6dc, 0xe8b890, 0xb8604c], sigbin: [0xf4ffdc, 0xbcd890, 0x5f8a4c], manananggal: [0xfff6f0, 0xd8a8d8, 0x8a4a8c], tiyanak: [0xffffff, 0xc8c8d8, 0x6c6c88], santelmo: [0xfffbe0, 0xffc044, 0xd63420], alimango: [0xffe8d0, 0xf0a060, 0xa84030],
  tikbalang: [0xfff0d0, 0xd8a060, 0x86482e], kapre: [0xffd766, 0xf4742a, 0x57443a], siyokoy: [0xeafff4, 0x7ce0c0, 0x23807a], berberoka: [0xd8fafc, 0x48a8cc, 0x3a6e5c], buwaya: [0xfbf4cc, 0xa8b46c, 0x55683a], bakunawa: [0xffffff, 0x7fd4cc, 0x17687c],
};
/** How high he is in the jump. Quick up, a short hang, and hard down. */
const jumpHeight = (k: number, land: number) => { const q = (k - 0.1) / (land - 0.1); return q <= 0 || q >= 1 ? 0 : SLAM.height * (1 - Math.abs(2 * q - 1) ** 2.4); };

/** What a monster can see and do in the fight. */
export interface Fight {
  readonly scene: Phaser.Scene;
  readonly place: FightPlace;
  readonly fx: FightEffects;
  /** The middle of the hero's body, and his feet. */
  readonly hero: Direction;
  readonly feet: Direction;
  /** The upper left corner of the screen, in the world. */
  readonly corner: Direction;
  hurt(damage: number): void;
  shake(ms: number, units: number): void;
  /** Everything stands still for a blink. */
  stop(ms: number): void;
  shoot(x: number, y: number, angle: number, foe: Foe): void;
}

/** One monster in a fight: how it moves, attacks and looks. EnemyBrain decides what it does next. */
export class Foe {
  readonly config: EnemyConfig;
  readonly brain: EnemyBrain;
  hp: number;
  protected angry = false;
  protected flash = 0;
  protected readonly facts: Facts;
  protected readonly image: Phaser.GameObjects.Sprite | null;
  private attack: AttackConfig;
  private age = random(0, 800);
  private walked = random(0, 40);
  private stepped = 0;
  /** How long it is in this mode, and where the warning starts (0 to 1). */
  private inMode = 0;
  private from = 0;
  private rising = 0;
  private hurtFor = 0;
  private knocked = 0;
  private push: Direction = { x: 0, y: 0 };
  private jolt = 0;
  private flip = false;
  private ghostAt = 0;
  private clawed = false;
  private casting = false;
  private landed = false;
  private goal: Direction = { x: 0, y: 0 };
  private series = 0;
  private wide: { warnMs: number; ms: number; at: number; t: number; hit: boolean; marked: boolean } | null = null;

  constructor(protected readonly fight: Fight, public x: number, public y: number, id: string, patience = 1) {
    const config = this.config = this.attack = ENEMIES[id];
    this.facts = factsOf(config.sprite);
    this.hp = config.hp;
    this.brain = new EnemyBrain(config, Math.random, patience);
    this.image = config.sprite === 'bakunawa' ? null : fight.scene.add.sprite(x, y, artKey(foeSheet(config.sprite)), '0');
  }

  // ---- Where and how ----

  /** The hands, mouths and feet of big ones are farther from the middle. */
  get zoom() { return this.facts.zoom; }
  /** The line where its feet touch the floor. */
  get ground() { return this.y + this.facts.before / 2 - 2; }
  get fast() { return this.brain.mode === 'dash' || this.brain.mode === 'approach'; }
  /** Where the sparks of a hit go. */
  get heart(): Direction { return this; }
  get colors() { return CLAWS[this.config.sprite]; }
  /** Big ones can hide the hero behind them. */
  get big() { return this.zoom > 1; }
  get depth() { return this.image?.depth ?? 0; }
  private get slam() { return this.facts.slam; }
  /** How far the dash is, from 0 to 1. */
  private get dash() { return this.brain.mode === 'dash' ? Math.min(1, this.inMode / this.attack.dashMs) : 0; }
  /** The Old One is below the floor, on his way to the hero. */
  private get under() { return this.facts.water && !!this.wide && !this.wide.hit; }
  /** In the water he has no shadow. */
  private get sunk() {
    if (!this.facts.water) return false;
    const { mode } = this.brain;
    return this.under || (!this.wide && (mode === 'approach' ? this.rising < RISE_MS * 0.6 : mode === 'windup' && this.from + (1 - this.from) * (this.inMode / this.attack.windupMs) < 0.3));
  }
  /** Nothing can hit it now. */
  get hidden() { return this.brain.disguised || this.under; }
  /** Nothing can reach him while he is high up. */
  private get inAir() { return !!this.slam && this.brain.mode === 'dash' && !this.casting && this.lift > 14; }
  private get lift() {
    if (this.brain.mode !== 'dash' || this.casting) return 0;
    if (this.slam) return jumpHeight(this.dash, this.slam.jump);
    return this.facts.charge || this.config.shell ? 0 : Math.sin(this.dash * Math.PI) * (this.facts.flying ? -7 : 11); // the Manananggal swoops down
  }
  /** Can a weapon at this place reach it? */
  reached(x: number, y: number, r: number) { return !this.inAir && Math.hypot(this.x - x, this.y - y) <= r + this.config.radius; }

  // ---- What the fight does to it ----

  /** Stops whatever it is doing and leaves it open to attack. */
  startle(ms: number) { this.wide = null; this.brain.startle(ms); this.inMode = 0; }
  sleep(ms: number) { this.wide = null; this.brain.sleep(ms); this.inMode = 0; }
  /** Returns false if the hit did nothing. */
  hit(damage: number): boolean {
    const { config, brain, fight: { hero } } = this;
    if (this.hidden || this.hp <= 0 || (config.shell && brain.mode !== 'tired')) return false;
    this.hp = Math.max(0, this.hp - damage);
    brain.wake(LULLABY.wakeMs);
    if (config.enraged && !this.angry && this.hp <= config.hp / 2) {
      this.angry = true;
      brain.enrage();
      this.attack = { ...config, ...config.enraged };
    }
    this.flash = FLASH_MS; this.jolt = JOLT_MS; this.hurtFor = HURT_MS;
    if (brain.mode !== 'dash' && !config.enraged) { // heavy ones and dashing ones are not pushed
      const a = Math.atan2(this.y - hero.y, this.x - hero.x);
      this.push = { x: Math.cos(a) * KNOCK.speed, y: Math.sin(a) * KNOCK.speed };
      this.knocked = KNOCK.ms;
    }
    return true;
  }

  // ---- Moving and attacking ----

  update(ms: number) {
    this.age += ms; this.hurtFor -= ms; this.rising -= ms; this.jolt -= ms;
    if (this.wide) return this.updateWide(ms);
    const { brain, config, fight: { hero, place, fx } } = this, { bounds } = place, r = config.radius, seconds = ms / 1000;
    let v = this.push;
    if (this.knocked > 0) this.knocked -= ms;
    else {
      const atWall = this.x <= bounds.left + r || this.x >= bounds.right - r || this.y <= bounds.top + r || this.y >= bounds.bottom - r, before = brain.mode, k = this.dash;
      v = brain.update(ms, this, hero, atWall && !this.slam);
      this.inMode += ms;
      if (this.slam && before === 'dash' && brain.mode === 'dash' && !this.casting && k >= 0.1 && k < this.slam.jump) { // he lands where the hero stood
        const left = Math.max(ms, (this.slam.jump - k) * this.attack.dashMs) / 1000;
        v = { x: (this.goal.x - this.x) / left, y: (this.goal.y - this.y) / left };
      }
      if (brain.mode !== before) this.change(before);
      if (before === 'approach' && brain.mode === 'windup' && config.wide && this.series++ % 2 === 0) return this.startWide(config.wide);
      const look = brain.mode === 'approach' ? hero.x - this.x : brain.aim.x * 60;
      if (brain.mode !== 'tired' && Math.abs(look) > 6) this.flip = look < 0 !== (!!config.backward && brain.mode === 'approach');
    }
    const x = between(this.x + v.x * seconds, bounds.left + r, bounds.right - r), y = between(this.y + v.y * seconds, bounds.top + r, bounds.bottom - r);
    this.walked += Math.hypot(x - this.x, y - this.y);
    this.x = x; this.y = y;
    if (!this.facts.flying && !this.inAir) { const up = this.ground - this.y, [a, b] = place.block(this.x, this.ground, r * 0.6); this.x = a; this.y = b - up; }
    const step = this.facts.walkPx;
    if (step && brain.mode === 'approach' && this.walked - this.stepped > step / 2) { this.stepped = this.walked; fx.dust(this.x, this.ground, config.enraged ? 3 : 1); }
    if (brain.mode === 'dash') this.strike(ms);
  }
  private strike(ms: number) {
    const { config, brain: { aim }, fight, fight: { fx, hero } } = this, r = config.radius;
    if (this.slam) {
      if (!this.landed && this.dash >= (this.casting ? this.slam.ground : this.slam.jump)) { this.landed = true; this.smash(); }
      if (this.inAir) this.leaveGhost(ms);
      return;
    }
    const touches = Math.hypot(this.x - hero.x, this.y - hero.y - 4) < r + 8;
    if (!this.casting) {
      if (this.facts.charge && Math.random() < 0.3) fx.dust(this.x - aim.x * r, this.ground, 1, -aim.x * 30);
      this.leaveGhost(ms);
      if (!this.clawed && this.dash > 0.5) {
        this.clawed = true;
        const angle = Math.atan2(aim.y, aim.x), far = r + 14;
        fx.claw({ at: () => ({ x: this.x + Math.cos(angle) * far, y: this.y + 6 + Math.sin(angle) * far }), angle, turn: this.flip ? -1 : 1, colors: this.colors });
      }
    }
    if (touches) fight.hurt(config.damage);
  }
  private change(before: EnemyMode) {
    const { brain: { mode, aim, crashed }, config, facts, fight, fight: { fx, place: { bounds }, hero, feet } } = this, r = config.radius;
    this.inMode = 0;
    if (mode === 'windup') {
      audio.sfx.warn();
      this.from = before === 'dash' ? facts.again : 0;
      if (facts.water) fx.spray(this.x, this.ground - 8, 26, LOOK.water, 0, -90, 70, 260);
    }
    if (mode === 'approach') this.rising = RISE_MS;
    if (mode === 'dash') {
      this.clawed = this.landed = false; this.casting = this.brain.shooting;
      if (this.slam) {
        this.goal = { x: between(hero.x, bounds.left + r, bounds.right - r), y: between(feet.y - facts.before / 2 + 2, bounds.top + r, bounds.bottom - r) };
        if (!this.casting) fx.dust(this.x, this.ground, 16);
        return;
      }
      if (config.enraged) fight.shake(120, 2); // the ground feels a boss coming
      if (this.casting) this.shoot(); else if (!facts.flying) fx.dust(this.x, this.ground, 9, -aim.x * 40);
    }
    if (before === 'dash' && !this.slam && !this.casting && !facts.flying) fx.dust(this.x + aim.x * 8, this.ground, 7, aim.x * 45);
    if (!crashed || !config.enraged) return;
    audio.sfx.crash();
    fight.shake(200, 4);
    fx.dust(this.x + aim.x * r, this.ground, 16);
    if (this.angry) for (let i = 0; i < config.enraged.rocks; i++) { // rocks fall near the hero
      const wide = i ? 80 : 0;
      fx.zone({ x: between(feet.x + random(-wide, wide), bounds.left + 10, bounds.right - 10), y: between(feet.y + random(-wide, wide) * FLAT, bounds.top + 10, bounds.bottom - 6), r: 18, wait: 850, look: 'earth', damage: 1 });
    }
  }
  /** Fire, water or moon stones, in a fan toward the hero. */
  private shoot() {
    const { config: { shots, radius }, brain: { aim }, fight, zoom } = this, x = this.x + aim.x * radius * zoom, y = this.y + aim.y * radius - 4 - (zoom - 1) * 70, look = shots!.image ?? 'ember'; // from the mouth
    if (look === 'drop') audio.sfx.dodge(); else audio.sfx.flame();
    for (const angle of this.shotAngles) fight.shoot(x, y, angle, this);
    fight.fx.spray(x, y, 14, SHOT_COLORS[look], aim.x * 70, aim.y * 70, 50, 0);
  }
  private get shotAngles() {
    const { shots } = this.config, { aim } = this.brain, middle = Math.atan2(aim.y, aim.x);
    return Array.from({ length: shots?.count ?? 0 }, (_, i) => middle + Phaser.Math.DegToRad((i - (shots!.count - 1) / 2) * shots!.spread));
  }
  /** The Kapre's fists hit the ground. The floor breaks, and everything close by is hurt. */
  private smash() {
    const { fight, fight: { fx }, config: { damage }, zoom } = this, side = this.flip ? -1 : 1, y = this.ground - 2;
    audio.sfx.crash();
    fight.shake(this.casting ? 260 : 360, this.casting ? 4 : 6);
    fight.stop(60);
    if (this.casting) {
      const x = this.x + side * 26 * zoom, { dx, dy } = fx.fromFloor(x, y), middle = Math.atan2(dy, dx);
      for (const turn of this.angry ? [-0.45, 0, 0.45] : [0]) fx.run(x, y, middle + turn, damage);
      fx.rubble(x, y, 16, 90, 170); fx.dust(x, y, 12);
      return;
    }
    const x = this.x + side * 10 * zoom, { dx, dy } = fx.fromFloor(x, y);
    fx.crack(x, y, 'round'); fx.ring(x, y);
    fx.rubble(x, y, 34, 130, 230); fx.dust(x - 24, y, 12, -50); fx.dust(x + 24, y, 12, 50);
    if (Math.hypot(dx, dy) < SLAM.radius) fight.hurt(damage);
  }

  // ---- The wide attacks of the bosses ----

  private startWide(spec: NonNullable<EnemyConfig['wide']>) {
    const { hero, fx } = this.fight;
    this.wide = { ...spec, warnMs: spec.warnMs * (this.angry ? 0.8 : 1), t: 0, hit: false, marked: false };
    this.brain.aim = velocityFor({ x: hero.x - this.x, y: hero.y - this.y }, 1);
    if (this.under) fx.spray(this.x, this.ground - 6, 24, LOOK.water, 0, -80, 60, 260);
  }
  private updateWide(ms: number) {
    const wide = this.wide!, { fight, fight: { fx, hero, feet, place: { bounds } }, config: { sprite, damage, radius: r }, facts, zoom, angry } = this, side = this.flip ? -1 : 1, floor = this.ground - 2, dx = hero.x - this.x;
    wide.t += ms;
    if (this.under && wide.t < wide.warnMs - BURST_MS) { // it swims after the hero, then stops: that is the moment to leave
      const dy = feet.y - this.ground, far = Math.hypot(dx, dy) || 1, go = Math.min(far, 0.15 * ms);
      this.x = between(this.x + (dx / far) * go, bounds.left + r, bounds.right - r); this.y = between(this.y + (dy / far) * go, bounds.top + r, bounds.bottom - r);
      if (Math.abs(dx) > 6) this.flip = dx < 0;
    } else if (!wide.hit && !facts.water && wide.t < wide.warnMs - 200) {
      this.brain.aim = velocityFor({ x: dx, y: hero.y - this.y }, 1);
      if (Math.abs(dx) > 6) this.flip = dx < 0;
    }
    if (facts.water && !wide.marked && wide.t >= wide.warnMs - BURST_MS) {
      wide.marked = true;
      fx.zone({ x: this.x, y: floor, r: angry ? 62 : 54, wait: BURST_MS + wide.ms * wide.at, look: 'water', damage });
    }
    if (!wide.hit && wide.t >= wide.warnMs + (facts.water ? 0 : wide.ms * wide.at)) {
      wide.hit = true;
      audio.sfx.crash();
      if (sprite === 'tikbalang') { // his hoof stomps: rings run outward
        const x = this.x + side * 22 * zoom;
        fight.shake(300, 5); fight.stop(50); fx.rubble(x, floor, 26, 110, 200); fx.dust(x, floor, 14); fx.crack(x, floor, 'round', 0.7);
        for (let i = 0; i < (angry ? 3 : 2); i++) fx.shock(x, floor, i * 420, damage);
      }
      if (sprite === 'siyokoy') { // a wall of water
        const x = this.x + side * 18 * zoom, to = fx.fromFloor(x, floor), angle = Math.atan2(to.dy, to.dx);
        fight.shake(220, 3); fx.spray(x, floor - 8, 40, LOOK.water, side * 40, -90, 80, 260);
        for (let i = 0; i < (angry ? 2 : 1); i++) fx.wave(x - Math.cos(angle) * i * 60, floor - Math.sin(angle) * i * 60 * FLAT, angle, damage);
      }
      if (sprite === 'berberoka') { // it spits the pond into the air
        fight.shake(500, 2);
        for (let i = 0; i < (angry ? 11 : 8); i++) { const at = i ? this.somewhere() : feet; fx.zone({ x: at.x, y: at.y, r: 27, wait: 900, age: -i * 110, look: 'water', damage: 1 }); }
      }
    }
    if (sprite === 'berberoka' && wide.hit && wide.t < wide.warnMs + wide.ms * 0.75) fx.spray(this.x + side * 6 * zoom, this.ground - 88 * zoom, 2, LOOK.water, side * 6, -230, 18, 120);
    if (wide.t >= wide.warnMs + wide.ms) this.startle(this.config.tiredMs);
  }
  /** A place near the hero, for something that falls from above. */
  protected somewhere(): Direction {
    const { feet, place: { bounds } } = this.fight;
    return { x: between(feet.x + random(-190, 190), bounds.left + 26, bounds.right - 26), y: between(feet.y + random(-92, 92), bounds.top + 24, bounds.bottom - 6) };
  }

  // ---- Drawing ----

  private frameOf(clip: Clip, k: number, loop = false) {
    let at = 0;
    for (const [name, n] of Object.entries(this.facts.clips)) {
      if (name === clip) return at + (loop ? Math.floor(k * n) % n : Math.max(0, Math.min(n - 1, Math.floor(k * n))));
      at += n;
    }
    return 0;
  }
  private get frame() {
    const { brain: { mode, disguised, shooting }, inMode: t, facts, wide, attack } = this;
    if (wide) return this.under ? this.frameOf('move', this.age / facts.loopMs, true) : wide.t < wide.warnMs ? this.frameOf('warn', wide.t / wide.warnMs) : this.frameOf('area', (wide.t - wide.warnMs) / wide.ms);
    if (this.hurtFor > 0 && mode !== 'dash' && mode !== 'windup' && !disguised) return this.frameOf('hurt', 1 - this.hurtFor / HURT_MS);
    if (mode === 'windup') return this.frameOf(facts.slam && shooting ? 'raise' : 'warn', this.from + (1 - this.from) * (t / attack.windupMs));
    if (mode === 'dash') return this.casting && facts.clips.cast ? this.frameOf('cast', this.dash) : facts.charge ? this.frameOf('attack', t / facts.charge, true) : this.frameOf('attack', this.dash);
    if (mode === 'tired') return t < SETTLE_MS ? this.frameOf('settle', t / SETTLE_MS) : this.frameOf('tired', (t - SETTLE_MS) / TIRED_MS, true);
    if (this.rising > 0) return this.frameOf('rise', 1 - this.rising / RISE_MS);
    return this.frameOf('move', facts.walkPx ? this.walked / facts.walkPx : this.age / facts.loopMs, true);
  }
  /** Shows it at its place, with its shadow and its warnings on the floor. Also runs while a hit stops everybody. */
  draw(ms: number) {
    const { image, config, facts, fight: { fx: { floor }, place } } = this, k = Math.max(0, this.jolt / JOLT_MS) ** 2, size = config.swells && this.angry ? 1.2 : 1, { lift, ground } = this;
    if (!image) return;
    this.flash -= ms;
    image.setFrame(String(this.frame)).setFlipX(this.flip).setScale((1 + 0.14 * k) * size, (1 - 0.12 * k) * size).setDepth(10 + ground * 0.001);
    image.setPosition(Math.round(this.x), Math.round(this.y - lift - ((size - 1) * facts.before) / 2));
    if (this.flash > 0) image.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); else image.setTint(config.tint ?? 0xffffff).setTintMode(Phaser.TintModes.MULTIPLY);
    if (!this.sunk) { floor.fillStyle(0x0a0814, 0.3).fillEllipse(Math.round(this.x), Math.round(ground), config.radius * 2 * (1.25 - Math.abs(lift) * (this.slam ? 0.008 : 0.03)), 8); if (!facts.flying && !facts.water && !this.inAir && Math.abs(lift) < 2 && place.wet(this.x, ground)) floor.lineStyle(1, 0xc8faf0, 0.6).strokeEllipse(Math.round(this.x), Math.round(ground), config.radius * 2.6, 9); }
    this.drawWarning(floor);
  }
  private drawWarning(floor: Phaser.GameObjects.Graphics) {
    const { brain, config, facts, slam } = this, RED = 0xff5a4a;
    if (slam && brain.mode === 'dash' && !this.casting && !this.landed) { // where he will land
      const x = this.goal.x + (this.flip ? -10 : 10) * this.zoom, y = this.goal.y + facts.before / 2 - 4, k = Math.min(1, this.dash / slam.jump), wide = SLAM.radius * 2;
      floor.fillStyle(0x140810, 0.12 + k * 0.22).fillEllipse(x, y, wide * k, wide * k * FLAT).lineStyle(1, RED, 0.75).strokeEllipse(x, y, wide, wide * FLAT);
    }
    if (brain.mode !== 'windup' || slam || this.wide) return;
    floor.lineStyle(config.radius, RED, 0.3);
    if (!brain.shooting) { const long = Math.min(120, (config.dashSpeed * config.dashMs) / 1000); floor.lineBetween(this.x, this.y + 6, this.x + brain.aim.x * long, this.y + 6 + brain.aim.y * long); } else for (const a of this.shotAngles) floor.lineStyle(3, RED, 0.35).lineBetween(this.x + Math.cos(a) * 26, this.y + Math.sin(a) * 26, this.x + Math.cos(a) * 90, this.y + Math.sin(a) * 90);
  }
  private leaveGhost(ms: number) {
    this.ghostAt -= ms;
    if (this.ghostAt > 0 || !this.image) return;
    this.ghostAt = GHOST_MS;
    const { x, y, texture, frame, flipX, depth, scaleX, scaleY } = this.image, { scene } = this.fight;
    const ghost = scene.add.image(x, y, texture.key, frame.name).setFlipX(flipX).setScale(scaleX, scaleY).setDepth(depth - 0.001).setAlpha(0.4).setTint(this.colors[2]).setTintMode(Phaser.TintModes.FILL);
    scene.tweens.add({ targets: ghost, alpha: 0, duration: 230, onComplete: () => ghost.destroy() });
  }

  // ---- The end ----

  /** It falls apart into its own pixels, and the wind takes them. */
  burst() {
    const { image, facts: { size: s }, fight: { fx }, config: { tint = 0xffffff } } = this;
    if (!image) return;
    image.setFrame(String(this.frameOf('hurt', 0)));
    const f = image.frame, sheet = document.createElement('canvas'), step = s > 150 ? 3 : 2;
    sheet.width = sheet.height = s;
    const c = sheet.getContext('2d', { willReadFrequently: true })!;
    if (this.flip) { c.translate(s, 0); c.scale(-1, 1); }
    c.drawImage(f.source.image as HTMLImageElement, f.cutX, f.cutY, f.cutWidth, f.cutHeight, f.x, f.y, f.cutWidth, f.cutHeight);
    const { data } = c.getImageData(0, 0, s, s), mix = (v: number, shift: number) => Math.round((v * ((tint >> shift) & 255)) / 255) << shift;
    for (let y = 0; y < s; y += step) for (let x = 0; x < s; x += step) { const i = (y * s + x) * 4; if (data[i + 3]) fx.ash(this.x - s / 2 + x, this.y - s / 2 + y, mix(data[i], 16) | mix(data[i + 1], 8) | mix(data[i + 2], 0), (y / s) * 260, step); }
    this.destroy();
  }
  /** It stops fighting, bows, and goes home. */
  leave(up: number, duration: number) {
    const { image } = this;
    if (!image) return;
    image.setFrame('0');
    this.fight.scene.tweens.add({ targets: image, alpha: 0, y: image.y - up, duration, onComplete: () => image.destroy() });
  }
  destroy() { this.image?.destroy(); }
}
