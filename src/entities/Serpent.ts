import type * as Phaser from 'phaser';
import { audio } from '../systems/audio';
import { between, FLAT, LOOK, random } from '../systems/fightEffects';
import { VIEW } from '../systems/screen';
import type { Direction } from '../systems/movement';
import { Foe, type Fight } from './Foe';
import { drawGlow, drawPools, drawShadow, Painter, Snake } from './serpentBody';

type Act = 'soar' | 'dive' | 'moonfall' | 'ring' | 'breath' | 'tired';
const ACTS: Act[] = ['dive', 'moonfall', 'ring', 'breath'], FEET = 19, { w: W, h: H } = VIEW;
/** Painting him takes time. On a slow device he is painted in every second frame. */
const SLOW_MS = 9;

/** Bakunawa. He flies around the place and attacks in four ways. A gong brings him down. */
export class Serpent extends Foe {
  private readonly snake: Snake;
  private readonly painter = new Painter(W, H);
  private readonly layers: { texture: Phaser.Textures.CanvasTexture; image: Phaser.GameObjects.Image }[];
  private act: Act = 'soar';
  private t = 0;
  private clock = 0;
  private turn = 0;
  private round = 0;
  /** Counts the parts of an attack. When he is tired, 0 means that he still flies to the middle. */
  private step = 0;
  private left = 0;
  private restMs = 0;
  private low = { x: 0, d: 0 };
  private lane: { x: number; d: number; a: number; on: boolean } | null = null;
  private ring: { x: number; d: number; r: number };
  private spot: { x: number; d: number };
  private rise = -1;
  private cost = 0;
  private skipped = false;

  constructor(fight: Fight, id: string) {
    const { corner: cam, scene } = fight;
    super(fight, cam.x + 240, cam.y + 100, id);
    this.snake = new Snake(cam.x - 60, cam.y + 120, 60);
    this.ring = { x: cam.x + 240, d: cam.y + 150, r: 84 };
    this.spot = { x: cam.x + 240, d: cam.y + 100 };
    this.layers = [[2.5, 'floor'], [9.9, 'back'], [20, 'front']].map(([depth, name]) => {
      const key = `serpent-${name}`;
      if (scene.textures.exists(key)) scene.textures.remove(key);
      return { texture: scene.textures.createCanvas(key, W, H)!, image: scene.add.image(0, 0, key).setOrigin(0).setDepth(depth as number) };
    });
    for (let i = 0; i < 160; i++) this.soar(16);
    this.snake.shape();
  }

  override get hidden() { return false; }
  override get fast() { return this.danger; }
  override get heart() { return { x: this.low.x, y: this.low.d - 12 }; }
  override get ground() { return this.y + FEET; }
  /** Any part of him that is close to the floor. */
  override reached(x: number, y: number, r: number) {
    const part = this.snake.nodes.find((p) => p.s % 6 === 0 && p.z < 24 && p.z > -4 && Math.hypot(p.x - x, p.d - y - 12) < r + p.r);
    if (part) this.low = part;
    return !!part;
  }
  /** His body hurts only in these moments. */
  private get danger() { return (this.act === 'dive' && !!this.lane?.on) || (this.act === 'ring' && this.t > 1500); }

  override startle(ms: number) { this.begin('tired'); this.restMs = ms; }
  private begin(act: Act) {
    this.act = act; this.t = 0; this.step = 0; this.rise = -1; this.lane = null;
    this.left = this.angry ? 3 : 2;
    this.restMs = this.config.tiredMs * (this.angry ? 0.85 : 1);
    if (act !== 'soar' && act !== 'tired') audio.sfx.warn();
  }
  private soar(ms: number) {
    const { corner: cam } = this.fight;
    this.turn += ms * (this.angry ? 0.0017 : 0.00135);
    this.snake.fly(ms, cam.x + 240 + Math.sin(this.turn) * 235, cam.y + 140 + Math.sin(this.turn * 2 + 0.6) * 84, 46 + Math.sin(this.turn * 1.7) * 26, this.angry ? 225 : 180, 3.2);
  }

  override update(ms: number) {
    const { snake, fight, fight: { fx, feet }, t: was } = this;
    this.clock += ms; this.t = was + ms; snake.angry = this.angry;
    const [jaw, glow] = { soar: () => this.flyAround(ms), dive: () => this.dive(ms), moonfall: () => this.moonfall(ms), ring: () => this.circle(ms), breath: () => this.breathe(ms), tired: () => this.rest(ms) }[this.act]();
    if (snake.pools.length && Math.random() < 0.5) { const p = snake.pools[Math.floor(Math.random() * snake.pools.length)]; fx.spray(p.x, p.d, 2, LOOK.moon, 0, -70, 45, 260); }
    snake.sag(ms, this.act === 'tired');
    snake.jaw += (jaw - snake.jaw) * Math.min(1, ms * 0.008);
    snake.glow += (glow - snake.glow) * Math.min(1, ms * 0.005);
    snake.shape();
    this.x = snake.x; this.y = snake.d - FEET;
    if (this.act !== 'tired' && Math.random() < 0.6) { const p = snake.nodes[Math.floor(Math.random() * snake.nodes.length)]; if (p) fx.glitter(p.x, p.d - p.z); }
    if (this.danger && snake.nodes.some((p) => p.s % 6 === 0 && p.z < 24 && Math.hypot(p.x - feet.x, (p.d - feet.y) / FLAT) < p.r + 3)) fight.hurt(this.config.damage);
  }

  private flyAround(ms: number): [number, number] {
    this.soar(ms);
    if (this.t > (this.angry ? 1500 : 2300)) this.begin(ACTS[this.round++ % ACTS.length]);
    return [0.25, 0.15];
  }
  /** He leaves the screen, a lane is marked, and he shoots through it. */
  private dive(ms: number): [number, number] {
    const { snake, angry, t, fight, fight: { corner: cam, feet, fx, place: { bounds } } } = this;
    if (!this.lane) {
      snake.fly(ms, snake.x < cam.x + 240 ? cam.x - 80 : cam.x + W + 80, cam.y + 110, 70, 340, 4.5);
      if (snake.x < cam.x - 45 || snake.x > cam.x + W + 45) {
        const x = snake.x < cam.x ? cam.x - 50 : cam.x + W + 50, d = between(feet.y + random(-46, 46), bounds.top + 32, bounds.bottom - 12);
        this.lane = { x, d, a: Math.atan2((feet.y - d) / FLAT, feet.x - x), on: false }; this.t = 0;
      }
    } else if (!this.lane.on) {
      snake.time += ms / 1000;
      if (t > (angry ? 560 : 780)) {
        const { x, d, a } = this.lane;
        this.lane.on = true; this.t = 0;
        Object.assign(snake, { x, d, z: 10, heading: a, trail: Array.from({ length: 160 }, (_, i) => ({ x: x - Math.cos(a) * i * 3, d: d - Math.sin(a) * i * 3 * FLAT, z: 10 })) });
        audio.sfx.crash();
        fight.shake(500, 3);
      }
    } else {
      const { a } = this.lane;
      snake.fly(ms, snake.x + Math.cos(a) * 100, snake.d + Math.sin(a) * 100 * FLAT, 10, angry ? 520 : 450, 9);
      if (Math.random() < 0.7) { fx.dust(snake.x, snake.d + 8, 2, -Math.cos(a) * 60); fx.rubble(snake.x, snake.d + 6, 1, 60, 120); }
      if ((snake.x < cam.x - 30 || snake.x > cam.x + W + 30) && t > 1700) { this.step++; if (--this.left > 0) this.lane = null; else this.begin('tired'); }
    }
    return [1, 0.5];
  }
  /** He circles above, and moonlight falls where the hero stands. */
  private moonfall(ms: number): [number, number] {
    const { snake, angry, t, fight: { corner: cam, feet, fx } } = this, a = this.clock * 0.0026, long = angry ? 4200 : 3400;
    snake.fly(ms, cam.x + 240 + Math.cos(a) * 84, cam.y + 138 + Math.sin(a) * 50, 60, 185, 4.4);
    if (t > 900 && t < long - 500 && t > 900 + this.step * (angry ? 210 : 290)) {
      this.step++;
      const fall = ({ x, y }: Direction) => fx.zone({ x, y, r: 25, wait: 700, look: 'moon', damage: 1 });
      fall({ x: feet.x + random(-7, 7), y: feet.y + random(-4, 4) });
      if (angry || this.step % 3 === 0) fall(this.somewhere());
    }
    if (t > long) this.begin('tired');
    return [1, 1.3];
  }
  /** He flies around the hero, then the circle closes. Roll through him. */
  private circle(ms: number): [number, number] {
    const { snake, angry, t, ring, fight: { feet, fx, place: { bounds } } } = this;
    if (t < 900) { const k = Math.min(1, ms * 0.006); ring.x += (between(feet.x, bounds.left + 93, bounds.right - 93) - ring.x) * k; ring.d += (between(feet.y, bounds.top + 64, bounds.bottom - 52) - ring.d) * k; }
    const r = ring.r = t < 1500 ? 88 : Math.max(24, 88 - (t - 1500) * (angry ? 0.036 : 0.028)), a = Math.atan2((snake.d - ring.d) / FLAT, snake.x - ring.x) + 46 / r;
    snake.fly(ms, ring.x + Math.cos(a) * r, ring.d + Math.sin(a) * r * FLAT, 11, angry ? 430 : 370, 16);
    if (t > 1500 && Math.random() < 0.4) fx.dust(snake.x, snake.d + 8, 1);
    if (t > 3700) this.begin('tired');
    return [0.8, 0.6];
  }
  /** He swims through the floor in big arches, rears up over the hero, and roars moon stones. */
  private breathe(ms: number): [number, number] {
    const { snake, angry, t, spot, fight, fight: { hero, feet, fx, place: { bounds } } } = this;
    if (this.rise < 0) {
      if (t < 60) Object.assign(spot, { x: between(feet.x + (feet.y < bounds.bottom - 33 ? (feet.x < (bounds.left + bounds.right) / 2 ? 105 : -105) : 0), bounds.left + 58, bounds.right - 58), d: Math.max(bounds.top + 70, feet.y - 88) });
      const near = Math.hypot(spot.x - snake.x, (spot.d - snake.d) / FLAT) < 45;
      snake.fly(ms, spot.x, spot.d, t < 500 ? -30 : -10 + 44 * Math.sin((t - 500) * 0.0055), 250, near ? 2 : 4.2);
      if (t > (angry ? 1900 : 2500) && (near || t > 4200) && snake.z < 4) { this.rise = 0; audio.sfx.crash(); fight.shake(420, 4); fx.spray(snake.x, snake.d, 60, LOOK.moon, 0, -170, 100, 380); }
      return [0.5, 0.15];
    }
    this.rise += ms;
    snake.fly(ms, feet.x, feet.y, 76, 13, 7);
    const jaw = this.rise < 650 ? 0.3 : 1;
    if (this.rise > 950 + this.step * 640) {
      if (this.left <= 0) { this.begin('tired'); snake.jaw = 0.6; } else {
        this.step++; this.left--;
        const { count, spread } = this.config.shots!, x = snake.x + Math.cos(snake.heading) * 34, y = snake.d - snake.z + Math.sin(snake.heading) * 22, middle = Math.atan2(hero.y - y, hero.x - x), gap = (spread * Math.PI) / 180;
        for (let i = 0; i < count; i++) fight.shoot(x, y, middle + (i - (count - 1) / 2 + (this.step % 2 ? 0 : 0.5)) * gap, this);
        fx.spray(x, y, 18, LOOK.moon, Math.cos(middle) * 80, Math.sin(middle) * 80, 60, 0);
        audio.sfx.flame();
        fight.shake(200, 3);
      }
    }
    return [jaw, 1.3];
  }
  /** He falls near the middle of the screen, and lies there. */
  private rest(ms: number): [number, number] {
    const { snake, t, fight, fight: { corner: cam, fx, place: { bounds } } } = this;
    const out = this.step === 0 && (Math.abs(snake.x - cam.x - 240) > 45 || snake.d < Math.max(cam.y + 90, bounds.top + 30) || snake.d > Math.min(cam.y + 215, bounds.bottom - 14));
    if (out) snake.fly(ms, cam.x + 240, between(cam.y + 160, bounds.top + 60, bounds.bottom - 40), 10, 300, 5); else snake.fly(ms, snake.x + Math.cos(snake.heading) * 50, snake.d + Math.sin(snake.heading) * 10, 10, 5, 5);
    if (out) this.t = Math.min(t, 200);
    else if (this.step === 0) { this.step = 1; audio.sfx.crash(); fight.shake(200, 4); fx.dust(snake.x, snake.d + 8, 16); }
    if (this.t > this.restMs) this.begin('soar');
    return [0.35 + Math.sin(t * 0.006) * 0.12, 0];
  }

  override draw(ms: number) {
    this.flash -= ms;
    this.drawLane();
    this.skipped = this.cost > SLOW_MS && !this.skipped;
    if (this.skipped) return;
    const start = performance.now(), { painter, snake, fight: { hero, feet, corner }, layers: [floor, back, front] } = this, ox = Math.round(corner.x), oy = Math.round(corner.y);
    painter.ox = ox; painter.oy = oy;
    painter.paint(snake, this.act === 'tired' ? 'shut' : this.act === 'soar' && !this.angry ? 'calm' : 'hot', this.flash > 0);
    painter.split(feet.y, hero.x, hero.y + 4);
    const f = floor.texture.getContext();
    f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, W, H); f.translate(-ox, -oy);
    drawPools(f, snake); drawShadow(f, snake, W, H, ox, oy);
    const b = back.texture.getContext();
    b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); b.translate(-ox, -oy);
    drawGlow(b, painter, snake.glow);
    b.drawImage(painter.back, ox, oy);
    const c = front.texture.getContext(); c.clearRect(0, 0, W, H); c.drawImage(painter.front, 0, 0);
    for (const { texture, image } of this.layers) { texture.refresh(); image.setPosition(ox, oy); }
    this.cost += (performance.now() - start - this.cost) * 0.05;
  }
  private drawLane() {
    const { lane, act, t, ring, fight: { fx: { floor } } } = this;
    if (lane && !lane.on) {
      const { x, d, a } = lane, far = 620 * Math.min(1, t / 600);
      floor.lineStyle(28, 0x140828, 0.35).lineBetween(x, d, x + Math.cos(a) * far, d + Math.sin(a) * far * FLAT).fillStyle(0xcfe0ff, 1);
      for (let i = 0; i < far; i += 12) for (const s of [-14, 14]) floor.fillRect(Math.round(x + Math.cos(a) * (i + ((t * 0.12) % 12))), Math.round(d + Math.sin(a) * i * FLAT + s), 6, 1);
    }
    if (act === 'ring' && t < 1500) floor.lineStyle(1, 0xcfe0ff, 0.5).strokeEllipse(ring.x, ring.d, ring.r * 2, ring.r * 2 * FLAT);
  }

  override burst() {
    this.painter.pixels((x, y, color) => { if (Math.random() < 0.5) { const [r, g, b] = color.match(/\d+/g)!.map(Number); this.fight.fx.ash(x, y, (r << 16) | (g << 8) | b, random(0, 700)); } });
    this.destroy();
  }
  override leave() { this.destroy(); }
  override destroy() { for (const { image } of this.layers) image.destroy(); }
}
