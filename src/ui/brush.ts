import * as Phaser from 'phaser';
import { artKey } from '../systems/art';
import { DETAIL } from '../systems/screen';
import { FONT } from './text';

/** The painted pieces of the screens (tools/new-art.mjs ui). Everything here is measured in dots: the screen is 960 x 540. */
type Pic = HTMLCanvasElement;
type Ctx = CanvasRenderingContext2D;
interface Spots { pieces: Record<string, { w: number; h: number; at: [number, number][] }>; faces: string[] }
export const INK = '#0a0814', GOLD = '#ffe08a', PALE = '#d8d0c4', WHITE = '#fffaf0', DIM = '#a8a0b8';
export const FACE = 116;
const FACE_COLUMNS = 6;

const sheet = (w: number, h: number): [Pic, Ctx] => { const s = document.createElement('canvas'); s.width = w; s.height = h; return [s, s.getContext('2d')!]; };
export const pieces: Record<string, Pic[]> = {};
/** Item pictures of 34 dots, and the notes of the flute for lists. */
export const small: Pic[] = [], tiny: Pic[] = [];
let faces: CanvasImageSource, head: CanvasImageSource, names: string[] = [];

export function loadPieces(scene: Phaser.Scene) {
  const before = scene.load.path;
  scene.load.setPath('assets/art/ui').json(artKey('ui'), 'pieces.json');
  for (const name of ['pieces', 'faces', 'head']) scene.load.image(artKey(`ui-${name}`), `${name}.png`);
  scene.load.path = before;
}
/** Cuts the pieces apart. Once, after loading. */
export function preparePieces(scene: Phaser.Scene) {
  const picture = (name: string) => scene.textures.get(artKey(`ui-${name}`)).getSourceImage() as CanvasImageSource, all = picture('pieces'), spots = scene.cache.json.get(artKey('ui')) as Spots;
  faces = picture('faces'); head = picture('head'); names = spots.faces;
  for (const [kind, { w, h, at }] of Object.entries(spots.pieces)) pieces[kind] = at.map(([x, y]) => { const [s, g] = sheet(w, h); g.drawImage(all, -x, -y); return s; });
  /** A dark line around a picture, so it stays clear on every background. */
  const edge = (p: Pic) => { const [s, g] = sheet(p.width + 4, p.height + 4), [k, q] = sheet(p.width, p.height); q.drawImage(p, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = INK; q.fillRect(0, 0, k.width, k.height); for (const [a, b] of [[1, 2], [3, 2], [2, 1], [2, 3], [1, 1], [3, 3], [1, 3], [3, 1]]) g.drawImage(k, a, b); g.drawImage(p, 2, 2); return s; };
  const half = (p: Pic, w: number) => { const [s, g] = sheet(w, w); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, w, w); const data = g.getImageData(0, 0, w, w), d = data.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0; g.putImageData(data, 0, 0); return s; };
  pieces.icon.forEach((p, i) => { small[i] = edge(half(p, 34)); pieces.icon[i] = edge(p); });
  pieces.note.forEach((p, i) => { tiny[i] = half(p, 24); });
}
export const hasFace = (name: string) => names.includes(name);

const made = new Map<string, Pic>();
const measure = sheet(1, 1)[1];
export const wide = (s: string, size = 16) => { measure.font = `${size}px ${FONT}`; return measure.measureText(s).width; };
export const wrap = (s: string, w: number) => s.split('\n').flatMap((part) => {
  const lines: string[] = [];
  let line = '';
  for (const word of part.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && wide(next) > w) { lines.push(line); line = word; } else line = next;
  }
  return [...lines, line];
});

/** Draws with the painted pieces. */
export class Brush {
  constructor(readonly c: Ctx) { c.imageSmoothingEnabled = false; }

  box(x: number, y: number, w: number, h: number, color: string) { this.c.fillStyle = color; this.c.fillRect(x, y, w, h); }
  /** Text with a dark edge. The font is only sharp at 16 and 32 dots. */
  text(s: string, x: number, y: number, color = WHITE, { size = 16, align = 'left' as CanvasTextAlign } = {}) {
    const { c } = this;
    c.font = `${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'top'; c.fillStyle = INK;
    for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2]]) c.fillText(s, Math.round(x + a), Math.round(y + b));
    c.fillStyle = color; c.fillText(s, Math.round(x), Math.round(y));
  }
  /** A picture around its middle. */
  put(p: Pic, x: number, y: number) { this.c.drawImage(p, Math.round(x - p.width / 2), Math.round(y - p.height / 2)); }

  /** A picture of any size from a small one: the corners stay, the sides and the middle are repeated. */
  nine(kind: string, n: number, x: number, y: number, w: number, h: number, corner: number, middle: Pic | null = null) {
    [x, y, w, h] = [x, y, w, h].map(Math.round);
    const key = [kind, n, w, h, middle ? 1 : 0].join();
    let s = made.get(key);
    if (!s) {
      const from = pieces[kind][n], [a, b] = [from.width - corner * 2, from.height - corner * 2]; let g: Ctx;
      [s, g] = sheet(w, h);
      const tile = (p: Pic, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => { for (let v = 0; v < dh; v += sh) for (let u = 0; u < dw; u += sw) { const e = Math.min(sw, dw - u), f = Math.min(sh, dh - v); g.drawImage(p, sx, sy, e, f, dx + u, dy + v, e, f); } };
      if (middle) {
        tile(middle, 0, 0, middle.width, middle.height, 14, 14, w - 28, h - 28); g.fillStyle = 'rgba(10,8,20,.5)'; g.fillRect(14, 14, w - 28, h - 28);
        const edge = 20; tile(from, corner, 0, a, edge, 26, 0, w - 52, edge); tile(from, corner, from.height - edge, a, edge, 26, h - edge, w - 52, edge); tile(from, 0, corner, edge, b, 0, 26, edge, h - 52); tile(from, from.width - edge, corner, edge, b, w - edge, 26, edge, h - 52);
      } else {
        tile(from, corner, corner, a, b, corner, corner, w - corner * 2, h - corner * 2);
        tile(from, corner, 0, a, corner, corner, 0, w - corner * 2, corner); tile(from, corner, from.height - corner, a, corner, corner, h - corner, w - corner * 2, corner); tile(from, 0, corner, corner, b, 0, corner, corner, h - corner * 2); tile(from, from.width - corner, corner, corner, b, w - corner, corner, corner, h - corner * 2);
      }
      const q = middle ? 28 : corner;
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.drawImage(from, i ? from.width - q : 0, j ? from.height - q : 0, q, q, i ? w - q : 0, j ? h - q : 0, q, q);
      if (made.size > 120) made.clear(); // names of all lengths
      made.set(key, s);
    }
    this.c.drawImage(s, x, y);
  }
  /** A bamboo frame. It has a soft shadow, so it lies above the game. */
  frame(x: number, y: number, w: number, h: number, middle: Pic | null = null) { this.box(x + 6, y + 10, w, h, 'rgba(4,2,12,.45)'); this.nine('frame', 0, x - 6, y - 6, w + 12, h + 12, 40, middle); }
  plank(x: number, y: number, w: number, h: number, gold = 0) {
    w = Math.round(w); x = Math.round(x);
    this.nine('plank', gold, x, y, w, h, h < 48 ? 18 : 24);
    for (const a of [x + 15, x + w - 15]) { this.box(a - 4, y + h / 2 - 4, 8, 8, INK); this.box(a - 3, y + h / 2 - 3, 6, 6, '#d09838'); this.box(a - 3, y + h / 2 - 3, 3, 3, '#fce8a0'); }
  }
  heading(s: string, x: number, y: number) { this.plank(x, y, wide(s) + 72, 48, 1); this.text(s, x + 36, y + 17, GOLD); }
  slot(x: number, y: number, w: number, h: number, on = false) { this.nine(on ? 'sloton' : 'slot', 0, x, y, w, h, 12); }
  /** A green sign on the thing you hold. */
  tick(x: number, y: number) { for (const [k, color] of [[2, INK], [0, '#a8f070']] as const) for (let i = 0; i < 9; i++) this.box(x - 6 + i * 2 - k / 2, y + (i < 3 ? i * 2 : 8 - i * 2) - k / 2, 3 + k, 4 + k, color); }
  /** The red band under the chosen row. */
  chosen(x: number, y: number, w: number, h: number) { this.box(x, y, w, h, '#6c1c30'); this.box(x, y, w, 2, '#a83440'); this.box(x, y + h - 2, w, 2, '#f0b848'); }
  /** Ten small blocks of bamboo that show a level. */
  level(x: number, y: number, level: number) {
    for (let k = 0; k < 10; k++) {
      this.box(x + k * 26, y, 22, 20, INK); this.box(x + 2 + k * 26, y + 2, 18, 16, k < level ? '#d8a040' : '#2c2438');
      if (k < level) { this.box(x + 2 + k * 26, y + 2, 18, 4, '#fce8a0'); this.box(x + 2 + k * 26, y + 15, 18, 3, '#8a5a2c'); }
    }
  }
  dark(alpha: number) { this.box(0, 0, 960, 540, `rgba(8,8,24,${alpha})`); }
  /** The head of the hero in a round window. */
  hero(x: number, y: number, frame: number) { this.c.drawImage(head, frame * 64, 0, 64, 64, x, y, 64, 64); }
  face(name: string, shut: boolean, x: number, y: number) {
    const i = names.indexOf(name);
    if (i >= 0) this.c.drawImage(faces, ((i % FACE_COLUMNS) * 2 + (shut ? 1 : 0)) * FACE, Math.floor(i / FACE_COLUMNS) * FACE, FACE, FACE, x, y, FACE, FACE);
  }
  /** The player on a map: a small salakot. */
  hat(x: number, y: number) {
    x = Math.round(x); y = Math.round(y);
    for (const [a, b, w, h, color] of [[-8, 1, 17, 4, INK], [-6, -2, 13, 5, INK], [-3, -5, 7, 6, INK], [-6, 1, 13, 2, '#e8503c'], [-4, -1, 9, 2, '#ff8c54'], [-1, -3, 3, 2, '#ffd070']] as const) this.box(x + a, y + b, w, h, color);
  }
}

/** A part of the screen with its own picture. It is only painted again when `key` changes. */
export class Sheet {
  readonly image: Phaser.GameObjects.Image;
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly brush: Brush;
  private key: string | null = null;

  /** Place and size in dots. */
  constructor(scene: Phaser.Scene, name: string, x: number, y: number, private readonly w: number, private readonly h: number) {
    const key = `sheet-${name}`;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    this.texture = scene.textures.createCanvas(key, w, h)!;
    this.brush = new Brush(this.texture.getContext());
    this.image = scene.add.image(x / DETAIL, y / DETAIL, key).setOrigin(0).setScale(1 / DETAIL);
  }
  paint(key: string, draw: (b: Brush) => void) {
    this.image.setVisible(true);
    if (key === this.key) return;
    this.key = key;
    this.brush.c.clearRect(0, 0, this.w, this.h);
    draw(this.brush);
    this.texture.refresh();
  }
  hide() { this.image.setVisible(false); }
}
