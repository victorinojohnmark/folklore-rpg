import * as Phaser from 'phaser';
import type { AreaId } from '../data/areas';
import { DUNGEON_LOOKS, MIST, ROOM_AIR, THICK, WAITERS } from '../data/roomLooks';
import { foeSheet } from '../entities/Foe';
import { artKey, loadSheet } from './art';
import { calm } from './calm';
import type { Direction } from './movement';
import { cornersTexture, Dots, glowTexture, middleOf, mistTexture, type Kind } from './painted';
import { cornerOf, pin, VIEW } from './screen';
import { Sign } from './signs';

/** The painted rooms of the dungeons. Made by tools/new-art.mjs from the approved previews. The rules of the puzzles stay in ExplorationScene. */
type Placed = [kind: string, n: number, x: number, y: number];
type Spot = [number, number, number?];
interface RoomData {
  /** The floor for each height of the water, from low to high. */
  heights: string[]; stands: Placed[]; items: Record<string, Placed>;
  /** Wet tiles: x, y, and how high the water must be to reach them. */
  wet: [number, number, number][];
  look: { sap?: Spot; pearl?: Spot; crest?: Spot; spiral?: Spot; swirl?: Spot; croc?: Spot; well?: Spot; clear?: number; seal?: Spot; quiet?: Spot; silver?: [number, number, number]; sky?: number; lush?: number; shaft?: Spot; pools?: number[][] };
}
interface DungeonData { kinds: Record<string, Kind>; rooms: Record<string, RoomData> }

const PREFIXES = ['cave', 'tree', 'coral', 'roots', 'temple', 'lungga'];
export const sheetOf = (area: string) => area.split('-')[0];
export const isRoom = (area: string) => area.includes('-') && PREFIXES.includes(sheetOf(area));
const floorKey = (area: string, height: string) => `room-${area}${height}`, dataKey = (name: string) => `rooms-${name}-data`;

/** The shared pieces of a dungeon, then the floors of one room. */
export function loadRoom(scene: Phaser.Scene, area: string) {
  const name = sheetOf(area), before = scene.load.path;
  loadSheet(scene, 'rooms', `room-${name}`);
  scene.load.setPath('assets/art/rooms');
  const floors = (data: DungeonData) => {
    scene.load.setPath('assets/art/rooms');
    for (const h of [...data.rooms[area].heights, ...(area === 'lungga-deep' ? ['-open'] : [])]) if (!scene.textures.exists(floorKey(area, h))) scene.load.image(floorKey(area, h), `${area}${h}.png`);
    scene.load.path = before;
  };
  if (scene.cache.json.exists(dataKey(name))) floors(scene.cache.json.get(dataKey(name)));
  else {
    scene.load.json(dataKey(name), `${name}.data.json`);
    scene.load.once(`filecomplete-json-${dataKey(name)}`, (_key: string, _type: string, data: DungeonData) => floors(data));
  }
  scene.load.path = before;
}

const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const wrap = (v: number, m: number) => ((v % m) + m) % m;
/** Fire that throws sparks, and how high above the floor it burns. */
const FLAMES: Record<string, number> = { torch: 44, campfire: 15, lampon: 40, candle: 14, ash: 24 };
/** These lie on the floor. */
const FLAT = new Set(['plate']);
/** What the player read since the game was opened. */
const READ = new Set<string>();
/** In this room everything above the line is behind a false wall. */
const HIDDEN_Y = 96;

/** One painted thing in a room. Things to use are signs, so they never look like the floor. */
export class Piece {
  readonly sign: Sign | null = null;
  private readonly image: Phaser.GameObjects.Image | null = null;
  private lights: { image: Phaser.GameObjects.Image; dx: number; dy: number; flame: boolean; warm: boolean }[] = [];
  private shown = true;

  constructor(private readonly room: Room, public kind: string, public n: number, public x: number, public y: number, sign: boolean) {
    const { scene, key } = room, depth = FLAT.has(kind) ? 1.45 : 10 + y * 0.001, { shade = 0 } = room.kind(kind);
    if (sign) this.sign = new Sign(scene, key, this.frame, x, y, middleOf(room.kind(kind)), depth, Math.max(8, shade));
    else this.image = scene.add.image(Math.round(x), Math.round(y), key, this.frame).setOrigin(...middleOf(room.kind(kind))).setDepth(depth);
    this.addLights();
  }

  get frame() { return `${this.kind}${this.n}`; }
  get visible() { return this.shown; }

  private addLights() {
    for (const { image } of this.lights) image.destroy();
    this.lights = (this.room.kind(this.kind).light ?? []).map(([dx, dy, r, color, flame]) => ({
      dx, dy, flame: !!flame, warm: color === 'fire',
      image: this.room.scene.add.image(this.x + dx, this.y + dy, color === 'fire' ? 'lamp-glow' : this.room.cold).setBlendMode(Phaser.BlendModes.ADD).setDepth(24.5).setScale(r / 64).setVisible(this.shown),
    }));
  }

  show(kind: string, n = 0) {
    if (kind === this.kind && n === this.n) return;
    const other = kind !== this.kind;
    this.kind = kind; this.n = n;
    this.sign?.show(this.room.key, this.frame);
    this.image?.setFrame(this.frame).setOrigin(...middleOf(this.room.kind(kind)));
    if (other) this.addLights();
  }

  moveTo(x: number, y: number) {
    this.x = x; this.y = y;
    this.sign?.moveTo(x, y);
    this.image?.setPosition(x, y);
    for (const { image, dx, dy } of this.lights) image.setPosition(x + dx, y + dy);
  }

  setVisible(shown: boolean) {
    this.shown = shown;
    this.sign?.setVisible(shown);
    this.image?.setVisible(shown);
    for (const { image } of this.lights) image.setVisible(shown);
  }

  update(hero: Direction, time: number, wind: number, still: boolean) {
    const [w, u] = this.room.kind(this.kind).box, hide = u > 54 && hero.y < this.y - 3 && hero.y > this.y - u + 14 && Math.abs(hero.x - this.x) < w * 0.8;
    (this.sign ?? this.image)?.setAlpha(hide ? 0.55 : 1);
    for (const { image, flame, warm } of this.lights) image.setAlpha((flame ? 0.7 : 0.4) * (still ? 1 : warm ? (0.88 + 0.12 * Math.sin(Math.floor(time * 9) * 1.9 + this.x)) * (1 - wind * 0.4) : 0.75 + 0.25 * Math.sin(time * 1.2 + this.x)));
  }

  destroy() {
    this.room.forget(this);
    this.sign?.destroy();
    this.image?.destroy();
    for (const { image } of this.lights) image.destroy();
  }
}

/** A path of moonlight, in units, and whether a stone eye sees it. */
export interface Beam { path: Direction[]; hit: boolean }
interface Smoke { x: number; y: number; w: number; h: number; left: number; blown: boolean }
interface Raft { x: number; y: number; w: number; level: number; wood: Phaser.GameObjects.Image; sunk: Phaser.GameObjects.Image }

export class Room {
  readonly name: string;
  readonly key: string;
  readonly cold: string;
  /** Boxes that nobody can walk through, besides the walls of the map. */
  readonly blocks: { x: number; y: number; w: number; h: number }[];
  /** Pictures on the walls and other things to look at. They sparkle until the player read them. */
  private readonly looks: { x: number; y: number; read: boolean; big: boolean }[] = [];
  /** The plates on the floor still wait for their stones. */
  platesWait = false;
  /** Something to use that has no picture of its own gets gold corners. */
  private aim: { x: number; y: number; big: boolean } | null = null;
  beams: Beam[] = [];
  /** How thick the mist is: 1 is as painted. */
  mist = 1;

  private readonly data: DungeonData;
  private readonly here: RoomData;
  private readonly look: (typeof DUNGEON_LOOKS)[string];
  private readonly still = calm();
  private readonly pieces: Piece[] = [];
  private readonly behind: Piece[] = [];
  private readonly floors: Phaser.GameObjects.Image[];
  private readonly rafts: Raft[] = [];
  private readonly smokes: Smoke[] = [];
  private readonly waiting = new Map<string, () => void>();
  private readonly waiters: ((time: number, hero: Direction) => void)[] = [];
  private readonly veils: { image: Phaser.GameObjects.TileSprite; speed: number; up: number; alpha: number }[];
  private readonly flyers: Phaser.GameObjects.Image[];
  private readonly heart: { image: Phaser.GameObjects.Image; q: number; tall: number; beat: number } | null;
  private readonly ends: Phaser.GameObjects.Image[] = [];
  private readonly low: Dots;
  private readonly high: Dots;
  private readonly front: Phaser.GameObjects.Graphics;
  private readonly shine: Phaser.GameObjects.Graphics;
  private readonly shades: Phaser.GameObjects.Graphics;
  /** Shows how high the water is, where a wheel can change it. */
  private readonly gauge: Phaser.GameObjects.Graphics | null = null;
  private readonly heaven: Dots | null = null;
  private readonly mirror: { canvas: Phaser.Textures.CanvasTexture; image: Phaser.GameObjects.Image } | null = null;
  private readonly width: number;
  private readonly height: number;
  private level: number;
  private time = 0;
  /** Wind from the fan: 1 at first, then it dies down. */
  private wind = 0;
  private lift = 1;
  private spark: { from: Direction; to: Direction; at: number } | null = null;
  private rung: { x: number; y: number; at: number } | null = null;

  constructor(readonly scene: Phaser.Scene, readonly area: AreaId, level: number, private readonly secretShut: boolean) {
    this.name = sheetOf(area); this.key = artKey(`room-${this.name}`); this.cold = `cold-${this.name}`; this.level = level;
    this.data = scene.cache.json.get(dataKey(this.name)); this.here = this.data.rooms[area];
    const { look: at, stands, heights } = this.here, own = this.look = DUNGEON_LOOKS[this.name], graphics = (depth: number) => scene.add.graphics().setDepth(depth);
    glowTexture(scene, 'lamp-glow', '255,160,70'); glowTexture(scene, this.cold, own.cold);
    mistTexture(scene, `mist-${this.name}`, own.mist); cornersTexture(scene, `corners-${this.name}`, own.corners);

    this.floors = heights.map((h, i) => scene.add.image(0, 0, floorKey(area, h)).setOrigin(0).setDepth(i * 0.001));
    ({ width: this.width, height: this.height } = this.floors[0]);
    if (area === 'lungga-deep') { this.lift = secretShut ? 0 : 1; this.floors.push(scene.add.image(0, 0, floorKey(area, '-open')).setOrigin(0).setDepth(0.01).setAlpha(this.lift)); }
    this.shades = graphics(2.1); this.low = new Dots(graphics(1.5)); this.high = new Dots(graphics(25.5)); this.front = graphics(23.5); this.shine = graphics(24.4).setBlendMode(Phaser.BlendModes.ADD);
    for (const [kind, n, x, y] of stands) {
      const hidden = secretShut && y < HIDDEN_Y, piece = this.add(kind, n, x, y, false);
      if (hidden) { piece.setVisible(false); this.behind.push(piece); }
    }
    this.drawShades();
    const thick = THICK[this.name];
    this.blocks = stands.filter(([kind]) => thick[kind]).map(([kind, , x, y]) => ({ x: x - thick[kind], y: y - 9, w: thick[kind] * 2, h: 13 }));

    const air = ROOM_AIR[area];
    if (air?.tint) pin(scene.add.rectangle(-4, -4, VIEW.w + 8, VIEW.h + 8, air.tint[0], air.tint[1]).setOrigin(0).setDepth(23));
    pin(scene.add.image(0, 0, `corners-${this.name}`).setOrigin(0).setDepth(26.5));
    this.veils = [[6, 0.6, 0], [-4, 0.5, 70]].map(([speed, alpha, up]) => ({ speed, up, alpha, image: pin(scene.add.tileSprite(-4, -4, VIEW.w + 8, VIEW.h + 8, `mist-${this.name}`).setOrigin(0).setDepth(26)) }));

    const heart = at.sap ?? at.pearl ?? at.crest ?? at.spiral ?? at.swirl ?? at.croc ?? at.well ?? at.seal, strong = at.sap ? 0.6 : at.pearl ? 0.4 : 0.48;
    const q = at.sap ? 84 : at.croc ? 84 : at.well ? 46 : at.seal ? (at.seal[2] ?? 70) * 0.6 : 74;
    this.heart = heart ? { q, tall: 0.7, beat: at.sap ? 7 : 5, image: scene.add.image(heart[0], heart[1], at.sap ? 'lamp-glow' : this.cold).setBlendMode(Phaser.BlendModes.ADD).setDepth(24.5).setAlpha(strong) } : null;
    if (at.clear) scene.add.image(240, 100, this.cold).setBlendMode(Phaser.BlendModes.ADD).setDepth(24.5).setAlpha(0.5).setScale(110 / 64, 66 / 64);
    const flying = this.name === 'cave' ? 'bat' : this.name === 'coral' && this.here.wet.length ? 'jelly' : null;
    this.flyers = flying ? Array.from({ length: flying === 'jelly' ? (area === 'coral-pearl' ? 8 : 5) : area === 'cave-nest' ? 5 : 2 }, (_, i) => scene.add.image(0, 0, this.key, `${flying}${i % 2}`).setOrigin(...middleOf(this.kind(flying))).setDepth(25.4).setVisible(false)) : [];

    if (heights.length > 2) this.gauge = pin(scene.add.graphics().setPosition(VIEW.w - 27, 108).setDepth(28));
    if (at.sky && this.name === 'tree') { this.paintSky(); this.heaven = new Dots(graphics(-2)); }
    if (at.silver) {
      const [x, y, r] = at.silver, key = 'silver-floor';
      if (scene.textures.exists(key)) scene.textures.remove(key);
      const canvas = scene.textures.createCanvas(key, r * 4, Math.ceil(r * 2.32))!;
      this.mirror = { canvas, image: scene.add.image(x, y, key).setScale(0.5).setDepth(1.6) };
    }
    this.showWater();
  }

  kind(name: string) { return this.data.kinds[name]; }
  forget(piece: Piece) { Phaser.Utils.Array.Remove(this.pieces, piece); Phaser.Utils.Array.Remove(this.behind, piece); this.drawShades(); }

  add(kind: string, n: number, x: number, y: number, sign: boolean) {
    const piece = new Piece(this, kind, n, x, y, sign);
    this.pieces.push(piece);
    return piece;
  }
  /** Something to use. Behind a false wall it stays hidden until the wall falls. */
  item(kind: string, n: number, x: number, y: number) {
    const piece = this.add(kind, n, x, y, true);
    if (this.secretShut && this.lift < 1 && y < HIDDEN_Y) { piece.setVisible(false); this.behind.push(piece); }
    return piece;
  }
  /** What the painter put at an object of the map. */
  itemAt(type: string, name: string, x: number, y: number) {
    const found = this.here.items[`${type}:${name}@${Math.round(x)},${Math.round(y)}`];
    return found ? this.item(...found) : null;
  }

  /** The campfire at this place, if there is one. */
  fireAt(x: number, y: number) { return this.pieces.find((p) => p.kind === 'campfire' && Math.hypot(p.x - x, p.y - y) < 14) ?? null; }
  /** Something to look at. Call the result when the player read it. */
  addLook(x: number, y: number, big: boolean) {
    const id = `${this.area}:${x},${y}`, look = { x, y, big, read: READ.has(id) };
    this.looks.push(look);
    return () => { look.read = true; READ.add(id); };
  }
  /** Gold corners for something to use that has no picture of its own. */
  pointAt(target: Direction | null) { this.aim = target && { x: target.x, y: target.y, big: this.looks.some((l) => l.big && l.x === target.x && l.y === target.y) }; }

  private drawShades() {
    this.shades.clear().fillStyle(0x0c0818, 0.36);
    for (const { kind, sign, visible, x, y } of this.pieces) { const { shade } = this.kind(kind); if (shade && !sign && visible) this.shades.fillEllipse(x, y, shade * 2.3, shade * 0.68, 24); }
  }

  /** The false wall is gone: shows everything behind it. */
  openSecret(ms: number) {
    this.scene.tweens.addCounter({ from: 0, to: 1, duration: ms, onUpdate: (t) => { this.lift = t.getValue()!; this.floors.at(-1)!.setAlpha(this.lift); } });
    for (const piece of this.behind.splice(0)) piece.setVisible(true);
    this.drawShades();
  }

  // ---- Water ----

  setWater(level: number, ms: number) {
    if (!ms || this.still) { this.level = level; return this.showWater(); }
    this.scene.tweens.addCounter({ from: this.level, to: level, duration: ms, onUpdate: (t) => { this.level = t.getValue()!; this.showWater(); } });
  }
  private showWater() {
    if (this.here.heights.length < 2) return;
    const base = Math.min(Math.floor(this.level), this.here.heights.length - 2), k = Math.round((this.level - base) * 8) / 8;
    this.here.heights.forEach((_, i) => this.floors[i].setVisible(i === base || i === base + 1).setAlpha(i === base + 1 ? k : 1));
  }
  /** A raft or log that carries the player only when the water is at `level`. */
  addRaft({ x, y, width }: { x: number; y: number; width: number }, level: number) {
    const kind = this.name === 'roots' ? 'logs' : 'raft', frame = `${kind}${kind === 'raft' && width > 50 ? 1 : 0}`, image = () => this.scene.add.image(x + width / 2, y, this.key, frame).setOrigin(...middleOf(this.kind(kind)));
    this.rafts.push({ x, y, w: width, level, sunk: image().setDepth(1.7).setTint(this.look.sunk!), wood: image().setDepth(1.71) });
  }
  /** Rings that run over the floor, from a horn or a wheel. */
  ring(x: number, y: number) { this.rung = { x, y, at: 0 }; }

  // ---- Smoke, sparks and creatures ----

  /** Smoke that fills a way. Call the result to blow it away. */
  addSmoke(x: number, y: number, w: number, h: number) {
    const smoke: Smoke = { x, y, w, h, left: 1, blown: false };
    this.smokes.push(smoke);
    return () => { smoke.blown = true; };
  }
  blow() { this.wind = 1; }
  /** A flame that flies from lamp to lamp. */
  fly(from: Direction, to: Direction, ms: number, then: () => void) {
    const spark = this.spark = { from, to, at: 0 };
    this.scene.tweens.add({ targets: spark, at: 1, duration: ms, onComplete: () => { this.spark = null; then(); } });
  }

  /** Shows the creatures of a fight until it is won. */
  addWaiting(fight: string, sprite: string, tint = 0xffffff) {
    const all = (WAITERS[fight] ?? []).map(({ x, y, scale, frames: [first, many, speed], breath = 0, wide = 0.2, sprite: own }, i) => {
      const key = artKey(foeSheet(own ?? sprite)), image = this.scene.add.image(x, y, key, String(first)).setDepth(10 + y * 0.001).setTint(tint).setScale(scale);
      const size = this.scene.textures.getFrame(key, String(first)).realWidth, shade = this.scene.add.ellipse(x, y, size * scale * wide * 2, size * scale * wide * 0.6, 0x0c0818, 0.45).setDepth(2.2);
      const live = (time: number, hero: Direction) => {
        const frame = String(first + (this.still ? 0 : Math.floor(time * speed + i * 5) % many)), f = this.scene.textures.getFrame(key, frame), foot = f.y + f.cutHeight;
        image.setFrame(frame).setOrigin(0.5, foot / f.realHeight).setFlipX(hero.x < x).setScale(scale, scale * (1 + (this.still ? 0 : Math.sin(time * 2) * breath)));
      };
      this.waiters.push(live);
      live(0, { x: 0, y: 0 });
      return { live, image, shade };
    });
    this.waiting.set(fight, () => all.forEach(({ live, image, shade }) => {
      Phaser.Utils.Array.Remove(this.waiters, live);
      this.scene.tweens.add({ targets: [image, shade], alpha: 0, duration: 500, onComplete: () => { image.destroy(); shade.destroy(); } });
    }));
  }
  /** The fight is won. */
  sendAway(fight: string) { this.waiting.get(fight)?.(); this.waiting.delete(fight); }

  // ---- Every frame ----

  private circle(d: Dots, x: number, y: number, a: number, b: number, color: number, alpha: number) {
    if (alpha > 0.02 && a > 0.5) d.g.lineStyle(1, color, alpha).strokeEllipse(x, y, a * 2, b * 2, 28);
  }

  update(hero: Direction, ms: number, sprite?: Phaser.GameObjects.Sprite) {
    const s = Math.min(ms, 100) / 1000, cam = cornerOf(this.scene.cameras.main);
    this.time += s;
    this.wind = Math.max(0, this.wind - s * 0.8);
    const { time, still, wind } = this;
    for (const piece of this.pieces) piece.update(hero, time, wind, still);
    for (const live of this.waiters) live(time, hero);
    this.lowDots(cam);
    this.front.clear();
    this.drawSmoke(s);
    this.drawShine(cam);
    this.highDots(cam, hero);
    this.moveFlyers(cam, hero);
    this.drawSky();
    this.drawGauge();
    if (sprite) this.drawMirror(hero, sprite);
    if (this.heart) { const { image, q, tall, beat } = this.heart, r = q + (still ? 0 : Math.sin(time * 1.3) * beat); image.setScale(r / 64, (r * tall) / 64); }
    const mist = (ROOM_AIR[this.area]?.mist ?? MIST[this.name]) * this.mist;
    for (const { image, speed, up, alpha } of this.veils) image.setAlpha(Math.min(1, alpha * mist)).setTilePosition(Math.round(cam.x + (still ? 0 : time * speed)), Math.round(cam.y - up));
  }

  private drawGauge() {
    const { gauge: g, level, time, still } = this;
    if (!g) return;
    const up = 8 + Math.round(level * 13);
    g.clear().fillStyle(0x061216, 0.85).fillRect(0, 0, 18, 44).fillStyle(0x0c3038).fillRect(3, 3, 12, 38).fillStyle(0x2c98a0).fillRect(3, 41 - up, 12, up).fillStyle(0xa8ffe0);
    for (let i = 0; i < 12; i++) g.fillRect(3 + i, 41 - up + (still ? 0 : Math.round(Math.sin(time * 3 + i * 0.9) * 0.8)), 1, 1);
    g.fillStyle(0xffe48a);
    for (let i = 0; i < 3; i++) { const on = Math.round(level) === i; g.fillRect(on ? 0 : 1, 32 - i * 13, on ? 5 : 3, 2); }
  }

  private lowDots(cam: Direction) {
    const { low, time, still, area, level, look, here: { look: at, wet } } = this;
    low.g.clear();
    for (const { x, y, w, level: own, wood, sunk } of this.rafts) { // up with the water, and under it when the water is too high
      const off = level - own, fit = Math.max(0, 1 - Math.abs(off) * 1.6), bob = still ? 0 : Math.round(Math.sin(time * 1.6 + x) * fit), top = y + 1 + (off < 0 ? Math.round(Math.min(1, -off) * 6) : 0) + bob;
      low.color = 0x04141c; low.alpha = 0.45 * (off > 0 ? fit : 1); low.rect(x, top + 5, w, 32);
      sunk.setY(top).setAlpha(off > 0 ? Math.max(0.34, fit) : 1); wood.setY(top).setAlpha(Math.round(fit * 8) / 8);
      if (!still && fit > 0.9) this.circle(low, x + w / 2, y + 18, w / 2 + 4 + Math.sin(time * 1.6) * 2, 20, look.ring!, 0.33);
    }
    if (this.platesWait) for (const { kind, x, y } of this.pieces) if (kind === 'plate') { const k = still ? 0.5 : 0.5 + 0.5 * Math.sin(time * 2 + x); low.g.lineStyle(1, 0xffe48a, 0.35 + k * 0.55).strokeRect(x - 9.5, y - 9.5, 19, 19).lineStyle(1, 0xffe48a, (1 - k) * 0.4).strokeRect(x - 12.5, y - 12.5, 25, 25); }
    if (this.rung) { this.rung.at += still ? 1 : 0.018; const { x, y, at: k0 } = this.rung; for (let i = 0; i < 4; i++) { const k = k0 * 1.5 - i * 0.16; if (k > 0 && k < 1) this.circle(low, x, y - 4, 8 + k * 230, 5 + k * 134, i % 2 ? 0xffffff : look.ring ?? 0xffffff, (1 - k) * 0.9); } if (k0 > 1.1) this.rung = null; }
    if (still) return;
    const pulse = (p: Spot | undefined, color: number, from: number, more: number, speed: number, strong: number) => { if (p) for (let i = 0; i < 2; i++) { const k = (time * speed + i / 2) % 1, a = from + k * more; this.circle(low, p[0], p[1], a, a * 0.58, color, (1 - k) * strong); } };
    pulse(at.sap, 0xffb050, 38, 80, 0.22, 0.45); pulse(at.pearl ?? at.spiral ?? at.swirl, 0xa8f0ff, 26, 66, 0.2, 0.5); pulse(at.crest, 0xff9c9c, 26, 66, 0.2, 0.5); pulse(at.croc, 0x90ffd8, 26, 70, 0.16, 0.45); pulse(at.well, 0x90ffd8, 26, 24, 0.16, 0.45);
    const seal = at.seal ?? at.quiet; if (seal) { const r = seal[2] ?? 70; pulse(seal, 0xd8e4ff, r * 0.3, r * 0.7, 0.14, 0.5); }
    if (area === 'cave-hall') for (let i = 0; i < 3; i++) { const k = (time * 0.25 + i / 3) % 1; this.circle(low, 240, 146, 8 + k * 120, 4 + k * 67, 0xa49cff, (1 - k) * 0.4); }
    if (area === 'cave-cross') { const k = (time * 0.3) % 1; this.circle(low, 288, 214, 10 + k * 56, 6 + k * 31, 0xb8b0ff, (1 - k) * 0.5); }
    // Water falls from the roof into every pool.
    for (const [i, [x, y]] of (at.pools ?? []).flatMap(([a, b]) => [[a - 9, b - 1], [a + 10, b + 3]]).entries()) { const k = (time * 0.34 + hash(i + 3) * 7) % 1; if (k < 0.16) { low.color = 0xa8d8f0; low.alpha = 0.8; low.rect(x, y - (0.16 - k) * 700, 1, 4); } else if (k < 0.5) this.circle(low, x, y, (k - 0.16) * 44, (k - 0.16) * 19, 0xa8d8f0, 0.7 - k * 1.3); }
    // Light plays on the water, and bubbles come up.
    const surface = wet.filter(([, , from]) => level > from - 0.4), { glints, ring } = look;
    if (glints && surface.length) {
      for (let i = 0; i < Math.min(70, surface.length); i++) { const beat = time * 0.5 + hash(i + 7), p = surface[Math.floor(hash(i + Math.floor(beat) * 31) * surface.length)], k = beat % 1, w = 2 + Math.round(Math.sin(k * Math.PI) * 6); low.alpha = Math.sin(k * Math.PI) * 0.7; low.color = glints[i % 3 ? 0 : 1]; low.rect(Math.round(p[0] + hash(i) * 8 - 4 - w / 2 + Math.sin(time + i) * 2), Math.round(p[1] + hash(i + 3) * 12 - 6), w, 1); }
      for (let i = 0; i < 12; i++) { const beat = time * 0.6 + hash(i + 60), p = surface[Math.floor(hash(i + 90 + Math.floor(beat) * 17) * surface.length)], k = beat % 1; this.circle(low, p[0], p[1], 1 + k * 7, 0.6 + k * 4, ring!, (1 - k) * 0.55); }
    }
    if (look.drops) for (let i = 0; i < 9; i++) { const beat = time * 0.45 + hash(i + 33), n = Math.floor(beat), k = beat % 1, x = Math.round(cam.x + hash(i + n * 13) * VIEW.w), y = cam.y + 60 + hash(i + n * 29) * 180; if (x < 24 || x > this.width - 24 || y > this.height - 24) continue; if (k < 0.3) { low.alpha = 0.7; low.color = look.drops; low.rect(x, Math.round(y - (0.3 - k) * 260), 1, 4); } else if (k < 0.7) this.circle(low, x, y, (k - 0.3) * 18, (k - 0.3) * 9, look.drops, (0.7 - k) * 1.6); }
    if (surface.length > 12 && this.name === 'roots') for (let i = 0; i < 2; i++) { // eyes open in the dark water, and look at you
      const beat = time * 0.11 + i * 0.5 + hash(i), [x, y] = surface[Math.floor(hash(i + 11 + Math.floor(beat) * 7) * surface.length)], k = beat % 1; if (k > 0.55 || this.rafts.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + 32)) continue;
      const up = Math.min(1, Math.sin((k / 0.55) * Math.PI) * 2); low.alpha = up * 0.8; low.color = 0x0a2420; low.rect(x - 7, y - 1, 15, 3); low.rect(x - 6, y - 3, 4, 3); low.rect(x + 3, y - 3, 4, 3);
      if (Math.floor(time * 2.3 + i) % 7) { low.color = 0xffe060; low.alpha = up; low.rect(x - 5, y - 2, 2, 1); low.rect(x + 4, y - 2, 2, 1); } this.circle(low, x, y, 10 + k * 8, 4 + k * 3, 0xa0f0d0, up * 0.4);
    }
  }

  private drawSmoke(s: number) {
    const { front, time, look: { smoke: colors = [0x8c84a0, 0xb0a8bc, 0x6c6484] } } = this, palms = this.area === 'lungga-palms';
    const puff = (i: number, x: number, y: number, r: number, a: number) => { if (a > 0.02) front.fillStyle(colors[i % 3], a).fillCircle(Math.round(x), Math.round(y), Math.round(r)); };
    if (palms) for (let i = 0; i < 16; i++) { const k = (time * 0.09 + i / 16) % 1; puff(i, 300 + Math.sin(k * 5 + i) * 5 + k * 26, 116 - k * 84, 2 + k * 7, Math.sin(k * Math.PI) * 0.3); } // the old fire still smokes
    for (const q of this.smokes) {
      if (q.blown) q.left -= s * 0.8;
      if (q.left <= 0) continue;
      const gone = q.left, away = (i: number) => (1 - gone) * 90 * (0.5 + hash(i)), tall = q.h - 32;
      if (palms) for (let i = 0; i < 60; i++) puff(i, 392 + hash(i + 5) * 74 + Math.sin(time * 0.5 + i) * 5 + away(i) * 0.3, 196 + hash(i + 9) * 52 + Math.sin(time * 0.4 + i * 2) * 3 - away(i), 7 + hash(i + 2) * 7, 0.32 * gone);
      for (let i = 0; i < 30; i++) { const k = (time * 0.12 + hash(i)) % 1; puff(i, q.x + q.w / 2 + (hash(i + 5) - 0.5) * (q.w + 8) + Math.sin(time * 0.7 + i) * 4 + away(i), q.y + q.h + 3 - k * (40 + Math.max(0, tall)) - hash(i + 9) * 8, 5 + hash(i + 2) * 6, Math.sin(k * Math.PI) * 0.5 * gone); }
    }
    this.smokes.splice(0, this.smokes.length, ...this.smokes.filter((q) => q.left > 0));
  }

  /** Light that falls from above, and moonlight that runs from mirror to mirror. */
  private drawShine(cam: Direction) {
    const { shine: g, time, still, area, look: { shafts }, here: { look: at } } = this, breath = still ? 1 : 0.85 + 0.15 * Math.sin(time * 0.8), p = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
    g.clear();
    const shaft = (x: number, y: number, top: number, bottom: number, a: number) => { for (const [k, q] of [[1, 0.5], [0.72, 0.6], [0.42, 0.7]]) { const base = Array.from({ length: 13 }, (_, i) => p(x + Math.cos((i / 12) * Math.PI) * bottom * k, y + Math.sin((i / 12) * Math.PI) * bottom * 0.5 * k)); g.fillStyle(0xa8b0ff, a * q).fillPoints([p(x - top * k, 0), p(x + top * k, 0), ...base], true); } };
    if (at.shaft) shaft(at.shaft[0], at.shaft[1] + 2, 16, 42, 0.2 * breath);
    if (area === 'cave-boss') shaft(240, 142, 14, 46, 0.13 * breath);
    if (shafts) for (let i = 0; i < 4; i++) { const x = cam.x + hash(i + 4) * 440 + (still ? 0 : Math.sin(time * 0.25 + i * 2) * 16), w = 18 + hash(i) * 26; g.fillStyle(shafts, 0.05 + (still ? 0 : 0.025 * Math.sin(time * 0.6 + i))).fillPoints([p(x, cam.y), p(x + w, cam.y), p(x + w - 70, cam.y + VIEW.h), p(x - 90, cam.y + VIEW.h)], true); }
    const line = (up: number, wide: number, color: number, alpha: number) => { g.lineStyle(wide, color, alpha); for (const { path } of this.beams) g.strokePoints(path.map((t) => p(t.x, t.y - up))); };
    const beat = still ? 1 : 0.9 + 0.1 * Math.sin(time * 2.4);
    if (this.beams.length) { line(-4, 15, 0x3c5cb0, 0.2); line(-4, 8, 0x5c84d8, 0.2); line(14, 10, 0x4a78d8, 0.26 * beat); line(14, 6, 0x8cb8ff, 0.38 * beat); line(14, 2, 0xf4faff, 0.95); }
    this.beams.forEach(({ path, hit }, n) => {
      const end = path[path.length - 1], q = hit ? 34 : 15, image = (this.ends[n] ??= this.scene.add.image(0, 0, this.cold).setBlendMode(Phaser.BlendModes.ADD).setDepth(24.5));
      image.setPosition(end.x, end.y - 14).setScale(q / 64).setAlpha(hit ? 0.9 : 0.6);
      for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], many = Math.hypot(b.x - a.x, b.y - a.y) / 13; for (let j = 0; j < many; j++) { const k = (hash(j + i * 17) + (still ? 0 : time * (0.02 + hash(j) * 0.05))) % 1; g.fillStyle(j % 3 ? 0xc8dcff : 0xffffff, Math.sin(k * Math.PI) * 0.9).fillRect(Math.round(a.x + (b.x - a.x) * k + (hash(j + 5) - 0.5) * 9), Math.round(a.y + (b.y - a.y) * k - 14 + (hash(j + 9) - 0.5) * 9), 1, 1); } }
    });
    if (this.spark) { const { from, to, at: k } = this.spark; for (let i = 0; i < 6; i++) { const b = Math.max(0, k - i * 0.035), x = from.x + (to.x - from.x) * b, y = from.y + (to.y - from.y) * b - Math.sin(b * Math.PI) * 5, r = 5 - (i >> 1); if (!i) g.fillStyle(0xffa046, 0.25).fillCircle(x, y, 14).fillStyle(0xffa046, 0.3).fillCircle(x, y, 8); g.fillStyle(i < 2 ? 0xfff4c0 : i < 4 ? 0xffb040 : 0xe8602c, 1 - i * 0.14).fillRect(Math.round(x) - 2, Math.round(y) - 2, r, r); } }
  }

  private highDots(cam: Direction, hero: Direction) {
    const { high: d, time, still, area, wind, here: { look: at } } = this, air = ROOM_AIR[area]?.motes ?? this.look.motes;
    d.g.clear();
    for (const { kind, x, y, visible } of this.pieces) {
      const up = kind === 'sconce' ? (this.name === 'cave' ? 20 : 0) : kind === 'ash' && this.name === 'lungga' ? 8 : FLAMES[kind] ?? 0;
      if (up && visible) for (let i = 0; i < 4; i++) { const a = (time * 0.8 + i / 4 + hash(x)) % 1; d.alpha = 1 - a; d.color = a < 0.4 ? 0xffe08a : 0xe8662c; d.rect(Math.round(x + Math.sin(a * 7 + i * 2) * 4 + wind * a * 20), Math.round(y - up - a * 22), 1, 1); }
    }
    for (let i = 0; i < 26; i++) { const s = hash(i + 99) * 9, x = Math.round(cam.x + wrap(hash(i) * 520 + Math.sin(time * 0.3 + s) * 18 + wind * 60 - cam.x, 520) - 20), y = Math.round(cam.y + wrap(hash(i + 50) * 312 - time * 3 - cam.y, 312) - 20), k = Math.sin(time * 1.1 + s * 5); if (k < 0) continue; d.color = air[i % air.length]; d.alpha = k * 0.7; d.rect(x, y, 1, 1); if (area === 'cave-treasure' && k > 0.8) { d.rect(x - 1, y, 3, 1); d.rect(x, y - 1, 1, 3); } }
    const flies = this.name === 'tree' ? (area === 'tree-fireflies' ? 60 : area === 'tree-crown' || at.sky ? 16 : 7) : this.name === 'roots' ? (at.lush ? 34 : 14) : 0, green = this.name === 'roots';
    for (let i = 0; i < flies; i++) { const s = hash(i + 40) * 9, x = Math.round(cam.x + wrap(hash(i + 20) * VIEW.w + Math.sin(time * 0.4 + s) * 30 + wind * 40 - cam.x, VIEW.w)), y = Math.round(cam.y + 40 + wrap(hash(i + 70) * 210 + Math.cos(time * 0.5 + s * 2) * 18 - cam.y, 210)), k = Math.sin(time * 1.5 + s * 6); if (k < 0) continue; d.color = green ? 0x90ffc8 : 0xd8f070; d.alpha = k * 0.13; d.rect(x - 4, y - 4, 9, 9); d.alpha = k * 0.28; d.rect(x - 2, y - 2, 5, 5); d.alpha = k; d.color = green ? 0xeafff0 : 0xfbffb8; d.rect(x, y, 1, 1); }
    if (!still && (area === 'tree-wind' || area === 'tree-branch')) for (let i = 0; i < 16; i++) {
      const k = (time * (0.16 + hash(i) * 0.12) + hash(i + 3)) % 1, x = cam.x - 30 + k * 550, line = (q: number) => cam.y + 40 + hash(i + 8) * 200 + Math.sin(((q - cam.x + 30) / 550) * 9 + i) * 14;
      if (i % 2) { d.alpha = Math.sin(k * Math.PI) * 0.3; d.color = 0xf4e4d0; for (let j = 0; j < 26; j += 2) d.rect(Math.round(x - j), Math.round(line(x - j)), 2, 1); } else { d.alpha = 0.9; d.color = i % 4 ? 0xa4b050 : 0xc88c48; const turn = Math.floor(time * 7 + i) % 3; d.rect(Math.round(x), Math.round(line(x)), turn ? 3 : 1, turn === 1 ? 1 : 2); }
    }
    if (area === 'cave-nest' || area === 'tree-hollow') for (const [x, y, s] of [[60, 24, 1], [150, 22, 4], [420, 22, 2], [330, 24, 6]]) { const k = (time * 0.2 + hash(s)) % 1; if (k > 0.7 || Math.hypot(x - hero.x, y - hero.y) < 60) continue; d.alpha = 1; d.color = area === 'cave-nest' ? 0xff5848 : 0xffb030; d.rect(x, y, 2, 1); d.rect(x + 5, y, 2, 1); }
    if (area === 'lungga-deep' && this.lift < 1) for (let i = 0; i < 9; i++) { const k = (time * 0.55 + hash(i)) % 1; d.color = i % 3 ? 0xc8c8e8 : 0xffe0a0; d.alpha = Math.sin(k * Math.PI) * 0.75; d.rect(Math.round(132 + hash(i + 3) * 26 + Math.sin(k * 6 + i) * 5), Math.round(100 + k * 44), 1, k > 0.5 ? 1 : 3); } // wind from the false wall
    if (!still) for (const { kind, x, y, visible } of this.pieces) if (kind === 'honey' && visible) for (let i = 0; i < 3; i++) { const a = time * (1.3 + i * 0.3) + i * 2.1 + x, u = Math.round(x + Math.cos(a) * (10 + i * 3)), v = Math.round(y - 13 + Math.sin(a * 1.7) * 7); d.alpha = 1; d.color = 0x241420; d.rect(u, v, 2, 1); d.color = 0xffd858; d.rect(u + (Math.cos(a) > 0 ? 0 : 1), v, 1, 1); }
    if (at.sky && this.name === 'temple') { // on the roof the stars blink, and now and then one falls
      for (let i = 0; i < 40; i++) { const x = Math.round(hash(i + 3) * 480), y = Math.round(hash(i + 60) * 22), k = Math.sin(time * 1.6 + i * 2.3); if (k < 0.2) continue; d.alpha = k; d.color = i % 5 ? 0xe8eeff : 0xffe8a8; d.rect(x, y, 1, 1); if (k > 0.85 && i % 3 === 0) { d.rect(x - 1, y, 3, 1); d.rect(x, y - 1, 1, 3); } }
      const beat = time * 0.13, k = (beat % 1) * 7; if (k < 1 && !still) for (let j = 0; j < 16; j++) { d.alpha = (1 - j / 16) * (1 - k); d.color = 0xffffff; d.rect(Math.round(hash(Math.floor(beat)) * 300 + 60 + k * 120 - j * 2), Math.round(4 + k * 24 - j * 0.45), 2, 1); }
    }
    // Stars on things to read, and gold corners around what the player can use now.
    for (const { x, y, read } of this.looks) if (!read && !(this.aim && this.aim.x === x && this.aim.y === y)) {
      const cx = Math.round(x + 24), cy = Math.round(y - 12), at2 = (time * 0.42 + cx * 0.013 + cy * 0.029) % 1, k = still ? 0.6 : at2 > 0.5 ? 0 : Math.sin(at2 * 2 * Math.PI); if (k <= 0.05) continue;
      const r = Math.round(1 + k * 4), q = r >> 1; d.color = 0xffe48a; d.alpha = Math.min(1, k * 1.5); d.rect(cx - r, cy, r * 2 + 1, 1); d.rect(cx, cy - r, 1, r * 2 + 1); d.color = 0xffffff; d.rect(cx - q, cy, q * 2 + 1, 1); d.rect(cx, cy - q, 1, q * 2 + 1);
    }
    if (this.aim) { const { x, y, big } = this.aim, [w, h] = big ? [40, 26] : [31, 16], g = still ? 0 : Math.round(Math.sin(time * 5)); d.alpha = 1; for (const [o, color] of [[1, 0x080612], [0, 0xffe48a]]) { d.color = color; for (const p of [-1, 1]) for (const q of [-1, 1]) { const a = Math.round(x + p * (w + g)), b = Math.round(y + q * (h + g)); d.rect((p < 0 ? a : a - 7) - o, b - o, 8 + o * 2, 2 + o * 2); d.rect(a - o, (q < 0 ? b : b - 6) - o, 2 + o * 2, 8 + o * 2); } } }
  }

  /** Bats cross the cave. Jellyfish swim where the water is deep. */
  private moveFlyers(cam: Direction, hero: Direction) {
    const { flyers, time, still, area, level } = this;
    if (!flyers.length) return;
    if (this.name === 'cave') return flyers.forEach((bat, i) => { const k = (time * 0.045 + hash(i + area.length)) % 1; bat.setVisible(!still && k < 0.45).setFrame(`bat${Math.floor(time * 9 + i) % 2}`).setPosition(Math.round(cam.x + (i % 2 ? 1 - k / 0.45 : k / 0.45) * 540 - 30), Math.round(cam.y + 60 + hash(i + 7) * 90 + Math.sin(time * 3 + i * 2) * 9)); });
    const water = this.here.wet.filter(([, , from]) => level > from - 0.4);
    flyers.forEach((jelly, i) => {
      if (!water.length) return jelly.setVisible(false);
      const [px, py, from] = water[Math.floor(hash(i + 11) * water.length)], x = px + (still ? 0 : Math.sin(time * 0.3 + i * 2) * 4), y = py + 10 + (still ? 0 : Math.sin(time * 0.9 + i * 3) * 4);
      return jelly.setPosition(Math.round(x), Math.round(y)).setAlpha(from ? Math.max(0, level * 2 - 1) * 0.85 : 0.85).setVisible(!(Math.abs(x - hero.x) < 24 && Math.abs(y - hero.y) < 40) && !this.rafts.some((r) => x > r.x - 8 && x < r.x + r.w + 8 && y > r.y - 4 && y < r.y + 54));
    });
  }

  /** The night around the high branch: stars, the last moon, and clouds that pass far below. */
  private paintSky() {
    const key = 'branch-sky', { textures } = this.scene;
    if (!textures.exists(key)) {
      const t = textures.createCanvas(key, 480, 280)!, c = t.getContext();
      ['#141230', '#1a1638', '#241c42', '#30244c', '#403054'].forEach((color, i) => { c.fillStyle = color; c.fillRect(0, i * 56, 480, 56); for (let x = 0; x < 480; x += 2) if (i) c.fillRect(x, i * 56 - Math.round(hash(x + i * 700) * 7), 2, 8); });
      c.fillStyle = '#c8c4ff'; for (const q of [66, 52, 38]) { c.globalAlpha = 0.07; c.beginPath(); c.arc(411, 55, q, 0, 7); c.fill(); } c.globalAlpha = 1;
      for (const [q, color] of [[25, '#c8b48c'], [24, '#fff0c4']] as const) { c.fillStyle = color; for (let y = -q; y <= q; y++) { const w = Math.round(Math.sqrt(q * q - y * y)); c.fillRect(411 - w, 55 + y, w * 2, 1); } }
      c.fillStyle = '#e4d0a0'; for (const [x, y, q] of [[402, 47, 5], [418, 60, 6], [409, 68, 3], [420, 43, 3]]) { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
      t.refresh();
    }
    this.scene.add.image(0, 0, key).setOrigin(0).setDepth(-3);
  }
  private drawSky() {
    const d = this.heaven, { time } = this;
    if (!d) return;
    d.g.clear();
    for (let i = 0; i < 90; i++) { const k = 0.5 + 0.5 * Math.sin(time * 0.9 + i * 3), x = Math.floor(hash(i + 0.4) * 480), y = Math.floor(hash(i + 0.8) * 190); d.alpha = 0.25 + k * 0.7; d.color = i % 5 ? 0xe8e0ff : 0xffe0a0; d.rect(x, y, 1, 1); if (i % 13 === 0 && k > 0.8) { d.rect(x - 1, y, 3, 1); d.rect(x, y - 1, 1, 3); } }
    d.alpha = 1; for (const [n, y, speed, color] of [[0, 214, 3, 0x4a3c66], [1, 238, 6, 0x62507c], [2, 262, 10, 0x80688c]]) { d.color = color; for (let x = 0; x < 480; x += 4) { const u = x + time * speed + n * 300, v = Math.sin(u * 0.019) * 9 + Math.sin(u * 0.047 + n) * 5 + Math.abs(Math.sin(u * 0.09 + n * 2)) * 7; d.rect(x, Math.round(y - v), 4, 90); } }
  }

  /** Silver remembers everything: the floor of this room shows whoever stands on it, and what the shadow really is. */
  private drawMirror(hero: Direction, sprite: Phaser.GameObjects.Sprite) {
    if (!this.mirror) return;
    const { canvas } = this.mirror, c = canvas.getContext(), [mx, my, r] = this.here.look.silver!, W = canvas.width, H = canvas.height, left = mx * 2 - W / 2, top = my * 2 - H / 2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false; c.save();
    c.beginPath(); c.ellipse(W / 2, H / 2, (r - 8) * 2, (r - 8) * 1.16, 0, 0, 7); c.clip();
    // Each picture hangs upside down from its feet.
    const draw = (f: Phaser.Textures.Frame, x: number, y: number, ox: number, oy: number, scale: number, alpha: number, flip = false) => { c.save(); c.globalAlpha = alpha; c.translate(x * 2 - left, y * 2 - top); c.scale(flip ? -1 : 1, -1); c.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, (f.x - f.realWidth * ox) * scale, (f.y - f.realHeight * oy) * scale, f.cutWidth * scale, f.cutHeight * scale); c.restore(); };
    for (const piece of this.pieces) { if (piece.kind === 'sconce') continue; const [ox, oy] = middleOf(this.kind(piece.kind)); draw(this.scene.textures.getFrame(this.key, piece.frame), piece.x, piece.y, ox, oy, 2, 0.34); }
    const { frame } = sprite; draw(frame, hero.x, hero.y, sprite.originX, sprite.originY + (hero.y - sprite.y) / sprite.scaleY / frame.realHeight, sprite.scaleY * 2, 0.42, sprite.flipX);
    if (this.waiting.has('silent-shadow')) { const { x, y, scale, frames: [first, many, speed] } = WAITERS['silent-shadow'][0], f = this.scene.textures.getFrame(artKey(foeSheet('tikbalang')), String(first + (this.still ? 0 : Math.floor(this.time * speed) % many))); draw(f, x, y, 0.5, (f.y + f.cutHeight) / f.realHeight, scale * 2, 0.6, hero.x < x); }
    c.restore(); canvas.refresh();
  }
}
