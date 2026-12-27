import * as Phaser from 'phaser';
import type { FightPlaceId } from '../data/fightPlaces';
import { artKey, loadSheet } from './art';
import { calm } from './calm';
import type { Direction } from './movement';
import { glowTextures } from './painted';
import { cornerOf, pin, VIEW } from './screen';

/** One battle place: the painted floor, everything that stands on it, and what moves in the air. Made by tools/new-art.mjs from the approved previews. */
interface Kind { box: [number, number, number]; sway?: number; solid?: [number, number]; feet?: [number, number][]; drift?: number }
interface PlaceData {
  bounds: { left: number; top: number; right: number; bottom: number }; start: [number, number]; kinds: Record<string, Kind>;
  stands: { kind: string; x: number; y: number; seed: number; frames: string[] }[];
  /** x, y, size, color, 1 for an open flame. */
  lights: [number, number, number, string, number][];
  eyes: [number, number][]; fog: [number, number, number, number]; corners: number; motes: [string, [string, string]]; fall?: [string, string]; shafts?: boolean;
  sea?: [string, string]; flow?: boolean; rain?: boolean; glints?: number[][]; shore?: number[]; wet?: string | null;
  /** Where the floor shines like a moon. */
  breath?: [number, number];
}
interface Slice { image: Phaser.GameObjects.Image; x: number; y: number; power: number; row: number }
interface Stand { kind: Kind; name: string; x: number; y: number; seed: number; left: number; top: number; frames: string[]; slices: Slice[]; bend: number; seen: number }
/** Somebody in the fight. `x`, `y` are the feet. */
export interface Walker { x: number; y: number; fast: boolean }

export const WORLD = { w: 960, h: 576 };
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2, wrap = (v: number, m: number) => ((v % m) + m) % m;
export const hex = (color: string) => parseInt(color.slice(1), 16);
const key = (place: FightPlaceId, part: string) => artKey(`fight-${place}-${part}`);

/** Call this in a scene's `preload`. */
export function loadFightPlace(scene: Phaser.Scene, place: FightPlaceId) {
  loadSheet(scene, 'fights', place);
  const before = scene.load.path;
  scene.load.setPath('assets/art/fights');
  if (!scene.textures.exists(key(place, 'ground'))) scene.load.image(key(place, 'ground'), `${place}-ground.png`);
  if (!scene.cache.json.exists(key(place, 'data'))) scene.load.json(key(place, 'data'), `${place}.data.json`);
  scene.load.path = before;
}

/** White light and white mist, which take the color of the place. */
function whiteTextures(scene: Phaser.Scene) {
  glowTextures(scene);
  if (scene.textures.exists('white-glow')) return;
  const glow = scene.textures.createCanvas('white-glow', 128, 128)!, g = glow.getContext();
  for (const [r, a] of [[62, 0.1], [46, 0.13], [30, 0.17], [16, 0.22]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(64, 64, r, 0, 7); g.fill(); }
  glow.refresh();
  const fog = scene.textures.createCanvas('white-mist', 320, 160)!, m = fog.getContext(), mist = m.createImageData(320, 160);
  for (let y = 0; y < 160; y++) for (let x = 0; x < 320; x++) { const u = (x / 320) * TAU, v = (y / 160) * TAU, n = Math.sin(u * 2 + Math.sin(v + u) * 1.4) + Math.sin(v * 2 + Math.sin(u * 3) * 0.9) + Math.sin(u * 3 - v * 2) * 0.7, k = Math.max(0, Math.min(3, Math.floor((n - 0.35) * 2.2))); mist.data.set([255, 255, 255, k * 20], (y * 320 + x) * 4); }
  m.putImageData(mist, 0, 0); fog.refresh();
}

export class FightPlace {
  readonly bounds: PlaceData['bounds'];
  readonly start: Direction;
  private readonly data: PlaceData;
  private readonly stands: Stand[];
  private readonly wetBits: Uint8Array | null;
  private readonly low: Phaser.GameObjects.Graphics;
  private readonly high: Phaser.GameObjects.Graphics;
  private readonly beams: Phaser.GameObjects.Graphics | null;
  private readonly lights: { image: Phaser.GameObjects.Image; x: number; y: number; r: number; flame: boolean; warm: boolean; color: number }[];
  private readonly fogs: { image: Phaser.GameObjects.TileSprite; speed: number; up: number }[];
  private readonly moon: Phaser.GameObjects.Image | null = null;
  private readonly motes: { x: number; y: number; s: number }[];
  private readonly wisps: Phaser.GameObjects.Image[];
  private readonly colors: { a: number; b: number; glint: number; foam: number; fall: number[] };
  private ripples: { x: number; y: number; age: number }[] = [];
  private time = 0;
  private readonly still = calm();

  constructor(private readonly scene: Phaser.Scene, readonly id: FightPlaceId) {
    whiteTextures(scene);
    const data = this.data = scene.cache.json.get(key(id, 'data')) as PlaceData, [r, g, b, thick] = data.fog, [kind, [a, light]] = data.motes, add = scene.add;
    this.bounds = data.bounds;
    this.start = { x: data.start[0], y: data.start[1] };
    this.colors = { a: hex(a), b: hex(light), glint: hex(data.sea?.[0] ?? '#ffffff'), foam: hex(data.sea?.[1] ?? '#ffffff'), fall: (data.fall ?? []).map(hex) };
    this.wetBits = data.wet ? Uint8Array.from(atob(data.wet), (c) => c.charCodeAt(0)) : null;
    add.image(0, 0, key(id, 'ground')).setOrigin(0).setDepth(0);
    this.low = add.graphics().setDepth(1.5);
    this.high = add.graphics().setDepth(25.5);
    this.beams = data.shafts ? add.graphics().setDepth(24.4).setBlendMode(Phaser.BlendModes.ADD) : null;
    if (data.breath) this.moon = add.image(...data.breath, 'white-glow').setDepth(1.4).setBlendMode(Phaser.BlendModes.ADD).setTint(0xbecdff).setScale(148 / 128, 80 / 128);
    this.stands = data.stands.map((s, i) => this.cutUp(s, i));
    this.lights = data.lights.map(([x, y, size, color, flame]) => ({ x, y, r: size, flame: !!flame, warm: color === '#ffa046', color: hex(color), image: add.image(x, y, 'white-glow').setBlendMode(Phaser.BlendModes.ADD).setTint(hex(color)).setDepth(24.5) }));
    this.fogs = [[7, 0.75, 0], [-4, 0.55, 70]].map(([speed, alpha, up]) => ({ speed, up, image: pin(add.tileSprite(-4, -4, VIEW.w + 8, VIEW.h + 8, 'white-mist').setOrigin(0).setDepth(26).setTint((r << 16) | (g << 8) | b).setAlpha((alpha * thick) / 20)) }));
    pin(add.image(0, 0, 'dark-corners').setOrigin(0).setDepth(26.5).setAlpha(Math.min(1, data.corners / 22)));
    this.motes = Array.from({ length: { star: 70, bubble: 60, spray: 26, ash: 40 }[kind] ?? 34 }, (_, i) => ({ x: hash(i) * 960, y: 90 + hash(i + 50) * 470, s: hash(i + 99) * 9 }));
    this.wisps = kind === 'wisp' ? this.motes.filter((p) => p.s > 6.4).map(() => add.image(0, 0, 'white-glow').setScale(44 / 128).setBlendMode(Phaser.BlendModes.ADD).setTint(0x6ec8ff).setDepth(25.4)) : [];
  }

  /** Plants are cut into rows, from the top down, so the wind can move each row a little less. */
  private cutUp({ kind: name, x, y, seed, frames }: PlaceData['stands'][number], index: number): Stand {
    const kind = this.data.kinds[name], [wide, up] = kind.box, [left, top] = [x - wide, y - up], sheet = artKey(this.id), depth = 10 + y * 0.001 + index * 1e-7, slices: Slice[] = [];
    const stand: Stand = { kind, name, x, y, seed, left, top, frames, slices, bend: 0, seen: 1 };
    if (!kind.sway || this.still) {
      slices.push({ image: this.scene.add.image(left, top, sheet, frames[0]).setOrigin(0).setDepth(depth), x: left, y: top, power: 0, row: 0 });
      return stand;
    }
    const f = this.scene.textures.getFrame(sheet, frames[0]), count = Math.min(8, Math.ceil(kind.sway * 2) + 1), power = (row: number) => Math.max(0, 1 - row / up) ** 1.5, weed = name === 'kelp';
    const band = (row: number) => (weed ? Math.floor(row / 6) : Math.ceil(power(row) * count));
    for (let at = 0; at < f.cutHeight; ) {
      const here = band(at + f.y); let h = 1;
      while (at + h < f.cutHeight && band(at + h + f.y) === here) h++;
      const part = `${frames[0]}/${at}`;
      if (!f.texture.has(part)) f.texture.add(part, 0, f.cutX, f.cutY + at, f.cutWidth, h);
      slices.push({ image: this.scene.add.image(0, 0, sheet, part).setOrigin(0).setDepth(depth), x: left + f.x, y: top + f.y + at, power: weed ? power(at + f.y) : Math.max(0, (here - 0.5) / count), row: at + f.y });
      at += h;
    }
    return stand;
  }

  /** Is there water under these feet? */
  wet(x: number, y: number) {
    if (!this.wetBits || x < 0 || y < 0 || x >= WORLD.w || y >= WORLD.h) return false;
    const i = (Math.floor(y) >> 1) * (WORLD.w / 2) + (Math.floor(x) >> 1);
    return !!(this.wetBits[i >> 3] & (1 << (i & 7)));
  }
  /** Nobody walks through a well or a tree. Takes the place of the feet, and gives back where they can be. */
  block(x: number, y: number, r: number): [number, number] {
    for (const t of this.stands) {
      const { solid, feet } = t.kind;
      if (!solid) continue;
      for (const [cx, w, h] of feet ? feet.map(([dx, wide]) => [t.x + dx * (t.seed % 2 ? -1 : 1), wide, 8]) : [[t.x, solid[0], solid[1]]]) {
        const a = w + r, b = h + r * 0.5, dx = (x - cx) / a, dy = (y - t.y + h * 0.4) / b, d = Math.hypot(dx, dy);
        if (d >= 1) continue;
        const k = 1 / (d || 0.01);
        x = cx + (d ? dx : 0.01) * k * a; y = t.y - h * 0.4 + dy * k * b;
      }
    }
    return [x, y];
  }
  free(x: number, y: number) { const [a, b] = this.block(x, y, 22); return Math.hypot(a - x, b - y) < 1; }
  /** Pictures of one kind, such as the gongs. */
  all(name: string) { return this.stands.filter((s) => s.name === name).map(({ x, y, slices }) => ({ x, y, image: slices[0].image })); }

  private seenAt(x: number, y: number, r: number) { const c = cornerOf(this.scene.cameras.main); return x > c.x - r && x < c.x + VIEW.w + r && y > c.y - r && y < c.y + VIEW.h + r; }

  /** `moving` is false while a hit stops everybody. */
  update(ms: number, who: Walker[]) {
    this.time += ms / 1000;
    for (const p of who) if (p.fast && Math.random() < ms * 0.007 && this.wet(p.x, p.y)) this.ripples.push({ x: p.x, y: p.y, age: 0 });
    for (const r of this.ripples) r.age += ms;
    this.ripples = this.ripples.filter((r) => r.age < 900);
    this.moveStands(ms, who);
    const t = this.time, camera = cornerOf(this.scene.cameras.main);
    this.lights.forEach(({ image, x, y, r, warm }, i) => {
      const beat = this.still ? 1 : warm ? 0.86 + 0.14 * Math.sin(Math.floor(t * 9) * 1.9 + i * 4) * Math.sin(Math.floor(t * 9) * 0.7 + i) : 0.86 + 0.14 * Math.sin(t * 1.4 + i * 2);
      image.setVisible(this.seenAt(x, y, r)).setScale((r * beat * 2) / 128).setAlpha(0.58 * beat);
    });
    for (const f of this.fogs) f.image.setTilePosition(Math.round(camera.x + t * f.speed), Math.round(camera.y - f.up));
    this.drawLow();
    this.drawHigh(who[0]);
  }

  private moveStands(ms: number, who: Walker[]) {
    const t = this.time, c = cornerOf(this.scene.cameras.main), slow = this.data.shafts ? 0.6 : 1;
    for (const s of this.stands) {
      const { box: [wide, up, down], sway = 0, drift } = s.kind; let hide = false;
      for (const p of who) {
        if (p.y < s.y && p.y > s.y - up + 8 && Math.abs(p.x - s.x) < wide * 0.8 + 4) hide = true;
        if (p.fast && sway && Math.abs(p.x - s.x) < 26 && Math.abs(p.y - s.y) < 18) s.bend = Math.min(1, s.bend + ms * 0.01);
      }
      s.bend = Math.max(0, s.bend - ms * 0.0016);
      s.seen += ((hide ? 0.5 : 1) - s.seen) * Math.min(1, ms * 0.01);
      const show = s.left < c.x + VIEW.w + 14 && s.left + wide * 2 > c.x - 14 && s.top < c.y + VIEW.h && s.top + up + down > c.y;
      const gust = 0.55 + 0.45 * Math.sin(t * 0.6 - s.x * 0.008), wind = Math.sin(t * 1.9 * slow + s.seed * 1.7 - s.x * 0.012) * sway * gust + Math.sin(t * 22 + s.seed) * s.bend * 2.4;
      for (const q of s.slices) {
        q.image.setVisible(show);
        if (!show) continue;
        q.image.setAlpha(s.seen);
        if (drift) q.image.setPosition(Math.round(q.x + Math.sin(t * 0.22 + s.x) * 10), Math.round(q.y + Math.sin(t * 0.5 + s.x) * 2));
        else if (sway) q.image.setPosition(q.x + Math.round((wind * q.power + (s.name === 'kelp' ? Math.sin(t * 1.6 + q.row * 0.07 + s.x) * 2.4 * q.power : 0)) * 2) / 2, q.y);
        else if (s.frames.length > 1) q.image.setFrame(s.frames[Math.floor(t * 5) % s.frames.length]);
      }
    }
  }

  /** What moves on the floor, below everybody: water, light from above, and rings around feet. */
  private drawLow() {
    const g = this.low.clear(), t = this.time, { data, colors: { glint, foam } } = this;
    for (const [x0, y0, s, long] of data.glints ?? []) {
      const k = Math.sin(t * 1.1 + s * 5), x = x0 + (data.flow && y0 < 260 ? ((t * 26 + s * 40) % 60) - 30 : Math.sin(t * 0.6 + s) * 6), y = y0 + Math.sin(t * 0.9 + s * 3) * 2;
      if (k < 0 || !this.seenAt(x, y, 20)) continue;
      const w = Math.round(long * (0.5 + k * 0.5));
      g.fillStyle(k > 0.86 ? foam : glint, k * 0.75).fillRect(Math.round(x - w / 2), Math.round(y), w, 1);
      if (long > 11) g.fillRect(Math.round(x - w / 4), Math.round(y) + 2, w >> 1, 1);
    }
    if (data.shore?.length) for (let wave = 0; wave < 3; wave++) {
      const q = (t * 0.16 + wave / 3) % 1, off = -34 + q * 42;
      g.fillStyle(foam, Math.min(1, Math.sin(q * Math.PI) * 1.2) * 0.8);
      data.shore.forEach((y, i) => { const x = i * 3; if (!this.seenAt(x, y, 50)) return; const v = Math.round(y + off + Math.sin(x * 0.05 + wave * 2 + t) * 3); g.fillRect(x, v, 3, q > 0.6 ? 2 : 1); if (q > 0.7 && (i * 7 + wave) % 5 < 2) g.fillRect(x, v - 4, 2, 1); });
    }
    for (const r of this.ripples) { const k = r.age / 900; g.lineStyle(1, foam, (1 - k) * 0.7).strokeEllipse(Math.round(r.x), Math.round(r.y), 14 + k * 34, 6 + k * 14); }
    if (this.moon) {
      this.moon.setAlpha(0.46 + 0.12 * Math.sin(t * 1.3)); // the last moon breathes
      g.fillStyle(0xcfe0ff, 0.6);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + t * 0.2; if ((i + Math.floor(t * 3)) % 6 === 0) g.fillRect(Math.round(this.moon.x + Math.cos(a) * 120), Math.round(this.moon.y + Math.sin(a) * 62), 2, 1); }
    }
  }

  /** Eyes in the dark, small fires, what floats in the air, and leaves. */
  private drawHigh(hero: Walker) {
    const g = this.high.clear(), t = this.time, { data, colors: { a, b, fall } } = this, [kind] = data.motes, rect = (color: number, alpha: number, x: number, y: number, w: number, h: number) => g.fillStyle(color, alpha).fillRect(x, y, w, h);
    data.eyes.forEach(([x, y], i) => { // they close when somebody comes near
      const u = (t + i * 3.7) % (7 + (i % 4));
      if (u > 3.6 || (u > 1.7 && u < 1.82) || Math.hypot(hero.x - x, hero.y - 19 - y) < 74) return;
      const look = hero.x - x > 30 ? 1 : 0;
      for (const side of [-5, 2]) { rect(0x7a1420, 1, x + side, y - 1, 4, 3); rect(0xff5a3c, 1, x + side + 1 + look, y, 2, 1); }
    });
    if (this.beams) { // light falls into the sea
      this.beams.clear();
      for (let i = 0; i < 7; i++) { const x = i * 160 - 40 + Math.sin(t * 0.3 + i * 2) * 22, w = 24 + (i % 3) * 14; this.beams.fillStyle(0xa8f0ff, 0.05 + 0.035 * Math.sin(t * 0.7 + i * 1.7)).fillPoints([{ x, y: 0 }, { x: x + w, y: 0 }, { x: x + w - 130, y: 576 }, { x: x - 180, y: 576 }] as Phaser.Math.Vector2[], true); }
    }
    this.lights.forEach(({ x, y, r, flame, warm }, i) => {
      if (!flame || !this.seenAt(x, y, r)) return;
      for (let k = 0; k < 5; k++) { const age = (t * 1.1 + k / 5 + i * 0.37) % 1; rect(warm ? (age < 0.4 ? 0xffe08a : 0xe8662c) : age < 0.4 ? 0xffffff : 0x7cb0ff, 1 - age, Math.round(x + Math.sin(age * 7 + k * 2 + i) * 5), Math.round(y - 8 - age * 30), age < 0.3 ? 2 : 1, age < 0.5 ? 2 : 1); }
    });
    let wisp = 0;
    const up = { bubble: 26, ember: 20, spore: 6, star: 5 }[kind];
    for (const p of this.motes) {
      const k = Math.sin(t * 1.7 + p.s * 5); let x = p.x + Math.sin(t * 0.5 + p.s) * 24 + Math.sin(t * 1.3 + p.s * 2) * 7, y = p.y + Math.cos(t * 0.43 + p.s * 3) * 15;
      if (up) { y = wrap(p.y - t * (up + p.s), 600); x = p.x + Math.sin(t * 1.1 + p.s * 3) * (kind === 'ember' ? 12 : 6); } else if (kind === 'ash' || kind === 'spray') { x = (p.x + t * (14 + p.s * 2)) % 980; y = p.y + Math.sin(t * 0.8 + p.s) * 12; }
      x = Math.round(x); y = Math.round(y);
      const seen = this.seenAt(x, y, 12);
      if (kind === 'wisp' && p.s > 6.4) { // small cold fires, far cousins of the Santelmo
        const beat = 0.7 + 0.3 * Math.sin(t * 3 + p.s), n = Math.floor(t * 7 + p.s) % 2;
        this.wisps[wisp++].setPosition(x, y).setAlpha(0.6 * beat).setVisible(seen);
        if (seen) { rect(a, 0.9, x - 2, y - 2, 5, 5); rect(a, 0.9, x - 1 + n, y - 5, 2, 3); rect(0xffffff, 0.9, x - 1, y, 3, 2); }
        continue;
      }
      if (!seen) continue;
      if (kind === 'bubble') {
        const r = 1 + (p.s > 5 ? 1 : 0) + (p.s > 8 ? 1 : 0);
        rect(b, 0.75, x - r, y - r - 1, r * 2, 1); rect(b, 0.75, x - r, y + r, r * 2, 1); rect(b, 0.75, x - r - 1, y - r, 1, r * 2); rect(b, 0.75, x + r, y - r, 1, r * 2); rect(0xffffff, 0.75, x - r, y - r, 1, 1);
        continue;
      }
      if (k < 0) continue;
      rect(b, k * 0.22, x - 2, y - 1, 5, 3); rect(b, k * 0.22, x - 1, y - 2, 3, 5); rect(a, k * 0.95, x, y, p.s > 6 ? 2 : 1, 1);
    }
    if (fall.length) for (let i = 0; i < 16; i++) { const s = hash(i + 77) * 9, y = (hash(i + 31) * 560 + t * (13 + s)) % 600, x = Math.round((hash(i + 7) * 960 + t * 9 + Math.sin(t * 1.6 + s) * 14) % 980), turn = Math.floor(t * 4 + s) % 3; if (this.seenAt(x, y, 4)) rect(fall[s > 5 ? 0 : 1], 1, x, Math.round(y), turn ? 3 : 1, turn === 1 ? 1 : 2); }
    if (data.rain && !this.still) {
      const c = cornerOf(this.scene.cameras.main);
      for (let i = 0; i < 60; i++) { const q = t * 1.6 + hash(i), age = q % 1, n = Math.floor(q), x = Math.round(c.x + hash(i * 3 + n) * VIEW.w), y = Math.round(c.y + hash(i * 7 + n) * VIEW.h); if (age < 0.5) rect(0xb8f0e0, 0.34, x, y - Math.round((0.5 - age) * 120), 1, 6); else rect(0xb8f0e0, (1 - age) * 0.9, x - 2, y + 5, 5, 1); }
    }
  }
}
