import * as Phaser from 'phaser';
import { TILE as T } from '../data/tiles';
import { floorOf, SIZE, SWAMP, type Decals, type Pic } from './forestFloor';
import { mapKey, type Kind, type PlaceData, type Stand } from './painted';
import type { TiledMap } from './worldgen';

/** The painted pieces of the forest. The forest is new on every trip, so this puts the pieces where the map says. */
interface Pieces { many: Record<string, number>; kinds: Record<string, Kind>; colors: number[][][] }
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Kinds with leaves. A tree throws a shadow on the leaves behind it, so trees that stand together do not melt into one green. */
const LEAFY = new Set(['wood', 'sapling', 'banana', 'cane', 'bigpalm', 'lowpalm', 'bush', 'balete']);
const DECALS = ['tuft', 'pebble', 'litter', 'specks', 'twig', 'paddy', 'lily', 'plank'];
const PICK: Record<string, string> = { bamboo: 'shoots', herbs: 'herbs', coconut: 'coco', tamarind: 'pods', rice: 'sheaf', crab: 'crab', capiz: 'capiz' };
const GROWS = ['fern', 'fern', 'shrub', 'fern', 'shrooms', 'blooms', 'fern', 'shrub', 'shrooms', 'blooms', 'fern', 'shrub'];
/** Open places, where nothing tall may grow in the way. The others have their own look. */
const WIDE_PLACES = ['cogon', 'swamp', 'rice', 'lake'];
const WHENS = ['day', 'night'] as const;

const sheet = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const s = document.createElement('canvas'); s.width = w; s.height = h; return [s, s.getContext('2d')!]; };

export function forestPlace(scene: Phaser.Scene, map: TiledMap): PlaceData {
  const { many, kinds, colors } = scene.cache.json.get(mapKey('forest', 'data')) as Pieces, marsh = scene.cache.json.get(mapKey('swamp', 'data')) as PlaceData;
  const layer = (name: string) => map.layers.find((l) => l.name === name)!, ground = layer('ground').data!, solid = layer('solid').data!, things = layer('things').objects!, { width: w, height: h } = map, at = (x: number, y: number) => y * w + x;
  const region = things.find((o) => o.type === 'region' && o.name === 'swamp')!, swamp = { x: region.x, y: region.y - 16 };
  const inSwamp = (x: number, y: number) => x >= swamp.x && x < swamp.x + SWAMP.w && y >= swamp.y && y < swamp.y + SWAMP.h;
  const all: Stand[] = [], add = (kind: string, x: number, y: number, n = 0, back = 0, link?: string) => { all.push({ kind, x: Math.round(x), y: Math.round(y), seed: n, line: Math.round(y) - back, link, from: { area: 'forest', frame: `${kind}${n % many[kind]}`, kind: kinds[kind] } }); };

  // ---- What the map says ----
  const small = things.filter((o) => ['look', 'gather', 'treasure', 'npc'].includes(o.type)), ring = things.find((o) => o.name === 'stone-circle')!, hides = (x: number, y: number) => small.some((o) => Math.abs(o.x - x) < 44 && o.y < y + 2 && o.y > y - 84);
  /** A big tree here would hide the road behind it. Most of these are small trees, so the way stays clear. */
  const road = (x: number, y: number) => [2, 3, 4, 5].some((j) => [-1, 0, 1].some((i) => { const g = ground[at(x + i, y - j)]; return g === T.path || g === T.path2 || g === T.bridge; }));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = solid[at(x, y)], X = x * 16 + 8, Y = y * 16 + 15, r = hash(x * 3.1 + y * 77.7), edge = !x || !y || x === w - 1 || y === h - 1;
    if (!t || (inSwamp(X, Y) && !(t === T.bush && y * 16 === swamp.y))) continue;
    if (t === T.trunk) {
      if (hides(X, Y) || (r < 0.8 && road(x, y))) add('sapling', X, Y, Math.floor(r * 3));
      else if (r > 0.83 && r < 0.9) add('banana', X, Y, x + y);
      else add('wood', X, Y, r > 0.9 ? 7 + (x % 2) : Math.floor(r * 7.7));
    } else if (t === T.wall && edge) add('bush', X, Y, x + y);
    else if (t === T.bamboo) add('cane', X, Y, Math.floor(r * 4));
    else if (t === T.palmTrunk) add(r > 0.62 || hides(X, Y) ? 'lowpalm' : 'bigpalm', X, Y, Math.floor(r * 97));
    else if (t === T.rock) { if (Math.hypot(ring.x - X, ring.y - Y) < 150) add('menhir', X, Y, Math.floor(r * 4)); else add(r > 0.5 && !hides(X, Y) ? 'boulder' : 'rock', X, Y, Math.floor(r * 4)); }
    else if (t === T.bush) add('bush', X, Y, x);
    else if (t === T.crystal) add('crystal', X, Y);
    else if (t === T.mound) add('nuno', X, Y + 3);
    else if (t === T.campfire) add('campfire', X, Y - 3);
    else if (t === T.sign) add('signpost', X, Y);
    else if (t === T.balete) add('balete', X, Y + 3);
  }
  for (const o of things) if (!inSwamp(o.x, o.y)) {
    const link = `${o.type}:${o.name}@${Math.round(o.x)},${Math.round(o.y)}`;
    if (o.name === 'to-cave') add('cavehill', o.x + 16, o.y + 32, 0, 36);
    else if (o.name === 'burrow') add('den', o.x, o.y, 0, 18);
    else if (o.name === 'leaf-pot') add('potplant', o.x, o.y);
    else if (o.type === 'gather') add(PICK[o.name], o.x, o.y + 4, 0, 0, link);
    else if (o.type === 'treasure') add('box', o.x, o.y + 4, 0, 0, link);
  }

  // ---- What only grows for looks: the player walks through it ----
  const spots = things.filter((o) => o.type === 'place' && !WIDE_PLACES.includes(o.name)), WILD = new Set<number>([T.forest, T.forest2, T.forestFlowers, T.tallGrass, T.grass, T.grass2, T.flowers]), SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const tidy = (X: number, Y: number) => things.some((o) => !['region', 'event', 'fight', 'gate'].includes(o.type) && Math.abs(o.x + o.width / 2 - X) < 26 && Math.abs(o.y - Y) < 24);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const X = x * 16 + 2 + hash(x + y * 19.3) * 12, Y = y * 16 + 6 + hash(x * 5.3 + y) * 9, r = hash(x * 9.7 + y * 31.1), g = ground[at(x, y)], n = Math.floor(hash(x * 2.3 + y * 7.9) * 60);
    if (inSwamp(X, Y) || !WILD.has(g) || solid[at(x, y)]) continue;
    if (SIDES.some(([i, j]) => { const next = ground[at(x + i, y + j)]; return next === T.water || next === T.bog; })) { if (r < 0.3 && !tidy(X, Y)) add('reeds', X, Y, n); continue; }
    if (g === T.tallGrass) {
      if (tidy(X, Y) || spots.some((o) => ((o.x - X) / 118) ** 2 + ((o.y - Y) / 78) ** 2 < 1)) continue;
      add('cogon', X, Y, n);
      if (r < 0.3) add('cogon', X + 7, Y - 6, n + 2);
      continue;
    }
    const blooms = g === T.flowers || g === T.forestFlowers;
    if ((!blooms && r >= 0.125) || SIDES.some(([i, j]) => solid[at(x + i, y + j)] === T.wall) || tidy(X, Y)) continue;
    if (blooms) add('blooms', X, Y, n); else add(GROWS[n % 12], X, Y, n >> 2);
  }
  // Glowing mushrooms behind a tree would shine through its leaves.
  const inSquares = (list: Stand[]) => { const out = new Map<string, Stand[]>(); for (const s of list) { const key = `${Math.floor(s.x / SIZE)},${Math.floor(s.y / SIZE)}`; if (!out.has(key)) out.set(key, []); out.get(key)!.push(s); } return out; };
  const big = inSquares(all.filter((s) => kinds[s.kind].box[1] > 60));
  const behind = (s: Stand) => { for (let j = 0; j < 2; j++) for (let i = -1; i < 2; i++) for (const o of big.get(`${Math.floor(s.x / SIZE) + i},${Math.floor(s.y / SIZE) + j}`) ?? []) { const { box } = kinds[o.kind]; if (o.y > s.y && o.y - box[1] < s.y && Math.abs(o.x - s.x) < box[0] + 6) return true; } return false; };
  const stands = all.filter((s) => s.kind !== 'shrooms' || !behind(s));
  marsh.stands.forEach((s, i) => stands.push({
    ...s, x: s.x + swamp.x, y: s.y + swamp.y, from: { area: 'swamp', frame: `t${i}`, kind: marsh.kinds[s.kind] },
    link: s.link?.replace(/@(\d+),(\d+)$/, (_, x: string, y: string) => `@${Number(x) + swamp.x},${Number(y) + swamp.y}`),
  }));
  const squares = inSquares(stands);
  const around = (x: number, y: number, rx: number, ry: number) => { const out: Stand[] = []; for (let j = Math.floor((y - ry) / SIZE); j <= (y + ry) / SIZE; j++) for (let i = Math.floor((x - rx) / SIZE); i <= (x + rx) / SIZE; i++) out.push(...(squares.get(`${i},${j}`) ?? [])); return out; };

  // ---- The pictures as canvases, to draw with ----
  const whole = new Map<string, HTMLCanvasElement>();
  /** One piece in its full box, as it was painted. */
  const pieceOf = (kind: string, frame: string, when: string) => {
    const id = `${frame}-${when}`;
    let s = whole.get(id);
    if (!s) {
      const f = scene.textures.getFrame(mapKey('forest', when), frame), [a, b, c] = kinds[kind].box, made = sheet(a * 2, b + c);
      made[1].drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, f.x, f.y, f.cutWidth, f.cutHeight);
      whole.set(id, (s = made[0]));
    }
    return s;
  };
  const decals = Object.fromEntries(DECALS.map((kind) => [kind, Array.from({ length: many[kind] }, (_, i) => WHENS.map((when) => pieceOf(kind, `${kind}${i}`, when)) as Pic)])) as Decals;
  const marshFloor = WHENS.map((when) => { const [, c] = sheet(SWAMP.w, SWAMP.h); c.drawImage(scene.textures.get(mapKey('swamp', `ground-${when}`)).getSourceImage() as CanvasImageSource, 0, 0); return c.getImageData(0, 0, SWAMP.w, SWAMP.h); }) as [ImageData, ImageData];
  const shades = new Map<string, HTMLCanvasElement>(), shadeOf = (s: Stand) => {
    const { frame } = s.from!;
    let made = shades.get(frame);
    if (!made) { const from = pieceOf(s.kind, frame, 'day'), [q, g] = sheet(from.width, from.height); g.drawImage(from, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#081226'; g.fillRect(0, 0, q.width, q.height); shades.set(frame, (made = q)); }
    return made;
  };

  // ---- The floor, one square at a time ----
  const shadeWidth = (s: Stand) => s.from!.kind.shade ?? 0;
  const lamps = stands.filter((s) => ['campfire', 'nuno'].includes(s.kind) && !inSwamp(s.x, s.y)).map((s) => [s.x, s.y + 4, s.kind === 'nuno' ? 70 : 110] as [number, number, number]);
  const floor = floorOf({ w, h, ground, solid, swamp }, colors, decals, marshFloor, (x, y) => around(x, y, SIZE / 2 + 80, SIZE / 2 + 60).filter(shadeWidth).map((s) => [s.x, s.y, shadeWidth(s)]), lamps);
  type Square = { images: Phaser.GameObjects.Image[]; keys: string[] };
  const done = new Map<string, Square>(), started = new Map<string, Generator<void, Pic>>(), made = new Set<string>();
  let night = 0, count = 0;
  const id = `forest-${Date.now()}`, picture = (canvas: HTMLCanvasElement) => { const key = `${id}-${count++}`; scene.textures.addCanvas(key, canvas); made.add(key); return key; };
  const drop = (key: string) => { made.delete(key); scene.textures.remove(key); };
  const showNight = ({ images: [, dark] }: Square) => dark.setAlpha(night).setVisible(night > 0);
  // The scene removes its images by itself, but not the pictures that were made here.
  scene.events.once('shutdown', () => scene.game.events.once('postrender', () => { for (const key of [...made]) drop(key); }));

  const deeps = new Map<Stand, [string, string]>();
  const { w: vw, h: vh } = { w: 480, h: 270 };
  const glints: number[][] = marsh.glints.map(([x, y, ...rest]) => [x + swamp.x, y + swamp.y, ...rest]);
  const wetAt = (x: number, y: number) => ground[at(x >> 4, y >> 4)] === T.water;
  for (let i = 0, n = 0; i < 9000 && n < 500; i++) { const x = hash(i + 0.3) * w * 16, y = hash(i + 0.7) * h * 16; if (wetAt(x, y) && wetAt(x + 16, y) && wetAt(x, y + 16)) { glints.push([x, y, i, 4 + hash(i) * 7]); n++; } }
  return {
    world: { w: w * 16, h: h * 16 }, dark: false, floors: [], kinds, stands, pets: [], smoke: [], air: [0, 0, 0, 0, 0], gulls: 0, falls: [], fog: 0.9, road: [], clouds: [], ripples: [], shore: [], wet: null, glints,
    sparks: stands.filter((s) => s.kind === 'campfire').map((s) => [s.x, s.y - 14]),
    ghosts: marsh.ghosts.map(([x, y]) => [x + swamp.x, y + swamp.y]),
    wild: {
      floor(x, y, budget) {
        const end = performance.now() + budget, view: [number, number, number][] = [];
        for (let j = Math.floor((y - 100) / SIZE); j <= (y + vh + 100) / SIZE; j++) for (let i = Math.floor((x - 110) / SIZE); i <= (x + vw + 110) / SIZE; i++) if (i >= 0 && j >= 0 && i * SIZE < w * 16 && j * SIZE < h * 16) view.push([i, j, Math.max(0, x - (i + 1) * SIZE, i * SIZE - x - vw, y - (j + 1) * SIZE, j * SIZE - y - vh)]);
        for (const [key, square] of done) { const [i, j] = key.split(',').map(Number); if (Math.hypot(i * SIZE - x - vw / 2, j * SIZE - y - vh / 2) < 1000) continue; for (const image of square.images) image.destroy(); square.keys.forEach(drop); done.delete(key); }
        // What is in view comes first and is always finished. The rest gets a few milliseconds in each frame.
        for (const [i, j, far] of view.sort((a, b) => a[2] - b[2])) {
          const key = `${i},${j}`;
          if (done.has(key)) continue;
          const work = started.get(key) ?? floor.square(i, j);
          started.set(key, work);
          for (;;) {
            const step = work.next();
            if (step.done) {
              const keys = step.value.map(picture), square = { keys, images: keys.map((k, n) => scene.add.image(i * SIZE, j * SIZE, k).setOrigin(0).setDepth(n * 0.001)) };
              started.delete(key); done.set(key, square); showNight(square);
              break;
            }
            if (far > 0 && performance.now() > end) return;
          }
          if (performance.now() > end && far > 0) return;
        }
      },
      setNight(dark) { night = dark; done.forEach(showNight); },
      deep(stand) {
        if (!LEAFY.has(stand.kind) || stand.from!.area !== 'forest') return null;
        const [a, b, c] = kinds[stand.kind].box, [wide, tall] = [a * 2, b + c], left = stand.x - a, top = stand.y - b;
        const front = around(stand.x, stand.y + 50, 130, 110).filter((f) => { if (f === stand || !LEAFY.has(f.kind) || f.from!.area !== 'forest' || f.line! <= stand.line!) return false; const [fw, fu, fd] = kinds[f.kind].box, l = f.x - fw, t = f.y - fu; return l < left + wide + 6 && l + fw * 2 > left - 6 && t < top + tall && t + fu + fd > top; });
        if (!front.length) return null;
        const [mask, m] = sheet(wide, tall);
        // Three steps: wide and soft, then thin and dark next to the leaves.
        for (const [dx, dy, alpha] of [[-9, -14, 0.2], [-6, -9, 0.26], [-3, -4, 0.4]]) { const [one, o] = sheet(wide, tall); for (const f of front) { const [fw, fu] = kinds[f.kind].box; o.drawImage(shadeOf(f), f.x - fw - left + dx, f.y - fu - top + dy); } m.globalAlpha = alpha; m.drawImage(one, 0, 0); }
        const keys = WHENS.map((when) => { const [out, o] = sheet(wide, tall); o.drawImage(pieceOf(stand.kind, stand.from!.frame, when), 0, 0); o.globalCompositeOperation = 'source-atop'; o.drawImage(mask, 0, 0); return picture(out); }) as [string, string];
        deeps.set(stand, keys);
        return keys;
      },
      forget(stand) { deeps.get(stand)?.forEach(drop); deeps.delete(stand); },
    },
  };
}
