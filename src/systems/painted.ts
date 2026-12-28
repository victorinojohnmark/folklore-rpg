import * as Phaser from 'phaser';
import { artKey, loadSheet } from './art';
import { calm } from './calm';
import type { Direction } from './movement';
import { cornerOf, pin, VIEW } from './screen';

/** Outdoor places that are painted, by day and by night. Made by tools/new-art.mjs from the approved previews. */
export const PAINTED = ['village', 'coast', 'swamp', 'mountain', 'ruins', 'sea', 'ulap', 'hidden-city'];
export const isPainted = (area: string) => PAINTED.includes(area) || area === 'forest';

export interface Kind { box: [number, number, number]; shade?: number; sway?: number; light?: [number, number, number, string, number?][] }
export interface Stand {
  kind: string; x: number; y: number; seed: number; link?: string;
  /** The line that decides what is in front, when it is not `y`. */
  line?: number;
  /** Its picture, when it does not come from the sheet of the map itself. */
  from?: { area: string; frame: string; kind: Kind };
}
/** What makes a wild forest different from a place that is painted in one piece. */
export interface Wild {
  /** Paints the floor near the camera, for at most this many milliseconds. */
  floor(x: number, y: number, budget: number): void;
  setNight(dark: number): void;
  /** The picture of a tree with the shadows of the trees in front of it. Null if nothing is in front. */
  deep(stand: Stand): [string, string] | null;
  forget(stand: Stand): void;
}
export interface PlaceData {
  world: { w: number; h: number }; dark: boolean; floors: string[]; kinds: Record<string, Kind>; stands: Stand[];
  pets: [string, number, number, number, number, number][];
  smoke: number[][]; sparks: number[][]; air: number[]; gulls: number; ghosts: number[][]; falls: number[][]; fog: number;
  road: number[][]; clouds: number[][]; ripples: number[][]; shore: number[][]; glints: number[][]; wet: string | null;
  wild?: Wild;
}
export const mapKey = (area: string, part: string) => artKey(`map-${area}-${part}`);

export function loadPainted(scene: Phaser.Scene, area: string) {
  if (scene.cache.json.exists(mapKey(area, 'data'))) return;
  const before = scene.load.path, whens = area === 'ruins' || area === 'hidden-city' ? ['night'] : ['day', 'night'];
  scene.load.setPath('assets/art/maps').json(mapKey(area, 'data'), `${area}.data.json`);
  for (const when of whens) {
    scene.load.atlas(mapKey(area, when), `${area}-${when}.png`, `${area}.json`);
    if (area !== 'forest') for (const floor of area === 'coast' ? ['ground', 'flood'] : area === 'ulap' ? ['ground', 'sky'] : ['ground']) scene.load.image(mapKey(area, `${floor}-${when}`), `${area}-${floor}-${when}.png`);
  }
  scene.load.path = before;
  loadSheet(scene, 'maps', 'common');
  if (area === 'forest') loadPainted(scene, 'swamp'); // the swamp is a part of it
}

type Image = Phaser.GameObjects.Image;
/** One part of a picture that moves with the wind. */
interface Slice { image: Image; x: number; y: number; power: number; wave: number }
interface Drawn { stand: Stand; kind: Kind; w: number; tall: number; day: Slice[]; night: Slice[]; lights: Light[]; open: boolean; seen: number; gone: boolean; shift: number; bend: number; dark: boolean; broken: Broken | null; x: number; y: number; index: number; shaded: [string, string] | null; near: boolean }
interface Light { image: Image; flame: boolean; moon: boolean }
/** How something looks before it is repaired. `posts` leaves only what stands at both ends. */
export interface Broken { angle?: number; tint?: number; crop?: [number, number]; posts?: boolean }
/** A thing on the map that the game can hide, move or change. */
export interface PaintedThing { x: number; y: number; origin: [number, number]; wide: number; hide(): void; show(): void; setAlpha(alpha: number): void; lift(units: number): void; breakIt(how: Broken): void; frame: { key: string; name: string } }

/** Things on the ground that nobody can walk through, as in the previews. */
const SMALL = new Set(['laundry', 'coop', 'dryfish', 'haystack', 'jars', 'panel', 'net', 'barrel', 'crate', 'log']);
const CLOTH: Record<string, number> = { flags: 14, laundry: 12, weavings: 16 };
/** These are drawn in front of everyone who stands on them. */
const LOW = new Set(['raft']);
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;
/** Night makes people a little blue. */
const mixTint = (from: number, to: number, k: number) => [16, 8, 0].reduce((all, s) => all | (Math.round(((from >> s) & 255) + (((to >> s) & 255) - ((from >> s) & 255)) * k) << s), 0);
export const nightTint = (dark: number, strong = false) => mixTint(0xffffff, strong ? 0xb8bbcd : 0xdedfe8, dark);

/** Small dots, drawn again for every frame. */
export class Dots {
  alpha = 1;
  color = 0xffffff;
  constructor(readonly g: Phaser.GameObjects.Graphics) {}
  rect(x: number, y: number, w: number, h: number) { if (this.alpha > 0.02) this.g.fillStyle(this.color, this.alpha).fillRect(x, y, w, h); }
}

export interface PaintedPlace {
  /** Draws only what is near the player, and makes trees and roofs see-through while the player is behind them. */
  update(player: Direction, ms: number, free?: (x: number, y: number) => boolean): void;
  /** Turns house lights on. From 0 (day) to 1 (night). */
  setNight(dark: number): void;
  /** Turns off the light of one lamp. */
  putOut(type: string, name: string, x: number, y: number): void;
  /** No more smoke in this box. */
  clearSmoke(x: number, y: number, w: number, h: number): void;
  /** How thick the mist is: 1 is as painted. */
  setFog(amount: number): void;
  /** The painted picture of a game object, or null. */
  thing(type: string, name: string, x: number, y: number): PaintedThing | null;
  /** The picture of something that is painted here, to use it again. */
  picture(kind: string): { key: string; name: string; origin: [number, number]; wide: number } | null;
  onWater(x: number, y: number): boolean;
  /** Shows or hides the lost light that is closest to a point. */
  lightNear(x: number, y: number, shown: boolean): void;
  /** True where a tall thing would hide someone. */
  covered(x: number, y: number): boolean;
  /** Boxes that nobody can walk through, besides the walls of the map. */
  readonly blocks: { x: number; y: number; w: number; h: number }[];
  /** 0 is low tide, 1 is high tide. */
  setTide(high: number, ms: number): void;
  readonly dark: number;
}

export function addPainted(scene: Phaser.Scene, area: string, made?: PlaceData): PaintedPlace {
  const data = made ?? { ...(scene.cache.json.get(mapKey(area, 'data')) as PlaceData) }, wild = data.wild, { world, kinds } = data, still = calm();
  const DAY = mapKey(area, 'day'), NIGHT = mapKey(area, 'night');
  let night = data.dark ? 1 : 0, tide = 0, time = 0;
  const seenAt = (x: number, y: number, r: number) => { const c = cornerOf(scene.cameras.main); return x > c.x - r && x < c.x + VIEW.w + r && y > c.y - r && y < c.y + VIEW.h + r; };

  // The floor: the day picture, and the night picture over it.
  const floor = (what: string, depth: number) => (['day', 'night'] as const).map((when, i) => (data.dark && !i ? null : scene.add.image(0, 0, mapKey(area, `${what}-${when}`)).setOrigin(0).setDepth(depth + i * 0.001)));
  const ground = wild ? [] : floor('ground', 0), flood = data.floors.includes('flood') ? floor('flood', 0.01) : null, sky = data.floors.includes('sky') ? floor('sky', -2) : null;

  // ---- Everything that stands on the map ----
  const cutUp = (texture: string, frame: string | undefined, left: number, top: number, name: string, { box, sway = 0 }: Kind): Slice[] => {
    const f = scene.textures.getFrame(texture, frame), [ox, oy] = [left + f.x, top + f.y], tall = box[1], cloth = CLOTH[name];
    const part = (n: number, x: number, y: number, w: number, h: number, power: number, wave: number): Slice => {
      const slice = `${frame ?? ''}/${n}`;
      if (!f.texture.has(slice)) f.texture.add(slice, 0, f.cutX + x, f.cutY + y, w, h);
      return { image: scene.add.image(ox + x, oy + y, texture, slice).setOrigin(0), x: ox + x, y: oy + y, power, wave };
    };
    if (!sway || still) return [{ image: scene.add.image(left, top, texture, frame).setOrigin(0), x: left, y: top, power: 0, wave: 0 }];
    if (cloth) return Array.from({ length: Math.ceil(f.cutWidth / 6) }, (_, i) => { const x = i * 6 + f.x, end = box[0] * 2 - x; return part(i, i * 6, 0, Math.min(6, f.cutWidth - i * 6), f.cutHeight, Math.min(x, end) < cloth ? 0 : 1.3, x * 0.14); });
    // From the top down, the wind has less and less power. Each slice moves as one piece.
    const count = Math.min(8, Math.ceil(sway * 2) + 1), power = (row: number) => Math.max(0, 1 - row / tall) ** 1.5, slices: Slice[] = [];
    for (let y = 0; y < f.cutHeight; ) {
      const band = Math.ceil(power(y + f.y) * count); let h = 1;
      while (y + h < f.cutHeight && Math.ceil(power(y + h + f.y) * count) === band) h++;
      slices.push(part(slices.length, 0, y, f.cutWidth, h, Math.max(0, (band - 0.5) / count) * sway, 0)); y += h;
    }
    return slices;
  };
  const keep = area === 'swamp' || wild ? 'bakawan' : null; // the old mangroves are the ones the owner likes
  const drawn: Drawn[] = data.stands.map((stand, index) => {
    const kind = stand.from?.kind ?? kinds[stand.kind];
    return { stand, kind, w: kind.box[0], tall: kind.box[1], day: [], night: [], lights: [], open: false, seen: 1, gone: false, shift: 0, bend: 0, dark: false, broken: null, x: stand.x, y: stand.y, index, shaded: null, near: false };
  });
  /** Makes the day or the night picture of one thing. */
  const draw = (one: Drawn, when: 'day' | 'night'): Slice[] => {
    const { stand, kind, index, shaded, broken } = one, [w, u] = kind.box, [left, top] = [stand.x - w, stand.y - u], line = stand.line ?? stand.y, depth = LOW.has(stand.kind) ? 2 : 10 + line * 0.001 + index * 1e-7;
    const look: Kind = broken && !broken.posts ? { ...kind, sway: 0 } : kind, dark = when === 'night';
    const slices = shaded ? cutUp(shaded[dark ? 1 : 0], undefined, left, top, stand.kind, look) : cutUp(mapKey(stand.from?.area ?? area, when), stand.from?.frame ?? `t${index}`, left, top, stand.kind, look);
    for (const s of slices) {
      s.image.setDepth(dark ? depth + 5e-8 : depth);
      if (dark) s.image.setVisible(data.dark);
      if (!broken) continue;
      if (broken.tint) s.image.setTint(broken.tint);
      if (broken.posts) continue;
      const f = s.image.frame;
      if (broken.crop) s.image.setCrop(broken.crop[0] - f.x, 0, broken.crop[1], u * 2);
      s.image.setOrigin(...middleOf(kind)).setAngle(broken.angle ?? 0); s.x = stand.x; s.y = stand.y;
    }
    return slices;
  };
  const clear = (slices: Slice[]): Slice[] => { for (const s of slices) s.image.destroy(); return []; };
  /** Keeps only the pictures that can be seen now: day, night, or both while the light changes. */
  const fitNight = (one: Drawn) => {
    if (one.stand.kind === keep) return; // one picture for day and night
    if (night >= 1) one.day = clear(one.day); else if (!one.day.length) one.day = draw(one, 'day');
    if (night <= 0) one.night = clear(one.night); else if (!one.night.length) one.night = draw(one, 'night');
  };
  /** Makes the pictures of one thing. Only things near the camera have pictures. */
  const openOne = (one: Drawn) => {
    if (one.open) return;
    one.open = true;
    const { stand, kind, index } = one;
    if (stand.kind === keep) {
      const image = scene.add.image(0, 0, `mangrove${(stand.seed % 2) + 1}`).setOrigin(0).setDepth(10 + (stand.line ?? stand.y) * 0.001 + index * 1e-7), x = stand.x - (image.width >> 1), y = stand.y + 5 - image.height;
      one.w = image.width / 2; one.tall = image.height - 5; one.day = [{ image, x, y, power: 0, wave: 0 }];
      return;
    }
    one.shaded = one.broken ? null : wild?.deep(stand) ?? null;
    fitNight(one);
    one.lights = one.dark || one.gone ? [] : (kind.light ?? []).map(([ax, ay, r, color, flame]) => ({ flame: !!flame, moon: color !== 'fire', image: scene.add.image(one.x + ax, one.y + ay, color === 'fire' ? 'lamp-glow' : 'moon-glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(24.5).setScale((r * 2) / 128).setAlpha(0) }));
  };
  const closeOne = (one: Drawn) => {
    waiting.delete(one);
    if (!one.open) return;
    for (const s of [...one.day, ...one.night, ...one.lights]) s.image.destroy();
    one.day = []; one.night = []; one.lights = []; one.open = false; one.seen = 1; one.shaded = null;
    wild?.forget(one.stand);
  };
  const again = (one: Drawn) => { if (!one.open) return; closeOne(one); openOne(one); };
  // Squares of the map. When the camera moves on, far squares are closed and new ones are opened.
  const SQUARE = 128, buckets = new Map<string, Drawn[]>(); let shown = new Set<string>(), live: Drawn[] = [], lastKey = '';
  for (const one of drawn) { const key = `${Math.floor(one.x / SQUARE)},${Math.floor(one.y / SQUARE)}`; if (!buckets.has(key)) buckets.set(key, []); buckets.get(key)!.push(one); }
  const showNearby = () => {
    const c = cornerOf(scene.cameras.main), [x0, x1, y0, y1] = [c.x - 130, c.x + VIEW.w + 130, c.y - 40, c.y + VIEW.h + 200].map((v) => Math.floor(v / SQUARE)), key = `${x0},${x1},${y0},${y1}`;
    if (key === lastKey) return;
    lastKey = key;
    const now = new Set<string>();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (buckets.has(`${x},${y}`)) now.add(`${x},${y}`);
    for (const k of shown) if (!now.has(k)) for (const one of buckets.get(k)!) { one.near = false; if (one.open) waiting.add(one); else waiting.delete(one); }
    shown = now; live = [...now].flatMap((k) => buckets.get(k)!);
    for (const one of live) { one.near = true; if (!one.open) waiting.add(one); }
  };
  /** Things that need pictures, and far things that still have them. Doing all of them in one frame would stop the game for a moment on a phone. */
  const waiting = new Set<Drawn>();
  /** What is in view is always finished. The rest gets a few milliseconds in each frame. */
  const catchUp = (budget: number) => {
    const end = performance.now() + budget;
    for (const one of waiting) {
      const bare = one.near && (!one.open || (one.stand.kind !== keep && !(night >= 1 ? one.night : one.day).length));
      if (performance.now() > end && !(bare && seenAt(one.x, one.y - one.tall / 2, Math.max(one.w, one.tall) + 10))) continue;
      if (!one.near) closeOne(one); else if (one.open) fitNight(one); else openOne(one);
      waiting.delete(one);
    }
  };

  // ---- Lights ----
  glowTextures(scene);
  const road = data.road.map(([x, y, big]) => scene.add.image(x, y, 'moon-glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(1.6).setScale((big ? 48 : 30) / 128, (big ? 34 : 21) / 128));
  const ghosts = data.ghosts.map(([x, y]) => scene.add.image(x, y, 'moon-glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0x58b8ff).setDepth(24.6).setScale(0.6));

  // ---- Clouds under the village, animals, mist and dots ----
  const clouds = data.clouds.map(([x, y, n, v]) => ({ x, y, v, day: data.dark ? null : scene.add.image(0, 0, DAY, `cloudlet${n}`), night: scene.add.image(0, 0, NIGHT, `cloudlet${n}`) }));
  clouds.forEach((c, i) => [c.day, c.night].forEach((image, k) => image?.setOrigin(...middleOf(kinds.cloudlet)).setDepth(-1 + i * 0.01 + k * 0.001)));
  const animals = data.pets.map(([kind, x, y, first, roam, wait], i) => ({
    kind, first, x, y, home: { x, y }, roam, wait, time: i, goal: null as Direction | null,
    day: data.dark ? null : scene.add.image(x, y, DAY, `${kind}0`).setOrigin(...middleOf(kinds[kind])).setFlipX(i % 2 > 0), night: scene.add.image(x, y, NIGHT, `${kind}0`).setOrigin(...middleOf(kinds[kind])).setFlipX(i % 2 > 0),
    shade: scene.add.image(x, y, 'soft-shadow').setDepth(9).setScale(kind === 'carabao' ? 1.25 : ['dog', 'goat', 'deer'].includes(kind) ? 0.62 : 0.38),
  }));
  const veils = [[7, 0.75 * data.fog, 0], [-4, 0.55 * data.fog, 70], ...(data.fog > 1 ? [[11, 0.6, 110]] : [])].map(([speed, amount, up]) => ({ speed, amount: Math.min(1, amount), up, image: pin(scene.add.tileSprite(-4, -4, VIEW.w + 8, VIEW.h + 8, 'soft-mist').setOrigin(0).setDepth(26)) }));
  let mist = 1, was = { x: 0, y: 0 };
  const corners = pin(scene.add.image(0, 0, 'dark-corners').setOrigin(0).setDepth(26.5)), dusk = pin(scene.add.rectangle(-4, -4, VIEW.w + 8, VIEW.h + 8, 0xff7832).setOrigin(0).setDepth(24).setAlpha(0));
  const low = new Dots(scene.add.graphics().setDepth(1.5)), high = new Dots(scene.add.graphics().setDepth(25.5)), smoke: { x: number; y: number; age: number; s: number }[] = [];
  const wet = data.wet ? Uint8Array.from(atob(data.wet), (c) => c.charCodeAt(0)) : null;
  const onWater = (x: number, y: number) => { if (!wet || x < 0 || y < 0 || x >= world.w || y >= world.h) return false; const i = (y >> 1) * (world.w / 2) + (x >> 1); return !!(wet[i >> 3] & (1 << (i & 7))); };

  const lowDots = () => {
    low.g.clear();
    low.color = night > 0.5 ? 0x6c9cd0 : 0xe4fffa; // small lights on the water
    for (const [x, y, s, long] of data.glints) { const k = Math.sin(time * 1.1 + s * 5); if (k < 0 || !seenAt(x, y, 20)) continue; low.alpha = k * 0.7; const w = Math.round(long * (0.5 + k * 0.5)); low.rect(Math.round(x + Math.sin(time * 0.6 + s) * 5 - w / 2), Math.round(y), w, 1); }
    low.color = night > 0.5 ? 0x8cb4dc : 0xffffff; // foam that runs up the beach
    for (let wave = 0; wave < 2; wave++) { const at = time * 0.17 + wave / 2, q = at % 1, power = Math.sin(q * Math.PI) * 0.75; for (const [x, y, nx, ny] of data.shore) { if (!seenAt(x, y, 30) || Math.sin((y - x * ny) * 0.06 + wave * 3 + Math.floor(at) * 2) < -0.1) continue; const run = -22 + q * 24 + Math.sin((y + x * Math.abs(ny)) * 0.09 + wave * 2 + time) * 3, wide = q > 0.6 ? 3 : 1, up = Math.abs(ny) > 0.7; low.alpha = power; low.rect(Math.round(x + nx * run), Math.round(y + ny * run), up ? 3 : wide, up ? wide : 3); } }
    data.road.forEach(([x, y], i) => { if (!seenAt(x, y, 30)) return; for (let q = 0; q < 2; q++) { const s = hash(i * 7 + q), k = (time * (0.16 + s * 0.12) + s * 5) % 1; low.alpha = Math.sin(k * Math.PI) * 0.85; low.color = s > 0.5 ? 0xc8ccff : 0x9c94f0; low.rect(Math.round(x + (hash(i + q * 31) - 0.5) * 44 + Math.sin(time + s * 9) * 3), Math.round(y - k * 34), 1, s > 0.7 ? 2 : 1); } });
    low.color = night > 0.5 ? 0x8cb4dc : 0xe4fffa; // rings around rocks and boats
    for (const [x, y, r] of data.ripples) if (seenAt(x, y, 60)) for (let k = 0; k < 3; k++) { const q = (time * 0.35 + k / 3) % 1, wide = r * (0.6 + q * 0.7), n = Math.ceil(wide * 5); low.alpha = (1 - q) * 0.5; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, u = Math.round(x + Math.cos(a) * wide), v = Math.round(y + Math.sin(a) * wide * 0.36); if (onWater(u, v)) low.rect(u, v, 1, 1); } }
  };
  const ghostDots = (d: Dots) => {
    data.ghosts.forEach(([gx, gy], n) => { const image = ghosts[n]; if (!image.visible) return; const x = Math.round(gx + Math.sin(time * 0.7 + gx) * 12), y = Math.round(gy - 16 + Math.sin(time * 1.3 + gy) * 5); image.setPosition(x, y); if (!seenAt(x, y, 60)) return; d.alpha = 0.95; for (const [color, r, up] of [[0x2c6cc8, 6, 13], [0x6cc4f4, 4, 9], [0xf4ffff, 2, 5]]) { d.color = color; for (let q = 0; q <= up + r; q++) { const k = q / (up + r), wide = Math.max(1, Math.round(r * Math.sin(Math.PI * (0.12 + 0.86 * k ** 0.62)) * 1.9)); d.rect(Math.round(x - wide / 2 + Math.sin(time * 6 + q * 0.5) * k * 2.4), y + r - q, wide, 1); } } for (let i = 0; i < 4; i++) { const k = (time * 0.6 + i / 4) % 1; d.alpha = 1 - k; d.color = 0xa4e4ff; d.rect(Math.round(x + Math.sin(k * 8 + i * 3) * 7), Math.round(y - 8 - k * 22), 1, 1); } });
  };
  const highDots = () => {
    const d = high, day = 1 - night, [ax, ay, aw, ah, silver] = data.air;
    d.g.clear();
    for (const q of smoke) { const k = q.age / 5, r = 2 + k * 7, x = q.x + Math.sin(q.age * 1.4 + q.s * 6) * 4 + k * 16, y = q.y - k * 62; d.alpha = Math.sin(Math.min(1, k * 1.1 + 0.08) * Math.PI) * 0.34; d.color = night > 0.5 ? 0x8088a8 : 0xf4eee4; for (const [a, b, z] of [[0, 0, 1], [-0.6, 0.4, 0.7], [0.7, 0.3, 0.6]]) { const e = Math.max(1, Math.round(r * z)); d.rect(Math.round(x + a * r) - e, Math.round(y + b * r) - (e >> 1), e * 2, e); d.rect(Math.round(x + a * r) - (e >> 1), Math.round(y + b * r) - e, e, e * 2); } }
    for (const [sx, sy] of data.sparks) for (let i = 0; i < 5; i++) { const a = (time * 0.9 + i / 5) % 1; d.alpha = 1 - a; d.color = a < 0.4 ? 0xffe08a : 0xe8662c; d.rect(Math.round(sx + Math.sin(a * 7 + i * 2) * 5), Math.round(sy - a * 26), 1, 1); }
    if (wild) return wildDots(d);
    // Butterflies by day, fireflies by night.
    for (let i = 0; i < 46; i++) { const s = hash(i + 99) * 9, x = Math.round(ax + hash(i) * aw + Math.sin(time * 0.5 + s) * 26 + Math.sin(time * 1.3 + s * 2) * 8), y = Math.round(ay + hash(i + 50) * ah + Math.cos(time * 0.43 + s * 3) * 16); if (!seenAt(x, y, 8)) continue; if (i < 14 && day > 0) { d.alpha = day; d.color = [0xfffbe0, 0xffd060, 0xc4ecff][i % 3]; if (Math.floor(time * 8 + s) % 2) { d.rect(x - 1, y - 1, 1, 1); d.rect(x + 1, y - 1, 1, 1); d.rect(x - 1, y, 3, 1); } else d.rect(x, y - 2, 1, 3); } else if (night > 0) { const k = Math.sin(time * 1.7 + s * 5); if (k < 0) continue; d.color = 0xc8f070; d.alpha = k * 0.24 * night; d.rect(x - 2, y - 2, 5, 5); d.alpha = k * night; d.color = 0xf4ffb0; d.rect(x, y, 1, 1); } }
    d.alpha = 1; // falling leaves
    if (area !== 'sea') for (let i = 0; i < 14; i++) { const s = hash(i + 77) * 9, y = (hash(i + 31) * world.h + time * (13 + s)) % (world.h + 14), x = Math.round((hash(i + 7) * world.w + time * 9 + Math.sin(time * 1.6 + s) * 14) % (world.w + 12)); if (!seenAt(x, y, 4)) continue; d.color = silver ? (s > 5 ? 0xd8ccf4 : 0xa494d4) : s > 5 ? 0x8a6a38 : 0x5c7c44; const turn = Math.floor(time * 4 + s) % 3; d.rect(x, Math.round(y), turn ? 3 : 1, turn === 1 ? 1 : 2); }
    if (day > 0.05) for (let i = 0; i < data.gulls; i++) { const s = hash(i + 5) * 9, x = Math.round(((hash(i + 3) * 900 + time * (22 + s)) % (world.w + 200)) - 100), y = Math.round(140 + hash(i + 9) * (world.h - 200) + Math.sin(time * 0.4 + s) * 30); if (!seenAt(x, y, 70)) continue; d.alpha = day * 0.2; d.color = 0x10142c; d.rect(x - 5, y + 56, 11, 2); d.alpha = day; const flap = Math.sin(time * 1.1 + s) > 0 ? Math.floor(time * 7 + s) % 3 - 1 : 0; d.color = 0xf4ecdc; d.rect(x - 3, y, 7, 2); d.rect(x + 4, y, 2, 1); for (const k of [-1, 1]) { d.color = k < 0 ? 0xc4c4cc : 0xf4ecdc; for (let q = 0; q < 6; q++) d.rect(x - (q >> 1), y + (k < 0 ? -1 - q : 2 + (q >> 1)) + (q > 2 ? flap * k : 0), 3, 1); } d.color = 0xe8983c; d.rect(x + 6, y, 1, 1); }
    for (const [fx, fy, fw, fh] of data.falls) if (seenAt(fx, fy, 60)) { for (let i = 0; i < fw * 2; i++) { const s = hash(i + fx), y = (time * (34 + s * 22) + s * 97) % (fh + 2); d.alpha = 0.75 - night * 0.3; d.color = i % 3 ? 0xd8f4f0 : 0x8cc8d8; d.rect(fx + (i % fw), Math.round(fy - 2 + y), 1, 3 + (i % 3)); } for (let i = 0; i < 9; i++) { const k = (time * 1.6 + hash(i + fy)) % 1; d.alpha = (1 - k) * 0.8; d.color = 0xf0fffc; d.rect(Math.round(fx + fw / 2 + (hash(i * 3 + 1) - 0.5) * fw * (1 + k * 1.6)), Math.round(fy + fh - Math.sin(k * Math.PI) * 6), 1, 1); } }
    // The lost lights of the swamp.
    ghostDots(d);
    if (night > 0.3) for (const p of live) if (p.stand.kind === 'lamp' && !p.gone && !p.dark && seenAt(p.x, p.y, 60)) for (let k = 0; k < 4; k++) { const a = time * (2.6 + k * 0.7) + k * 2 + p.x, q = 9 + k * 3 + Math.sin(time * 3 + k) * 4, up = Math.floor(time * 14 + k) % 2; d.alpha = 1; d.color = k % 2 ? 0xe8dcb8 : 0xb8a888; d.rect(Math.round(p.x + 12 + Math.cos(a) * q), Math.round(p.y - 37 + Math.sin(a * 1.3) * q * 0.6), 2 - up, 1 + up); } // moths
  };

  /** Air that repeats around the camera, so every part of the forest has it, and eyes that watch from the dark. */
  const wildDots = (d: Dots) => {
    const cam = cornerOf(scene.cameras.main), day = 1 - night, wrap = (v: number, m: number) => ((v % m) + m) % m;
    const drift = (i: number, vx: number, vy: number, sway: number) => { const s = hash(i + 99) * 9; return [Math.round(cam.x + wrap(hash(i) * 520 + time * vx + Math.sin(time * 0.5 + s) * sway - cam.x, 520) - 20), Math.round(cam.y + wrap(hash(i + 50) * 312 + time * vy + Math.cos(time * 0.43 + s * 3) * sway * 0.6 - cam.y, 312) - 20), s]; };
    for (let i = 0; i < 34; i++) { const [x, y, s] = drift(i, 0, 0, 26); if (i < 7 && day > 0) { d.alpha = day; d.color = [0xfffbe0, 0xffd060, 0xc4ecff][i % 3]; if (Math.floor(time * 8 + s) % 2) { d.rect(x - 1, y - 1, 1, 1); d.rect(x + 1, y - 1, 1, 1); d.rect(x - 1, y, 3, 1); } else d.rect(x, y - 2, 1, 3); } else if (night > 0) { const k = Math.sin(time * 1.7 + s * 5); if (k < 0) continue; d.color = 0xc8f070; d.alpha = k * 0.24 * night; d.rect(x - 2, y - 2, 5, 5); d.alpha = k * night; d.color = 0xf4ffb0; d.rect(x, y, 1, 1); } }
    d.alpha = 1;
    for (let i = 0; i < 12; i++) { const [x, y, s] = drift(i + 200, 9, 15, 16); d.color = s > 5 ? 0xa07c40 : 0x5c7c44; const turn = Math.floor(time * 4 + s) % 3; d.rect(x, y, turn ? 3 : 1, turn === 1 ? 1 : 2); }
    if (night > 0.5) for (const p of live) if (p.stand.kind === 'wood' && hash(p.x * 1.3 + p.y) > 0.86) { const far = Math.hypot(p.x - was.x, p.y - was.y), k = (time * 0.22 + hash(p.x) * 5) % 1; if (far < 74 || k > 0.62 || (k > 0.3 && k < 0.33)) continue; d.alpha = night * Math.min(1, (far - 74) / 40); d.color = hash(p.y) > 0.5 ? 0xffc850 : 0xff7058; const x = p.x + (hash(p.y) > 0.5 ? 15 : -17), y = p.y - 17; d.rect(x, y, 2, 1); d.rect(x + 5, y, 2, 1); }
    ghostDots(d);
  };
  /** Hens run from the player, a dog sleeps at night, and nobody goes far from home. */
  const liveAnimals = (s: number, player: Direction, free: (x: number, y: number) => boolean) => {
    for (const a of animals) {
      a.time += s; a.wait -= s;
      const big = ['dog', 'carabao', 'goat', 'deer'].includes(a.kind), dx = a.x - player.x, dy = a.y - player.y, scared = !big && Math.hypot(dx, dy * 1.5) < 22;
      if (scared) { const k = Math.hypot(dx, dy) || 1; a.goal = { x: a.x + (dx / k) * 40, y: a.y + (dy / k) * 30 }; }
      if (a.goal) {
        const x = a.goal.x - a.x, y = a.goal.y - a.y, far = Math.hypot(x, y), v = (a.kind === 'carabao' ? 8 : a.kind === 'dog' ? 34 : scared || far > 26 ? 62 : 17) * s, to = { x: a.x + (x / far) * v, y: a.y + (y / far) * v };
        if (far < 2 || !free(to.x, to.y)) { a.goal = null; a.wait = 1 + Math.random() * 4; } else { a.x = to.x; a.y = to.y; if (Math.abs(x) > 1) for (const i of [a.day, a.night]) i?.setFlipX(x < 0); }
      } else if (a.wait < 0) {
        if (a.kind === 'dog' && night > 0.5) a.wait = 2;
        else a.goal = { x: a.home.x + (Math.random() - 0.5) * 2 * a.roam, y: a.home.y + (Math.random() - 0.5) * a.roam };
      }
      const beat = Math.floor(a.time * (a.kind === 'carabao' ? 1.7 : 7)) % 2, eats = Math.sin(a.time * 1.3);
      const n = a.kind === 'hen' ? a.first + (a.goal ? 2 + beat : eats > 0.2 && Math.floor(a.time * 4) % 2 ? 1 : 0) : a.kind === 'dog' ? (a.goal ? 2 + beat : night > 0.5 ? 4 : beat) : a.goal ? beat : eats > 0.4 ? 2 + (Math.floor(a.time * (a.kind === 'carabao' ? 1.2 : 3)) % 2) : 0;
      a.shade.setPosition(Math.round(a.x), Math.round(a.y));
      [a.day, a.night].forEach((i, k) => i?.setFrame(`${a.kind}${n}`).setPosition(Math.round(a.x), Math.round(a.y)).setDepth(10 + a.y * 0.001 + k * 1e-7).setAlpha(k ? night : 1).setVisible(k ? night > 0 : night < 1));
    }
  };

  const showNight = () => {
    const pair = ([a, b]: (Image | null)[], alpha: number) => { a?.setAlpha(alpha).setVisible(night < 1 && alpha > 0); b?.setAlpha(alpha * night).setVisible(night * alpha > 0); };
    if (wild) wild.setNight(night); else pair(ground, 1); if (flood) pair(flood, tide); if (sky) pair(sky, 1);
    corners.setAlpha(0.45 + night * 0.55);
    dusk.setAlpha(Math.sin(night * Math.PI) * 0.2).setVisible(night > 0 && night < 1);
    for (const v of veils) v.image.setAlpha(Math.min(1, v.amount * mist * (0.5 + night * 0.5)));
  };
  const beams = wild ? scene.add.graphics().setDepth(24.4).setBlendMode(Phaser.BlendModes.ADD) : null;
  /** Sunlight between the trees. */
  const sunlight = () => {
    beams!.clear();
    const cam = cornerOf(scene.cameras.main), day = 1 - night;
    if (day > 0.05) for (let i = 0; i < 5; i++) { const x = cam.x + ((((hash(i) * 700 + i * 130 - cam.x * 0.9) % 640) + 640) % 640) - 80, w = 16 + hash(i + 9) * 22, at = (px: number, py: number) => new Phaser.Math.Vector2(px, py); beams!.fillStyle(0xffe8a8, (0.05 + 0.03 * Math.sin(time * 0.5 + i * 2)) * day).fillPoints([at(x, cam.y), at(x + w, cam.y), at(x + w - 90, cam.y + VIEW.h), at(x - 90 - w * 0.4, cam.y + VIEW.h)], true); }
  };
  showNight();

  const place = (one: Drawn) => {
    const { stand, seen } = one, near = !one.gone && seenAt(one.x, one.y - one.tall / 2, Math.max(one.w, one.tall) + 10), kept = stand.kind === keep;
    const bob = stand.kind === 'raft' ? Math.round((1 - tide) * 5 + Math.sin(time * 1.3)) : stand.kind === 'bangka' ? Math.round(Math.sin(time * 1.3 + stand.x) * 2) / 2 : 0, drift = stand.kind === 'cloudbank' ? Math.round(Math.sin(time * 0.16 + stand.y) * 24) / 2 : 0;
    const wind = Math.sin(time * 1.7 + stand.seed * 1.7 - stand.x * 0.012) * (0.55 + 0.45 * Math.sin(time * 0.6 - stand.x * 0.008)), cloth = CLOTH[stand.kind] !== undefined;
    [one.day, one.night].forEach((slices, k) => {
      const alpha = seen * (k ? night : 1) * (stand.kind === 'raft' ? 0.55 + tide * 0.45 : 1), show = near && alpha > 0.01 && (k > 0 || night < 1 || kept);
      for (const s of slices) {
        const here = show && !(one.broken?.posts && s.power);
        s.image.setVisible(here);
        if (!here) continue;
        s.image.setAlpha(alpha).setPosition(s.x + drift + (cloth || !s.power ? 0 : Math.round((wind + one.bend) * s.power * 2) / 2), s.y + bob - one.shift + (cloth ? Math.round(Math.sin(time * 3.2 - s.wave + stand.x) * s.power) : 0));
        if (kept) s.image.setTint(mixTint(0xffffff, 0x8a8e9c, night));
      }
    });
  };

  const byLink = new Map(drawn.filter((d) => d.stand.link).map((d) => [d.stand.link!, d]));
  return {
    get dark() { return night; },
    blocks: drawn.filter((d) => SMALL.has(d.stand.kind)).map(({ x, y, w }) => ({ x: x - w * 0.66 + 6, y: y - 8, w: Math.max(2, w * 1.32 - 12), h: 9 })),
    covered: (x, y) => live.some((s) => !s.gone && (s.stand.kind === 'flags' ? Math.min(Math.abs(s.x - 56 - x), Math.abs(s.x + 56 - x)) < 12 && s.y > y : true) && s.tall > 40 && s.y > y + 2 && s.y - s.tall < y - 6 && Math.abs(s.x - x) < s.w * 0.85 + 6),
    setNight(dark) {
      const next = data.dark ? 1 : dark;
      if (next === night) return;
      const change = (night > 0) !== (next > 0) || (night < 1) !== (next < 1);
      night = next;
      if (change) for (const one of live) waiting.add(one);
      showNight();
    },
    setFog(amount) { mist = amount; showNight(); },
    setTide(high, ms) {
      if (!ms) { tide = high; return showNight(); }
      const at = { tide };
      scene.tweens.add({ targets: at, tide: high, duration: ms, onUpdate: () => { tide = at.tide; showNight(); } });
    },
    thing(type, name, x, y) {
      const one = byLink.get(`${type}:${name}@${Math.round(x)},${Math.round(y)}`);
      if (!one) return null;
      const { from } = one.stand, key = mapKey(from?.area ?? area, data.dark ? 'night' : 'day');
      return {
        x: one.x, y: one.y, origin: middleOf(one.kind), wide: one.w * 0.5, frame: { key, name: from?.frame ?? `t${one.index}` },
        hide() { one.gone = true; again(one); }, show() { one.gone = false; again(one); }, breakIt(how) { one.broken = how; one.dark = true; again(one); },
        setAlpha(alpha) { one.seen = alpha; }, lift(units) { one.shift = units; },
      };
    },
    picture(kind) {
      const one = drawn.find((d) => d.stand.kind === kind);
      return one ? { key: mapKey(one.stand.from?.area ?? area, data.dark ? 'night' : 'day'), name: one.stand.from?.frame ?? `t${one.index}`, origin: middleOf(one.kind), wide: one.w * 0.6 } : null;
    },
    clearSmoke(x, y, w, h) { data.smoke = data.smoke.filter(([a, b]) => a < x - 14 || a > x + w + 14 || b < y - 6 || b > y + h + 24); },
    onWater,
    lightNear(x, y, shown) { const far = ([a, b]: number[]) => Math.hypot(a - x, b - y), best = data.ghosts.map((g, i) => [far(g), i]).sort((a, b) => a[0] - b[0])[0]; if (best && best[0] < 90) ghosts[best[1]].setVisible(shown); },
    putOut(type, name, x, y) { const one = byLink.get(`${type}:${name}@${Math.round(x)},${Math.round(y)}`); if (one) { one.dark = true; again(one); } },
    update(player, ms, free = () => true) {
      const s = Math.min(ms, 100) / 1000;
      time += s;
      const camera = cornerOf(scene.cameras.main);
      wild?.floor(camera.x, camera.y, 4);
      showNearby();
      catchUp(3);
      for (const one of live) {
        const { w, tall: u } = one, line = one.stand.line ?? one.y, hide = u > 54 && one.stand.kind !== 'reeds' && player.y < line - 2 && player.y > one.y - u + 14 && Math.abs(player.x - one.x) < w * 0.85;
        one.seen += ((hide ? 0.5 : 1) - one.seen) * Math.min(1, ms * 0.01);
        if (one.seen > 0.995) one.seen = 1;
        if (one.stand.kind === 'cogon' || one.stand.kind === 'fern') { // tall grass moves aside
          const d = player.x - one.x, close = Math.hypot(player.x - was.x, player.y - was.y) > 0.2 && Math.abs(d) < 15 && Math.abs(player.y - one.y) < 11;
          one.bend += ((close ? (d > 0 ? -5 : 5) : 0) - one.bend) * Math.min(1, ms * (close ? 0.02 : 0.005));
        }
        place(one);
        for (const { flame, moon, image } of one.lights) { const beat = still ? 1 : moon ? 0.8 + 0.2 * Math.sin(time * 1.1 + image.x) : 0.9 + 0.1 * Math.sin(Math.floor(time * 9) * 1.9 + image.x), a = one.gone ? 0 : (flame ? 0.3 + night * 0.4 : night * 0.42) * beat; image.setAlpha(a).setVisible(a > 0.02); }
      }
      was = { x: player.x, y: player.y };
      road.forEach((image, i) => image.setAlpha((data.road[i][2] ? 0.34 : 0.2) + Math.max(0, Math.sin(time * 1.5 - i * 0.24)) ** 6 * 0.6));
      for (const g of ghosts) g.setAlpha(0.7 + 0.2 * Math.sin(time * 9 + g.x));
      for (const image of sky ?? []) image?.setPosition(camera.x * 0.5, camera.y * 0.5);
      for (const c of clouds) { const far = 0.05 * (11 - c.v), x = Math.round((((c.x + time * c.v) % (world.w + 260)) - 130 + camera.x * far) * 2) / 2, y = Math.round((c.y + camera.y * far * 0.3 + Math.sin(time * 0.3 + c.x) * 2) * 2) / 2; c.day?.setPosition(x, y).setVisible(night < 1); c.night.setPosition(x, y).setAlpha(night).setVisible(night > 0); }
      for (const v of veils) v.image.setTilePosition(Math.round(camera.x + time * v.speed), Math.round(camera.y - v.up));
      if (Math.random() < s * 5) for (const [x, y] of data.smoke) if (Math.random() < 0.7) smoke.push({ x, y, age: 0, s: Math.random() });
      for (const q of smoke) q.age += s;
      while (smoke.length && smoke[0].age > 5) smoke.shift();
      liveAnimals(s, player, free);
      lowDots();
      highDots();
      if (beams) sunlight();
    },
  };
}

export const middleOf = ({ box: [, u, d] }: Kind): [number, number] => [0.5, u / (u + d)];

/** Soft lights, mist and dark corners. Each one checks for itself if it is there: dungeon rooms make only some of them. */
export function glowTextures(scene: Phaser.Scene) {
  glowTexture(scene, 'lamp-glow', '255,160,70'); glowTexture(scene, 'moon-glow', '128,136,255');
  mistTexture(scene, 'soft-mist', [158, 184, 200, 11]);
  cornersTexture(scene, 'dark-corners', [5, 8, 24, 22]);
}
export function glowTexture(scene: Phaser.Scene, key: string, color: string) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, 128, 128)!, c = t.getContext();
  for (const [r, a] of [[62, 0.1], [46, 0.13], [30, 0.17], [16, 0.22]]) { c.fillStyle = `rgba(${color},${a})`; c.beginPath(); c.arc(64, 64, r, 0, 7); c.fill(); }
  t.refresh();
}
/** Mist that repeats without a seam. The color ends with its strength. */
export function mistTexture(scene: Phaser.Scene, key: string, [r, g, b, a]: number[]) {
  if (scene.textures.exists(key)) return;
  const fog = scene.textures.createCanvas(key, 320, 160)!, m = fog.getContext(), mist = m.createImageData(320, 160);
  for (let y = 0; y < 160; y++) for (let x = 0; x < 320; x++) { const u = (x / 320) * TAU, v = (y / 160) * TAU, n = Math.sin(u * 2 + Math.sin(v + u) * 1.4) + Math.sin(v * 2 + Math.sin(u * 3) * 0.9) + Math.sin(u * 3 - v * 2) * 0.7, k = Math.max(0, Math.min(3, Math.floor((n - 0.35) * 2.2))); mist.data.set([r, g, b, k * a], (y * 320 + x) * 4); }
  m.putImageData(mist, 0, 0); fog.refresh();
}
export function cornersTexture(scene: Phaser.Scene, key: string, [r, g, b, a]: number[]) {
  if (scene.textures.exists(key)) return;
  const { w: W, h: H } = VIEW, dark = scene.textures.createCanvas(key, W, H)!, e = dark.getContext(), edge = e.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - W / 2) / (W * 0.62), (y - H / 2) / (H * 0.68)), k = Math.max(0, Math.min(6, Math.floor((d - 0.62) * 13 + ((x + y) % 2) * 0.5))); edge.data.set([r, g, b, k * a], (y * W + x) * 4); }
  e.putImageData(edge, 0, 0); dark.refresh();
}
