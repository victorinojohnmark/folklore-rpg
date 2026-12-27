import * as Phaser from 'phaser';
import type { ShotLook } from '../data/enemies';
import { FLOORS } from '../data/fightPlaces';
import { calm } from './calm';
import type { FightPlace } from './fightPlace';
import type { Direction } from './movement';

/** Floors are drawn flatter than they are wide. */
export const FLAT = 0.62;
/** The slam hurts inside this circle, seen from above. The crack along the floor is `line` long. */
export const SLAM = { radius: 46, height: 60, line: 180, lineMs: 420 };
const CRACK_MS = 5200, HEAL_MS = 1400, ZONE_AFTER = 420, SHOCK_SPEED = 0.15, WAVE_SPEED = 0.135, WAVE_MS = 2100, CLAW_MS = 230, RING_MS = 280;
export const random = (a: number, b: number) => a + Math.random() * (b - a);
export const between = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Light, main and deep color. */
type Look = 'water' | 'moon' | 'earth';
export const LOOK: Record<Look, [number, number, number]> = { water: [0xe6fbff, 0x7cd0f0, 0x2f88c8], moon: [0xffffff, 0xcfe0ff, 0x7088d8], earth: [0xfff2cc, 0xd8c08c, 0x8a6a44] };
export const SHOT_COLORS: Record<ShotLook, number[]> = { ember: [0xfff0a8, 0xff9a3c, 0xc2381c], drop: LOOK.water, 'moon-stone': LOOK.moon };

interface Bit { x: number; y: number; vx: number; vy: number; g: number; size: number; color: number; age: number; life: number; back?: boolean }
interface Crack { texture: Phaser.Textures.CanvasTexture; image: Phaser.GameObjects.Image; age: number; speed: number; opened: number; drawnAt: number; left: number; top: number; dots: { x: number; y: number; far: number; color: string; heal: number }[] }
/** A marked circle on the floor. It hurts once, when `wait` is over. */
export interface Zone { x: number; y: number; r: number; wait: number; look: Look; damage: number; age?: number }
/** A ring that grows from a stomp. Roll through it. */
interface Shock { x: number; y: number; age: number; damage: number }
/** A wall of water that crosses the place. Roll through it, or go around it. */
interface Wave { x: number; y: number; angle: number; age: number; wide: number; damage: number }
interface Claw { at: () => Direction; angle: number; turn: number; age: number; colors: number[] }
const drop = <T>(list: T[], done: (one: T) => boolean, end?: (one: T) => void) => list.filter((one) => { if (!done(one)) return true; end?.(one); return false; });

/** What the effects need from the fight. */
export interface Hurting { feet: Direction; hurt(damage: number): void; shake(ms: number, units: number): void; rumble(): void }

/** Everything that flies, breaks, grows or splashes in a fight. */
export class FightEffects {
  private bits: Bit[] = [];
  private cracks: Crack[] = [];
  private rings: { x: number; y: number; age: number }[] = [];
  private runs: { x: number; y: number; angle: number; age: number; damage: number }[] = [];
  private zones: (Zone & { age: number; done: boolean; top: Phaser.GameObjects.Graphics })[] = [];
  private shocks: Shock[] = [];
  private waves: (Wave & { top: Phaser.GameObjects.Graphics })[] = [];
  private claws: Claw[] = [];
  /** Marks on the floor. The monsters draw their warnings here too. */
  readonly floor: Phaser.GameObjects.Graphics;
  private readonly back: Phaser.GameObjects.Graphics;
  private readonly front: Phaser.GameObjects.Graphics;
  private readonly still = calm();
  private static made = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly place: FightPlace, private readonly fight: Hurting) {
    this.floor = scene.add.graphics().setDepth(2);
    this.back = scene.add.graphics().setDepth(9.2);
    this.front = scene.add.graphics().setDepth(27);
    scene.events.once('shutdown', () => this.cracks.forEach((c) => scene.textures.remove(c.texture)));
  }

  // ---- Small pieces ----

  spray(x: number, y: number, n: number, colors: number[], vx: number, vy: number, wide: number, g: number) {
    for (let i = 0; i < n; i++) this.bits.push({ x: x + random(-3, 3), y: y + random(-3, 3), vx: vx + random(-wide, wide), vy: vy + random(-wide, wide), g, size: Math.random() < 0.35 ? 3 : 2, color: colors[Math.floor(Math.random() * colors.length)], age: 0, life: random(220, 520) });
  }
  dust(x: number, y: number, n: number, push = 0) {
    const wet = this.place.wet(x, y);
    for (let i = 0; i < n; i++) this.bits.push({ x: x + random(-6, 6), y: y + random(-2, 1), vx: random(-28, 28) + push, vy: random(-26, -6), g: 30, size: Math.random() < 0.4 ? 3 : 2, color: wet ? LOOK.water[i % 3] : Math.random() < 0.5 ? 0xe4d8b4 : 0xb8a878, age: 0, life: random(240, 460), back: true });
  }
  /** Pieces of the floor fly up. */
  rubble(x: number, y: number, n: number, wide: number, up: number) {
    const colors = this.place.wet(x, y) ? LOOK.water : FLOORS[this.place.id].rubble;
    for (let i = 0; i < n; i++) this.bits.push({ x: x + random(-10, 10), y: y + random(-5, 5), vx: random(-wide, wide), vy: random(-up, -up * 0.35), g: 420, size: Math.random() < 0.3 ? 4 : Math.random() < 0.6 ? 3 : 2, color: colors[i % colors.length], age: 0, life: random(380, 680) });
  }
  /** What a shot leaves behind. */
  tail(x: number, y: number, look: ShotLook) {
    if (Math.random() < 0.5) this.bits.push({ x: x - 1, y: y - 1, vx: random(-8, 8), vy: random(-14, 4), g: look === 'drop' ? 60 : -20, size: 2, color: SHOT_COLORS[look][Math.floor(Math.random() * 3)], age: 0, life: random(160, 380), back: true });
  }
  glitter(x: number, y: number) { this.bits.push({ x: x + random(-9, 9), y: y + random(-9, 9), vx: random(-6, 6), vy: random(4, 18), g: 10, size: Math.random() < 0.3 ? 2 : 1, color: [0xffffff, 0xcfe0ff, 0x7fd4cc][Math.floor(Math.random() * 3)], age: 0, life: random(400, 900) }); }
  /** A monster falls apart into its own colors, and the wind takes them. `late` is how long this one waits. */
  ash(x: number, y: number, color: number, late: number, size = 2) { this.bits.push({ x, y, vx: random(-14, 32), vy: random(-52, -8), g: -30, size, color, age: -late, life: random(400, 950) }); }

  // ---- The broken floor ----

  /** `kind` is round, or the direction of a crack along the floor. Water does not crack. */
  crack(x: number, y: number, kind: 'round' | number, size = 1) {
    if (this.place.wet(x, y)) return;
    const rnd = Math.random, [deep, dark, soil, edge] = FLOORS[this.place.id].crack, dots = new Map<string, Crack['dots'][number]>();
    const dot = (px: number, py: number, far: number, color: string, over = true) => { const at = [Math.round(px), Math.round(py)], key = at.join(); if (over || !dots.has(key)) dots.set(key, { x: at[0], y: at[1], far, color, heal: rnd() }); };
    const cut = (sx: number, sy: number, angle: number, long: number, wide: number, start: number, split: number) => {
      let px = sx, py = sy, a = angle, bend = 0;
      for (let i = 0; i < long; i++) {
        if (bend-- <= 0) { a = angle + (rnd() - 0.5) * 1.5; bend = 4 + rnd() * 6; } // short straight pieces, like real cracks
        px += Math.cos(a); py += Math.sin(a) * FLAT;
        const w = Math.max(1, Math.round(wide * (1 - i / long) ** 0.8)), far = start + i;
        for (let k = 0; k < w; k++) dot(px, py + k, far, k ? dark : deep);
        dot(px, py + w, far, edge, false); if (w > 1) dot(px, py - 1, far, soil, false);
        if (rnd() < split) cut(px, py, a + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.6), long * (0.2 + rnd() * 0.25), Math.max(1, w - 1), far, 0);
      }
    };
    if (kind === 'round') {
      for (let v = -9; v <= 9; v++) for (let u = -15; u <= 15; u++) { const d = Math.hypot(u / 15, v / 9) / size + (Math.sin(Math.atan2(v, u) * 7) + Math.sin(Math.atan2(v, u) * 4 + 1)) * 0.09; if (d < 1) dot(u, v, d * 5, v < -4 || d < 0.5 ? dark : soil); else if (d < 1.13) dot(u, v, 6, v > 0 ? edge : deep); }
      const turn = rnd() * 6;
      for (let i = 0; i < 9; i++) { const a = turn + (i / 9) * Math.PI * 2 + (rnd() - 0.5) * 0.4; cut(Math.cos(a) * 12 * size, Math.sin(a) * 7 * size, a, (24 + rnd() * 22) * size, 1.8 + 3 * size, 6, 0.06); }
      for (let i = 0; i < (size < 1 ? 0 : 3); i++) { const from = rnd() * 6; for (let k = 0; k < 26; k++) { const a = from + k * 0.035, q = 25 + i * 6 + Math.sin(k * 0.9); dot(Math.cos(a) * q, Math.sin(a) * q * FLAT, q, deep); } } // broken rings between the cracks
    } else cut(0, 0, kind, SLAM.line, 6, 0, 0.07);
    const all = [...dots.values()].sort((a, b) => a.far - b.far), xs = all.map((d) => d.x), ys = all.map((d) => d.y), left = Math.min(...xs), top = Math.min(...ys), key = `crack-${FightEffects.made++}`;
    const texture = this.scene.textures.createCanvas(key, Math.max(...xs) - left + 1, Math.max(...ys) - top + 1)!;
    this.cracks.push({ texture, image: this.scene.add.image(Math.round(x) + left, Math.round(y) + top, key).setOrigin(0).setDepth(1.6), age: 0, speed: kind === 'round' ? 0.45 : SLAM.line / SLAM.lineMs, opened: 0, drawnAt: -99, left, top, dots: all });
    while (this.cracks.length > 12) this.endCrack(this.cracks.shift()!);
  }
  private endCrack({ image, texture }: Crack) { image.destroy(); this.scene.textures.remove(texture); }
  /** Draws only what is new, a few times per second. */
  private drawCrack(k: Crack) {
    const open = 4 + k.age * k.speed, healed = (k.age - (CRACK_MS - HEAL_MS)) / HEAL_MS;
    if ((k.opened >= k.dots.length && healed <= 0) || k.age - k.drawnAt < (healed > 0 ? 90 : 30)) return;
    k.drawnAt = k.age;
    const c = k.texture.getContext();
    for (; k.opened < k.dots.length && k.dots[k.opened].far <= open; k.opened++) { const d = k.dots[k.opened]; c.fillStyle = d.color; c.fillRect(d.x - k.left, d.y - k.top, 1, 1); }
    if (healed > 0) k.dots = drop(k.dots, (d) => d.heal < healed, (d) => c.clearRect(d.x - k.left, d.y - k.top, 1, 1));
    if (healed > 0) k.opened = k.dots.length;
    k.texture.refresh();
  }

  // ---- Attacks that cover a part of the floor ----

  ring(x: number, y: number) { this.rings.push({ x, y, age: 0 }); }
  /** A crack that runs along the floor and hurts where it is. */
  run(x: number, y: number, angle: number, damage: number) { this.runs.push({ x, y, angle, age: 0, damage }); this.crack(x, y, angle); }
  zone(zone: Zone) { this.zones.push({ age: 0, ...zone, done: false, top: this.scene.add.graphics().setDepth(10 + zone.y * 0.001) }); }
  shock(x: number, y: number, late: number, damage: number) { this.shocks.push({ x, y, age: -late, damage }); }
  wave(x: number, y: number, angle: number, damage: number) { this.waves.push({ x, y, angle, age: 0, wide: 78, damage, top: this.scene.add.graphics() }); }
  claw(claw: Omit<Claw, 'age'>) { this.claws.push({ ...claw, age: 0 }); }
  /** All attacks stop, for example when the fight is over. */
  calmDown() {
    for (const { top } of [...this.zones, ...this.waves]) top.destroy();
    this.zones = []; this.waves = []; this.shocks = []; this.runs = [];
  }

  /** Where the hero is, seen from a point on the floor. */
  fromFloor(x: number, y: number) { const { feet } = this.fight; return { dx: feet.x - x, dy: (feet.y - y) / FLAT }; }
  private far(x: number, y: number) { const { dx, dy } = this.fromFloor(x, y); return Math.hypot(dx, dy); }

  /** Moves the attacks. Not called while a hit stops everybody. */
  attack(ms: number) {
    for (const z of this.zones) {
      z.age += ms;
      if (z.done || z.age < z.wait) continue;
      z.done = true;
      const big = z.r > 40, wet = this.place.wet(z.x, z.y);
      this.fight.shake(110, big ? 5 : 2); this.fight.rumble();
      this.spray(z.x, z.y - 6, big ? 60 : 16, wet && z.look === 'earth' ? LOOK.water : LOOK[z.look], 0, big ? -170 : -90, big ? 110 : 60, 380);
      if (z.look !== 'water') this.crack(z.x, z.y, 'round', 0.42);
      if (this.far(z.x, z.y) < z.r) this.fight.hurt(z.damage);
    }
    this.zones = drop(this.zones, (z) => z.age > z.wait + ZONE_AFTER, (z) => z.top.destroy());
    for (const s of this.shocks) { s.age += ms; if (s.age > 0 && Math.abs(this.far(s.x, s.y) - shockAt(s)) < 8) this.fight.hurt(s.damage); }
    this.shocks = drop(this.shocks, (s) => shockAt(s) > 190);
    for (const w of this.waves) {
      w.age += ms;
      const { dx, dy } = this.fromFloor(w.x, w.y), co = Math.cos(w.angle), si = Math.sin(w.angle);
      if (Math.abs(dx * co + dy * si - w.age * WAVE_SPEED) < 11 && Math.abs(-dx * si + dy * co) < w.wide) this.fight.hurt(w.damage);
    }
    this.waves = drop(this.waves, (w) => w.age > WAVE_MS, (w) => w.top.destroy());
    for (const run of this.runs) {
      run.age += ms;
      const far = (run.age / SLAM.lineMs) * SLAM.line, x = run.x + Math.cos(run.angle) * far, y = run.y + Math.sin(run.angle) * far * FLAT;
      this.rubble(x, y, 2, 40, 130); if (Math.random() < 0.5) this.dust(x, y, 1);
      if (this.far(x, y) < 15) this.fight.hurt(run.damage);
    }
    this.runs = drop(this.runs, (run) => run.age > SLAM.lineMs);
  }

  /** Draws everything. Pieces also move while a hit stops everybody. */
  draw(ms: number) {
    this.floor.clear();
    for (const k of [...this.cracks]) { k.age += ms; if (k.age < CRACK_MS) this.drawCrack(k); else { this.endCrack(k); Phaser.Utils.Array.Remove(this.cracks, k); } }
    for (const q of this.rings) { q.age += ms; this.drawRing(q); }
    this.rings = this.rings.filter((q) => q.age < RING_MS);
    for (const z of this.zones) { this.drawZone(z); this.drawZoneTop(z); }
    this.back.clear(); this.front.clear();
    for (const s of this.shocks) this.drawShock(s);
    for (const w of this.waves) this.drawWave(w);
    for (const b of this.bits) {
      b.age += ms;
      if (b.age > 0) { b.x += (b.vx * ms) / 1000; b.y += (b.vy * ms) / 1000; b.vy += (b.g * ms) / 1000; }
      if (b.age < b.life) (b.back ? this.back : this.front).fillStyle(b.color, b.age < 0 ? 1 : 1 - (b.age / b.life) ** 2).fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
    for (const claw of this.claws) { claw.age += ms; this.drawClaw(claw); }
    this.claws = this.claws.filter((k) => k.age < CLAW_MS);
  }

  private drawRing({ x, y, age }: { x: number; y: number; age: number }) {
    const k = Math.min(1, age / RING_MS), r = 14 + (SLAM.radius - 10) * (1 - (1 - k) ** 2);
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, s = Math.max(1, Math.round((1 - k) * 4 - (i % 3))); this.floor.fillStyle(i % 2 ? 0xfff2cc : 0xd8c08c, 1).fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * FLAT) - Math.round((1 - k) * 3), s, s); }
  }
  private drawZone({ x, y, r, wait, age, look, done }: FightEffects['zones'][number]) {
    if (done || age < 0) return;
    const [light, main, deep] = LOOK[look], k = Math.min(1, age / wait);
    this.floor.fillStyle(deep, 0.2 + k * 0.3).fillEllipse(x, y, r * k * 2, r * k * 2 * FLAT);
    this.floor.fillStyle(k > 0.75 ? light : main, 1);
    for (let i = 0; i < 40; i++) if ((i + Math.floor(age / 60)) % 5 < 3) { const a = (i / 40) * Math.PI * 2; this.floor.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * FLAT), 2, 1); }
  }
  /** The part above the floor: a column of water, a beam of moonlight, or a falling rock. */
  private drawZoneTop({ x, y, r, wait, age, look, done, top }: FightEffects['zones'][number]) {
    const [light, main, deep] = LOOK[look], after = Math.min(1, (age - wait) / ZONE_AFTER), soon = (wait - age) / 160, rect = (color: number, a: number, b: number, w: number, h: number, alpha = 1) => top.fillStyle(color, alpha).fillRect(a, b, w, h);
    top.clear();
    if (age < 0) return;
    const [u, v] = [Math.round(x), Math.round(y)];
    if (look === 'moon') {
      if (!done) return void rect(main, u - 1, 0, 3, v, 0.12);
      const w = r * (1 - after);
      for (const [q, color, alpha] of [[1, deep, 0.35], [0.7, main, 0.5], [0.35, light, 0.9]]) { rect(color, Math.round(x - w * q), 0, Math.round(w * q * 2), v, alpha * (1 - after)); top.fillEllipse(x, y, w * q * 2, w * q * 2 * FLAT); }
      return;
    }
    if (!done) {
      if (soon >= 1 || r > 40) return;
      const h = Math.round(y - 150 * soon);
      if (look === 'water') { rect(main, u - 6, h - 20, 12, 20); rect(light, u - 4, h - 26, 5, 24); rect(deep, u + 3, h - 16, 3, 16); }
      else { const [stone, dark, pale] = FLOORS[this.place.id].rubble; rect(dark, u - 8, h - 14, 16, 12); rect(dark, u - 6, h - 16, 12, 16); rect(stone, u - 6, h - 14, 11, 10); rect(pale, u - 5, h - 14, 6, 3); }
      return;
    }
    if (look === 'earth') return;
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, q = r * (0.45 + after * 0.6), h = Math.round(Math.sin(Math.min(1, after * 1.1) * Math.PI) * (r * 0.75) * (0.6 + (i % 4) * 0.16)), px = Math.round(x + Math.cos(a) * q), py = Math.round(y + Math.sin(a) * q * FLAT); if (h > 0) { rect([main, deep, main][i % 3], px - 2, py - h, 4, h); rect(light, px - 2, py - h - 2, 4, 3); } }
  }
  private drawShock(s: Shock) {
    if (s.age < 0) return;
    const r = shockAt(s), many = Math.round(r * 2), [light, main, deep] = LOOK.earth, g = this.back;
    for (let i = 0; i < many; i++) { const a = (i / many) * Math.PI * 2, h = 3 + ((i * 7 + Math.floor(s.age / 50) * 3) % 5), x = Math.round(s.x + Math.cos(a) * r), y = Math.round(s.y + Math.sin(a) * r * FLAT); g.fillStyle(deep, 1).fillRect(x, y - 1, 3, 3).fillStyle(main, 1).fillRect(x, y - h, 2, h).fillStyle(light, 1).fillRect(x, y - h, 2, 1); }
  }
  private drawWave(w: FightEffects['waves'][number]) {
    const co = Math.cos(w.angle), si = Math.sin(w.angle), far = w.age * WAVE_SPEED, [light, main, deep] = LOOK.water, tall = 24 * Math.min(1, w.age / 220) * Math.min(1, (WAVE_MS - w.age) / 300), columns: [number, number, number, number][] = [], g = w.top.clear().setDepth(10 + (w.y + si * far * FLAT) * 0.001);
    for (let s = -w.wide; s <= w.wide; s += 3) { const q = s / w.wide, a = far - q * q * 12; columns.push([w.x + co * a - si * s, w.y + (si * a + co * s) * FLAT, Math.max(2, tall * (1 - q * q * 0.75) + Math.sin(s * 0.22 + w.age * 0.012) * 2.5), s]); }
    for (const [x0, y0, h, s] of columns.sort((m, n) => m[1] - n[1])) {
      const x = Math.round(x0), y = Math.round(y0), t = Math.round(h);
      g.fillStyle(0x0a1e3c, 0.25).fillRect(x, y, 5, 3).fillStyle(deep, 1).fillRect(x, y - t, 5, t).fillStyle(main, 1).fillRect(x, y - t, 5, Math.round(t * 0.55)).fillStyle(light, 1).fillRect(x, y - t - 2, 5, 3);
      if ((s + Math.floor(w.age / 40)) % 7 === 0) g.fillRect(x + 1, y - Math.round(t * 0.5), 2, 4);
    }
  }
  /** Three claw marks that open and fade. They move with the monster and stay in front of it, so they never cover its face. */
  private drawClaw({ at, angle, turn, age, colors }: Claw) {
    const { x, y } = at(), k = age / CLAW_MS, head = Math.min(1, k * 2.2), tail = Math.max(0, k * 1.7 - 0.7);
    colors.forEach((color, n) => {
      const r = 25 - n * 6;
      this.front.fillStyle(color, this.still ? 0.6 : 1);
      for (let i = 0; i <= 44; i++) { const s = i / 44; if (s > head || s < tail) continue; const a = angle + turn * (-1.15 + s * 2.3), w = Math.max(1, Math.round(Math.sin(s * Math.PI) * 3.4)); this.front.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), w, w); }
    });
  }
}
const shockAt = (s: Shock) => 12 + s.age * SHOCK_SPEED;
