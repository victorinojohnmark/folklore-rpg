// Bakunawa, drawn live instead of from pictures. He is a long body that follows his head, so he can fly anywhere and face any way.
// Places are x (left to right), d (how far down the floor) and z (height). On screen that is (x, d - z).
type V = [number, number, number];
const FLAT = 0.62, UPRIGHT = 0.785;
/** From a place to the screen: right, down, and toward the eye. */
const cam = (x: number, d: number, z: number): V => [x, d - z, (UPRIGHT / FLAT) * d + (FLAT / UPRIGHT) * z];
const UP: V = [0, -UPRIGHT, FLAT];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const plus = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rgb = (hex: string) => { const n = parseInt(hex, 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const ramp = (...list: string[]) => list.map(rgb);
// The colors follow the Manananggal and the other bosses: clear areas, shadows that turn to plum.
const TEAL = ramp('160e30', '1c2458', '1c4c78', '26888e', '78d8b4'), FURY = ramp('1c0a2c', '481444', '8c2050', 'd8484c', 'ffb070'), PLATE = ramp('5c3c58', 'a4705c', 'e0b06c', 'fce0a0', 'fffbe0'), SAIL = ramp('3a0c34', '7c1a44', 'c83844', 'f47c40', 'ffd468'), CLAW = ramp('5c3018', 'a8681c', 'e8a830', 'ffdc64', 'fff8c0');
const HORN = ramp('4c2838', '986038', 'dca444', 'ffdc78', 'fffbd0'), RED = ramp('4c0c34', '8c1c44', 'd83c4c', 'fc7c50', 'ffc078'), PURPLE = ramp('2c1458', '542c8c', '8850c0', 'bc84e8', 'e8c4ff'), MOUTH = ramp('140a28', '2c0c34', '5c1840', '98304c', 'd05c5c');
const ROCK = ramp('4c4468', '746c8c', 'a49cb0', 'd0c8d0', 'f4ecec'), SHINE = ramp('8fa0d8', 'b8c8f0', 'dce6fc', 'f4f8ff', 'ffffff'), INK = rgb('160c1e'), WHITE = rgb('fff8ea');
const TOOTH = [WHITE, WHITE, WHITE, WHITE, WHITE], BONE = ramp('8a8474', 'a8a08c', 'b8b09a', 'c8c0aa', 'd8d0ba');
const LENGTH = 430, BIG = 1.2;
/** How thick he is, `s` steps behind his head. */
const thick = (s: number) => BIG * (s < 70 ? 10.5 + (s / 70) * 4 : s < 190 ? 14.5 + Math.sin(((s - 70) / 120) * Math.PI) * 1.8 : 1.2 + 13.3 * Math.pow(Math.max(0, 1 - (s - 190) / (LENGTH - 190)), 0.8));

export interface Node { x: number; d: number; z: number; r: number; s: number }
/** The body and how it moves. It knows nothing about attacks. */
export class Snake {
  heading = 0; time = 0; jaw = 0.3; glow = 0; angry = false; limp = 0; tilt = 0; deep = false; pools: { x: number; d: number; r: number }[] = [];
  trail: { x: number; d: number; z: number }[] = []; nodes: Node[] = [];
  constructor(public x: number, public d: number, public z: number) { for (let i = 0; i < 160; i++) this.trail.push({ x: x - i * 3, d, z }); }
  /** Flies toward a place. `turn` is how fast he can bend, in radians per second. */
  fly(ms: number, x: number, d: number, z: number, speed: number, turn: number) {
    const sec = ms / 1000, want = Math.atan2((d - this.d) / FLAT, x - this.x), off = Math.atan2(Math.sin(want - this.heading), Math.cos(want - this.heading));
    this.heading += clamp(off, -turn * sec, turn * sec);
    const before = this.z; this.z += clamp((z - this.z) * 2.6, -170, 170) * sec; this.x += Math.cos(this.heading) * speed * sec; this.d += Math.sin(this.heading) * speed * FLAT * sec;
    this.tilt += (clamp((this.z - before) / Math.max(0.2, (speed * sec)), -0.9, 0.9) - this.tilt) * Math.min(1, sec * 8);
    this.time += sec;
    const [last] = this.trail; if (!last || Math.hypot(this.x - last.x, (this.d - last.d) / FLAT, (this.z - last.z) / UPRIGHT) > 2.5) { this.trail.unshift({ x: this.x, d: this.d, z: this.z }); this.trail.length = Math.min(this.trail.length, 420); }
  }
  /** The whole body falls to the floor, or gets its strength back. */
  sag(ms: number, on: boolean) { this.limp = clamp(this.limp + (on ? ms : -ms) / 500, 0, 1); if (on) for (const p of this.trail) p.z += (9 - p.z) * Math.min(1, ms * 0.005); }
  /** Points along the body, one step apart, with the swimming motion added. */
  shape(): Node[] {
    const out: Node[] = [], list = [{ x: this.x, d: this.d, z: this.z }, ...this.trail]; let k = 0, into = 0;
    for (let s = 0; s < LENGTH; s++) {
      let a = list[k], b = list[k + 1], long = b ? Math.hypot(b.x - a.x, (b.d - a.d) / FLAT, (b.z - a.z) / UPRIGHT) : 1;
      while (b && into > long) { into -= long; k++; a = list[k]; b = list[k + 1]; long = b ? Math.hypot(b.x - a.x, (b.d - a.d) / FLAT, (b.z - a.z) / UPRIGHT) : 1; }
      if (!b) break;
      const q = long ? into / long : 0, l = Math.hypot(b.x - a.x, b.d - a.d) || 1, sway = Math.sin(s * 0.042 - this.time * 5) * 8 * Math.min(1, s / 70) * (1 - this.limp * 0.8), rise = Math.sin(s * 0.03 - this.time * 3.4) * 6 * Math.min(1, s / 90) * (1 - this.limp);
      out.push({ x: a.x + (b.x - a.x) * q - ((b.d - a.d) / l) * sway, d: a.d + (b.d - a.d) * q + ((b.x - a.x) / l) * sway * FLAT, z: a.z + (b.z - a.z) * q + rise * clamp((a.z - 8) / 25, 0, 1), r: thick(s), s }); into++;
    }
    this.deep = out.some((p) => p.z < 0); this.pools = []; for (let i = 1; i < out.length; i++) if (out[i].z < 0 !== out[i - 1].z < 0) this.pools.push(out[i]); // where he goes through the floor
    return (this.nodes = out);
  }
}

/** Draws him pixel by pixel. Every pixel remembers how near it is, so coils cross correctly. */
export class Painter {
  private near: Float32Array; private color: Uint32Array; private floor: Float32Array; private out: Uint32Array;
  readonly back: HTMLCanvasElement; readonly front: HTMLCanvasElement; private images: [ImageData, ImageData]; moon = { x: 0, y: 0, r: 0 };
  constructor(readonly w: number, readonly h: number) {
    const n = w * h, make = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    this.near = new Float32Array(n); this.color = new Uint32Array(n); this.floor = new Float32Array(n); this.out = new Uint32Array(n); this.back = make(); this.front = make(); this.images = [new ImageData(w, h), new ImageData(w, h)];
  }
  private g = 0; private deep = false; private soft = -1;
  /** The corner of the camera, in big arenas. */
  ox = 0; oy = 0;
  private put(x: number, y: number, q: number, color: number) { const u = Math.round(x) - this.ox, v = Math.round(y) - this.oy; if (u < 0 || v < 0 || u >= this.w || v >= this.h) return; const k = v * this.w + u; if (q <= this.near[k] || (this.deep && q - (UPRIGHT / FLAT) * y < 0)) return; // nothing shows below the floor
    this.near[k] = q; this.color[k] = color; this.floor[k] = this.g; }
  private ball([x, y, q]: V, r: number, colors: number[], add = 0) {
    for (let v = Math.ceil(y - r); v <= y + r; v++) for (let u = Math.ceil(x - r); u <= x + r; u++) { const a = (u - x) / r, b = (v - y) / r, e = a * a + b * b; if (e > 1) continue; const c = Math.sqrt(1 - e); this.put(u, v, q + c * r, colors[clamp(Math.floor((-0.5 * a - 0.65 * b + 0.5 * c + 0.5) * 3.2 + add), 0, 4)]); }
    if (r < 0.8) this.put(x, y, q + r, colors[3]);
  }
  /** Balls along a smooth line. */
  private chain(points: [V, number][], colors: number[], add = 0) {
    for (let i = 0; i < points.length - 1; i++) {
      const [p0, p1, p2, p3] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]], long = Math.hypot(p2[0][0] - p1[0][0], p2[0][1] - p1[0][1], p2[0][2] - p1[0][2]), n = Math.max(2, Math.ceil(long / Math.max(0.8, Math.min(p1[1], p2[1]) * 0.45)));
      const at = (f: (p: [V, number]) => number, t: number) => { const [a, b, c, d] = [f(p0), f(p1), f(p2), f(p3)]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); };
      for (let k = 0; k <= n; k++) { const t = k / n; this.ball([at((p) => p[0][0], t), at((p) => p[0][1], t), at((p) => p[0][2], t)], Math.max(0.6, p1[1] + (p2[1] - p1[1]) * t), colors, add); }
    }
  }

  paint(snake: Snake, eye: 'calm' | 'hot' | 'shut', white = false) {
    this.soft = -1; this.near.fill(-1e9); this.color.fill(0); this.moon.r = 0;
    const nodes = snake.shape(), n = nodes.length, t = snake.time, skin = snake.angry ? FURY : TEAL, spot = snake.angry ? ramp('ff8a3c', 'fff0a0') : ramp('58d8e8', 'ecffff'), pts = nodes.map((p) => cam(p.x, p.d, p.z));
    this.deep = snake.deep; const T: V[] = [], U: V[] = [], R: V[] = []; let last: V = UP;
    for (let i = 0; i < n; i++) { // which way is forward, up and right at each step
      const a = pts[Math.max(0, i - 5)], b = pts[Math.min(n - 1, i + 5)], f = unit([a[0] - b[0], a[1] - b[1], a[2] - b[2]]), up = plus(UP, f, -dot(UP, f)), old = plus(last, f, -dot(last, f)), k = clamp((Math.hypot(...up) - 0.2) * 2, 0, 1);
      last = unit(plus([up[0] * k, up[1] * k, up[2] * k], old, 1 - k)); T.push(f); U.push(last); R.push(cross(f, last));
    }
    for (let h = 0; h < n * 2 - 2; h++) {
      const i = h >> 1, half = (h & 1) / 2, r = nodes[i].r, c = plus(pts[i], T[i], -half), s = i + half, turns = Math.ceil(r * 10.5); this.g = nodes[i].d;
      const pulse = Math.max(0, Math.sin(s * 0.05 + t * 6)) * (0.35 + snake.glow);
      for (let k = 0; k < turns; k++) {
        const a = (k / turns) * Math.PI * 2, cu = Math.cos(a), cr = Math.sin(a), nq = cu * U[i][2] + cr * R[i][2]; if (nq < -0.05) continue;
        const nx = cu * U[i][0] + cr * R[i][0], ny = cu * U[i][1] + cr * R[i][1], lit = -0.5 * nx - 0.65 * ny + 0.5 * nq + 0.5, tone = (v: number) => clamp(Math.floor((lit + v) * 3.2), 0, 4), side = Math.abs(Math.atan2(cr, cu));
        let color: number;
        if (side > 1.92 && r > 2.5) { const q = (s % 10) / 10; color = q < 0.12 || side < 2.02 ? PLATE[0] : PLATE[Math.max(1, tone(0.42 - q * 0.45))]; } // wide belly plates, each over the next
        else if (r > 5) { // large flat areas of color. Only big scales are drawn, as single dark curves with a bright tip
          const row = s / 11, line = Math.floor(row), v = side * 1.9 + (line & 1) * 0.5, across = v - Math.floor(v) - 0.5, bow = row - line - 0.75 + across * across * 2.6, base = tone(-0.04);
          color = skin[base]; if (side > 0.35) { if (bow > 0 && bow < 0.14) color = skin[Math.max(0, base - 1)]; else if (bow > 0.14 && bow < 0.24 && base > 1 && Math.abs(across) < 0.22) color = skin[Math.min(4, base + 1)]; }
          if (Math.abs(side - 1.5) < 0.17 && s % 22 < 5) color = spot[pulse > 0.45 ? 1 : 0]; // moonlight runs along his sides
        } else color = skin[tone(Math.floor(s) % 5 === 0 ? -0.3 : 0)];
        this.put(c[0] + nx * r, c[1] + ny * r, c[2] + nq * r, color);
      }
      if (i > 20) { // the sail along his back, held by dark bones
        const q = (s % 17) / 17, tall = 25 * Math.min(1, (i - 20) / 45) * Math.min(1, 0.16 + (n - i) / 260) * (1 - 0.36 * Math.sin(q * Math.PI)), lean = Math.sin(s * 0.05 - t * 3.5) * 0.32;
        for (let k = -2; k < tall; k += 0.6) { const e = plus(plus(plus(c, U[i], r + k), T[i], -k * 0.75), R[i], k * lean), bone = q < 0.1 || q > 0.96; this.put(e[0], e[1], e[2], bone ? CLAW[k > tall * 0.6 ? 3 : 1] : SAIL[clamp(Math.floor(0.4 + (k / tall) * 3.6 + lean * 1.4), 0, 4)]); }
      }
    }
    this.tail(pts[n - 1], T[n - 1], U[n - 1], R[n - 1], t); this.hands(snake, nodes, pts, T, U, R, skin); this.wings(snake, nodes, pts, T, U, R, skin); this.mane(pts, T, U, R, nodes, t); this.head(snake, eye, skin);
    this.finish(white);
  }
  /** Two big fins like wings, right behind the neck. They beat while he flies and hang down when he rests. */
  private wings(snake: Snake, nodes: Node[], pts: V[], T: V[], U: V[], R: V[], skin: number[]) {
    const i = 74; if (nodes.length < 120) return; this.g = this.soft = Math.fround(nodes[i].d + 0.013); const beat = Math.sin(snake.time * 4.2) * 0.5 * (1 - snake.limp) + 0.42 - snake.limp * 0.5, size = 1 - snake.limp * 0.25, long = [64, 76, 70, 58, 42, 26];
    for (const s of [-1, 1]) {
      const root = plus(plus(pts[i], R[i], s * nodes[i].r * 0.8), U[i], 5), out = unit(plus([R[i][0] * s * Math.cos(beat), R[i][1] * s * Math.cos(beat), R[i][2] * s * Math.cos(beat)], U[i], Math.sin(beat)));
      const at = (k: number, far: number): V => { const a = -0.42 + k * 0.42 - snake.limp * 0.1, bend = far * far * (6 + k * 3) * Math.cos(snake.time * 4.2); const n = Math.floor(Math.min(4, k)), q = k - n, l = (long[n] + (long[n + 1] - long[n]) * q) * size * (1 - 0.24 * Math.sin(q * Math.PI)) * far; return plus(plus(plus(root, out, Math.cos(a) * l), T[i], -Math.sin(a) * l), U[i], -bend); };
      for (let k = 0; k < 5; k += 0.022) for (let far = 0.05; far <= 1; far += 0.016) { const e = at(k, far), q = k - Math.floor(k); this.put(e[0], e[1], e[2], SAIL[clamp(Math.floor(far * 4.4 - (q > 0.55 ? 0.8 : 0) + (far > 0.95 ? 1 : 0)), 0, 4)]); }
      for (let k = 0; k < 6; k++) { const kk = Math.min(4.999, k); this.chain([[root, 3.4 - k * 0.3], [at(kk, 0.5), 2 - k * 0.12], [at(kk, 1.04), 0.8]], k ? CLAW : skin, 0.4); }
      const tip = at(0, 1.02); this.chain([[tip, 1.8], [plus(plus(tip, T[i], 7), out, 4), 0.5]], CLAW, 0.6);
    }
  }
  /** A mane like fire, from the back of his head down the neck. */
  private mane(pts: V[], T: V[], U: V[], R: V[], nodes: Node[], t: number) {
    for (let k = 0; k < 7; k++) { const i = 6 + k * 7; if (!nodes[i]) return; this.g = nodes[i].d + 2;
      for (const s of k % 2 ? [-1.1, -0.35, 0.35, 1.1] : [-0.75, 0, 0.75]) { const c = Math.cos(s), side = Math.sin(s), rr = nodes[i].r, l = (27 - k * 2) * (1 - Math.abs(s) * 0.16), w = Math.sin(t * 6 - k * 0.8 + s * 2) * 4, root = plus(plus(pts[i], U[i], c * rr * 0.8), R[i], side * rr * 0.9);
        this.chain([[root, 4.4], [plus(plus(plus(root, T[i], -l * 0.5), U[i], c * 8), R[i], side * 8), 3.4], [plus(plus(plus(root, T[i], -l), U[i], c * 9 + w), R[i], side * 11), 0.6]], (k + (s > 0 ? 1 : 0)) % 3 ? RED : SAIL, 0.5); } }
  }
  private tail(c: V, f: V, u: V, r: V, t: number) { for (const [a, b, long] of [[0, 1, 38], [0.8, 0.5, 30], [-0.8, 0.5, 30], [0.45, -0.6, 22], [-0.45, -0.6, 22]]) { const w = Math.sin(t * 6 + a * 2) * 3; this.chain([[c, 2.2], [plus(plus(plus(c, f, -long * 0.5), u, b * long * 0.45), r, a * long * 0.5), 3], [plus(plus(plus(c, f, -long), u, b * long * 0.4 + w), r, a * long * 0.6), 0.5]], b === 1 ? CLAW : SAIL); } }
  private claw(at: V, way: V, side: V, size: number) { for (const k of [-1, -0.3, 0.4, 1.1]) { const mid = plus(plus(at, way, size * 0.6), side, k * size * 0.55); this.chain([[at, 1.4], [mid, 1.2], [plus(plus(mid, way, size * 0.55), side, -k * size * 0.15), 0.5]], CLAW, 0.6); } }
  private hands(snake: Snake, nodes: Node[], pts: V[], T: V[], U: V[], R: V[], skin: number[]) {
    if (nodes.length < 220) return;
    const R0 = 16, i = 44, hold = nodes[34], x = hold.x + Math.cos(snake.heading) * 8, d = hold.d + Math.sin(snake.heading) * 5 + snake.limp * 14, z = snake.deep ? hold.z - 29 : Math.max(R0 * 0.8, hold.z - 29), m = cam(x, d, z);
    this.g = d; this.ball(m, R0, snake.glow > 0.5 ? SHINE : ROCK); this.moon = { x: m[0], y: m[1], r: R0 };
    for (const [u, v, w] of [[-5, -4, 4], [5, 5, 3.2], [4, -9, 2], [-6, 8, 2.4], [10, -2, 1.8]]) for (let b = -w; b <= w; b++) for (let a = -w; a <= w; a++) if (a * a + b * b <= w * w) this.put(m[0] + u + a, m[1] + v + b, m[2] + Math.sqrt(Math.max(0, R0 * R0 - (u + a) ** 2 - (v + b) ** 2)) + 0.4, rgb(snake.glow > 0.5 ? (a + b < 0 ? '9fb0dc' : 'cddaf4') : a + b < 0 ? '5c5478' : '8c84a0'));
    for (const s of [-1, 1]) {
      const from = plus(pts[i], R[i], s * 9), hand = plus(m, R[i], s * R0 * 0.95), elbow = plus(plus([(from[0] + hand[0]) / 2, (from[1] + hand[1]) / 2, (from[2] + hand[2]) / 2], R[i], s * 9), T[i], -7); this.g = nodes[i].d;
      this.chain([[from, 5.4], [elbow, 4], [hand, 2.8]], skin); this.claw(hand, unit(plus([m[0] - hand[0], m[1] - hand[1], m[2] - hand[2] + 6], T[i], 5)), U[i], 8);
      const j = 208, sway = Math.sin(snake.time * 4 + s) * 4, hip = plus(pts[j], R[j], s * 8), knee = plus(plus(hip, R[j], s * 11), T[j], 5), foot = plus(plus(plus(hip, R[j], s * 15), T[j], -9 + sway), U[j], -9 * (1 - snake.limp)); this.g = nodes[j].d;
      this.chain([[hip, 5.4], [knee, 4], [foot, 2.8]], skin); this.claw(foot, plus([0, 0, 0], T[j], -1), R[j], 8);
    }
  }
  private head(snake: Snake, eye: 'calm' | 'hot' | 'shut', skin: number[]) {
    const c = cam(snake.x, snake.d, snake.z + 3), t = snake.time, Z = 1.78, level: V = [Math.cos(snake.heading), Math.sin(snake.heading) * FLAT, Math.sin(snake.heading) * UPRIGHT], pitch = snake.tilt + snake.jaw * 0.22 - snake.limp * 0.12;
    const F = unit(plus([level[0] * Math.cos(pitch), level[1] * Math.cos(pitch), level[2] * Math.cos(pitch)], UP, Math.sin(pitch))), U = unit(plus(UP, F, -dot(UP, F))), R = cross(F, U), g = snake.jaw * 13;
    const p = (f: number, u: number, r = 0): V => plus(plus(plus(c, F, f * Z), U, u * Z), R, r * Z), w = (k: number, late = 0) => Math.sin(t * 5 - k * 3 + late); this.g = snake.d + 4;
    this.chain([[p(-14, -1), 8.4 * Z], [p(-4, 1), 8.6 * Z], [p(5, 1.6), 7 * Z], [p(14, 0.8), 5 * Z], [p(22, 0.6), 4.4 * Z], [p(26, 0.4), 3.6 * Z]], skin);
    this.chain([[p(-6, -4), 5.4 * Z], [p(5, -5 - g * 0.45), 4.4 * Z], [p(14, -4.6 - g * 0.9), 3.4 * Z], [p(21, -3.4 - g * 1.05), 2.4 * Z]], skin, -0.5); this.chain([[p(-4, -8), 3 * Z], [p(5, -8.4 - g * 0.5), 2.6 * Z], [p(14, -7 - g * 0.95), 1.9 * Z]], PLATE);
    if (g > 2) { this.chain([[p(2, -2 - g * 0.15), 5 * Z], [p(12, -2.4 - g * 0.3), 4 * Z], [p(19, -2 - g * 0.3), 2.6 * Z]], MOUTH); this.chain([[p(6, -4 - g * 0.35), 2.4], [p(15, -4 - g * 0.6 + w(0.2)), 2], [p(25, -3 - g * 0.6 + w(0.6) * 2.4), 0.9]], PURPLE, 0.6); }
    if (snake.glow > 0.4 && g > 2) this.ball(p(8, -3 - g * 0.35), 3 + snake.glow * 2, SHINE, 1); // moonlight in his throat
    for (const s of [-1, 1]) {
      this.chain([[p(-6, -2, s * 5), 5 * Z], [p(2, -2, s * 5), 3.6 * Z]], skin); this.ball(p(25, 3.4, s * 2.4), 2 * Z, skin, 0.6); this.ball(p(28, 3.2, s * 2.4), 0.9, [INK, INK, INK, INK, INK]);
      for (let i = 0; i < 6; i++) { const f = 6 + i * 3.7, r = s * (5.6 - i * 0.42), long = [4, 6, 4, 5, 4, 7][i] * (g > 2 ? 1 : 0.75); this.chain([[p(f, -1.6, r), 1.3], [p(f + 0.4, -1.6 - long, r * 0.98), 0.5]], i % 2 ? BONE : TOOTH); if (g > 2 && i < 5) { const y = -3.4 - g * (0.5 + i * 0.12); this.chain([[p(f - 0.6, y, r * 0.86), 1.2], [p(f, y + 4 + (i % 2) * 1.6, r * 0.86), 0.5]], i % 2 ? BONE : TOOTH); } }
      this.ball(p(7.4, 4.8, s * 4.7), 4.6, [INK, INK, INK, INK, INK]); if (eye !== 'shut') { const col = eye === 'hot' ? ramp('d8301c', 'ff5a28', 'ff8a3c', 'ffc06a', 'fff2a8') : ramp('a86c18', 'e8a828', 'ffd850', 'fff0a0', 'fffbe8'); this.chain([[p(5.6, 5.8, s * 5.8), 1.8], [p(9, 5.2, s * 6), 3], [p(11.4, 4.2, s * 5.4), 1.4]], col, 0.8); this.ball(p(10.2, 5.2, s * 7.6), 1, [INK, INK, INK, INK, INK]); if (eye === 'hot') this.chain([[p(4, 6.4, s * 7), 1.5], [p(-3, 8 + w(0.4, s), s * 9), 1], [p(-11, 9 + w(0.9, s) * 2, s * 11), 0.4]], col, 0.6); }
      this.chain([[p(-3, 8, s * 5), 2.4 * Z], [p(6, 8.4, s * 5.4), 2.3 * Z], [p(13, 5.4, s * 3.6), 1.1]], skin, 0.9);
      this.chain([[p(-2, 7.4, s * 4.8), 5.4], [p(-13, 12.5, s * 8.5), 4.9], [p(-27, 14, s * 13), 3.5], [p(-42, 24, s * 13.5), 0.8]], HORN, 0.2); this.chain([[p(-14, 12.6, s * 8.6), 3.6], [p(-19, 20, s * 11), 2.4], [p(-20, 28, s * 11), 0.7]], HORN, 0.3); this.chain([[p(-26, 14, s * 12.6), 2.6], [p(-33, 9.6, s * 17), 1.8], [p(-40, 9, s * 20), 0.6]], HORN, 0.1); this.chain([[p(-7, 3, s * 7), 3.8], [p(-18, 4.5, s * 13), 2.8], [p(-29, 9, s * 16), 0.8]], HORN, 0.2);
      for (const [a, b, o] of [[-9, -3, 9], [-7, -7, 7]]) this.chain([[p(a + 4, b + 1, s * (o - 3)), 2.4], [p(a - 9, b - 1.5, s * (o + 4)), 0.6]], skin, 0.7); // spikes on his cheeks
      this.chain([0, 0.2, 0.4, 0.6, 0.8, 1].map((k): [V, number] => [p(23 - k * 80, 1 + w(k * 1.6, s) * 9 * k, s * (4.4 + Math.sin(k * 2.2) * 22)), 1.7 * (1 - k * 0.7)]), RED, 0.4);
      for (const q of [0, 1]) this.chain([0, 0.33, 0.66, 1].map((k): [V, number] => [p(-2 - q * 5 - k * 34, -7 - k * (9 - q * 6) + w(k * 1.5, q * 2 + s) * 5 * k, s * (5 + k * (12 + q * 9))), 2.5 * (1 - k * 0.75)]), PURPLE, 0.3);
    }
    for (const [f, u, long] of [[25, 3.6, 7], [18, 4.6, 4.5], [12, 6, 4.5], [6, 8, 5]]) this.chain([[p(f, u), 1.9], [p(f - 3, u + long), 0.5]], HORN, 0.5); // horns on his nose
  }
  /** Dark lines where one part is in front of another. Then the pixels are split: behind and in front of the hero. */
  private finish(white: boolean) {
    const { w, h, near, color, out, floor } = this; out.fill(0);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const k = y * w + x; let line = 0;
      if (!color[k]) { for (const o of [k - 1, k + 1, k - w, k + w]) if (color[o]) { line = 1; floor[k] = floor[o]; break; } }
      else { const q = near[k] + 6.5, wing = floor[k] === this.soft; for (const o of [k - 1, k + 1, k - w, k + w]) if (near[o] > q && !(wing && floor[o] === this.soft)) { line = 1; break; } } // a wing seen from its edge gets no stripes
      out[k] = line ? INK : color[k] && white ? 0xffffffff : color[k];
    }
  }
  /** Fills `back` and `front`. Near the hero the front is see-through, so nobody gets lost behind a coil. */
  split(line: number, hx = -999, hy = -999) {
    hx -= this.ox; hy -= this.oy;
    const [a, b] = this.images.map((i) => new Uint32Array(i.data.buffer));
    for (let k = 0; k < this.out.length; k++) { const c = this.out[k]; a[k] = c && this.floor[k] < line ? c : 0; let f = c && this.floor[k] >= line ? c : 0; if (f) { const x = (k % this.w) - hx, y = Math.floor(k / this.w) - hy; if (x * x + y * y < 620) f = ((f & 0xffffff) | 0x70000000) >>> 0; } b[k] = f; }
    this.back.getContext('2d')!.putImageData(this.images[0], 0, 0); this.front.getContext('2d')!.putImageData(this.images[1], 0, 0);
  }
  /** His colors, for the moment he falls apart. */
  pixels(run: (x: number, y: number, color: string) => void) { for (let y = 0; y < this.h; y += 2) for (let x = 0; x < this.w; x += 2) { const c = this.out[y * this.w + x]; if (c) run(x + this.ox, y + this.oy, `rgb(${c & 255},${(c >> 8) & 255},${(c >> 16) & 255})`); } }
}
const shade = document.createElement('canvas');
/** One soft shadow for the whole body. Higher parts have a smaller one. */
export function drawShadow(c: CanvasRenderingContext2D, snake: Snake, w: number, h: number, ox = 0, oy = 0) {
  if (shade.width !== w || shade.height !== h) { shade.width = w; shade.height = h; } const s = shade.getContext('2d')!; s.clearRect(0, 0, w, h); s.fillStyle = '#0a0814';
  for (let i = 0; i < snake.nodes.length; i += 5) { const p = snake.nodes[i]; if (p.z < 0) continue; const r = (p.r + (i < 25 ? 6 : 0)) * (1 - Math.min(0.45, p.z * 0.005)); s.beginPath(); s.ellipse(Math.round(p.x) - ox, Math.round(p.d + 6) - oy, r, r * 0.5, 0, 0, 7); s.fill(); }
  c.globalAlpha = 0.3; c.drawImage(shade, ox, oy); c.globalAlpha = 1;
}
/** Moonlight around the moon he carries. */
export function drawGlow(c: CanvasRenderingContext2D, painter: Painter, glow: number) { const { x, y, r } = painter.moon; if (!r || glow < 0.05) return; for (const [k, a] of [[2.4, 0.12], [1.85, 0.18], [1.4, 0.28]]) { c.globalAlpha = Math.min(1, a * glow); c.fillStyle = '#cfe0ff'; c.beginPath(); c.arc(x, y, r * k + Math.sin(performance.now() / 120) * 1.2, 0, 7); c.fill(); } c.globalAlpha = 1; }
/** Rings of foam where he goes through the floor. */
export function drawPools(c: CanvasRenderingContext2D, snake: Snake) {
  for (const { x, d, r } of snake.pools) { const t = snake.time; for (const [k, color] of [[1.9, 'rgba(18,28,84,.55)'], [1.45, 'rgba(8,12,44,.8)']] as const) { c.fillStyle = color; c.beginPath(); c.ellipse(Math.round(x), Math.round(d), r * k + 4, (r * k + 4) * 0.55, 0, 0, 7); c.fill(); } for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, q = r * (1.75 + Math.sin(t * 7 + i * 2.1) * 0.16) + 4; c.fillStyle = i % 3 ? '#cfe0ff' : '#7088d8'; c.fillRect(Math.round(x + Math.cos(a) * q), Math.round(d + Math.sin(a) * q * 0.55), i % 2 ? 3 : 2, 1); } }
}
