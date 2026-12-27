import * as Phaser from 'phaser';
import type { Direction, Facing } from '../systems/movement';
import { mapKey, middleOf, nightTint, type PaintedPlace } from '../systems/painted';

const TAU = Math.PI * 2, STEP = TAU / 16, TOP_SPEED = 125;
const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Where the sailor looks, and the direction in the middle of it. */
const LOOKS: [Facing, number][] = [['down', Math.PI / 2], ['left', Math.PI], ['right', 0], ['up', -Math.PI / 2]];
/** The boat was painted at twice its size. */
const SCALE = 0.5, READY = 12;

/**
 * The bangka of the open sea, seen from 16 sides. It turns little by little, slows down in a sharp turn,
 * and glides to a stop. The white water behind it, the waves and the dolphins are drawn here too.
 */
export class Sailboat {
  private face = 0; private turn = 0; private speed = 0; private side = 0; private time = 0;
  looks: Facing = 'right';
  private readonly wake: { x: number; y: number; age: number; face: number; power: number }[] = [];
  private readonly under: Phaser.GameObjects.Graphics;
  private readonly spray: Phaser.GameObjects.Graphics;
  /** Back and front half of the boat, by day and by night, with the sailor between them. */
  private readonly hull: Phaser.GameObjects.Image[];
  private readonly sailor: Phaser.GameObjects.Image;
  private readonly dolphins: { image: Phaser.GameObjects.Image; dark: Phaser.GameObjects.Image }[];
  private jump = { at: -1, x: 0, y: 0 };

  constructor(private readonly scene: Phaser.Scene, private readonly sea: PaintedPlace) {
    const origin = middleOf({ box: [62, 86, 40] }), swims = middleOf({ box: [26, 32, 10] }), picture = (when: string, name: string) => scene.add.image(0, 0, mapKey('sea', when), name);
    this.under = scene.add.graphics().setDepth(1.6);
    this.spray = scene.add.graphics();
    this.hull = [0, 16].flatMap((n) => ['day', 'night'].map((when) => picture(when, `sailboat${n}`).setOrigin(...origin).setScale(SCALE)));
    this.sailor = picture('day', 'sailor-right-0').setOrigin(50 / 99, 68 / 99).setScale(SCALE);
    this.dolphins = [0, 1].map(() => ({ image: picture('day', 'dolphin0').setOrigin(...swims).setVisible(false), dark: picture('night', 'dolphin0').setOrigin(...swims).setVisible(false) }));
  }

  /** The way to go for the next moment. `blocked` is true when it touches something. */
  steer(ms: number, dir: Direction, blocked: boolean): Direction {
    const s = Math.min(ms, 50) / 1000, to = dir.x || dir.y ? Math.atan2(dir.y, dir.x) : null, off = to === null ? 0 : wrap(to - this.face), ease = (k: number) => 1 - Math.exp(-s * k);
    this.turn += (Math.max(-4.6, Math.min(4.6, off * 7)) - this.turn) * ease(12);
    this.face = wrap(this.face + this.turn * s);
    const want = to === null ? 0 : TOP_SPEED * Math.max(0.3, Math.cos(off));
    this.speed += (want - this.speed) * ease(want > this.speed ? 3.6 : 3);
    if (blocked) this.speed *= 0.94;
    if (to === null && this.speed < 3) this.speed = 0;
    if (Math.abs(wrap(this.face - this.side * STEP)) > STEP * 0.56) this.side = (Math.round(this.face / STEP) + 16) % 16;
    const now = LOOKS.find(([look]) => look === this.looks)!;
    if (Math.abs(wrap(this.face - now[1])) > 0.96) [this.looks] = LOOKS.reduce((best, one) => (Math.abs(wrap(this.face - one[1])) < Math.abs(wrap(this.face - best[1])) ? one : best));
    return { x: Math.cos(this.face) * this.speed, y: Math.sin(this.face) * this.speed };
  }

  /** Runs after movement. `at` is the middle of the boat on the water. */
  draw(ms: number, at: Direction, depth: number) {
    const s = Math.min(ms, 100) / 1000, night = this.sea.dark, go = this.speed / TOP_SPEED;
    this.time += s;
    const { time, face, side, wake } = this, x = Math.round(at.x * 2) / 2, y = Math.round(at.y * 2) / 2, a = side * STEP, ca = Math.cos(a), sa = Math.sin(a);
    const back = { x: at.x - Math.cos(face) * 21, y: at.y - Math.sin(face) * 12.6 }, last = wake[wake.length - 1];
    if (this.speed > 14 && (!last || Math.hypot(last.x - back.x, last.y - back.y) > 4)) wake.push({ ...back, age: 0, face, power: Math.min(1, this.speed / 110) });
    for (const w of wake) w.age += s;
    while (wake.length && wake[0].age > 1.8) wake.shift();

    const bob = Math.round((Math.sin(time * 1.9) * 0.8 + Math.sin(time * 6) * 0.5 * go) * 2) / 2;
    this.hull.forEach((image, i) => image.setFrame(`sailboat${side + (i > 1 ? 16 : 0)}`).setPosition(x, y + bob).setDepth(depth + (i > 1 ? 3e-7 : 0) + (i % 2) * 5e-8).setAlpha(i % 2 ? night : 1).setVisible(i % 2 ? night > 0 : night < 1));
    this.sailor.setFrame(`sailor-${this.looks}-${Math.floor(time * 0.8 * READY) % READY}`).setPosition(x + ca * 2, y + sa * 1.2 + bob).setDepth(depth + 2e-7).setTint(nightTint(night));
    this.water(x, y, ca, sa);
    const g = this.spray.clear().setDepth(depth + 4e-7);
    if (go > 0.3) for (let i = 0; i < 8; i++) {
      const k = (time * 2.4 + hash(i + 5)) % 1, out = (i % 2 ? 1 : -1) * (1 + k * 8), behind = 23 - k * 13;
      g.fillStyle(night > 0.5 ? 0x8cb4dc : 0xf0fffc, (1 - k) * go).fillRect(Math.round(x + ca * behind - sa * out), Math.round(y + (sa * behind + ca * out) * 0.6 - Math.sin(k * Math.PI) * 2), 2, 1);
    }
    this.play(at);
  }

  /** Waves, a very big thing that swims far below, the shadow of the boat, and the white water behind it. */
  private water(x: number, y: number, ca: number, sa: number) {
    const { time, sea, wake } = this, night = sea.dark, { width: w, height: h } = this.scene.physics.world.bounds, g = this.under.clear(), wet = (u: number, v: number) => sea.onWater(u, v), seen = (u: number, v: number, r: number) => Math.abs(u - x) < 490 + r && Math.abs(v - y) < 280 + r;
    const t = (time % 46) / 46;
    g.fillStyle(night > 0.5 ? 0x02060f : 0x082038, 0.34);
    for (let i = 46; i >= 0; i--) {
      const u = -220 + t * (w + 700) - i * 8, v = h * 0.5 + Math.sin(u * 0.008 + 1) * 190 + Math.sin(u * 0.03 - time * 0.8) * 16, r = i === 0 ? 15 : i < 4 ? 18 : i < 8 ? 12 : Math.max(2, 17 - i * 0.32);
      if (!seen(u, v, 40)) continue;
      for (let j = -Math.round(r * 0.8); j <= r * 0.8; j++) { const l = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / (r * 0.85)) ** 2))), b = Math.round(v + j), m = Math.round(u); for (let e = -l; e <= Math.min(l, 8); e += 4) if (wet(m + e, b)) g.fillRect(m + e, b, 4, 1); }
    }
    const white = night > 0.5 ? 0x7ca4d0 : 0xe8fffa;
    for (let i = 0; i < 190; i++) {
      const at = time * 0.16 + hash(i + 400), life = at % 1, turn = Math.floor(at), u = Math.round(hash(i + turn * 13) * w - life * 26), v = Math.round(hash(i * 3 + turn * 7 + 1) * h + life * 5), wide = Math.round((9 + hash(i + 60) * 13) * Math.sin(life * Math.PI));
      if (wide < 3 || !seen(u, v, 30) || !wet(u - wide, v) || !wet(u + wide, v)) continue;
      g.fillStyle(white, Math.sin(life * Math.PI) * 0.55);
      for (let e = -wide; e <= wide; e += 2) { const up = Math.round((1 - (e / wide) ** 2) * 3); g.fillRect(u + e, v - up, 2, 1); if (up > 2) g.fillRect(u + e, v - up + 2, 2, 1); }
    }
    wake.forEach((one, i) => {
      const k = one.age / 1.8, next = wake[i + 1];
      for (const q of [-1, 1]) {
        const side = (o: typeof one) => { const d = q * (2.5 + (o.age / 1.8) * 13); return [o.x - Math.sin(o.face) * d, o.y + Math.cos(o.face) * d * 0.6]; };
        const [a, b] = side(one), [c, d] = next && Math.hypot(next.x - one.x, next.y - one.y) < 14 ? side(next) : [a, b], n = Math.max(1, Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b))));
        g.fillStyle(white, (1 - k) * 0.7 * one.power);
        for (let e = 0; e < n; e++) { const u = Math.round(a + ((c - a) * e) / n), v = Math.round(b + ((d - b) * e) / n); if (hash(Math.floor(u / 3) + Math.floor(v / 2) * 9) > k * 0.8 && wet(u, v)) g.fillRect(u, v, k < 0.3 ? 2 : 1, 1); }
      }
      const u = Math.round(one.x + (hash(one.x) - 0.5) * (5 + k * 12)), v = Math.round(one.y + (hash(one.y) - 0.5) * (3 + k * 7));
      if (k < 0.7 && wet(u, v)) g.fillStyle(white, (1 - k) * 0.55 * one.power).fillRect(u, v, 2, 1);
    });
    g.fillStyle(0x061428, 0.3);
    for (let j = -19; j <= 19; j++) { let l = 99, r = -99; for (let i = -28; i <= 28; i++) { const v = j / 0.6; if (((i * ca + v * sa) / 26) ** 2 + ((v * ca - i * sa) / 8) ** 2 < 1) { l = Math.min(l, i); r = Math.max(r, i); } } if (r >= l) g.fillRect(x + l + 2, y + j + 3, r - l + 1, 1); }
  }

  /** Two dolphins jump now and then, never close to the boat. */
  private play(at: Direction) {
    const { time, sea } = this, turn = Math.floor(time / 5.5), k = ((time / 5.5) % 1) * 3.4, s = hash(turn + 3), way = s > 0.5 ? 1 : -1;
    if (this.jump.at !== turn) this.jump = { at: turn, x: at.x - 240 + 40 + s * 400, y: at.y - 135 + 50 + hash(turn + 8) * 180 };
    const wide = (u: number, v: number) => [-14, 0, 14].every((e) => sea.onWater(Math.round(u + e), Math.round(v)) && sea.onWater(Math.round(u), Math.round(v + e)));
    this.dolphins.forEach(({ image, dark }, i) => {
      const q = k - i * 0.35, mid = this.jump.x + i * 26, y = Math.round(this.jump.y + i * 9), ok = q > -0.1 && q < 1.2 && [0, 40, -40].every((e) => wide(mid + e, y)) && Math.hypot(mid - at.x, (y - at.y) * 1.5) > 84 && !sea.covered(mid, y);
      const up = ok && q > 0 && q < 1;
      for (const [n, one] of [image, dark].entries()) one.setVisible(up && (n ? sea.dark > 0 : sea.dark < 1)).setAlpha(n ? sea.dark : 1).setFlipX(way < 0).setFrame(`dolphin${q < 0.33 ? 0 : q < 0.66 ? 1 : 2}`).setPosition(Math.round(mid + way * (q - 0.5) * 62), y - Math.round(Math.sin(Math.max(0, Math.min(1, q)) * Math.PI) * 26)).setDepth(10 + y * 0.001 + n * 1e-7);
      if (!ok) return;
      for (const [e, side] of [[q, -way], [q - 0.92, way]]) if (e > -0.1 && e < 0.3) { const f = (e + 0.1) / 0.4; this.under.fillStyle(0xf0fffc, 1 - f); for (let j = 0; j < 12; j++) this.under.fillRect(Math.round(mid + side * 31 + (hash(j) - 0.5) * 26 * (0.4 + f)), Math.round(y - Math.sin(f * Math.PI) * hash(j + 5) * 13), 2, 1); }
    });
  }
}
