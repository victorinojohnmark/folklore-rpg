import type * as Phaser from 'phaser';
import { CLIPS } from '../entities/heroArt';
import { Painter, Snake } from '../entities/serpentBody';
import type { Tale } from '../data/story';
import { artKey, loadSheet } from '../systems/art';
import { calm } from '../systems/calm';

/** The moving pictures of the opening and the ending. Everything is drawn on one canvas, in units of the screen (480 x 270). */
type Ctx = CanvasRenderingContext2D;
type Sheet = HTMLCanvasElement;
type Picture = HTMLImageElement | HTMLCanvasElement;
type XY = [number, number];
const W = 480, H = 272, FINE = 2, TAU = Math.PI * 2, HERO = 'hero-sword', PIECES = 'story-pieces';
/** What each part needs. The last page of the ending shows the seven moons again. */
const NEEDS = {
  opening: { layers: ['moons', 'fall', 'dawn'], people: ['lola-sinag', 'totoy', 'maya', 'mang-tomas'], giants: [] as string[] },
  ending: { layers: ['sea', 'feast', 'morning', 'moons'], people: ['totoy', 'maya', 'dalisay', 'aling-nena', 'mang-tomas', 'apo-ines', 'aling-rosa', 'mang-berting', 'lolo-isko', 'white-lady'], giants: ['kapre', 'tikbalang'] },
};
export type Part = keyof typeof NEEDS;

const sheet = (w: number, h: number): [Sheet, Ctx] => { const s = document.createElement('canvas'); s.width = w; s.height = h; return [s, s.getContext('2d')!]; };
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** The same picture with a color over it. */
const tint = (from: Picture, color: string, how: GlobalCompositeOperation = 'source-atop'): Sheet => { const [s, g] = sheet(from.width, from.height); g.drawImage(from, 0, 0); g.globalCompositeOperation = how; g.fillStyle = color; g.fillRect(0, 0, s.width, s.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(from, 0, 0); return s; };

const layersOf = (part: Part) => NEEDS[part].layers.flatMap((name) => [`${name}-back`, `${name}-front`]);
export function loadPictures(scene: Phaser.Scene, part: Part) {
  const before = scene.load.path;
  scene.load.setPath('assets/art/story').json(artKey('story'), 'story.data.json');
  for (const name of layersOf(part)) if (!scene.textures.exists(artKey(name))) scene.load.image(artKey(name), `${name}.png`);
  scene.load.path = before;
  loadSheet(scene, 'story', PIECES);
  loadSheet(scene, 'people', HERO, ...NEEDS[part].people);
  loadSheet(scene, 'fights', ...NEEDS[part].giants.map((name) => `${name}-foe`));
}
/** The big pictures are only for the story. The title still needs the sea. */
export function forgetPictures(scene: Phaser.Scene, part: Part) {
  for (const name of layersOf(part)) if (!name.startsWith('sea-')) scene.textures.remove(artKey(name));
}

/** Gets everything ready to draw one part of the story on `c`. */
export function preparePictures(scene: Phaser.Scene, tale: Part, c: Ctx) {
  const image = (name: string) => scene.textures.get(artKey(name)).getSourceImage() as Picture;
  const KIND = scene.cache.json.get(artKey('story')) as Record<string, { box: [number, number, number]; n: number }>;
  /** One picture out of a sheet, at its place in the full size. `s` is the sheet, maybe with another color. */
  const cell = (s: Picture, name: string, frame: string, x: number, y: number, kx: number, ky = kx, to = c) => { const f = scene.textures.getFrame(artKey(name), frame); to.drawImage(s, f.cutX, f.cutY, f.cutWidth, f.cutHeight, x + f.x * kx, y + f.y * ky, f.cutWidth * kx, f.cutHeight * ky); };
  const layer: Record<string, Picture> = {}, pieces: Record<string, Sheet[]> = {}, red: Record<string, Sheet[]> = {}, folk: Record<string, [Picture, Picture]> = {}, giants: Record<string, { s: Sheet; foot: number }> = {}, glows: Record<string, Sheet> = {};
  for (const name of layersOf(tale)) layer[name] = image(name);
  const piece = (name: string, w: number, h: number) => { const [s, g] = sheet(w, h); cell(image(PIECES), PIECES, name, 0, 0, 1, 1, g); return s; };
  for (const [to, start] of [[pieces, ''], [red, 'red-']] as const) for (const [kind, { box: [b, u, d], n }] of Object.entries(KIND)) if (!start || kind === 'puff' || kind === 'coil') to[kind] = Array.from({ length: n }, (_, i) => piece(`${start}${kind}${i}`, b * 2, u + d));
  for (const id of NEEDS[tale].people) folk[id] = [image(id), tint(image(id), 'rgba(20,30,90,.26)')];
  folk.hero = [image(HERO), tint(image(HERO), 'rgba(20,30,90,.14)')];
  const gloom = { puff: red.puff.map((p) => tint(p, 'rgba(8,4,18,.8)')) }, storm = tint(image(HERO), 'rgba(120,16,50,.3)');
  for (const id of NEEDS[tale].giants) { const f = scene.textures.getFrame(artKey(`${id}-foe`), '0'); giants[id] = { s: tint(image(`${id}-foe`), 'rgba(20,30,90,.16)'), foot: f.y + f.cutHeight - 1 }; }
  for (const [name, color] of [['warm', '255,160,70'], ['cold', '150,170,255'], ['white', '235,240,255'], ['red', '255,60,40'], ['gold', '255,214,130'], ['sea', '120,240,230']] as const) { const [s, g] = sheet(128, 128); const d = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const e = Math.max(0, 1 - Math.hypot(x - 63.5, y - 63.5) / 63), k = Math.floor((e * e * 0.62) * 26 + ((x + y) % 2) * 0.5) / 26; d.data.set([...color.split(',').map(Number), k * 255], (y * 128 + x) * 4); } g.putImageData(d, 0, 0); glows[name] = s; }
  const temple = tint(piece('temple', 240, 178), 'rgba(210,200,255,.6)'), redMoon = tint(pieces.bigmoon[0], '#f0585c', 'multiply');
  // The two eyes of the opening.
  const [eyeArt, eyes] = sheet(110, 40);
  for (const side of [-1, 1]) for (const [k, color] of [[1.18, '#4a0c18'], [1, '#ff4a24'], [0.62, '#ffb43c']] as const) { eyes.fillStyle = color; eyes.beginPath(); for (const [a, b] of [[-19, -11], [5, -5], [17, 6], [2, 9], [-10, 4]]) eyes.lineTo(55 + side * 30 - side * a * k, 18 + b * k); eyes.fill(); } eyes.fillStyle = '#1a0408'; for (const side of [-1, 1]) eyes.fillRect(55 + side * 30 - 1, 12, 3, 12); const d = eyes.getImageData(0, 0, 110, 40); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 128 ? 255 : 0; eyes.putImageData(d, 0, 0);

  /** `now` is the time on this page, `long` is the time with this picture, `part` counts the pages of one picture. */
  let part = 0, time = 0, now = 0, long = 0, rain = 0, rainWay = 1, still = calm(), picture: Tale['picture'] | 'end' | null = null, snake: Snake | null = null;
  const painter = new Painter(W, H), quiet = sheet(W, H);
  // ---- Small tools for every picture ----
  let far = 0, close = 0; // how far each layer has moved
  const img = (s: Picture, x: number, y: number, a = 1) => { if (a <= 0) return; c.globalAlpha = Math.min(1, a); c.drawImage(s, Math.round(x * 2) / 2, Math.round(y * 2) / 2); c.globalAlpha = 1; };
  const put = (kind: string, x: number, y: number, n = 0, a = 1, from = pieces) => { const [b, u] = KIND[kind].box; img(from[kind][n], x - b, y - u, a); };
  const light = (name: string, x: number, y: number, r: number, a: number) => { if (a <= 0) return; c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); c.drawImage(glows[name], x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
  const dot = (x: number, y: number, color: string, a: number, w = 1, h = 1) => { if (a <= 0) return; c.globalAlpha = Math.min(1, a); c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); c.globalAlpha = 1; };
  const veil = (color: string, a: number) => { if (a <= 0) return; c.globalAlpha = Math.min(1, a); c.fillStyle = color; c.fillRect(0, 0, W, H); c.globalAlpha = 1; };
  /** The light of a moon, broken by the waves. */
  const glints = (x: number, y0: number, y1: number, w: number, color: string, a: number) => { for (let y = y0, i = 0; y < y1; y += 3, i++) { const k = (y - y0) / (y1 - y0), wide = w * (0.35 + k * 0.9) * (0.55 + 0.45 * Math.sin(time * 2.2 + i * 1.7 + x)), off = Math.sin(time * 1.3 + i * 2.3 + x) * (1 + k * 6); dot(x - wide / 2 + off, y, color, a * (1 - k * 0.6), Math.max(1, Math.round(wide))); if (i % 2) dot(x - wide + off * 2, y + 1, color, a * 0.5 * (1 - k), 3); } };
  const twinkle = (n: number, low: number, a = 1) => { for (let i = 0; i < n; i++) { const k = Math.sin(time * (1 + hash(i)) + i * 3); if (k > 0.55) { const x = hash(i + 3) * 540 + far, y = hash(i + 70) * low; dot(x, y, '#ffffff', (k - 0.55) * 2 * a); if (k > 0.9) { dot(x - 1, y, '#c8d8ff', 0.6 * a, 3); dot(x, y - 1, '#c8d8ff', 0.6 * a, 1, 3); } } } };
  const waves = (y0: number, y1: number, color: string, a: number) => { for (let i = 0; i < 46; i++) { const k = (time * (0.16 + hash(i) * 0.12) + hash(i + 9)) % 1, q = hash(i + 20), y = y0 + q * (y1 - y0); dot(hash(i + 40) * 540 + far - k * 14, y, color, Math.sin(k * Math.PI) * a, Math.round(3 + q * 14 * Math.sin(k * Math.PI))); } };
  const shade = (x: number, y: number, r: number) => { c.fillStyle = '#0c0818'; for (const [k, a] of [[1.25, 0.18], [1, 0.26]]) { c.globalAlpha = a; c.beginPath(); c.ellipse(x, y, r * k, r * 0.32 * k, 0, 0, 7); c.fill(); } c.globalAlpha = 1; };
  const drift = (y: number, speed: number, n: number, a: number, from = pieces, seed = 0) => { const x = (((time * speed + seed * 211) % 640) + 640) % 640 - 80; put('puff', x, y, n, a, from); };
  const flies = (n: number, y0: number, y1: number, color: string, glow: string) => { for (let i = 0; i < n; i++) { const a = Math.sin(time * 1.4 + i * 2.7); if (a < 0) continue; const x = hash(i + 5) * W + Math.sin(time * 0.5 + i) * 14, y = y0 + hash(i + 15) * (y1 - y0) + Math.cos(time * 0.7 + i * 2) * 7; dot(x, y, color, a); light(glow, x, y, 7, a * 0.6); } };
  const person = (id: string, x: number, y: number, o: { back?: boolean; clip?: number; flip?: boolean; day?: number; speed?: number; lift?: number; a?: number } = {}) => { x += close; const { back = false, clip = 0, day = 0, lift = 0, a = 1 } = o, n = clip * 8 + (Math.floor((time + hash(x) * 0) * (o.speed ?? (clip === 2 ? 0.9 : 0.55)) * 8 + hash(id.length + id.charCodeAt(2)) * 8) % 8); shade(x, y - 1, 12); c.save(); c.translate(Math.round(x * 2) / 2, Math.round((y - lift) * 2) / 2); if (o.flip) c.scale(-1, 1); for (const [s, k] of [[folk[id][1], 1 - day], [folk[id][0], day]] as const) if (k > 0) { c.globalAlpha = a * (s === folk[id][0] ? k : 1); cell(s, id, `${back ? 'back' : 'front'}-${['idle', 'walk', 'act'][clip]}-${n & 7}`, -40, -70, 0.5); } c.restore(); c.globalAlpha = 1; };
  const hero = (x: number, y: number, way: 'down' | 'up', o: { hurt?: number; day?: number; storm?: boolean; down?: number } = {}) => { x += close; const pose = o.hurt === undefined ? `ready-${Math.floor(time * 0.8 * CLIPS.ready) % CLIPS.ready}` : `hurt-${Math.min(CLIPS.hurt - 1, Math.floor(o.hurt * 9))}`; shade(x, y - 1, 16); const { down = 0 } = o; c.save(); c.translate(Math.round(x * 2) / 2, y - Math.sin(Math.min(1, down) * Math.PI) * 14 - down * 7); c.rotate(-down * 1.45); cell(o.storm ? storm : folk.hero[o.day ? 0 : 1], HERO, `${way}-${pose}`, -44, -60, 0.5); c.restore(); };
  const giant = (id: string, size: number, x: number, y: number, k: number, flip: boolean, frames: number, a = 1) => { x += close; const { s, foot } = giants[id], n = frames > 1 ? Math.floor(time * 5) % frames : 0, breath = still ? 0 : Math.sin(time * 1.8 + x) * 0.012; c.globalAlpha = a; shade(x, y, size * k * 0.24); c.save(); c.globalAlpha = a; c.translate(x, y); if (flip) c.scale(-1, 1); cell(s, `${id}-foe`, String(n), (-size * k) / 2, -foot * k * (1 + breath), k, k * (1 + breath)); c.restore(); c.globalAlpha = 1; };
  const limb = (x0: number, y0: number, x1: number, y1: number) => { c.strokeStyle = '#8a5c3c'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  function flame(x: number, y: number, k: number) { for (let i = 0; i < 22; i++) { const a = (time * (still ? 0 : 1.3) + i / 22) % 1, w = (1 - a) * 9 * k + 1, u = x + Math.sin(i * 2.4 + time * 3) * (1 - a) * 8 * k; c.fillStyle = a < 0.25 ? '#fff0b0' : a < 0.5 ? '#ffc050' : a < 0.78 ? '#f07c2c' : '#a83420'; c.globalAlpha = a > 0.85 ? 0.6 : 1; c.fillRect(Math.round(u - w / 2), Math.round(y - a * 34 * k), Math.max(1, Math.round(w)), Math.max(1, Math.round(w * 0.9))); } c.globalAlpha = 1; }
  let turn = 0;
  function swim(b: Snake, ms: number) { turn += ms / 1000; b.fly(ms, 236 + Math.sin(turn * 0.42) * 170, 172 + Math.sin(turn * 0.84) * 15, -8 + Math.sin(turn * 3) * 60, 86, 2.4); }
  const born = () => { const b = new Snake(-120, 170, -20); for (let i = 0; i < 330; i++) swim(b, 16); return b; };

  // ---- The pictures ----
  /** All seven must stay in the open sky: never behind the trees or the hut, also when the camera has moved. */
  const MOONS: [number, number][] = [[44, 27], [112, 46], [160, 100], [318, 84], [370, 32], [434, 25]], ROAD: [number, number][] = [[-70, 170], [-30, 130], [44, 27], [112, 46], [160, 100], [240, 134], [318, 84], [370, 32], [434, 25], [520, 6], [620, -50], [700, -90]], ORDER = [0, 1, 2, 3, 4, 5];
  const road = (t: number): XY => { const k = clamp(t, 1, ROAD.length - 2.001), i = Math.floor(k), f = k - i, [a, b, d, e] = [ROAD[i - 1], ROAD[i], ROAD[i + 1], ROAD[Math.min(ROAD.length - 1, i + 2)]], one = (j: 0 | 1) => 0.5 * (2 * b[j] + (d[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * f * f + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * f * f * f); return [one(0), one(1)]; };
  const SCENES: Record<Tale['picture'] | 'end', () => void> = {
    /** Seven moons that keep every name. Then a long shadow takes six of them. */
    moons() {
      const head = part ? 1 + Math.max(0, now - 0.6) * (still ? 9 : 0.95) : 0, gone = (i: number) => (part ? clamp((head - (2 + ORDER.indexOf(i) + (ORDER.indexOf(i) > 2 ? 1 : 0))) * 2.2) : 0), lost = MOONS.reduce((n, _, i) => n + gone(i), 0) / 6;
      img(layer['moons-back'], far, 0); twinkle(26, 112);
      const all = MOONS.map(([x, y], i) => ({ x: x + far * 0.4 + 12, y: y + (still ? 0 : Math.sin(time * 0.9 + i * 1.3) * 3), k: 1 - gone(i), n: i % 3 })), [bx, by] = [240 + far * 0.4 + 12, 66 + (still ? 0 : Math.sin(time * 0.6) * 1.5)];
      drift(130, 3, 0, 0.8); drift(30, 5, 2, 0.5, pieces, 2); light('cold', bx, by, 128, 0.75 - lost * 0.25); for (const m of all) { light('cold', m.x, m.y, 56, 0.7 * m.k); glints(m.x, 144, 180, 20, '#c8d8ff', 0.6 * m.k); } glints(bx, 143, 186, 58, '#e4ecff', 0.85);
      put('bigmoon', bx, by + 40); for (const m of all) { if (m.k > 0) { c.save(); c.beginPath(); c.rect(m.x - 21, m.y - 21, 42, 42); c.clip(); put('smallmoon', m.x, m.y + 18, m.n); c.restore(); } }
      waves(146, 190, '#7ca4d8', 0.5);
      if (part && head < ROAD.length + 5) { // only a shadow: nobody saw its face
        const pts: XY[] = []; for (let i = 0; i < 150; i++) { const t = head - i * 0.026; if (t < 1) break; if (t > ROAD.length - 2.01) continue; const [x, y] = road(t); pts.push([x + far * 0.4 + 12 + Math.sin(i * 0.13 - time * 3) * 5 * Math.min(1, i / 20), y + Math.cos(i * 0.16 - time * 3.4) * 11 * Math.min(1, i / 20)]); }
        const size = (i: number) => (i < 14 ? 4 + i * 0.62 : i < 26 ? 12.7 - (i - 14) * 0.28 : 11 * Math.sin(Math.min(1, 0.72 + (i - 26) / 160) * Math.PI * 0.5) * (1 - Math.max(0, i - 60) / 92)); for (const [grow, color] of [[2.2, '#2c3a78'], [0, '#070820']] as const) { c.fillStyle = color; pts.forEach(([x, y], i) => { const r = Math.max(1.5, size(i) + grow); c.beginPath(); c.arc(Math.round(x), Math.round(y), r, 0, 7); c.fill(); if ((i === 15 || (i % 8 === 2 && i > 24)) && r > 4) { c.beginPath(); c.moveTo(x - r * 0.7, y - r * 0.6); c.lineTo(x + r * 0.1, y - r * 1.6); c.lineTo(x + r * 0.6, y - r * 0.6); c.fill(); } }); }
      }
      veil('#04061c', lost * 0.36); img(layer['moons-front'], close, 0);
      const crowd: XY[] = [[212, 196], [240, 199], [262, 196], [292, 199]]; crowd.forEach(([x, y], i) => person(['lola-sinag', 'totoy', 'maya', 'mang-tomas'][i], x, y, { back: true }));
      // Names, songs and promises: small lights between the people and the moons.
      for (let i = 0; i < 30; i++) { const m = i % 7 ? MOONS[(i % 7) - 1] : [240, 66], k = (time * 0.11 + hash(i)) % 1, [px, py] = crowd[i % 4], x0 = px + close, y0 = py - 34, x = mix(x0, m[0] + 8, k) + Math.sin(k * 9 + i) * 8, y = mix(y0, m[1], ease(k)) - Math.sin(k * Math.PI) * 10, a = Math.sin(k * Math.PI); if (!part) { dot(x, y, '#ffe8a8', a, 2, 1); light('gold', x, y, 6, a * 0.7); } else if (gone((i % 7) - 1) > 0.5 && now < 14) { const f = (time * 0.2 + hash(i)) % 1; dot(m[0] + 8 + Math.sin(f * 8 + i) * 12, m[1] + f * 120, '#8088a8', (1 - f) * 0.8, 1, 2); } }
      flies(7, 176, 214, '#d8ffa0', 'gold'); veil('#04061c', lost * 0.16);
    },
    /** Something huge in the dark: two eyes, and coils in the sea. Then the moon cracks and time turns around. */
    fall() {
      const back = part ? ease((now - 0.9) / 2.4) : 0, way = part ? mix(1, -1.4, ease((now - 0.5) / 1.6)) : 1, burst = part ? ease((now - 0.7) / 3.2) : 0, sink = part ? ease((now - 1.6) / 4) : 0, jolt = still ? 0 : (long < 0.9 && !part ? Math.sin(time * 60) * 2 * (0.9 - long) : part && now > 0.5 && now < 2.4 ? Math.sin(time * 55) * 1.4 : 0), mx = 372 + far, my = 84; far += jolt; close -= jolt;
      img(layer['fall-back'], far, 0); light(part ? 'white' : 'red', mx, my, 130 + burst * 70, 0.9); if (back < 1) img(redMoon, mx - 42, my - 42); put('bigmoon', mx, my + 40, 0, back);
      drift(56, -7, 1, 0.95, red, 1); drift(26, -11, 0, 0.95, red, 2); drift(98, -5, 2, 0.9, red, 0); glints(mx, 146, 190, 56, part ? '#ffd8d8' : '#ff6a5c', 0.85); waves(148, 200, '#d0586c', 0.7);
      // The moon cracks, a little more each moment.
      { const grow = part ? clamp(now / 0.9) : 0.34, all: XY[][] = [[[12, -39], [2, -26], [14, -12], [-2, 6], [8, 22], [0, 40]], [[14, -12], [26, -6], [36, -14]], [[-2, 6], [-16, 2], [-26, 12], [-38, 8]], [[8, 22], [20, 24], [26, 30]]]; all.forEach((pts, i) => { if (i && !part) return; const n = 1 + (pts.length - 1) * grow; for (const [w, color] of [[4, '#5a1c34'], [1.6, '#ffffff']] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], j) => { if (j > n) return; const f = Math.min(1, n - j + 0.001); void f; if (j) c.lineTo(mx + x, my + y); else c.moveTo(mx + x, my + y); }); c.stroke(); } }); }
      // The dark shape with two eyes.
      { const y0 = 62 + (still ? 0 : Math.sin(time * 0.8) * 2), x0 = 146 + far, a = 1 - sink, open = !still && time % 3.4 < 0.14 ? 0.15 : 1; [[-66, 34, 1], [62, 30, 0], [-30, 52, 2], [40, 54, 1], [-50, 8, 0], [54, 4, 2], [0, -14, 1], [-4, 30, 1], [0, 14, 0], [2, 44, 0]].forEach(([x, y, n], i) => { const u = x0 + x + Math.sin(time * 0.35 + i * 2) * 5, v = y0 + y + Math.cos(time * 0.3 + i) * 2; put('puff', u, v, n, a, i < 4 ? red : gloom); });
        const w = 158, k = 58 * open; c.globalAlpha = a; c.drawImage(eyeArt, x0 - w / 2, y0 + 10 - k / 2, w, k); c.globalAlpha = 1; for (const q of [-43, 43]) light('red', x0 + q, y0 + 8, 64 + Math.sin(time * 2) * 5, a * open); }
      ([[40, 0], [236, 1], [312, 2]] as XY[]).forEach(([x, n], i) => { const y = 158 + n * -1 + (still ? 0 : Math.sin(time * 1.2 + i * 1.4) * 5) + sink * 90, u = x + far + 16; put('coil', u, y, n, 1, red); });
      { const y = 157; c.drawImage(layer['fall-back'], 0, y, 544, H - y, Math.round(far * 2) / 2, y, 544, H - y); for (const [x, r] of [[40, 52], [236, 38], [312, 26]]) for (let i = 0; i < 9; i++) { const k = (time * 0.5 + i / 9) % 1; dot(x + far + 16 + (i / 8 - 0.5) * 2 * r + Math.sin(time * 2 + i) * 3, y - 1 + (i % 3) * 2, '#f0909a', (0.8 - k * 0.5) * (1 - sink), 5 + (i % 3) * 3); } glints(mx, 158, 200, 60, part ? '#ffd8d8' : '#ff6a5c', 0.7); waves(158, 206, '#d0586c', 0.8); }
      // Far lightning, soft and slow.
      if (!part && !still) { const k = (time % 5.2) / 0.5; if (k < 1) { veil('#ff9aa0', (1 - k) * 0.16); if (k < 0.5) { c.strokeStyle = '#ffd8d0'; c.lineWidth = 1; c.beginPath(); c.moveTo(262 + far, 0); for (const [x, y] of [[254, 24], [266, 44], [250, 70], [260, 92], [252, 124]]) c.lineTo(x + far, y); c.stroke(); } } }
      img(layer['fall-front'], close, 0); const hit = part ? 9 : now - 3.4, down = part ? 1 - ease((now - 1.8) / 1.8) : ease(hit / 0.45); hero(452 + down * 14, 202, 'up', { storm: true, down, hurt: down > 0.02 ? 0.2 : undefined });
      if (!part && hit > 0 && hit < 0.4 && !still) veil('#ffb0a8', (0.4 - hit) * 1.2);
      for (let i = 0; i < 90; i++) { const v = (hash(i) + rain * (0.9 + hash(i + 5) * 0.5)) % 1, k = v < 0 ? v + 1 : v, x = ((hash(i + 30) * 620 - k * 60) % 620), y = k * 300 - 14; c.strokeStyle = back > 0.5 ? '#ffffff' : '#c890a8'; c.globalAlpha = 0.26 + back * 0.3; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2, y + 10); c.stroke(); } c.globalAlpha = 1; rainWay = way;
      if (part) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + time * 0.06, w = 0.05 + hash(i) * 0.07, r = burst * 620; c.fillStyle = '#dce6ff'; c.globalAlpha = 0.2 * burst; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + Math.cos(a - w) * r, my + Math.sin(a - w) * r); c.lineTo(mx + Math.cos(a + w) * r, my + Math.sin(a + w) * r); c.fill(); } for (let i = 0; i < 3; i++) { const k = (time * 0.35 + i / 3) % 1; c.globalAlpha = (1 - k) * 0.5 * burst; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(mx, my, 40 + (1 - k) * 260, 0, 7); c.stroke(); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; veil('#eef2ff', burst * 0.3); }
    },
    /** One quiet morning. Then a memory in the sky. */
    dawn() {
      const mind = part ? ease(now / 2.4) : 0, up = still ? 1 : ease(long / 14), sx = 150 + far, sy = 122 - up * 12;
      img(layer['dawn-back'], far, 0); light('gold', sx, sy, 150, 0.8); light('white', sx, sy, 34, 0.9); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const a = -0.2 - i * 0.34 + Math.sin(time * 0.1 + i) * 0.05; c.globalAlpha = 0.07 + 0.03 * Math.sin(time * 0.7 + i * 2); c.fillStyle = '#ffe0a0'; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a - 0.06) * 420, sy + Math.sin(a - 0.06) * 420); c.lineTo(sx + Math.cos(a + 0.06) * 420, sy + Math.sin(a + 0.06) * 420); c.fill(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 6; i++) { const x = ((time * 13 + i * 15) % 640) - 60, y = 44 + (i % 2 ? i : -i) * 3 + Math.sin(time + i) * 3, f = Math.sin(time * 9 + i) > 0 ? 1 : -1; c.fillStyle = '#4a2c50'; c.fillRect(Math.round(x), Math.round(y), 1, 1); c.fillRect(Math.round(x) - 2, Math.round(y) - f, 2, 1); c.fillRect(Math.round(x) + 1, Math.round(y) - f, 2, 1); }
      if (mind) { veil('#281c54', mind * 0.5); const a = mind * (0.8 + 0.12 * Math.sin(time * 1.3)), y = -10 + Math.sin(time * 0.7) * 2; light('cold', 292, 72, 150, a * 0.8); c.globalAlpha = a; c.drawImage(temple, 292 - 82, y + 32, 164, 121.6); c.globalAlpha = 1; ([[206, 62], [378, 62], [292, 16]] as XY[]).forEach(([x, y1], i) => { const v = y1 + Math.sin(time * 0.9 + i * 2) * 3; light('cold', x, v, 40, a); c.globalAlpha = a; c.drawImage(pieces.smallmoon[i], x - 14, v - 14, 28, 28); c.globalAlpha = 1; }); for (let i = 0; i < 3; i++) put('puff', 292 + (i - 1) * 84 + Math.sin(time * 0.3 + i) * 7, 140 + (i % 2) * 5, i, a * 0.75); }
      img(layer['dawn-front'], close, 0); for (let i = 0; i < 12; i++) { const k = (time * 0.1 + i / 12) % 1; c.globalAlpha = Math.sin(k * Math.PI) * 0.35; c.fillStyle = i % 2 ? '#f0d8dc' : '#c8b0c8'; c.beginPath(); c.arc(Math.round(128 + close + Math.sin(k * 5 + i) * 4 + k * 22), Math.round(48 - k * 56), Math.round(2 + k * 7), 0, 7); c.fill(); } c.globalAlpha = 1;
      const hens: [number, number, number][] = [[214, 208, 0], [398, 204, 1]]; for (const [x, y, i] of hens) { const n = Math.floor(time * (still ? 0 : 2) + i * 3) % 8; shade(x + close, y, 6); put('hen', x + close, y, n); }
      hero(292, 206, 'down', { day: 1 }); const [hx, hy] = [303 + close, 187], beat = 0.6 + 0.4 * Math.sin(time * 2.6); light('white', hx, hy, 24 + beat * 8 + mind * 16, 0.9); c.drawImage(pieces.mstone[0], hx - 5.5, hy - 6, 11, 11.5); if (!still) for (let i = 0; i < 2 + part * 2; i++) { const k = (time * 0.4 + i / (2 + part * 2)) % 1; c.globalAlpha = (1 - k) * (0.4 + mind * 0.3); c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.beginPath(); c.ellipse(hx, hy, 8 + k * (34 + mind * 90), 6 + k * (22 + mind * 60), 0, 0, 7); c.stroke(); } c.globalAlpha = 1; for (let i = 0; i < 10 + part * 12; i++) { const k = (time * 0.22 + hash(i)) % 1; dot(hx + Math.sin(k * 6 + i * 2) * (8 + k * 26), hy - k * (50 + mind * 70), '#ffffff', Math.sin(k * Math.PI), 1, i % 3 ? 1 : 2); }
      for (let i = 0; i < 18; i++) { const k = (time * 0.05 + hash(i)) % 1; dot(hash(i + 8) * 540 - k * 60, 30 + k * 190 + Math.sin(k * 14 + i) * 6, i % 3 ? '#ffd8e0' : '#fff0b0', Math.sin(k * Math.PI) * 0.8, 2, 1); }
    },
    /** He swims home with three small lights. Later, a fisherman sees them far below. */
    sea() {
      const deep = part ? ease(now / 2.6) : 0, mx = 360 + far, my = 78;
      img(layer['sea-back'], far, 0); twinkle(26, 104); light('white', mx, my, 126, 0.7); put('bigmoon', mx, my + 40); drift(106, 3, 0, 0.85); drift(34, 5, 2, 0.6, pieces, 1); glints(mx, 133, 206, 66, '#e8fff4', 0.9); waves(136, 206, '#8cd8d0', 0.6);
      if (snake && deep < 1) { snake.shape(); painter.paint(snake, 'calm'); painter.split(-1e9); const [s, sc] = quiet; sc.clearRect(0, 0, W, H); sc.drawImage(painter.front, 0, 0);
        for (const p of snake.pools) for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, q = p.r * (1.5 + Math.sin(time * 5 + i * 2.1) * 0.2) + 3; dot(p.x + Math.cos(a) * q, p.d + Math.sin(a) * q * 0.4, i % 3 ? '#c8f4ec' : '#58a8b4', (1 - deep) * 0.9, i % 2 ? 4 : 2); } img(s, 0, deep * 26, 1 - deep);
        for (const at of [110, 175, 240]) { const p = snake.nodes[at]; if (!p) continue; const y = p.d - Math.max(-4, p.z) - p.r - 7 + deep * 40; light('white', p.x, y, 34, 1 - deep * 0.4); put('mstone', p.x, y + 7, 0, 1 - deep); if (p.z < 2) glints(p.x, p.d, p.d + 16, 16, '#ffffff', 0.7 * (1 - deep)); for (let i = 0; i < 4; i++) { const k = (time * 0.7 + i / 4 + at) % 1; dot(p.x + Math.sin(k * 7 + i * 3) * 9, y - k * 16, '#ffffff', 1 - k); } } }
      if (deep) { for (let i = 0; i < 26; i++) { const k = i / 25, x = 120 + k * 250 + Math.sin(time * 0.3) * 12, y = 192 + Math.sin(k * 8 - time * 0.9) * 11; light('sea', x, y, 20 - Math.abs(k - 0.4) * 12, deep * 0.5); } ([0.22, 0.42, 0.62]).forEach((k, i) => { const x = 120 + k * 250 + Math.sin(time * 0.3) * 12, y = 192 + Math.sin(k * 8 - time * 0.9) * 11; light('white', x, y, 24 + Math.sin(time * 1.6 + i) * 3, deep * 0.9); for (let j = 0; j < 3; j++) { const u = (time * 0.4 + j / 3 + i * 0.2) % 1; dot(x + Math.sin(u * 8 + j) * 4, y - u * 22, '#c8fff4', deep * (1 - u) * 0.9); } });
        const x = 268 - ease(now / 16) * 50, y = 178 + (still ? 0 : Math.sin(time * 1.3) * 1.5); light('warm', x + 27, y - 39, 44, deep * 0.9); put('fisher', x, y, 0, deep); for (let i = 0; i < 12; i++) dot(x - 46 + i * 8 + Math.sin(time * 2 + i) * 3, y + 9 + (i % 3), '#a8e4dc', deep * 0.7, 5); glints(x + 27, y + 12, y + 30, 14, '#ffd080', deep * 0.7); }
      img(layer['sea-front'], close, 0);
    },
    /** Everyone eats together, people and spirits. Then a new day, and a dark moon that nobody fears. */
    feast() {
      const day = part === 1 ? ease(now / 4.5) : 0, bye = part === 2, mx = 272 + far, my = bye ? 54 : 48;
      img(layer['feast-back'], far, 0); twinkle(26, 100, 1 - day); if (!bye) { light('white', mx, my + day * 40, 120, 0.6 * (1 - day)); put('bigmoon', mx, my + 40 + day * 30, 0, 1 - day); glints(mx, 127, 150, 50, '#e4ecff', 0.8 * (1 - day)); }
      if (day) { img(layer['morning-back'], far, 0, day); light('gold', mx, 124 - ease((now - 2) / 10) * 26, 120, day * 0.55); light('white', mx, 124 - ease((now - 2) / 10) * 26, 30, day * 0.8); glints(mx, 127, 152, 70, '#fff4c8', day * 0.9); }
      if (bye) { put('darkmoon', mx, my + 40); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const k = (time * 0.3 + i / 3) % 1; c.globalAlpha = (1 - k) * 0.35; c.strokeStyle = '#a8b8ff'; c.lineWidth = 1; c.beginPath(); c.arc(mx, my, 42 + k * 34, 0, 7); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; const hi = still ? 1 : 0.5 + 0.5 * Math.sin(time * 1.2); for (const [i, x] of [226, 272, 318].entries()) { light('sea', x + far, 134 + Math.sin(time + i) * 2, 26 + hi * 10, 0.5 + hi * 0.5); light('white', x + far, 134 + Math.sin(time + i) * 2, 9, 0.6 + hi * 0.4); glints(x + far, 130, 148, 26, '#a8fff0', 0.7 * hi); } }
      waves(127, 148, day > 0.5 ? '#fff4d8' : '#7ca4d8', 0.5);
      const evening = part < 2 ? 1 : 0, night = evening * (1 - day), front = () => { img(layer['feast-front'], close, 0, 1); if (day) img(layer['morning-front'], close, 0, day); };
      front(); if (evening) { giant('tikbalang', 224, 176, 178, 0.52, false, 1, 1 - day * 0); giant('kapre', 272, 380, 178, 0.5, true, 7);
        const row: [string, number, number, number?, boolean?][] = [['aling-nena', 236, 186, 2], ['mang-tomas', 262, 184], ['apo-ines', 290, 186], ['aling-rosa', 318, 184], ['mang-berting', 346, 186], ['lolo-isko', 372, 188, 0, true]]; for (const [id, x, y, clip = 0, flip = false] of row) person(id, x, y, { clip, flip, day, lift: still ? 0 : Math.max(0, Math.sin(time * 3 + x)) * 1.5 });
        put('table', 304 + close, 206); for (const x of [252, 350]) for (let i = 0; i < 5; i++) { const k = (time * 0.35 + i / 5) % 1; c.globalAlpha = Math.sin(k * Math.PI) * 0.4; c.fillStyle = '#e8e4f0'; c.beginPath(); c.arc(Math.round(x + close + Math.sin(k * 7 + i) * 3), Math.round(174 - k * 22), 1.5 + k * 3, 0, 7); c.fill(); } c.globalAlpha = 1;
        put('bonfire', 152 + close, 202); flame(152 + close, 197, 1 - day * 0.75); light('warm', 152 + close, 190, 80, (0.75 + 0.1 * Math.sin(time * 9)) * (1 - day * 0.8));
        const jump = (o: number) => (still ? 0 : Math.abs(Math.sin(time * 3.6 + o)) * 6); person('white-lady', 424, 206, { flip: true, day, lift: 4 }); person('totoy', 98, 207, { clip: 2, day, lift: jump(0) }); person('maya', 118, 211, { clip: 2, day, lift: jump(1.6) }); person('dalisay', 398, 210, { flip: true, clip: 2, day }); hero(192, 210, 'down', { day: day > 0.5 ? 1 : 0 });
      } else { put('bonfire', 420 + close, 200); light('warm', 420 + close, 198, 34, 0.35); // children with pots and pans
        const kids: [string, number, number, string, number][] = [['totoy', 214, 204, 'pot', 0], ['maya', 254, 208, 'pan', 0], ['dalisay', 296, 205, 'pot', 1], ['totoy', 0, 0, '', 0]]; kids.slice(0, 3).forEach(([id, x, y, what, n], i) => { const lift = still ? 0 : Math.abs(Math.sin(time * 3.4 + i * 1.1)) * 6, bang = Math.sin(time * 6.8 + i * 2.2); person(id, x, y, { back: true, clip: 2, lift }); const px = x + close + 15, py = y - 19 - lift; put(what, px, py, n); limb(px + 11, py - 8, px + 5 + (bang > 0 ? 1 : 5), py - (bang > 0 ? 1 : 7)); if (bang > 0.2 && !still) for (const [a, b] of [[-9, -8], [0, -12], [9, -9]]) { dot(px + a, py + b, '#ffe890', bang, 2, 1); dot(px + a * 1.4, py + b * 1.4, '#ffffff', bang * 0.8); } }); person('aling-rosa', 352, 204, { back: true }); hero(156, 208, 'up'); }
      if (night || bye) for (const [x, y] of [[176, 98], [226, 92], [318, 92], [368, 98]]) light('warm', x + close, y, 38, (0.75 + 0.08 * Math.sin(time * 3 + x)) * (bye ? 0.8 : night)); if (night || bye) flies(9, 150, 214, '#e8ffa8', 'gold');
      if (day) for (let i = 0; i < 16; i++) { const k = (time * 0.05 + hash(i)) % 1; dot(hash(i + 8) * 540 - k * 60, 30 + k * 190, i % 3 ? '#ffd8e0' : '#fff0b0', Math.sin(k * Math.PI) * day, 2, 1); }
    },
    /** THE END. */
    end() {
      img(layer['moons-back'], far, 0); twinkle(40, 112); const x = 240, y = 62; light('cold', x, y, 140, 0.8); light('white', x, y, 90, 0.6); put('bigmoon', x, y + 40); glints(x, 143, 230, 74, '#e4ecff', 0.8); waves(146, 262, '#7ca4d8', 0.5); drift(122, 3, 0, 0.8);
      const say = (s: string, v: number, size: number, color: string, a: number) => { c.font = `${size}px PressStart2P, monospace`; c.textAlign = 'center'; c.globalAlpha = a; c.fillStyle = '#0a0c24'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 2]]) c.fillText(s, 240 + dx, v + dy); c.fillStyle = color; c.fillText(s, 240, v); c.globalAlpha = 1; };
      say('THE END', 146, 24, '#f9dc5c', ease(now / 1.6)); say('For everyone who still tells the old stories,', 178, 8, '#dce4f8', ease((now - 1.4) / 1.6)); say('and everyone who still says "tabi-tabi po".', 193, 8, '#dce4f8', ease((now - 2.6) / 1.6));
    },
  };

  return {
    /** Goes to one page of the story. */
    open(to: Tale['picture'] | 'end', count: number) {
      now = 0;
      if (to !== picture) { long = 0; if (to === 'sea') snake = born(); }
      picture = to; part = count;
    },
    draw(ms: number) {
      const s = ms / 1000; still = calm();
      if (!still) time += s;
      now += s; long += s; rain += s * 0.9 * rainWay; rainWay = 1;
      if (snake && picture === 'sea' && !still) swim(snake, ms);
      const k = still ? 0.5 : ease(long / 30); far = -(26 + k * 12); close = -(14 + k * 36);
      c.setTransform(FINE, 0, 0, FINE, 0, 0); c.imageSmoothingEnabled = false;
      if (picture) SCENES[picture]();
    },
  };
}
