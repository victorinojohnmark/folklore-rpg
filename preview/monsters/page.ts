// The preview page: #compare shows old and new side by side, #simulation is a small arena.
// It uses the game's own monster AI, numbers and hero pictures, but the game never loads this file.
import { ENEMIES, type AttackConfig, type EnemyConfig } from '../../src/data/enemies';
import { TILE } from '../../src/data/tiles';
import { WEAPONS } from '../../src/data/weapons';
import { EnemyBrain, type EnemyMode } from '../../src/systems/EnemyBrain';
import { fightPose, SWING, swingStep } from '../../src/systems/fightPose';
import { facingFor, velocityFor, type Direction, type Facing } from '../../src/systems/movement';
import { BigArena, WORLD } from './arena';
import { PlaceArena } from './place-arena';
import { drawGlow, drawPools, drawShadow, Painter, Snake } from './serpent';
import { COLUMNS, FACTS, HERO_CLIPS } from './monsters.mjs';

const NAMES = ['aswang', 'sigbin', 'manananggal', 'tiyanak', 'santelmo', 'alimango', 'tikbalang', 'kapre', 'siyokoy', 'berberoka', 'buwaya', 'bakunawa'] as const;
type Name = (typeof NAMES)[number];
type Clip = 'move' | 'warn' | 'attack' | 'settle' | 'tired' | 'rise' | 'hurt' | 'cast' | 'raise' | 'area';
declare const ART: Record<string, string>;
interface Facts { size: number; before: number; zoom: number; flying: boolean; water: boolean; walkPx: number; loopMs: number; again: number; charge: number; slam: { jump: number; ground: number } | null; clips: Record<Clip, number> }
const facts = FACTS as unknown as Record<Name, Facts>;
/** The places of the game's fights: floor pictures, walls or trees, and the colors of broken floor. */
/** The first ones are big and painted. The others are the small places of the game. */
type Painted = 'path' | 'burrow' | 'coast' | 'marsh' | 'beach' | 'shrine' | 'balete' | 'palace' | 'river' | 'roots' | 'sky';
type Place = Painted | 'barrio' | 'forest' | 'night' | 'cave' | 'swamp' | 'flooded' | 'tree' | 'coral' | 'temple';
interface PlaceLook { floor: [number, number, number]; wall?: [number, number]; corners?: string[]; trees?: string[]; rubble: string[] }
const EARTH = ['#7a5838', '#4e3824', '#a08050', '#5a7c34'], STONE = ['#6a6480', '#4a4460', '#8c86a0'], WET = ['#e6fbff', '#7cd0f0', '#2f88c8'], FOREST = ['tree1', 'tree2', 'tree3'];
const SMALL_PLACES: Record<Exclude<Place, Painted>, PlaceLook> = {
  barrio: { floor: [TILE.forest, TILE.forest2, TILE.tallGrass], trees: FOREST, rubble: EARTH },
  forest: { floor: [TILE.forest, TILE.forest2, TILE.tallGrass], trees: FOREST, rubble: EARTH }, night: { floor: [TILE.forest, TILE.forest2, TILE.tallGrass], trees: FOREST, rubble: EARTH },
  cave: { floor: [TILE.caveFloor, TILE.cave2, TILE.rubble], wall: [TILE.caveTop, TILE.caveWall], corners: ['crystal'], rubble: STONE },
  swamp: { floor: [TILE.mud, TILE.mud2, TILE.mud2], trees: ['mangrove1', 'mangrove2'], rubble: ['#5a4634', '#3c2e26', '#7c6448'] },
  flooded: { floor: [TILE.shallow, TILE.shallow, TILE.lily], wall: [TILE.barkTop, TILE.barkWall], corners: ['mushrooms'], rubble: WET },
  tree: { floor: [TILE.woodFloor, TILE.woodFloor2, TILE.woodFloor], wall: [TILE.barkTop, TILE.barkWall], corners: ['mushrooms'], rubble: ['#8a5c34', '#5c3a22', '#b8844c'] },
  coral: { floor: [TILE.coralFloor, TILE.coralFloor2, TILE.coralFloor], wall: [TILE.coralTop, TILE.coralWall], corners: ['coral-red', 'coral-gold', 'coral-violet'], rubble: ['#c8b8a0', '#8a7c8c', '#5c6c84'] },
  temple: { floor: [TILE.moonFloor, TILE.moonFloor, TILE.moonFloor2], wall: [TILE.moonTop, TILE.moonWall], corners: ['pillar'], rubble: ['#8c98c0', '#5a6490', '#c4cce8'] },
};
const like = (place: Exclude<Place, Painted>, rubble = SMALL_PLACES[place].rubble): PlaceLook => ({ ...SMALL_PLACES[place], rubble });
const PLACES: Record<Place, PlaceLook> = {
  ...SMALL_PLACES, path: like('forest', ['#68645e', '#3e3c46', '#a09a82', '#4f6654']), burrow: like('cave', ['#6e4c48', '#422c38', '#a87c60']), coast: like('forest', ['#947c68', '#5c4c50', '#d0b88c']), marsh: like('swamp'), beach: like('forest', ['#b89c78', '#7c6460', '#ecd8a4']), shrine: like('cave'), balete: like('tree', ['#7a5440', '#4a3030', '#b48a5c']), palace: like('coral', ['#84aebc', '#486898', '#dcf4dc']), river: like('swamp', EARTH), roots: like('flooded'), sky: like('temple'),
};
const isPainted = (place: Place): place is Painted => !(place in SMALL_PLACES);
/** Where the game puts each monster. */
const HOME: Record<Name, Place> = { aswang: 'barrio', sigbin: 'path', manananggal: 'coast', tiyanak: 'burrow', santelmo: 'marsh', alimango: 'beach', tikbalang: 'shrine', kapre: 'balete', siyokoy: 'palace', berberoka: 'river', buwaya: 'roots', bakunawa: 'sky' };
/** Kapre's new fight, only in this preview: he throws no fire. A ground slam, then a jump slam, and so on. */
const KAPRE: EnemyConfig = { ...ENEMIES.kapre, mixed: true, shots: { count: 0, speed: 0, spread: 0 }, dashSpeed: 0, dashMs: 700 };
const configOf = (name: Name): EnemyConfig => (name === 'kapre' ? KAPRE : ENEMIES[name]);
/** The slam hurts inside this circle, seen from above. The floor is drawn flatter than it is wide. */
const SLAM = { radius: 46, flat: 0.62, height: 60, line: 180, lineMs: 420, crackMs: 5200 };
const FLYING = (name: Name) => facts[name].flying;
const SETTLE_MS = 260, RISE_MS = 340, TIRED_MS = 950, HURT_MS = 230;
const CLIP_NAMES: Record<Clip, string> = { move: 'Walk', warn: 'Warning', attack: 'Attack', cast: 'Throwing', raise: 'Fists up', area: 'Area attack', settle: 'Slowing down', tired: 'Resting', rise: 'Getting up', hurt: 'Hurt' };
/** Area attacks of the other bosses. `warn`: warning time, `ms`: length of the attack, `at`: when it begins to hurt (0 to 1). Only in this preview. */
interface Area { title: string; warn: number; ms: number; at: number }
const AREA: Partial<Record<Name, Area>> = {
  tikbalang: { title: 'Hoof stomp', warn: 750, ms: 950, at: 0.3 }, siyokoy: { title: 'Big wave', warn: 850, ms: 950, at: 0.3 }, berberoka: { title: 'Falling water', warn: 800, ms: 1500, at: 0.15 },
  buwaya: { title: 'Burst from below', warn: 1500, ms: 1000, at: 0.1 }, bakunawa: { title: 'Moonfall', warn: 800, ms: 2400, at: 0.12 },
};
/** The Old One has no shadow while he is in the water. */
const sunk = (name: Name, clip: string, k: number) => facts[name].water && (clip === 'move' || (clip === 'warn' && k < 0.3) || (clip === 'rise' && k > 0.4));
const clipName = (name: Name, clip: Clip) => (facts[name].slam ? { warn: 'Crouch', attack: 'Jump slam', cast: 'Ground slam' }[clip as 'warn'] : clip === 'area' ? AREA[name]?.title : undefined) ?? CLIP_NAMES[clip];
const clipList = (name: Name) => Object.keys(facts[name].clips) as Clip[];
const startOf = (name: Name, clip: Clip) => { let at = 0; for (const c of clipList(name)) { if (c === clip) break; at += facts[name].clips[c]; } return at; };
const frameAt = (name: Name, clip: Clip, k: number) => startOf(name, clip) + Math.max(0, Math.min(facts[name].clips[clip] - 1, Math.floor(k * facts[name].clips[clip])));
const loopAt = (name: Name, clip: Clip, k: number) => startOf(name, clip) + (Math.floor(k * facts[name].clips[clip]) % facts[name].clips[clip]);
/** The hero sheet has one row for each side, and all movements next to each other. */
type HeroClip = 'ready' | 'run' | 'swing' | 'back' | 'roll' | 'hurt';
const heroClips = HERO_CLIPS as Record<HeroClip, number>, HERO_NAMES: Record<HeroClip, string> = { ready: 'Standing', run: 'Run', swing: 'Swing', back: 'Swing back', roll: 'Roll', hurt: 'Hurt' };
const HERO_MS: Record<HeroClip, number> = { ready: 1100, run: 460, swing: 240, back: 240, roll: 350, hurt: 280 };
const heroStart = (clip: HeroClip) => { let at = 0; for (const c of Object.keys(heroClips) as HeroClip[]) { if (c === clip) break; at += heroClips[c]; } return at; };
const heroFrame = (clip: HeroClip, k: number, loop = false) => heroStart(clip) + (loop ? Math.floor(k * heroClips[clip]) % heroClips[clip] : Math.max(0, Math.min(heroClips[clip] - 1, Math.floor(k * heroClips[clip]))));

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const pictures: Record<string, HTMLImageElement> = {};
const load = Promise.all(Object.entries(ART).map(([key, src]) => new Promise<void>((done, fail) => {
  const img = new Image(); img.onload = () => done(); img.onerror = () => fail(new Error(key)); img.src = src; pictures[key] = img;
})));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Draws one picture with its middle at x, y. */
function drawMonster(c: CanvasRenderingContext2D, name: Name, isNew: boolean, frame: number, x: number, y: number, flip = false, sx = 1, sy = 1, image: CanvasImageSource = pictures[`${isNew ? 'new' : 'old'}-${name}`]) {
  const s = isNew ? facts[name].size : facts[name].before, columns = isNew ? COLUMNS : 5;
  c.save(); c.translate(Math.round(x), Math.round(y)); c.scale((flip ? -1 : 1) * sx, sy);
  c.drawImage(image, (frame % columns) * s, Math.floor(frame / columns) * s, s, s, -s / 2, -s / 2, s, s);
  c.restore();
}
/** One-color copies of the sheets, for the white flash and the after-images. */
const tinted: Record<string, HTMLCanvasElement> = {};
function tint(key: string, color: string) {
  return tinted[key + color] ??= (() => {
    const img = pictures[key], sheet = document.createElement('canvas'); sheet.width = img.width; sheet.height = img.height;
    const c = sheet.getContext('2d')!; c.drawImage(img, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, sheet.width, sheet.height);
    return sheet;
  })();
}

// ---------------------------------------------------------------- Broken floor
interface Crack { x: number; y: number; age: number; dots: { x: number; y: number; far: number; color: string; heal: number }[]; speed: number }
/** Hole, inside, broken side and lit edge of a crack, for each floor. */
const CRACK: Partial<Record<Place, [string, string, string, string]>> = { forest: ['#1c1410', '#33241a', '#5a4028', '#c8b482'], swamp: ['#0e1614', '#1c2a24', '#33453a', '#6a8a70'], tree: ['#120806', '#1e0f0a', '#38200f', '#8a5630'], cave: ['#0c0812', '#1a1220', '#30243a', '#8a7490'], coral: ['#0a1824', '#142a3a', '#244256', '#8cb4c8'], temple: ['#0e1230', '#1a2048', '#2c3468', '#a0acdc'] };
/** `far` is how far a pixel is from the hit, so the crack opens from there. `heal` decides when the pixel closes again. */
function makeCrack(x: number, y: number, kind: 'round' | number, place: Place, size = 1): Crack {
  const rnd = Math.random, [deep, dark2, soil, edge] = CRACK[place] ?? CRACK.forest!, dark = [deep, dark2], dots = new Map<string, Crack['dots'][number]>();
  const dot = (px: number, py: number, far: number, color: string, over = true) => { const key = `${Math.round(px)},${Math.round(py)}`; if (over || !dots.has(key)) dots.set(key, { x: Math.round(px), y: Math.round(py), far, color, heal: rnd() }); };
  const cut = (sx: number, sy: number, angle: number, long: number, wide: number, start: number, split: number) => {
    let px = sx, py = sy, a = angle, bend = 0;
    for (let i = 0; i < long; i++) {
      if (bend-- <= 0) { a = angle + (rnd() - 0.5) * 1.5; bend = 4 + rnd() * 6; } // short straight pieces, like real cracks
      px += Math.cos(a); py += Math.sin(a) * SLAM.flat;
      const w = Math.max(1, Math.round(wide * (1 - i / long) ** 0.8)), far = start + i;
      for (let k = 0; k < w; k++) dot(px, py + k, far, dark[k === 0 ? 0 : 1]);
      dot(px, py + w, far, edge, false); if (w > 1) dot(px, py - 1, far, soil, false);
      if (rnd() < split) cut(px, py, a + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.6), long * (0.2 + rnd() * 0.25), Math.max(1, w - 1), far, 0);
    }
  };
  if (kind === 'round') {
    for (let v = -9; v <= 9; v++) for (let u = -15; u <= 15; u++) { const d = Math.hypot(u / 15, v / 9) / size + (Math.sin(Math.atan2(v, u) * 7) + Math.sin(Math.atan2(v, u) * 4 + 1)) * 0.09; if (d < 1) dot(u, v, d * 5, v < -4 || d < 0.5 ? dark[1] : soil); else if (d < 1.13) dot(u, v, 6, v > 0 ? edge : dark[0]); }
    const turn = rnd() * 6; for (let i = 0; i < 9; i++) { const a = turn + (i / 9) * Math.PI * 2 + (rnd() - 0.5) * 0.4; cut(Math.cos(a) * 12 * size, Math.sin(a) * 7 * size, a, (24 + rnd() * 22) * size, 1.8 + 3 * size, 6, 0.06); }
    for (let i = 0; i < (size < 1 ? 0 : 3); i++) { const from = rnd() * 6; for (let k = 0; k < 26; k++) { const a = from + k * 0.035, q = 25 + i * 6 + Math.sin(k * 0.9); dot(Math.cos(a) * q, Math.sin(a) * q * SLAM.flat, q, dark[0]); } } // broken rings between the cracks
  } else cut(0, 0, kind, SLAM.line, 6, 0, 0.07);
  return { x, y, age: 0, dots: [...dots.values()], speed: kind === 'round' ? 0.45 : SLAM.line / SLAM.lineMs };
}
function drawCrack(c: CanvasRenderingContext2D, k: Crack) {
  const open = 4 + k.age * k.speed, healed = (k.age - (SLAM.crackMs - 1400)) / 1400;
  for (const d of k.dots) if (d.far <= open && d.heal > healed) { c.fillStyle = d.color; c.fillRect(Math.round(k.x) + d.x, Math.round(k.y) + d.y, 1, 1); }
}
/** A ring of broken ground that runs outward. */
function drawRing(c: CanvasRenderingContext2D, x: number, y: number, age: number) {
  const k = age / 280; if (k < 0 || k >= 1) return; const r = 14 + (SLAM.radius - 10) * (1 - (1 - k) ** 2);
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, s = Math.max(1, Math.round((1 - k) * 4 - (i % 3))); c.fillStyle = i % 2 ? '#fff2cc' : '#d8c08c'; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * SLAM.flat) - Math.round((1 - k) * 3), s, s); }
}
/** How high he is in the jump. Quick up, a short hang, and hard down. */
const jumpHeight = (k: number, land: number) => { const q = (k - 0.1) / (land - 0.1); return q <= 0 || q >= 1 ? 0 : SLAM.height * (1 - Math.abs(2 * q - 1) ** 2.4); };

// ---------------------------------------------------------------- Compare
let compareCracks: Record<string, Crack> = {};
const compare = { name: 'santelmo' as Name | 'hero', clip: 'all', facing: 'right' as Facing, time: 0, playing: true, speed: 1 };
const ROWS: Facing[] = ['down', 'left', 'right', 'up'];
const OLD: Record<Clip, number> = { move: 0, warn: 1, attack: 2, cast: 2, settle: 3, tired: 3, rise: 0, hurt: 0, raise: 1, area: 2 };
interface Step { clip: string; ms: number; loop: number }
/** The order and the length of everything in a full sequence. */
function steps(): Step[] {
  if (compare.name === 'hero') return (['ready', 'run', 'swing', 'back', 'ready', 'run', 'roll', 'run', 'hurt'] as HeroClip[]).map((clip) => ({ clip, ms: HERO_MS[clip] * (clip === 'run' ? 2 : 1), loop: clip === 'ready' || clip === 'run' ? HERO_MS[clip] : 0 }));
  const { name } = compare, e = configOf(name), f = facts[name], walk = { clip: 'move', ms: f.loopMs * 2, loop: f.loopMs }, warn = { clip: 'warn', ms: e.windupMs, loop: 0 }, rest = [{ clip: 'settle', ms: SETTLE_MS, loop: 0 }, { clip: 'tired', ms: TIRED_MS, loop: TIRED_MS }, { clip: 'rise', ms: RISE_MS, loop: 0 }];
  const cast = 'cast' in f.clips ? [f.slam ? { ...warn, clip: 'raise' } : warn, { clip: 'cast', ms: 700, loop: 0 }, ...rest, walk] : [];
  const area = AREA[name] ? [warn, { clip: 'area', ms: AREA[name].ms, loop: 0 }, ...rest, walk] : [];
  return [walk, ...area, ...cast, warn, { clip: 'attack', ms: e.dashSpeed || f.slam ? e.dashMs : 520, loop: f.charge }, ...rest, walk, { clip: 'hurt', ms: HURT_MS, loop: 0 }];
}
function moment(): Step & { at: number } {
  const all = steps(), list = compare.clip === 'all' ? all : [all.find(({ clip }) => clip === compare.clip) ?? all[0]], pause = compare.clip === 'all' || list[0].loop ? 0 : 450; // hold the last picture for a moment
  let t = compare.time % (list.reduce((sum, { ms }) => sum + ms, 0) + pause);
  for (const one of list) { if (t < one.ms) return { ...one, at: t }; t -= one.ms; }
  const last = list[list.length - 1]; return { ...last, at: last.ms - 1 };
}
/** The arena is drawn with this many screen dots for each game pixel, so the new hero keeps his details. */
const FINE = 2;
/** How big one picture of a hero is, how far his middle is from its top, and how many dots of his sheet make one game pixel. */
const heroCell = (sheet: string) => (sheet === 'new-hero' ? [88, 40, FINE] : sheet === 'chibi-hero' || sheet === 'tall-hero' ? [128, 78, 1] : [80, 40, 1]);
/** The soft shadow under the hero: wide and faint, then small and dark where he stands. */
const heroShadow = (c: CanvasRenderingContext2D, x: number, y: number, low = false) => { for (const [r, h, a, dx] of low ? [[17, 5, 0.26, 0], [11, 3.5, 0.3, 0]] : [[23, 6.5, 0.28, -2], [18, 5, 0.3, -1], [12, 3.2, 0.3, 0]]) { c.fillStyle = `rgba(10,10,24,${a})`; c.beginPath(); c.ellipse(Math.round(x) + dx, Math.round(y), r, h, 0, 0, 7); c.fill(); } };
const drawHeroPicture = (c: CanvasRenderingContext2D, isNew: boolean, frame: number, facing: Facing, x: number, y: number, sheet = isNew ? 'new-hero' : 'hero') => { const [s, top, k] = heroCell(sheet); c.drawImage(pictures[sheet], frame * s * k, ROWS.indexOf(facing) * s * k, s * k, s * k, Math.round(x) - s / 2, Math.round(y) - top, s, s); };
/** What the hero looks like in the game now. */
const oldHero = (clip: string, k: number, time: number) => (clip === 'ready' ? Math.floor(time / 420) % 2 : clip === 'run' ? 2 + (Math.floor(time / 90) % 4) : clip === 'swing' || clip === 'back' ? (clip === 'swing' ? 6 : 9) + (k < 0.15 ? 0 : k < 0.38 ? 1 : 2) : clip === 'roll' ? 12 : 13);
/** Bakunawa has no pictures to compare. He is drawn live, so this shows him flying. */
const SHOW = 300, live = { snake: null as Snake | null, painter: null as Painter | null, turn: 0, last: 0, up: 0 };
const LIVE_CLIPS: Record<string, string> = { fly: 'Flying', roar: 'Coiled, roaring', rise: 'Rising from below', rest: 'Resting' };
function drawLive() {
  live.painter ??= new Painter(SHOW, SHOW); live.snake ??= new Snake(90, 170, 40);
  const { snake, painter } = live; let ms = clampMs(compare.time - live.last); live.last = compare.time; const cycle = compare.time % 13500, clip = compare.clip === 'all' ? (cycle < 4600 ? 'fly' : cycle < 7000 ? 'roar' : cycle < 11500 ? 'rise' : 'rest') : compare.clip;
  while (ms > 0) {
    const step = Math.min(16, ms); ms -= 16; const slow = clip === 'fly' ? 1 : 1.35; live.turn += step * 0.0014 * slow;
    if (clip === 'fly') snake.fly(step, 150 + Math.sin(live.turn) * 100, 175 + Math.sin(live.turn * 2 + 0.6) * 62, 42 + Math.sin(live.turn * 1.7) * 22, 165, 3.4); else if (clip === 'rise') { live.up += step; const u = live.up % 5000; if (u < 2600) snake.fly(step, 150 + Math.cos(u * 0.0028) * 95, 170 + Math.sin(u * 0.0028) * 55, -8 + 38 * Math.sin(u * 0.0062), 210, 4.6); else snake.fly(step, 150, 400, 74, snake.z < 0 ? 60 : 12, 5); } else if (clip === 'roar') snake.fly(step, 150 + Math.cos(live.turn * 1.9) * 62, 185 + Math.sin(live.turn * 1.9) * 40, 58, 140, 4); else snake.fly(step, 150, 200, 10, snake.z > 14 ? 90 : 3, 2);
    if (clip !== 'rise') live.up = 0; const loud = clip === 'roar' || (clip === 'rise' && live.up % 5000 > 3000);
    snake.sag(step, clip === 'rest'); snake.jaw += ((loud ? 1 : 0.3) - snake.jaw) * step * 0.006; snake.glow += ((loud ? 1.2 : 0.2) - snake.glow) * step * 0.004;
  }
  painter.paint(snake, clip === 'rest' ? 'shut' : clip === 'fly' ? 'calm' : 'hot'); painter.split(-1e9);
  for (const id of ['old', 'new']) {
    const canvas = $<HTMLCanvasElement>(id), c = canvas.getContext('2d')!, floor = PLACES.temple.floor; if (canvas.width !== SHOW) canvas.width = canvas.height = SHOW; c.imageSmoothingEnabled = false;
    for (let i = 0; i < 361; i++) { const n = floor[i % 17 ? 0 : 2] - 1; c.drawImage(pictures.ground, (n % 8) * 16, Math.floor(n / 8) * 16, 16, 16, (i % 19) * 16, Math.floor(i / 19) * 16, 16, 16); }
    if (id === 'old') drawMonster(c, 'bakunawa', false, clip === 'roar' ? 1 : clip === 'rest' ? 3 : Math.floor(compare.time / 260) % 2 ? 4 : 0, 150, 160); else { drawPools(c, snake); drawShadow(c, snake, SHOW, SHOW); drawGlow(c, painter, snake.glow); c.drawImage(painter.front, 0, 0); }
  }
  $('now').textContent = LIVE_CLIPS[clip];
}
const clampMs = (ms: number) => Math.max(0, Math.min(100, ms));
function drawCompare() {
  if (compare.name === 'bakunawa') return drawLive();
  const { name } = compare, { clip, ms, loop, at } = moment(), slam = name === 'hero' ? null : facts[name].slam, big = name === 'hero' ? 128 : slam ? facts[name].size + 32 : Math.max(128, facts[name].size), k = loop ? at / loop : at / ms;
  const now = name === 'hero' ? heroFrame(clip as HeroClip, k, !!loop) : loop ? loopAt(name, clip as Clip, k) : frameAt(name, clip as Clip, k);
  for (const id of ['old', 'new']) {
    const canvas = $<HTMLCanvasElement>(id), c = canvas.getContext('2d')!, isNew = id === 'new', mid = big / 2, down = slam ? 26 : 0; const fine = name === 'hero' ? FINE : 1; if (canvas.width !== big * fine) canvas.width = canvas.height = big * fine;
    c.setTransform(fine, 0, 0, fine, 0, 0);
    c.imageSmoothingEnabled = false;
    const across = Math.ceil(big / 16); for (let i = 0; i < across * across; i++) { const look = PLACES[(name !== 'hero' && HOME[name]) || 'forest'].floor, n = look[(i * 7) % 5 ? 0 : 1] - 1; c.drawImage(pictures.ground, (n % 8) * 16, Math.floor(n / 8) * 16, 16, 16, (i % across) * 16, Math.floor(i / across) * 16, 16, 16); }
    const hit = slam && clip === 'attack' ? slam.jump : slam && clip === 'cast' ? slam.ground : 9, since = (k - hit) * ms;
    if (name === 'buwaya') { c.fillStyle = 'rgba(12,42,52,.25)'; c.fillRect(0, 0, big, big); }
    if (slam && isNew && since >= 0) { const floor = mid + down + 48, crack = (compareCracks[clip] ??= makeCrack(mid + (clip === 'cast' ? 36 : 14), floor - 2, clip === 'cast' ? 0 : 'round', 'tree')); crack.age = since; drawCrack(c, crack); drawRing(c, crack.x, crack.y, since); }
    if (name === 'hero' && isNew) heroShadow(c, mid, mid + 18, clip === 'roll'); else { c.fillStyle = name !== 'hero' && sunk(name, clip, k) ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(mid, name === 'hero' ? mid + 20 : mid + down + facts[name].before / 2 - 2, name === 'hero' ? 8 : ENEMIES[name].radius * 1.3, name === 'hero' ? 3 : 4, 0, 0, 7); c.fill(); }
    if (name === 'hero') drawHeroPicture(c, isNew, isNew ? now : oldHero(clip, k, compare.time), compare.facing, mid, mid);
    else drawMonster(c, name, isNew, isNew ? now : clip === 'move' && Math.floor(at / 260) % 2 ? 4 : OLD[clip as Clip], mid, mid + down - (slam && isNew && clip === 'attack' ? jumpHeight(k, slam.jump) : 0));
  }
  const start = name === 'hero' ? heroStart(clip as HeroClip) : startOf(name, clip as Clip), many = name === 'hero' ? heroClips[clip as HeroClip] : facts[name].clips[clip as Clip];
  $('now').textContent = `${name === 'hero' ? HERO_NAMES[clip as HeroClip] : clipName(name, clip as Clip)}: picture ${now - start + 1} of ${many}`;
  document.querySelectorAll('#strip button').forEach((b, i) => b.classList.toggle('on', i === now));
}
/** The movement buttons and the small pictures depend on who is chosen. */
function fillStrip() {
  const { name } = compare, strip = $('strip'), clips = name === 'hero' ? heroClips : facts[name].clips, names: Record<string, string> = name === 'hero' ? HERO_NAMES : Object.fromEntries(clipList(name).map((q) => [q, clipName(name, q)])); strip.replaceChildren();
  $('clips').innerHTML = `<button data-clip="all">Full sequence</button>${Object.keys(clips).map((clip) => `<button data-clip="${clip}">${names[clip]}</button>`).join('')}`;
  const isLive = name === 'bakunawa'; if (isLive) $('clips').innerHTML = `<button data-clip="all">Full sequence</button>${Object.entries(LIVE_CLIPS).map(([k, v]) => `<button data-clip="${k}">${v}</button>`).join('')}`;
  onChoose('clip', (v) => { compare.clip = v; compare.time = live.last = 0; play(true); }); choose('clip', 'all'); compare.clip = 'all'; live.last = 0;
  $('facing').hidden = name !== 'hero'; $('before').textContent = name === 'hero' ? '1 picture for a dodge' : '5 pictures'; $('total').textContent = String(Object.values(clips).reduce((a, b) => a + b, 0));
  if (isLive) { $('total').textContent = 'drawn live, from every side:'; strip.textContent = 'He has no fixed pictures. His body follows his head, so every moment is new.'; return; }
  let frame = 0;
  for (const [clip, many] of Object.entries(clips)) {
    const row = document.createElement('div'), label = document.createElement('span'); label.textContent = names[clip]; row.append(label); strip.append(row);
    for (let i = 0; i < many; i++, frame++) {
      const button = document.createElement('button'), canvas = document.createElement('canvas'), s = name === 'hero' ? 108 : facts[name].size, c = canvas.getContext('2d')!, fine = name === 'hero' ? FINE : 1; canvas.width = canvas.height = s * fine; c.scale(fine, fine); button.append(canvas); row.append(button); button.title = `${names[clip]} ${i + 1}`;
      if (name === 'hero') drawHeroPicture(c, true, frame, compare.facing, 54, 78); else drawMonster(c, name, true, frame, s / 2, s / 2);
      button.onclick = () => { const one = steps().find((q) => q.clip === clip) ?? steps()[0]; choose('clip', clip); compare.clip = clip; compare.time = ((i + 0.5) / many) * (one.loop || one.ms); play(false); }; // stop on this picture
    }
  }
}
const play = (on: boolean) => { compare.playing = on; $('play').textContent = on ? 'Pause' : 'Play'; };
/** Marks one button in a group. */
const choose = (group: string, value: string) => document.querySelectorAll<HTMLElement>(`[data-${group}]`).forEach((b) => { const on = b.dataset[group] === value; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
const onChoose = (group: string, run: (value: string) => void) => document.querySelectorAll<HTMLElement>(`[data-${group}]`).forEach((b) => { b.onclick = () => { choose(group, b.dataset[group]!); run(b.dataset[group]!); b.blur(); }; });

// ---------------------------------------------------------------- Simulation
const W = 480, H = 272, SMALL = { left: 32, top: 48, right: 448, bottom: 238 }, ARENA = { ...SMALL };
/** The big arena, if we are in it, and the corner of the camera. In small arenas the camera never moves. */
type Arena = BigArena | PlaceArena;
let big: Arena | null = null; const arenas: Partial<Record<Place, Arena>> = {}; const PALETTE_WATER = 'rgba(40,110,130,.55)'; const cam = { x: 0, y: 0 }, eye = { x: 0, y: 0 };
const middle = () => ({ x: (ARENA.left + ARENA.right) / 2, y: (ARENA.top + ARENA.bottom) / 2 });
function moveCamera(ms: number) {
  if (!big) { cam.x = cam.y = 0; return; }
  const foe = [...foes].sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))[0], look = foe && Math.hypot(foe.x - hero.x, foe.y - hero.y) < 330 && !(foe instanceof Serpent) ? 0.28 : 0; // it leans toward the monster
  const x = between(hero.x + (foe ? foe.x - hero.x : 0) * look - W / 2, 0, WORLD.w - W), y = between(hero.y + (foe ? foe.y - hero.y : 0) * look - H / 2, 0, WORLD.h - H), k = ms ? 1 - Math.exp(-ms * 0.006) : 1; eye.x += (x - eye.x) * k; eye.y += (y - eye.y) * k; cam.x = Math.round(eye.x); cam.y = Math.round(eye.y);
}
const DODGE = { ms: 260, cooldown: 620, speed: 240 }, RUN = 95, FEET = 19;
const ANGLE: Record<Facing, number> = { right: 0, down: 90, left: 180, up: 270 };
const IMPACT = { hit: [45, 90, 2.4], last: [110, 260, 5], hurt: [70, 240, 6] } as const;
const HERO_ROLL_MS = 350, GRAVE = 1300;
const effects = { trail: true, claws: true, dust: true, sparks: true, shake: true, jump: true, burst: true, marks: true, cracks: true, bodies: false };
type Effect = keyof typeof effects;
let cracks: Crack[] = [], rings: { x: number; y: number; age: number }[] = [], runs: { x: number; y: number; angle: number; age: number }[] = [];
type Look = 'water' | 'moon' | 'earth';
const LOOK: Record<Look, [string, string, string]> = { water: ['#e6fbff', '#7cd0f0', '#2f88c8'], moon: ['#ffffff', '#cfe0ff', '#7088d8'], earth: ['#fff2cc', '#d8c08c', '#8a6a44'] };
/** A marked circle on the floor. It hurts once, when `wait` is over. */
interface Zone { x: number; y: number; r: number; wait: number; age: number; look: Look; done: boolean }
/** A ring that grows from a stomp. Roll through it. */
interface Shock { x: number; y: number; age: number; look: Look; max: number }
/** A wall of water that crosses the arena. Roll through it, or go around it. */
interface Wave { x: number; y: number; angle: number; age: number; wide: number }
let zones: Zone[] = [], shocks: Shock[] = [], waves: Wave[] = [];
const ZONE_AFTER = 420, SHOCK_SPEED = 0.15, WAVE_SPEED = 0.135, WAVE_MS = 2100;
const shockAt = (s: Shock) => 12 + s.age * SHOCK_SPEED;
/** Where the hero is, seen from a point on the floor. */
const fromFloor = (x: number, y: number) => ({ dx: hero.x - x, dy: (hero.y + FEET - y) / SLAM.flat });
/** Where the hero is, seen from a wave: ahead of it, and to its side. */
const fromWave = (w: Wave) => { const { dx, dy } = fromFloor(w.x, w.y), co = Math.cos(w.angle), si = Math.sin(w.angle); return { ahead: dx * co + dy * si - w.age * WAVE_SPEED, side: -dx * si + dy * co }; };
function updateAreas(ms: number) {
  const cave = sim.ground;
  for (const z of zones) {
    z.age += ms; if (z.done || z.age < z.wait) continue;
    z.done = true; const { dx, dy } = fromFloor(z.x, z.y); if (Math.hypot(dx, dy) < z.r) hurtHero();
    shake(110, z.r > 40 ? 5 : 2); if (effects.dust) spray(z.x, z.y - 6, z.r > 40 ? 60 : 16, LOOK[z.look], 0, z.r > 40 ? -170 : -90, z.r > 40 ? 110 : 60, 380);
    if (effects.cracks && z.look !== 'water') cracks.push(makeCrack(z.x, z.y, 'round', cave, 0.42));
  }
  zones = zones.filter((z) => z.age < z.wait + ZONE_AFTER);
  for (const s of shocks) { s.age += ms; if (s.age < 0) continue; const { dx, dy } = fromFloor(s.x, s.y); if (Math.abs(Math.hypot(dx, dy) - shockAt(s)) < 8) hurtHero(); }
  shocks = shocks.filter((s) => shockAt(s) < s.max);
  for (const w of waves) { w.age += ms; const { ahead, side } = fromWave(w); if (Math.abs(ahead) < 11 && Math.abs(side) < w.wide) hurtHero(); }
  waves = waves.filter((w) => w.age < WAVE_MS);
  cracks = cracks.slice(-12);
}
function drawZone(c: CanvasRenderingContext2D, z: Zone) {
  const [light, main, deep] = LOOK[z.look], k = Math.min(1, z.age / z.wait), flat = z.r * SLAM.flat;
  if (z.done) return;
  if (z.age < 0) return;
  c.globalAlpha = 0.2 + k * 0.3; c.fillStyle = deep; c.beginPath(); c.ellipse(z.x, z.y, z.r * k, flat * k, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  for (let i = 0; i < 40; i++) if ((i + Math.floor(z.age / 60)) % 5 < 3) { const a = (i / 40) * Math.PI * 2; c.fillStyle = k > 0.75 ? light : main; c.fillRect(Math.round(z.x + Math.cos(a) * z.r), Math.round(z.y + Math.sin(a) * flat), 2, 1); }
}
/** The part above the floor: a column of water, or a beam of moonlight. */
function drawZoneTop(c: CanvasRenderingContext2D, z: Zone) {
  const [light, main, deep] = LOOK[z.look], after = (z.age - z.wait) / ZONE_AFTER, soon = (z.wait - z.age) / 160;
  if (z.look === 'moon') {
    if (z.age < 0) return;
    if (!z.done) { c.globalAlpha = 0.12; c.fillStyle = main; c.fillRect(Math.round(z.x) - 1, 0, 3, Math.round(z.y)); c.globalAlpha = 1; return; }
    const w = z.r * (1 - after); for (const [q, color, alpha] of [[1, deep, 0.35], [0.7, main, 0.5], [0.35, light, 0.9]] as const) { c.globalAlpha = alpha * (1 - after); c.fillStyle = color; c.fillRect(Math.round(z.x - w * q), 0, Math.round(w * q * 2), Math.round(z.y)); c.beginPath(); c.ellipse(z.x, z.y, w * q, w * q * SLAM.flat, 0, 0, 7); c.fill(); }
    c.globalAlpha = 1; return;
  }
  if (!z.done) { if (soon < 1 && z.age > 0 && z.r < 40) { const y = z.y - 150 * soon; c.fillStyle = main; c.fillRect(Math.round(z.x) - 6, Math.round(y) - 20, 12, 20); c.fillStyle = light; c.fillRect(Math.round(z.x) - 4, Math.round(y) - 26, 5, 24); c.fillStyle = deep; c.fillRect(Math.round(z.x) + 3, Math.round(y) - 16, 3, 16); } return; } // the falling ball of water
  for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, q = z.r * (0.45 + after * 0.6), h = Math.round(Math.sin(Math.min(1, after * 1.1) * Math.PI) * (z.r * 0.75) * (0.6 + (i % 4) * 0.16)), x = Math.round(z.x + Math.cos(a) * q), y = Math.round(z.y + Math.sin(a) * q * SLAM.flat); c.fillStyle = [main, deep, main][i % 3]; c.fillRect(x - 2, y - h, 4, h); c.fillStyle = light; c.fillRect(x - 2, y - h - 2, 4, 3); }
}
function drawShock(c: CanvasRenderingContext2D, s: Shock) {
  if (s.age < 0) return; const r = shockAt(s), many = Math.round(r * 3), [light, main, deep] = LOOK[s.look];
  for (let i = 0; i < many; i++) { const a = (i / many) * Math.PI * 2, h = 3 + ((i * 7 + Math.floor(s.age / 50) * 3) % 5), x = Math.round(s.x + Math.cos(a) * r), y = Math.round(s.y + Math.sin(a) * r * SLAM.flat); c.fillStyle = deep; c.fillRect(x, y - 1, 3, 3); c.fillStyle = main; c.fillRect(x, y - h, 2, h); c.fillStyle = light; c.fillRect(x, y - h, 2, 1); }
}
function drawWave(c: CanvasRenderingContext2D, w: Wave) {
  const co = Math.cos(w.angle), si = Math.sin(w.angle), far = w.age * WAVE_SPEED, [light, main, deep] = LOOK.water, tall = 24 * Math.min(1, w.age / 220) * Math.min(1, (WAVE_MS - w.age) / 300), columns: [number, number, number, number][] = [];
  for (let s = -w.wide; s <= w.wide; s += 2) { const q = s / w.wide, back = q * q * 12, a = far - back; columns.push([w.x + co * a - si * s, w.y + (si * a + co * s) * SLAM.flat, Math.max(2, tall * (1 - q * q * 0.75) + Math.sin(s * 0.22 + w.age * 0.012) * 2.5), s]); }
  for (const [x0, y0, h, s] of columns.sort((m, n) => m[1] - n[1])) {
    const x = Math.round(x0), y = Math.round(y0), t = Math.round(h); c.fillStyle = 'rgba(10,30,60,.25)'; c.fillRect(x, y, 4, 3); c.fillStyle = deep; c.fillRect(x, y - t, 4, t); c.fillStyle = main; c.fillRect(x, y - t, 4, Math.round(t * 0.55)); c.fillStyle = light; c.fillRect(x, y - t - 2, 4, 3); if ((s + Math.floor(w.age / 40)) % 7 === 0) c.fillRect(x + 1, y - Math.round(t * 0.5), 2, 4);
  }
}
/** Pieces of the floor fly up. */
const rubble = (x: number, y: number, n: number, wide: number, up: number) => { if (!effects.cracks) return; const colors = PLACES[sim.ground].rubble; for (let i = 0; i < n; i++) bits.push({ x: x + random(-10, 10), y: y + random(-5, 5), vx: random(-wide, wide), vy: random(-up, -up * 0.35), g: 420, size: Math.random() < 0.3 ? 4 : Math.random() < 0.6 ? 3 : 2, color: colors[i % colors.length], age: 0, life: random(380, 680) }); };
const sim = { name: 'aswang' as Name | 'mixed', count: 1, art: 'new', heroArt: 'new', speed: 1, ground: 'swamp' as Place, watch: false, frozen: false, now: 0, stop: 0, shakeFor: 0, shakePower: 0, landed: 0, taken: 0 };
interface Bit { x: number; y: number; vx: number; vy: number; g: number; size: number; color: string; age: number; life: number; back?: boolean }
interface Ghost { name: Name; isNew: boolean; frame: number; x: number; y: number; flip: boolean; age: number }
interface Claw { foe: Foe; angle: number; turn: number; age: number; colors: string[] }
let bits: Bit[] = [], ghosts: Ghost[] = [], claws: Claw[] = [], sparks: { x: number; y: number; age: number }[] = [], foes: Foe[] = [], again: number[] = [], red = 0;
const CLAW_COLORS: Record<Name, string[]> = {
  aswang: ['#fff6dc', '#e8b890', '#b8604c'], sigbin: ['#f4ffdc', '#bcd890', '#5f8a4c'], manananggal: ['#fff6f0', '#d8a8d8', '#8a4a8c'], tiyanak: ['#ffffff', '#c8c8d8', '#6c6c88'], santelmo: ['#fffbe0', '#ffc044', '#d63420'], alimango: ['#ffe8d0', '#f0a060', '#a84030'],
  tikbalang: ['#fff0d0', '#d8a060', '#86482e'], kapre: ['#ffd766', '#f4742a', '#57443a'], siyokoy: ['#eafff4', '#7ce0c0', '#23807a'], berberoka: ['#d8fafc', '#48a8cc', '#3a6e5c'], buwaya: ['#fbf4cc', '#a8b46c', '#55683a'], bakunawa: ['#ffffff', '#7fd4cc', '#17687c'],
};
interface Shot { x: number; y: number; vx: number; vy: number; age: number; image: 'ember' | 'drop' | 'moon'; from: Name }
let shots: Shot[] = [];
const SHOT_LOOK = { ember: ['#fff0a8', '#ff9a3c', '#c2381c'], drop: ['#e6fbff', '#7cd0f0', '#2f88c8'], moon: ['#ffffff', '#cfe0ff', '#7088d8'] };
const spray = (x: number, y: number, n: number, colors: string[], vx: number, vy: number, wide: number, g: number) => { for (let i = 0; i < n; i++) bits.push({ x: x + random(-3, 3), y: y + random(-3, 3), vx: vx + random(-wide, wide), vy: vy + random(-wide, wide), g, size: Math.random() < 0.35 ? 3 : 2, color: colors[Math.floor(Math.random() * colors.length)], age: 0, life: random(220, 520) }); };
const hero = { x: 240, y: 190, facing: 'up' as Facing, vx: 0, vy: 0, swingAt: -1e9, wantAt: -1e9, swings: 0, dodgeAt: -1e9, dodge: { x: 1, y: 0 } as Direction, hurtAt: -1e9, safeUntil: 0, hit: new Set<Foe>(), swingFacing: 'up' as Facing, ghostAt: 0, rolled: true };
const between = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), random = (a: number, b: number) => a + Math.random() * (b - a);
const shake = (ms: number, power: number) => { if (effects.shake && !calm) { sim.shakeFor = Math.max(sim.shakeFor, ms); sim.shakePower = power; } };
const impact = (kind: keyof typeof IMPACT) => { const [stop, ms, power] = IMPACT[kind]; if (effects.shake) sim.stop = Math.max(sim.stop, stop); shake(ms, power); };
const dust = (x: number, y: number, n: number, push = 0) => { if (effects.dust) for (let i = 0; i < n; i++) bits.push({ x: x + random(-6, 6), y: y + random(-2, 1), vx: random(-28, 28) + push, vy: random(-26, -6), g: 30, size: Math.random() < 0.4 ? 3 : 2, color: sim.ground === 'flooded' || big?.wet(x, y) ? WET[Math.floor(Math.random() * 3)] : Math.random() < 0.5 ? '#e4d8b4' : '#b8a878', age: 0, life: random(240, 460), back: true }); };

const veil = document.createElement('canvas');
class Foe {
  readonly config: EnemyConfig; readonly brain: EnemyBrain;
  hp: number; age = random(0, 800); walked = random(0, 40); inMode = 0; from = 0; rising = 0; hurtFor = 0; knocked = 0; push = { x: 0, y: 0 }; flash = 0; jolt = 0; flip = false; ghostAt = 0; clawed = false; stepped = 0; attack: AttackConfig; angry = false; casting = false; landed = false; series = 0; area: { spec: Area; t: number; hit: boolean; next: number } | null = null; goal = { x: 0, y: 0 };
  constructor(readonly name: Name, public x: number, public y: number) {
    this.config = configOf(name); this.hp = this.config.hp; this.brain = new EnemyBrain(this.config); this.attack = this.config;
  }
  /** How much bigger than in the old art. Hands, mouths and feet are farther from the middle. */
  get zoom() { return sim.art === 'new' ? facts[this.name].zoom : 1; }
  get ground() { return this.y + facts[this.name].before / 2 - 2; }
  /** How far the dash is, from 0 to 1. */
  get dash() { return this.brain.mode === 'dash' ? Math.min(1, this.inMode / this.attack.dashMs) : 0; }
  /** The Old One is under the ground, on its way to the hero. */
  get under() { return this.name === 'buwaya' && !!this.area && !this.area.hit; }
  get sunk() { const { mode } = this.brain; return this.under || (!this.area && (mode === 'approach' ? this.rising <= 0 || sunk(this.name, 'rise', 1 - this.rising / RISE_MS) : mode === 'windup' && sunk(this.name, 'warn', this.from + (1 - this.from) * (this.inMode / this.attack.windupMs)))) && facts[this.name].water; }
  get hidden() { return this.brain.disguised || this.under; }
  startArea() { const spec = AREA[this.name]; if (!spec) return; this.area = { spec: this.angry ? { ...spec, warn: spec.warn * 0.8 } : spec, t: 0, hit: false, next: 0 }; this.brain.aim = velocityFor({ x: hero.x - this.x, y: hero.y - this.y }, 1); if (this.under) spray(this.x, this.ground - 6, 24, LOOK.water, 0, -80, 60, 260); }
  updateArea(ms: number) {
    const area = this.area!, { spec } = area, side = this.flip ? -1 : 1, floor = this.ground - 2, seconds = ms / 1000, r = this.config.radius; area.t += ms;
    const begin = spec.warn + spec.ms * spec.at;
    if (this.under && area.t < spec.warn - 450) { // it swims after the hero, then stops: that is the moment to leave
      const dx = hero.x - this.x, dy = hero.y + FEET - this.ground, far = Math.hypot(dx, dy) || 1, go = Math.min(far, 150 * seconds); this.x = between(this.x + (dx / far) * go, ARENA.left + r, ARENA.right - r); this.y = between(this.y + (dy / far) * go, ARENA.top + r, ARENA.bottom - r); if (Math.abs(dx) > 6) this.flip = dx < 0;
    } else if (!area.hit && this.name !== 'buwaya') { const dx = hero.x - this.x; if (area.t < spec.warn - 200) { this.brain.aim = velocityFor({ x: dx, y: hero.y - this.y }, 1); if (Math.abs(dx) > 6) this.flip = dx < 0; } }
    if (this.name === 'buwaya' && !area.next && area.t >= spec.warn - 450) { area.next = 1; zones.push({ x: this.x, y: floor, r: this.angry ? 62 : 54, wait: 450 + spec.ms * spec.at, age: 0, look: 'water', done: false }); }
    if (!area.hit && area.t >= (this.name === 'buwaya' ? spec.warn : begin)) {
      area.hit = true;
      if (this.name === 'tikbalang') {
        const x = this.x + side * 22 * this.zoom; shake(300, 5); if (effects.shake) sim.stop = 50; rubble(x, floor, 26, 110, 200); dust(x, floor, 14); if (effects.cracks) cracks.push(makeCrack(x, floor, 'round', sim.ground, 0.7));
        for (let i = 0; i < (this.angry ? 3 : 2); i++) shocks.push({ x, y: floor, age: -i * 420, look: 'earth', max: 190 });
      }
      if (this.name === 'siyokoy') { const x = this.x + side * 18 * this.zoom, { dx, dy } = fromFloor(x, floor), angle = Math.atan2(dy, dx); shake(220, 3); spray(x, floor - 8, 40, LOOK.water, side * 40, -90, 80, 260); for (let i = 0; i < (this.angry ? 2 : 1); i++) waves.push({ x: x - Math.cos(angle) * i * 60, y: floor - Math.sin(angle) * i * 60 * SLAM.flat, angle, age: 0, wide: 78 }); }
      if (this.name === 'berberoka') { shake(500, 2); const many = this.angry ? 11 : 8; for (let i = 0; i < many; i++) { const [x, y] = i ? somewhere() : [hero.x, hero.y + FEET]; zones.push({ x, y, r: 27, wait: 900, age: -i * 110, look: 'water', done: false }); } }
    }
    if (this.name === 'berberoka' && area.hit && area.t < spec.warn + spec.ms * 0.75 && effects.dust) spray(this.x + side * 6 * this.zoom, this.ground - 88 * this.zoom, 2, LOOK.water, side * 6, -230, 18, 120);
    if (this.name === 'bakunawa' && area.hit && area.t >= area.next && area.t < spec.warn + spec.ms * 0.85) { area.next = area.t + (this.angry ? 190 : 270); zones.push({ x: hero.x + random(-7, 7), y: hero.y + FEET + random(-4, 4), r: 25, wait: 700, age: 0, look: 'moon', done: false }); if (this.angry) zones.push({ x: random(ARENA.left + 26, ARENA.right - 26), y: random(ARENA.top + 24, ARENA.bottom - 6), r: 25, wait: 700, age: 0, look: 'moon', done: false }); }
    if (area.t >= spec.warn + spec.ms) { this.area = null; this.brain.startle(this.config.tiredMs); this.inMode = 0; }
  }
  get slam() { return facts[this.name].slam; }
  /** Nothing can reach him while he is high up. */
  get inAir() { return !!this.slam && this.brain.mode === 'dash' && !this.casting && jumpHeight(this.dash, this.slam.jump) > 14; }
  get lift() { if (this.slam) return this.brain.mode === 'dash' && !this.casting ? jumpHeight(this.dash, this.slam.jump) : 0; return effects.jump && this.brain.mode === 'dash' && !this.casting && !facts[this.name].charge && this.name !== 'alimango' ? Math.sin(this.dash * Math.PI) * (FLYING(this.name) ? -7 : 11) : 0; } // the Manananggal swoops down
  get frame(): number {
    const { mode } = this.brain, t = this.inMode, { name } = this, f = facts[name];
    if (sim.art === 'old' && this.area) return this.under ? 0 : this.area.hit ? 2 : 1;
    if (sim.art === 'old') return mode === 'approach' ? (Math.floor(this.age / 260) % 2 ? 4 : 0) : { windup: 1, dash: 2, tired: 3 }[mode];
    if (this.area) { const { spec, t: at } = this.area; return this.under ? loopAt(name, 'move', this.age / f.loopMs) : at < spec.warn ? frameAt(name, 'warn', at / spec.warn) : frameAt(name, 'area', (at - spec.warn) / spec.ms); }
    if (this.hurtFor > 0 && mode !== 'dash' && mode !== 'windup' && !this.brain.disguised) return frameAt(name, 'hurt', 1 - this.hurtFor / HURT_MS);
    if (mode === 'windup') return frameAt(name, f.slam && this.brain.shooting ? 'raise' : 'warn', this.from + (1 - this.from) * (t / this.attack.windupMs));
    if (mode === 'dash') return this.casting && 'cast' in f.clips ? frameAt(name, 'cast', this.dash) : f.charge ? loopAt(name, 'attack', t / f.charge) : frameAt(name, 'attack', this.dash);
    if (mode === 'tired') return t < SETTLE_MS ? frameAt(name, 'settle', t / SETTLE_MS) : loopAt(name, 'tired', (t - SETTLE_MS) / TIRED_MS);
    if (this.rising > 0) return frameAt(name, 'rise', 1 - this.rising / RISE_MS);
    return loopAt(name, 'move', f.walkPx ? this.walked / f.walkPx : this.age / f.loopMs);
  }
  change(before: EnemyMode) {
    const { mode, aim } = this.brain;
    this.inMode = 0;
    if (mode === 'windup') { this.from = before === 'dash' ? facts[this.name].again : 0; if (facts[this.name].water && effects.dust) spray(this.x, this.ground - 8, 26, SHOT_LOOK.drop, 0, -90, 70, 260); }
    if (mode === 'approach') this.rising = RISE_MS;
    if (mode === 'dash') { this.clawed = false; this.casting = this.brain.shooting; this.landed = false; if (this.slam) { this.goal = { x: between(hero.x, ARENA.left + this.config.radius, ARENA.right - this.config.radius), y: between(hero.y + FEET - facts[this.name].before / 2 + 2, ARENA.top + this.config.radius, ARENA.bottom - this.config.radius) }; if (!this.casting) dust(this.x, this.ground, 16); return; } if (this.config.enraged) shake(120, 2); if (this.casting) this.shoot(); else if (!FLYING(this.name)) dust(this.x, this.ground, 9, -aim.x * 40); }
    if (before === 'dash' && !this.slam && !this.casting && !FLYING(this.name)) dust(this.x + aim.x * 8, this.ground, 7, aim.x * 45);
    if (this.brain.crashed) { shake(this.config.enraged ? 200 : 120, this.config.enraged ? 4 : 2); if (this.config.enraged) dust(this.x + aim.x * this.config.radius, this.ground, 16); }
  }
  /** The fists hit the ground. The floor breaks, and everything close by is hurt. */
  smash() {
    const side = this.flip ? -1 : 1, cave = sim.ground, y = this.ground - 2;
    shake(this.casting ? 260 : 360, this.casting ? 4 : 6); if (effects.shake) sim.stop = 60;
    if (this.casting) {
      const x = this.x + side * 26 * this.zoom, middle = Math.atan2((hero.y + FEET - y) / SLAM.flat, hero.x - x);
      for (const turn of this.angry ? [-0.45, 0, 0.45] : [0]) { runs.push({ x, y, angle: middle + turn, age: 0 }); if (effects.cracks) cracks.push(makeCrack(x, y, middle + turn, cave)); }
      rubble(x, y, 16, 90, 170); dust(x, y, 12);
    } else {
      const x = this.x + side * 10 * this.zoom; if (effects.cracks) cracks.push(makeCrack(x, y, 'round', cave)); if (effects.dust) rings.push({ x, y, age: 0 });
      rubble(x, y, 34, 130, 230); dust(x - 24, y, 12, -50); dust(x + 24, y, 12, 50);
      if (Math.hypot(hero.x - x, (hero.y + FEET - y) / SLAM.flat) < SLAM.radius) hurtHero();
    }
    cracks = cracks.slice(-10);
  }
  /** Fire, water or moon stones, in a fan toward the hero. */
  shoot() {
    const { count, speed, spread, image } = this.config.shots!, middle = Math.atan2(this.brain.aim.y, this.brain.aim.x), kind = image === 'drop' ? 'drop' : image === 'moon-stone' ? 'moon' : 'ember', x = this.x + this.brain.aim.x * this.config.radius * this.zoom, y = this.y + this.brain.aim.y * this.config.radius - 4 - (this.zoom - 1) * 70; // from the mouth
    for (let i = 0; i < count; i++) { const a = middle + ((i - (count - 1) / 2) * spread * Math.PI) / 180; shots.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, age: 0, image: kind, from: this.name }); }
    if (effects.sparks) spray(x, y, 14, SHOT_LOOK[kind], this.brain.aim.x * 70, this.brain.aim.y * 70, 50, 0);
  }
  update(ms: number) {
    this.age += ms; this.hurtFor -= ms; this.rising -= ms; this.flash -= ms; this.jolt -= ms;
    if (this.area) { this.updateArea(ms); return; }
    const r = this.config.radius, seconds = ms / 1000;
    let v: Direction = this.push;
    if (this.knocked > 0) this.knocked -= ms;
    else {
      const atWall = this.x <= ARENA.left + r || this.x >= ARENA.right - r || this.y <= ARENA.top + r || this.y >= ARENA.bottom - r, before = this.brain.mode, k = this.dash;
      v = this.brain.update(ms, this, hero, atWall && !this.slam); this.inMode += ms;
      if (this.slam && before === 'dash' && this.brain.mode === 'dash' && !this.casting && k >= 0.1 && k < this.slam.jump) { const left = Math.max(ms, (this.slam.jump - k) * this.attack.dashMs) / 1000; v = { x: (this.goal.x - this.x) / left, y: (this.goal.y - this.y) / left }; } // he lands where the hero stood
      if (this.brain.mode !== before) this.change(before);
      if (before === 'approach' && this.brain.mode === 'windup' && AREA[this.name] && this.series++ % 2 === 0) { this.startArea(); return; } // every other time
      const look = this.brain.mode === 'approach' ? hero.x - this.x : this.brain.aim.x * 60;
      if (this.brain.mode !== 'tired' && Math.abs(look) > 6) this.flip = look < 0 !== (!!this.config.backward && this.brain.mode === 'approach');
    }
    const x = between(this.x + v.x * seconds, ARENA.left + r, ARENA.right - r), y = between(this.y + v.y * seconds, ARENA.top + r, ARENA.bottom - r);
    this.walked += Math.hypot(x - this.x, y - this.y); this.x = x; this.y = y;
    if (big && !FLYING(this.name) && !this.inAir) { const up = this.ground - this.y, [bx, by] = big.block(this.x, this.ground, r * 0.6); this.x = bx; this.y = by - up; }
    const step = facts[this.name].walkPx;
    if (step && this.brain.mode === 'approach' && this.walked - this.stepped > step / 2) { this.stepped = this.walked; dust(this.x, this.ground, this.config.enraged ? 3 : 1); }
    if (this.brain.mode !== 'dash') return;
    if (this.slam) {
      if (!this.landed && this.dash >= (this.casting ? this.slam.ground : this.slam.jump)) { this.landed = true; this.smash(); }
      if (this.inAir) { this.ghostAt -= ms; if (effects.trail && this.ghostAt <= 0) { this.ghostAt = 45; ghosts.push({ name: this.name, isNew: sim.art === 'new', frame: this.frame, x: this.x, y: this.y - this.lift, flip: this.flip, age: 0 }); } }
      return;
    }
    if (this.casting) { if (Math.hypot(this.x - hero.x, this.y - hero.y - 4) < r + 8) hurtHero(); return; }
    if (facts[this.name].charge && Math.random() < 0.3) dust(this.x - this.brain.aim.x * r, this.ground, 1, -this.brain.aim.x * 30);
    this.ghostAt -= ms;
    if (effects.trail && this.ghostAt <= 0) { this.ghostAt = 45; ghosts.push({ name: this.name, isNew: sim.art === 'new', frame: this.frame, x: this.x, y: this.y - this.lift, flip: this.flip, age: 0 }); }
    if (!this.clawed && this.dash > 0.5) { this.clawed = true; if (effects.claws) claws.push({ foe: this, angle: Math.atan2(this.brain.aim.y, this.brain.aim.x), turn: this.flip ? -1 : 1, age: 0, colors: CLAW_COLORS[this.name] }); }
    if (Math.hypot(this.x - hero.x, this.y - hero.y - 4) < r + 8) hurtHero();
  }
  /** Can a sword at this place reach it? */
  reached(x: number, y: number, r: number) { return !this.inAir && Math.hypot(this.x - x, this.y - y) <= r + this.config.radius; }
  /** Where the sparks go. */
  get heart() { return { x: this.x, y: this.y }; }
  get label() { return { approach: this.brain.disguised ? 'pretending' : 'walking', windup: this.area?.hit ? 'attacking' : 'warning', dash: 'attacking', tired: 'resting' }[this.brain.mode]; }
  hit(damage: number) {
    if (this.hidden || (this.config.shell && this.brain.mode !== 'tired')) return false;
    this.hp -= damage; if (this.config.enraged && !this.angry && this.hp <= this.config.hp / 2) { this.angry = true; this.brain.enrage(); this.attack = { ...this.config, ...this.config.enraged }; } this.flash = 80; this.jolt = 150; this.hurtFor = HURT_MS;
    if (this.brain.mode !== 'dash' && !this.config.enraged) { const a = Math.atan2(this.y - hero.y, this.x - hero.x); this.push = { x: Math.cos(a) * 140, y: Math.sin(a) * 140 }; this.knocked = 120; }
    return true;
  }
  draw(c: CanvasRenderingContext2D) {
    const isNew = sim.art === 'new', k = Math.max(0, this.jolt / 150), sx = 1 + 0.14 * k * k, sy = 1 - 0.12 * k * k;
    const white = this.flash > 0 ? tint(`${isNew ? 'new' : 'old'}-${this.name}`, '#ffffff') : undefined, top = this.y - this.lift, size = facts[this.name].size;
    if (this.zoom === 1 || hero.y + FEET >= this.ground || Math.hypot(hero.x - this.x, hero.y - top) > size * 0.6) { drawMonster(c, this.name, isNew, this.frame, this.x, top, this.flip, sx, sy, white); return; }
    // The hero is behind a big boss: the boss is see-through around him, so he never gets lost.
    if (veil.width !== size) veil.width = veil.height = size; const v = veil.getContext('2d')!, x = Math.round(this.x) - size / 2, y = Math.round(top) - size / 2; v.globalCompositeOperation = 'source-over'; v.globalAlpha = 1; v.imageSmoothingEnabled = false; v.clearRect(0, 0, size, size);
    drawMonster(v, this.name, isNew, this.frame, size / 2, size / 2, this.flip, sx, sy, white);
    v.globalCompositeOperation = 'destination-out'; for (const [r, alpha] of [[29, 0.3], [24, 0.5]] as const) { v.globalAlpha = alpha; v.beginPath(); v.arc(hero.x - x, hero.y - y, r, 0, 7); v.fill(); }
    c.drawImage(veil, x, y);
  }
}
type Act = 'soar' | 'dive' | 'moonfall' | 'ring' | 'breath' | 'tired';
/** A place for something that falls from above. In a big arena it stays near the hero. */
const somewhere = (): [number, number] => { const left = ARENA.left + 26, right = ARENA.right - 26, top = ARENA.top + 24, low = ARENA.bottom - 6; return big ? [between(hero.x + random(-190, 190), left, right), between(hero.y + FEET + random(-92, 92), top, low)] : [random(left, right), random(top, low)]; };
/** Bakunawa in the arena: he flies around it and attacks in four ways. */
class Serpent extends Foe {
  readonly snake = new Snake(cam.x - 60, cam.y + 120, 60); readonly painter = new Painter(W, H);
  act: Act = 'soar'; t = 0; turn = 0; round = 0; step = 0; shotsLeft = 0; low: { x: number; d: number; r: number } = { x: 0, d: 0, r: 0 };
  lane: { x: number; d: number; a: number; on: boolean } | null = null; ring = { x: cam.x + 240, d: cam.y + 150, r: 84 }; spot = { x: cam.x + 240, d: cam.y + 100 }; rise = -1;
  constructor() { super('bakunawa', cam.x + 240, cam.y + 100); for (let i = 0; i < 160; i++) this.soar(16); this.snake.shape(); }
  private soar(ms: number) { this.turn += ms * (this.angry ? 0.0017 : 0.00135); this.snake.fly(ms, cam.x + 240 + Math.sin(this.turn) * (big ? 235 : 172), cam.y + 140 + Math.sin(this.turn * 2 + 0.6) * (big ? 84 : 62), 46 + Math.sin(this.turn * 1.7) * 26, this.angry ? 225 : 180, 3.2); }
  begin(act: Act) { this.act = act; this.t = 0; this.step = 0; this.rise = -1; this.lane = null; if (act === 'dive') this.shotsLeft = this.angry ? 3 : 2; if (act === 'breath') this.shotsLeft = this.angry ? 3 : 2; }
  get label() { return this.act === 'soar' ? 'flying' : this.act === 'tired' ? 'resting' : this.danger || this.step > 0 ? 'attacking' : 'warning'; }
  /** He never pretends or hides, so a sword that reaches him always counts. */
  get hidden() { return false; }
  /** His body hurts only in these moments. */
  get danger() { return (this.act === 'dive' && !!this.lane?.on) || (this.act === 'ring' && this.t > 1500); }
  get heart() { return { x: this.low.x, y: this.low.d - 12 }; }
  reached(x: number, y: number, r: number) { // any part that is close to the floor
    const part = this.snake.nodes.find((p) => p.s % 6 === 0 && p.z < 24 && p.z > -4 && Math.hypot(p.x - x, p.d - y - 12) < r + p.r); if (part) this.low = part; return !!part;
  }
  update(ms: number) {
    const { snake } = this, feet = hero.y + FEET; this.age += ms; this.flash -= ms; this.hurtFor -= ms; this.t += ms; snake.angry = this.angry;
    let jaw = 0.25, glow = 0.15; const t = this.t;
    if (this.act === 'soar') { this.soar(ms); if (t > (this.angry ? 1500 : 2300)) this.begin((['dive', 'moonfall', 'ring', 'breath'] as Act[])[this.round++ % 4]); }
    if (this.act === 'dive') {
      jaw = 1; glow = 0.5;
      if (!this.lane) { // he leaves the arena, then the lane is marked
        const left = snake.x < cam.x + 240; snake.fly(ms, left ? cam.x - 80 : cam.x + W + 80, cam.y + 110, 70, 340, 4.5);
        if (snake.x < cam.x - 45 || snake.x > cam.x + W + 45) { const x = snake.x < cam.x ? cam.x - 50 : cam.x + W + 50, d = between(feet + random(-46, 46), ARENA.top + 32, ARENA.bottom - 12); this.lane = { x, d, a: Math.atan2((feet - d) / SLAM.flat, hero.x - x), on: false }; this.t = 0; }
      } else if (!this.lane.on) { snake.time += ms / 1000; if (t > (this.angry ? 560 : 780)) { this.lane.on = true; this.t = 0; snake.x = this.lane.x; snake.d = this.lane.d; snake.z = 10; snake.heading = this.lane.a; snake.trail = []; for (let i = 0; i < 160; i++) snake.trail.push({ x: snake.x - Math.cos(this.lane.a) * i * 3, d: snake.d - Math.sin(this.lane.a) * i * 3 * SLAM.flat, z: 10 }); shake(500, 3); } }
      else { const a = this.lane.a; snake.fly(ms, snake.x + Math.cos(a) * 100, snake.d + Math.sin(a) * 100 * SLAM.flat, 10, this.angry ? 520 : 450, 9); if (Math.random() < 0.7) { dust(snake.x, snake.d + 8, 2, -Math.cos(a) * 60); rubble(snake.x, snake.d + 6, 1, 60, 120); }
        const tail = snake.nodes[snake.nodes.length - 1]; if ((snake.x < cam.x - 30 || snake.x > cam.x + W + 30) && (!tail || t > 1700)) { this.step++; if (--this.shotsLeft > 0) this.lane = null; else this.begin('tired'); } }
    }
    if (this.act === 'moonfall') {
      const a = this.age * 0.0026; snake.fly(ms, cam.x + 240 + Math.cos(a) * 84, cam.y + 138 + Math.sin(a) * 50, 60, 185, 4.4); jaw = 1; glow = 1.3; const long = this.angry ? 4200 : 3400;
      if (t > 900 && t < long - 500 && t > 900 + this.step * (this.angry ? 210 : 290)) { this.step++; const fall = (x: number, y: number) => zones.push({ x, y, r: 25, wait: 700, age: 0, look: 'moon', done: false }); fall(hero.x + random(-7, 7), feet + random(-4, 4)); if (this.angry || this.step % 3 === 0) fall(...somewhere()); }
      if (t > long) this.begin('tired');
    }
    if (this.act === 'ring') { // he flies around the hero, then the circle closes. Roll through him
      if (t < 900) { const k = Math.min(1, ms * 0.006); this.ring.x += (between(hero.x, ARENA.left + 93, ARENA.right - 93) - this.ring.x) * k; this.ring.d += (between(feet, ARENA.top + 64, ARENA.bottom - 52) - this.ring.d) * k; }
      const speed = this.angry ? 430 : 370, r = t < 1500 ? 88 : Math.max(24, 88 - (t - 1500) * (this.angry ? 0.036 : 0.028)), a = Math.atan2((snake.d - this.ring.d) / SLAM.flat, snake.x - this.ring.x) + 46 / r; this.ring.r = r;
      snake.fly(ms, this.ring.x + Math.cos(a) * r, this.ring.d + Math.sin(a) * r * SLAM.flat, 11, speed, 16); jaw = 0.8; glow = 0.6; if (t > 1500) { this.step = 1; if (Math.random() < 0.4) dust(snake.x, snake.d + 8, 1); }
      if (t > 3700) this.begin('tired');
    }
    if (this.act === 'breath') { // he swims through the floor in big arches, rears up over the hero, and roars moon stones
      if (this.rise < 0) {
        const wave = -10 + 44 * Math.sin((t - 500) * 0.0055), near = Math.hypot(this.spot.x - snake.x, (this.spot.d - snake.d) / SLAM.flat) < 45;
        if (t < 60) this.spot = { x: between(hero.x + (feet < ARENA.bottom - 33 ? (hero.x < middle().x ? 105 : -105) : 0), ARENA.left + 58, ARENA.right - 58), d: Math.max(ARENA.top + 70, feet - 88) };
        snake.fly(ms, this.spot.x, this.spot.d, t < 500 ? -30 : wave, 250, near ? 2 : 4.2); jaw = 0.5;
        if (t > (this.angry ? 1900 : 2500) && (near || t > 4200) && snake.z < 4) { this.rise = 0; shake(420, 4); spray(snake.x, snake.d, 60, LOOK.moon, 0, -170, 100, 380); }
      } else {
        this.rise += ms; snake.fly(ms, hero.x, feet, 76, 13, 7); jaw = this.rise < 650 ? 0.3 : 1; glow = 1.3;
        if (this.rise > 950 + this.step * 640) {
          if (this.shotsLeft <= 0) { this.begin('tired'); snake.jaw = 0.6; } else {
            this.step++; this.shotsLeft--; const many = 9, x = snake.x + Math.cos(snake.heading) * 34, y = snake.d - snake.z + Math.sin(snake.heading) * 22, middle = Math.atan2(hero.y - y, hero.x - x); for (let i = 0; i < many; i++) { const q = middle + (i - (many - 1) / 2) * 0.24 + (this.step % 2 ? 0 : 0.12); shots.push({ x, y, vx: Math.cos(q) * 125, vy: Math.sin(q) * 125, age: 0, image: 'moon', from: 'bakunawa' }); } spray(x, y, 18, LOOK.moon, Math.cos(middle) * 80, Math.sin(middle) * 80, 60, 0); shake(200, 3);
          }
        }
      }
    }
    if (snake.pools.length && effects.dust && Math.random() < 0.5) { const p = snake.pools[Math.floor(Math.random() * snake.pools.length)]; spray(p.x, p.d, 2, LOOK.moon, 0, -70, 45, 260); }
    if (this.act === 'tired') { const out = this.step === 0 && (Math.abs(snake.x - cam.x - 240) > 45 || snake.d < Math.max(cam.y + 90, ARENA.top + 30) || snake.d > Math.min(cam.y + 215, ARENA.bottom - 14)); snake.fly(ms, out ? cam.x + 240 : snake.x + Math.cos(snake.heading) * 50, out ? between(cam.y + 160, ARENA.top + 60, ARENA.bottom - 40) : snake.d + Math.sin(snake.heading) * 10, 10, out ? 300 : 5, 5); jaw = 0.35 + Math.sin(t * 0.006) * 0.12; glow = 0; if (out) this.t = Math.min(t, 200); else if (this.step === 0) { this.step = 1; shake(200, 4); dust(snake.x, snake.d + 8, 16); } if (t > (this.angry ? 2300 : 2900)) this.begin('soar'); }
    snake.sag(ms, this.act === 'tired'); snake.jaw += (jaw - snake.jaw) * Math.min(1, ms * 0.008); snake.glow += (glow - snake.glow) * Math.min(1, ms * 0.005);
    snake.shape(); this.x = snake.x; this.y = snake.d - FEET;
    if (effects.trail && this.act !== 'tired' && Math.random() < 0.6) { const p = snake.nodes[Math.floor(Math.random() * snake.nodes.length)]; if (p) bits.push({ x: p.x + random(-9, 9), y: p.d - p.z + random(-9, 9), vx: random(-6, 6), vy: random(4, 18), g: 10, size: Math.random() < 0.3 ? 2 : 1, color: ['#ffffff', '#cfe0ff', '#7fd4cc'][Math.floor(Math.random() * 3)], age: 0, life: random(400, 900) }); }
    if (this.danger && snake.nodes.some((p) => p.s % 6 === 0 && p.z < 24 && Math.hypot(p.x - hero.x, (p.d - feet) / SLAM.flat) < p.r + 3)) hurtHero();
  }
  order(what: string) { if (what === 'area') this.begin((['dive', 'moonfall', 'ring', 'breath'] as Act[])[this.round++ % 4]); else if (what === 'rest') this.begin('tired'); else if (what === 'hurt') { this.hit(this.hp > 4 ? 4 : 0); impact('hit'); } }
  paint() { const { snake } = this; this.painter.ox = cam.x; this.painter.oy = cam.y; this.painter.paint(snake, this.act === 'tired' ? 'shut' : this.act === 'soar' && !this.angry ? 'calm' : 'hot', this.flash > 0); this.painter.split(hero.y + FEET, hero.x, hero.y + 4); }
  warn(c: CanvasRenderingContext2D) {
    if (this.lane && !this.lane.on) { const { x, d, a } = this.lane, k = Math.min(1, this.t / 600), far = 620 * k, ex = x + Math.cos(a) * far, ey = d + Math.sin(a) * far * SLAM.flat; c.lineCap = 'butt'; c.strokeStyle = 'rgba(20,8,40,.35)'; c.lineWidth = 28; c.beginPath(); c.moveTo(x, d); c.lineTo(ex, ey); c.stroke(); c.fillStyle = '#cfe0ff'; for (let i = 0; i < far; i += 12) for (const s of [-14, 14]) c.fillRect(Math.round(x + Math.cos(a) * (i + (this.t * 0.12) % 12)), Math.round(d + Math.sin(a) * i * SLAM.flat + s), 6, 1); }
    if (this.act === 'ring' && this.t < 1500) { c.strokeStyle = 'rgba(207,224,255,.5)'; c.lineWidth = 1; c.beginPath(); c.ellipse(this.ring.x, this.ring.d, this.ring.r, this.ring.r * SLAM.flat, 0, 0, 7); c.stroke(); }
  }
  /** Where the lone hero should go. */
  advice(): Direction | null {
    const feet = hero.y + FEET, { snake } = this; const roll = (x: number, y: number) => { hero.dodge = { x, y }; if (sim.now > hero.dodgeAt + DODGE.cooldown) wantDodge = true; return hero.dodge; };
    if (this.lane) { const { x, d, a } = this.lane, off = -(hero.x - x) * Math.sin(a) + ((feet - d) / SLAM.flat) * Math.cos(a), s = (off >= 0 ? 1 : -1) * (feet > ARENA.bottom - 33 ? -1 : 1), side = feet > ARENA.bottom - 38 ? -1 : feet < ARENA.top + 42 ? 1 : s; return Math.abs(off) < 44 ? { x: -Math.sin(a) * side, y: Math.cos(a) * side } : { x: 0, y: 0 }; }
    if (this.act === 'ring') { if (this.t < 1500 || Math.hypot(hero.x - this.ring.x, (feet - this.ring.d) / SLAM.flat) > this.ring.r + 20) return { x: 0, y: 0 }; return this.ring.r < 62 ? roll(middle().x - hero.x + 0.1, 0) : { x: 0, y: 0 }; }
    if (this.act !== 'tired') return { x: Math.sin(sim.now * 0.0016), y: Math.cos(sim.now * 0.0013) * 0.6 };
    const near = [...snake.nodes].filter((p) => p.s % 10 === 0 && p.z < 22 && p.z > -4 && p.x > ARENA.left + 8 && p.x < ARENA.right - 8).sort((p, q) => Math.hypot(p.x - hero.x, p.d - feet) - Math.hypot(q.x - hero.x, q.d - feet))[0]; if (!near) return { x: 0, y: 0 };
    const dx = near.x - hero.x, dy = near.d - feet; if (Math.hypot(dx, dy) < 26) { hero.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; if (sim.now > hero.swingAt + 420) hero.wantAt = sim.now; return { x: 0, y: 0 }; } return { x: dx, y: dy };
  }
}
/** The monster falls apart into its own pixels, and the wind takes them. */
function burst(foe: Foe) {
  if (!effects.burst) return;
  if (foe instanceof Serpent) { foe.paint(); foe.painter.pixels((x, y, color) => { if (Math.random() < 0.6) bits.push({ x, y, vx: random(-20, 36), vy: random(-60, -8), g: -30, size: 2, color, age: -random(0, 700), life: random(500, 1300) }); }); return; }
  const isNew = sim.art === 'new', s = isNew ? facts[foe.name].size : facts[foe.name].before, sheet = document.createElement('canvas'); sheet.width = sheet.height = s;
  const c = sheet.getContext('2d', { willReadFrequently: true })!; drawMonster(c, foe.name, isNew, isNew ? startOf(foe.name, 'hurt') : 3, s / 2, s / 2, foe.flip);
  const { data } = c.getImageData(0, 0, s, s);
  for (let y = 0; y < s; y += 2) for (let x = 0; x < s; x += 2) {
    const i = (y * s + x) * 4; if (!data[i + 3]) continue;
    bits.push({ x: foe.x - s / 2 + x, y: foe.y - s / 2 + y, vx: random(-14, 30), vy: random(-48, -8), g: -30, size: 2, color: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`, age: -(y / s) * 260, life: random(350, 850) });
  }
}
function hurtHero() {
  if (sim.now < hero.dodgeAt + DODGE.ms || sim.now < hero.safeUntil) return;
  hero.safeUntil = sim.now + 1000; hero.hurtAt = sim.now; sim.taken++; red = 260; impact('hurt');
}
const pickName = (): Name => (sim.name === 'mixed' ? NAMES[Math.floor(Math.random() * 6)] : sim.name);
const spawn = () => { const x = random(80, 400), far = hero.y > 140 ? random(70, 110) : random(180, 215); const name = pickName(); if (name === 'bakunawa' && sim.art === 'new') { foes.push(new Serpent()); return; } if (big) { const from = middle(); let sx = from.x, sy = from.y; for (let i = 0; i < 40; i++) { const a = random(0, 6.28), far = random(130, 190); sx = between(hero.x + Math.cos(a) * far, ARENA.left + 30, ARENA.right - 30); sy = between(hero.y + Math.sin(a) * far * 0.6, ARENA.top + 30, ARENA.bottom - 40); if (big.free(sx, sy + 20) && Math.hypot(sx - hero.x, sy - hero.y) > 95) break; } foes.push(new Foe(name, sx, sy)); dust(sx, sy + 16, 8); return; } if (name === 'bakunawa' && sim.art === 'new') { foes.push(new Serpent()); return; } foes.push(new Foe(name, x, far)); dust(x, far + 16, 8); };
function restart() { foes = []; again = []; bits = []; ghosts = []; claws = []; sparks = []; shots = []; cracks = []; rings = []; runs = []; zones = []; shocks = []; waves = []; sim.landed = sim.taken = 0; for (let i = 0; i < sim.count; i++) spawn(); }

const held = new Set<string>(), KEYS: Record<string, string> = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hit', KeyJ: 'hit', KeyE: 'hit', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyK: 'dodge' };
let wantDodge = false;
/** A simple hero that plays alone: it steps aside when a monster warns, and strikes when it rests. */
function autoplay(): Direction {
  const foe = [...foes].sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))[0];
  if (!foe) return { x: 0, y: 0 };
  const mid = middle();
  // First, stay out of area attacks.
  const roll = (x: number, y: number) => { hero.dodge = { x, y }; if (sim.now > hero.dodgeAt + DODGE.cooldown) wantDodge = true; return hero.dodge; };
  const zone = zones.find((z) => { const { dx, dy } = fromFloor(z.x, z.y); return !z.done && z.age > 0 && Math.hypot(dx, dy) < z.r + 6; });
  if (zone) { const gx = hero.x - zone.x, gy = hero.y + FEET - zone.y, out = Math.hypot(gx, gy) > 3 ? { x: gx + (mid.x - hero.x) * 0.1, y: gy + (mid.y - hero.y) * 0.1 } : { x: hero.x > mid.x ? -1 : 1, y: 0.3 }; return zone.wait - zone.age < 240 ? roll(out.x, out.y) : out; }
  for (const s of shocks) { const { dx, dy } = fromFloor(s.x, s.y), gap = Math.hypot(dx, dy) - shockAt(s); if (s.age > 0 && gap > 0 && gap < 26) return roll(s.x - hero.x, s.y - hero.y - FEET); }
  for (const w of waves) { const { ahead, side } = fromWave(w); if (ahead > 0 && ahead < 30 && Math.abs(side) < w.wide + 6) return roll(-Math.cos(w.angle), -Math.sin(w.angle)); }
  if (foe instanceof Serpent) { const go = foe.advice(); if (go) return go; }
  if (foe.area) return Math.hypot(foe.x - hero.x, foe.y - hero.y) < 90 ? { x: hero.x - foe.x + (mid.x - hero.x) * 0.4, y: hero.y - foe.y + (mid.y - hero.y) * 0.4 } : { x: 0, y: 0 };
  const dx = foe.x - hero.x, dy = foe.y - hero.y, far = Math.hypot(dx, dy), { mode, aim } = foe.brain;
  if (foe.slam && mode === 'dash' && !foe.casting && !foe.landed) { const gx = hero.x - foe.goal.x, gy = hero.y - foe.goal.y; hero.dodge = Math.hypot(gx, gy) > 4 ? { x: gx, y: gy } : { x: hero.x > mid.x ? -1 : 1, y: 0 }; if (foe.dash > 0.35 && sim.now > hero.dodgeAt + DODGE.cooldown) wantDodge = true; return hero.dodge; }
  if (mode === 'dash' && far < 70) { hero.dodge = { x: -aim.y, y: aim.x }; if (sim.now > hero.dodgeAt + DODGE.cooldown) wantDodge = true; return hero.dodge; }
  if (mode === 'windup' && far < 50) return { x: -dx, y: -dy };
  if (mode !== 'tired' && !(foe.name === 'tiyanak' && far > 55)) return far < 70 ? { x: -dx, y: -dy } : { x: 0, y: 0 };
  if (far < 34) { hero.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; if (mode === 'tired' && sim.now > hero.swingAt + 420) hero.wantAt = sim.now; return { x: 0, y: 0 }; }
  return { x: dx, y: dy };
}
function updateHero(ms: number) {
  const on = (k: string) => Number(held.has(k)), dir = sim.watch ? autoplay() : { x: on('right') - on('left'), y: on('down') - on('up') }, { sword } = WEAPONS;
  if (wantDodge && sim.now >= hero.dodgeAt + DODGE.cooldown) { const a = (ANGLE[hero.facing] * Math.PI) / 180; hero.dodge = dir.x || dir.y ? dir : { x: Math.cos(a), y: Math.sin(a) }; hero.dodgeAt = sim.now; hero.rolled = false; dust(hero.x, hero.y + FEET, 6, -hero.dodge.x * 30); }
  wantDodge = false;
  const dodging = sim.now < hero.dodgeAt + DODGE.ms; let v: Direction;
  if (!dodging && !hero.rolled) { hero.rolled = true; dust(hero.x, hero.y + FEET, 4, hero.dodge.x * 30); } // back on the feet
  if (dodging) v = velocityFor(hero.dodge, DODGE.speed);
  else {
    if (sim.now - hero.wantAt < SWING.bufferMs && sim.now >= hero.swingAt + sword.cooldownMs) { hero.swingAt = sim.now; hero.wantAt = -1e9; hero.swings++; hero.swingFacing = hero.facing; hero.hit.clear(); }
    const swinging = sim.now < hero.swingAt + SWING.ms; v = velocityFor(dir, swinging ? RUN * 0.4 : RUN);
    if (!swinging && (dir.x || dir.y)) hero.facing = sim.watch ? (Math.abs(dir.x) > Math.abs(dir.y) ? (dir.x < 0 ? 'left' : 'right') : dir.y < 0 ? 'up' : 'down') : facingFor(dir, hero.facing);
    if (swinging) {
      const a = (ANGLE[hero.facing] * Math.PI) / 180, x = hero.x + Math.cos(a) * sword.reach, y = hero.y + 4 + Math.sin(a) * sword.reach;
      shots = shots.filter((s) => { if (Math.hypot(s.x - x, s.y - y) > sword.radius + 8) return true; spray(s.x, s.y, 8, SHOT_LOOK[s.image], 0, -20, 60, 120); return false; }); // the sword stops them
      for (const foe of [...foes]) {
        if (hero.hit.has(foe) || !foe.reached(x, y, sword.radius)) continue;
        hero.hit.add(foe); if (!foe.hit(sword.damage)) { if (effects.sparks) sparks.push({ x, y, age: 0 }); continue; }
        sim.landed++; impact(foe.hp <= 0 ? 'last' : 'hit');
        const { heart } = foe, sxp = (heart.x * 2 + x) / 3, syp = (heart.y * 2 + y) / 3;
        if (effects.sparks) { sparks.push({ x: sxp, y: syp, age: 0 }); for (let i = 0; i < 8; i++) bits.push({ x: sxp, y: syp, vx: random(-110, 110), vy: random(-110, 50), g: 260, size: 2, color: CLAW_COLORS[foe.name][i % 3], age: 0, life: random(200, 420) }); }
        if (foe.hp <= 0) defeat(foe);
      }
    }
  }
  hero.vx = v.x; hero.vy = v.y;
  hero.x = between(hero.x + (v.x * ms) / 1000, ARENA.left + 5, ARENA.right - 5); hero.y = between(hero.y + (v.y * ms) / 1000, ARENA.top - 15, ARENA.bottom - 23);
  if (big) { const [x, y] = big.block(hero.x, hero.y + FEET, 7); hero.x = x; hero.y = y - FEET; }
}
function defeat(foe: Foe) { burst(foe); foes = foes.filter((f) => f !== foe); again.push(sim.now + GRAVE); }

const field = document.createElement('canvas'); field.width = W; field.height = H;
function paintField() {
  const c = field.getContext('2d')!, { floor: [plain, other, special], wall, corners, trees } = PLACES[sim.ground];
  const tile = (n: number, x: number, y: number) => c.drawImage(pictures.ground, ((n - 1) % 8) * 16, Math.floor((n - 1) / 8) * 16, 16, 16, x, y, 16, 16);
  const stand = (key: string, x: number, y: number) => { const t = pictures[key]; c.drawImage(t, Math.round(x - t.width / 2), y - t.height); };
  for (let y = 0; y < 17; y++) for (let x = 0; x < 30; x++) tile(plain, x * 16, y * 16);
  for (let i = 0; i < 90; i++) tile(i % 3 ? other : special, ((i * 7919) % 30) * 16, (2 + ((i * 104729) % 15)) * 16);
  if (sim.ground === 'flooded') { c.fillStyle = 'rgba(12,42,52,.25)'; c.fillRect(0, 0, W, H); }
  if (wall) {
    const [top, side] = wall;
    for (let x = 0; x < 30; x++) { tile(top, x * 16, 0); tile(top, x * 16, 16); tile(side, x * 16, 32); tile(top, x * 16, 256); tile(top, x * 16, 240); }
    for (let y = 0; y < 17; y++) for (const x of [0, 16, 448, 464]) tile(top, x, y * 16);
    [[44, 66], [436, 66], [44, 238], [436, 238]].forEach(([x, y], i) => stand(corners![i % corners!.length], x, y));
  }
  if (trees) {
    for (let i = 0; i < 17; i++) stand(trees[i % trees.length], i * 30, 50 + (i % 2) * 4);
    for (let i = 0; i < 7; i++) for (const x of [2, 478]) stand(trees[(i + (x < 240 ? 0 : 1)) % trees.length], x + (i % 2 ? 7 : -5) * (x < 240 ? 1 : -1), 82 + i * 28);
  }
}
function updateSim(real: number) {
  const ms = Math.min(real, 50) * sim.speed;
  sim.shakeFor -= ms; red -= ms;
  for (const b of bits) { b.age += ms; if (b.age < 0) continue; b.x += (b.vx * ms) / 1000; b.y += (b.vy * ms) / 1000; b.vy += (b.g * ms) / 1000; }
  bits = bits.filter((b) => b.age < b.life);
  for (const k of cracks) k.age += ms; cracks = cracks.filter((k) => k.age < SLAM.crackMs);
  for (const list of [ghosts, claws, sparks, rings] as { age: number }[][]) for (const it of list) it.age += ms;
  ghosts = ghosts.filter((g) => g.age < 230); claws = claws.filter((k) => k.age < 230); sparks = sparks.filter((s) => s.age < 150);
  if (sim.stop > 0) { sim.stop -= ms; return; }
  sim.now += ms; updateHero(ms); moveCamera(ms); big?.update(ms, [{ x: hero.x, y: hero.y + FEET, tall: 40, fast: !!(hero.vx || hero.vy) }, ...foes.map((f) => ({ x: f.x, y: f.ground, tall: 50, fast: f.brain.mode === 'dash' || f.brain.mode === 'approach' }))]);
  if (!sim.frozen) for (const foe of [...foes]) foe.update(ms);
  if (!sim.frozen) for (const s of shots) { s.age += ms; s.x += (s.vx * ms) / 1000; s.y += (s.vy * ms) / 1000; if (effects.trail && Math.random() < 0.5) bits.push({ x: s.x - 1, y: s.y - 1, vx: random(-8, 8), vy: random(-14, 4), g: s.image === 'drop' ? 60 : -20, size: 2, color: SHOT_LOOK[s.image][Math.floor(Math.random() * 3)], age: 0, life: random(160, 380), back: true }); if (Math.hypot(s.x - hero.x, s.y - hero.y - 4) < 14 && sim.now > hero.dodgeAt + DODGE.ms) { hurtHero(); s.age = 1e9; } }
  shots = shots.filter((s) => s.age < 3500 && s.x > ARENA.left && s.x < ARENA.right && s.y > ARENA.top - 10 && s.y < ARENA.bottom);
  if (!sim.frozen) for (const run of runs) { // the crack that runs along the floor
    run.age += ms; const far = (run.age / SLAM.lineMs) * SLAM.line, x = run.x + Math.cos(run.angle) * far, y = run.y + Math.sin(run.angle) * far * SLAM.flat;
    rubble(x, y, 2, 40, 130); if (Math.random() < 0.5) dust(x, y, 1);
    if (Math.hypot(hero.x - x, (hero.y + FEET - y) / SLAM.flat) < 15) hurtHero();
  }
  if (!sim.frozen) updateAreas(ms);
  runs = runs.filter((run) => run.age < SLAM.lineMs); rings = rings.filter((q) => q.age < 280);
  again = again.filter((at) => { if (sim.now < at) return true; spawn(); return false; });
}
let heroGhosts: { x: number; y: number; frame: number; row: number; key: string; at: number }[] = [];
function drawHero(c: CanvasRenderingContext2D) {
  const dodging = sim.now < hero.dodgeAt + DODGE.ms, facing = dodging ? facingFor(hero.dodge, hero.facing) : sim.now < hero.swingAt + SWING.ms + SWING.followMs ? hero.swingFacing : hero.facing;
  const step = swingStep(sim.now, hero.swingAt), moving = !!(hero.vx || hero.vy), rolling = sim.now < hero.dodgeAt + HERO_ROLL_MS && step < 0, isNew = sim.heroArt !== 'old', side = rolling ? facingFor(hero.dodge, hero.facing) : facing;
  const old = fightPose({ now: sim.now, clock: sim.now, swingAt: hero.swingAt, swings: hero.swings, hurtAt: hero.hurtAt, dodging, moving });
  const since = (at: number, ms: number) => (sim.now - at) / ms;
  const now = rolling ? heroFrame('roll', since(hero.dodgeAt, HERO_ROLL_MS)) : hero.hurtAt > hero.swingAt && since(hero.hurtAt, HERO_MS.hurt) < 1 ? heroFrame('hurt', since(hero.hurtAt, HERO_MS.hurt)) : step >= 0 ? heroFrame(hero.swings % 2 ? 'swing' : 'back', since(hero.swingAt, HERO_MS.swing)) : heroFrame(moving ? 'run' : 'ready', sim.now / HERO_MS[moving ? 'run' : 'ready'], true);
  if (effects.trail && dodging && sim.now > hero.ghostAt) { hero.ghostAt = sim.now + 45; heroGhosts.push({ x: hero.x, y: hero.y, frame: isNew ? now : old, row: ROWS.indexOf(isNew ? side : facing), key: sim.heroArt === 'old' ? 'hero' : `${sim.heroArt}-hero`, at: sim.now }); }
  heroGhosts = heroGhosts.filter((g) => sim.now - g.at < 220);
  for (const g of heroGhosts) { c.globalAlpha = 0.4 * (1 - (sim.now - g.at) / 220); const [s, top, k] = heroCell(g.key); c.drawImage(tint(g.key, '#6fb8f0'), g.frame * s * k, g.row * s * k, s * k, s * k, Math.round(g.x) - s / 2, Math.round(g.y) - top, s, s); }
  c.globalAlpha = dodging ? 0.8 : sim.now < hero.safeUntil && Math.floor(sim.now / 80) % 2 ? 0.3 : 1;
  drawHeroPicture(c, isNew, isNew ? now : old, isNew ? side : facing, hero.x, hero.y, sim.heroArt === 'old' ? 'hero' : `${sim.heroArt}-hero`);
  c.globalAlpha = 1;
  if (step >= 0 && sim.now < hero.swingAt + SWING.ms && !dodging) { c.save(); c.translate(Math.round(hero.x), Math.round(hero.y) + 4); c.rotate((ANGLE[facing] * Math.PI) / 180); if ((hero.swings % 2 === 0) !== (facing === 'left')) c.scale(1, -1); c.drawImage(pictures.slash, step * 112, 0, 112, 112, -56, -56, 112, 112); c.restore(); }
}
/** Three claw marks that open and fade, drawn pixel by pixel. */
function drawClaw(c: CanvasRenderingContext2D, { foe, angle, turn, age, colors }: Claw) {
  // It moves with the monster and stays in front of it, so it never covers the face.
  const far = foe.config.radius + 14, x = foe.x + Math.cos(angle) * far, y = foe.y + 6 + Math.sin(angle) * far, k = age / 230, head = Math.min(1, k * 2.2), tail = Math.max(0, k * 1.7 - 0.7);
  colors.forEach((color, n) => {
    c.fillStyle = color; const r = 25 - n * 6;
    for (let i = 0; i <= 44; i++) {
      const s = i / 44; if (s > head || s < tail) continue;
      const a = angle + turn * (-1.15 + s * 2.3), w = Math.max(1, Math.round(Math.sin(s * Math.PI) * 3.4));
      c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), w, w);
    }
  });
}
/** Feet in shallow water: the water covers them a little. */
function wade(c: CanvasRenderingContext2D, x: number, y: number, r: number) { if (!big?.wet(x, y)) return; c.fillStyle = PALETTE_WATER; c.beginPath(); c.ellipse(Math.round(x), Math.round(y - 1), r + 2, 4, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(200,250,240,.8)'; const n = Math.floor(sim.now / 160) % 3; c.fillRect(Math.round(x - r - n), Math.round(y - 3), 4, 1); c.fillRect(Math.round(x + r - 4 + n), Math.round(y - 2), 4, 1); c.fillRect(Math.round(x - 3), Math.round(y + 3), 6 + n, 1); }
function drawSim() {
  const c = $<HTMLCanvasElement>('arena').getContext('2d')!; c.imageSmoothingEnabled = false;
  c.setTransform(FINE, 0, 0, FINE, 0, 0);
  if (sim.shakeFor > 0) c.translate(Math.round(random(-1, 1) * sim.shakePower), Math.round(random(-1, 1) * sim.shakePower));
  c.save(); c.translate(-cam.x, -cam.y);
  if (big) { c.drawImage(big.floor, cam.x, cam.y, W, H, cam.x, cam.y, W, H); big.under(c, cam, [W, H]); } else c.drawImage(field, 0, 0);
  const oval = (x: number, y: number, r: number, h: number) => { c.fillStyle = 'rgba(10,8,20,.28)'; c.beginPath(); c.ellipse(Math.round(x), Math.round(y), r, h, 0, 0, 7); c.fill(); };
  if (sim.ground !== 'flooded') { c.save(); c.beginPath(); if (!big && PLACES[sim.ground].wall) c.rect(32, 48, 416, 192); else c.rect(cam.x, cam.y, W, H); c.clip(); for (const k of cracks) if (!big?.wet(k.x, k.y)) drawCrack(c, k); c.restore(); } // water does not crack
  for (const q of rings) drawRing(c, q.x, q.y, q.age);
  for (const z of zones) drawZone(c, z);
  const serpents = foes.filter((f): f is Serpent => f instanceof Serpent);
  for (const s of serpents) { s.paint(); s.warn(c); drawPools(c, s.snake); drawShadow(c, s.snake, W, H, cam.x, cam.y); }
  for (const foe of foes) {
    if (foe instanceof Serpent) continue;
    if (!foe.sunk) oval(foe.x, foe.ground, foe.config.radius * (1.25 - Math.abs(foe.lift) * (foe.slam ? 0.008 : 0.03)), 4);
    if (effects.marks && foe.slam && foe.brain.mode === 'dash' && !foe.casting && !foe.landed) { // where he will land
      const side = foe.flip ? -1 : 1, x = foe.goal.x + side * 10, y = foe.goal.y + facts[foe.name].before / 2 - 4, k = foe.dash / foe.slam.jump; c.fillStyle = `rgba(20,8,16,${0.12 + k * 0.22})`; c.beginPath(); c.ellipse(x, y, SLAM.radius * k, SLAM.radius * SLAM.flat * k, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,90,74,.65)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, SLAM.radius, SLAM.radius * SLAM.flat, 0, 0, 7); c.stroke();
    }
    if (effects.marks && foe.brain.mode === 'windup' && !foe.slam && !foe.area && !foe.brain.shooting) { const { aim } = foe.brain, long = Math.min(120, (foe.config.dashSpeed * foe.config.dashMs) / 1000); c.strokeStyle = 'rgba(255,90,74,.3)'; c.lineWidth = foe.config.radius; c.beginPath(); c.moveTo(foe.x, foe.y + 6); c.lineTo(foe.x + aim.x * long, foe.y + 6 + aim.y * long); c.stroke(); }
  }
  if (sim.heroArt === 'new') heroShadow(c, hero.x, hero.y + FEET - 1, sim.now < hero.dodgeAt + HERO_ROLL_MS); else oval(hero.x, hero.y + FEET + 1, 8, 3);
  const bit = (b: Bit) => { if (b.age < 0) { c.globalAlpha = 1; } else c.globalAlpha = Math.max(0, 1 - (b.age / b.life) ** 2); c.fillStyle = b.color; c.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size); };
  for (const g of ghosts) { c.globalAlpha = 0.4 * (1 - g.age / 230); drawMonster(c, g.name, g.isNew, g.frame, g.x, g.y, g.flip, 1, 1, tint(`${g.isNew ? 'new' : 'old'}-${g.name}`, CLAW_COLORS[g.name][2])); }
  bits.filter((b) => b.back).forEach(bit); c.globalAlpha = 1;
  const order: [number, () => void][] = [...foes.filter((f) => !(f instanceof Serpent)).map((foe): [number, () => void] => [foe.ground, () => { foe.draw(c); if (!FLYING(foe.name) && !facts[foe.name].water && !foe.inAir && Math.abs(foe.lift) < 2) wade(c, foe.x, foe.ground, foe.config.radius * 1.2); }]), [hero.y + FEET, () => { drawHero(c); wade(c, hero.x, hero.y + FEET, 9); }], ...zones.map((z): [number, () => void] => [z.y, () => drawZoneTop(c, z)]), ...(big ? big.order(c, cam, [W, H]) : [])];
  for (const s of serpents) { drawGlow(c, s.painter, s.snake.glow); c.drawImage(s.painter.back, cam.x, cam.y); }
  for (const s of shocks) drawShock(c, s);
  for (const w of waves) order.push([w.y + Math.sin(w.angle) * w.age * WAVE_SPEED * SLAM.flat, () => drawWave(c, w)]);
  for (const [, draw] of order.sort((a, b) => a[0] - b[0])) draw();
  for (const s of serpents) c.drawImage(s.painter.front, cam.x, cam.y);
  for (const s of shots) { const img = pictures[s.image]; c.drawImage(img, Math.round(s.x - img.width / 2), Math.round(s.y - img.height / 2)); }
  for (const claw of claws) drawClaw(c, claw);
  if (big) { big.eyes(c, hero); big.air(c, cam, [W, H], calm); }
  bits.filter((b) => !b.back).forEach(bit); c.globalAlpha = 1;
  for (const s of sparks) c.drawImage(pictures.spark, Math.min(2, Math.floor(s.age / 50)) * 32, 0, 32, 32, Math.round(s.x) - 16, Math.round(s.y) - 16, 32, 32);
  c.restore();
  for (const foe of foes) if (foe.config.enraged) { c.fillStyle = 'rgba(20,16,28,.9)'; c.fillRect(138, 252, 204, 10); c.fillStyle = foe.angry ? '#ff8a3c' : '#e8505b'; c.fillRect(140, 254, (200 * Math.max(0, foe.hp)) / foe.config.hp, 6); }
  if (big) for (const f of foes) { // an arrow, when it is outside the picture
    const x = f.x - cam.x, y = f.y - cam.y; if (x > -8 && x < W + 8 && y > -14 && y < H + 14) continue; const ax = Math.round(between(x, 12, W - 12)), ay = Math.round(between(y, 14, H - 14)), a = Math.atan2(y - H / 2, x - W / 2);
    for (let i = 0; i < 9; i++) { const q = 7 - i; for (let k = -(i >> 1); k <= i >> 1; k++) { c.fillStyle = i > 6 ? '#5c1424' : '#ff6a4a'; c.fillRect(Math.round(ax + Math.cos(a) * q - Math.sin(a) * k), Math.round(ay + Math.sin(a) * q + Math.cos(a) * k), 2, 2); } }
  }
  if (sim.ground === 'night') { c.fillStyle = 'rgba(14,10,52,.42)'; c.fillRect(-8, -8, W + 16, H + 16); }
  if (red > 0) { c.fillStyle = `rgba(232,48,58,${(calm ? 0.12 : 0.3) * (red / 260)})`; c.fillRect(-8, -8, W + 16, H + 16); }
  if (effects.bodies) { c.save(); c.translate(-cam.x, -cam.y); c.lineWidth = 1; c.strokeStyle = '#ffe45c'; for (const f of foes) { c.beginPath(); c.arc(f.x, f.y, f.config.radius, 0, 7); c.stroke(); } c.beginPath(); c.arc(hero.x, hero.y + 4, 8, 0, 7); c.stroke(); c.restore(); }
  $('score').textContent = `Hits you landed: ${sim.landed}   Hits you took: ${sim.taken}`;
  $('doing').textContent = foes.map((f) => `${f.config.name}: ${f.label}, ${Math.max(0, f.hp)}/${f.config.hp} HP`).join('   ');
}

// ---------------------------------------------------------------- Page
const route = () => (location.hash === '#simulation' ? 'simulation' : 'compare');
function show() { const at = route(); for (const id of ['compare', 'simulation']) { $(`page-${id}`).hidden = id !== at; document.querySelector(`[href="#${id}"]`)!.setAttribute('aria-current', id === at ? 'page' : 'false'); } held.clear(); }
const go = (place: Place) => {
  const was = big; sim.ground = place; choose('ground', place); paintField(); big = place === 'barrio' ? (arenas.barrio ??= new BigArena(pictures, [W, H])) : isPainted(place) ? (arenas[place] ??= new PlaceArena(place, pictures, [W, H])) : null; Object.assign(ARENA, big ? big.bounds : SMALL);
  if (was !== big) { [hero.x, hero.y] = big ? big.start : [240, 190]; moveCamera(0); }
};
load.then(() => {
  onChoose('name', (v) => { compare.name = v as Name | 'hero'; compare.time = 0; play(true); fillStrip(); });
  onChoose('facing', (v) => { compare.facing = v as Facing; fillStrip(); });
  onChoose('hero', (v) => { sim.heroArt = v; });
  $('play').onclick = () => play(!compare.playing);
  $<HTMLInputElement>('speed').oninput = (e) => { compare.speed = +(e.target as HTMLInputElement).value; $('speed-text').textContent = `${compare.speed}x`; };
  onChoose('foe', (v) => { sim.name = v as Name | 'mixed'; go(v === 'mixed' ? 'barrio' : HOME[v as Name]); restart(); }); // each monster starts at home
  onChoose('count', (v) => { sim.count = +v; restart(); });
  onChoose('art', (v) => { sim.art = v; if (sim.name === 'bakunawa') restart(); });
  onChoose('ground', (v) => { const was = big; go(v as Place); if (was !== big) restart(); });
  onChoose('slow', (v) => { sim.speed = +v; });
  document.querySelectorAll<HTMLInputElement>('[data-effect]').forEach((box) => { const key = box.dataset.effect as Effect; box.checked = effects[key]; box.onchange = () => { effects[key] = box.checked; box.blur(); }; });
  const all = (on: boolean) => document.querySelectorAll<HTMLInputElement>('[data-effect]').forEach((box) => { const key = box.dataset.effect as Effect; if (key !== 'bodies' && key !== 'marks') box.checked = effects[key] = on; });
  $('all-on').onclick = () => all(true); $('all-off').onclick = () => all(false);
  $<HTMLInputElement>('watch').onchange = (e) => { sim.watch = (e.target as HTMLInputElement).checked; (e.target as HTMLElement).blur(); };
  $<HTMLInputElement>('frozen').onchange = (e) => { sim.frozen = (e.target as HTMLInputElement).checked; (e.target as HTMLElement).blur(); };
  document.querySelectorAll<HTMLElement>('[data-do]').forEach((b) => { b.onclick = () => {
    b.blur();
    for (const foe of [...foes]) { const what = b.dataset.do!, before = foe.brain.mode; if (foe instanceof Serpent && what !== 'defeat') { foe.order(what); continue; } if (what === 'area') { if (!foe.area) foe.startArea(); continue; } foe.area = null; if (what === 'rest') { foe.brain.startle(2500); foe.change(before); } else if (what === 'hurt') { foe.brain.startle(900); foe.inMode = SETTLE_MS; foe.hit(0); if (effects.sparks) sparks.push({ x: foe.x, y: foe.y, age: 0 }); impact('hit'); } else { defeat(foe); impact('last'); } }
  }; });
  addEventListener('keydown', (e) => { const key = KEYS[e.code]; if (route() !== 'simulation' || !key || (e.target as HTMLElement).tagName === 'BUTTON' && e.code === 'Space') return; e.preventDefault(); held.add(key); if (e.repeat) return; if (key === 'hit') hero.wantAt = sim.now; if (key === 'dodge') wantDodge = true; });
  addEventListener('keyup', (e) => { held.delete(KEYS[e.code]); }); addEventListener('blur', () => held.clear()); addEventListener('hashchange', show);
  choose('name', 'santelmo'); choose('facing', 'right'); choose('hero', 'new'); choose('foe', 'aswang'); choose('count', '1'); choose('art', 'new'); choose('ground', 'swamp'); choose('slow', '1');
  fillStrip(); go('barrio'); restart(); show();
  let last = performance.now();
  const tick = (now: number) => { const ms = Math.min(100, now - last); last = now; if (route() === 'compare') { if (compare.playing) compare.time += ms * compare.speed; drawCompare(); } else { updateSim(ms); drawSim(); } requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  document.body.dataset.ready = 'yes';
});
