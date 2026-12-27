import type * as Phaser from 'phaser';
import { calm } from './calm';

/**
 * Three signs that say "you can use this", so things never look like a part of the floor.
 * 1. Always: a dark edge, brighter colors and a real shadow. 2. From far: a sparkle until it is used. 3. Close: a gold edge.
 */
const PAD = 3;
type Look = 'dark' | 'gold' | 'glow' | 'bright';

/** Paints the four looks of one picture, once. The picture keeps its place inside of its cell. */
function looks(scene: Phaser.Scene, key: string, name: string) {
  const id = `sign|${key}|${name}`, frame = scene.textures.getFrame(key, name), w = Math.round(frame.cutWidth), h = Math.round(frame.cutHeight);
  const names = Object.fromEntries((['dark', 'gold', 'glow', 'bright'] as Look[]).map((l) => [l, `${id}|${l}`])) as Record<Look, string>;
  if (scene.textures.exists(names.dark)) return { names, w, h };
  const sheet = (cw: number, ch: number) => { const s = document.createElement('canvas'); s.width = cw; s.height = ch; return [s, s.getContext('2d', { willReadFrequently: true })!] as const; };
  const [pic, p] = sheet(w, h);
  p.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, w, h, 0, 0, w, h);
  const edge = (look: Look, r: number, color: string) => {
    const [one, a] = sheet(w, h), t = scene.textures.createCanvas(names[look], w + PAD * 2, h + PAD * 2)!;
    a.drawImage(pic, 0, 0); a.globalCompositeOperation = 'source-in'; a.fillStyle = color; a.fillRect(0, 0, w, h);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.abs(x) + Math.abs(y) <= r) t.getContext().drawImage(one, PAD + x, PAD + y);
    t.refresh();
  };
  edge('dark', 1, '#080612'); edge('gold', 1, '#ffe48a'); edge('glow', 3, '#ffb83c');
  const data = p.getImageData(0, 0, w, h), d = data.data, from = d.slice(); // brighter, with light on every top edge
  for (let i = 0; i < d.length; i += 4) { if (from[i + 3] < 128) continue; const top = i < w * 4 || from[i - w * 4 + 3] < 128; for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, from[i + j] * (top ? 1.5 : 1.2) + (top ? 26 : 6)); }
  const t = scene.textures.createCanvas(names.bright, w, h)!; t.getContext().putImageData(data, 0, 0); t.refresh();
  return { names, w, h };
}

export class Sign {
  /** True after it was used: no more sparkles. */
  used = false;
  tint = 0xffffff;
  /** Looks like a part of the wall until the player is close, such as a door. */
  quiet = false;
  private hidden = false;
  private readonly parts: { back: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; item: Phaser.GameObjects.Image; shade: Phaser.GameObjects.Image; star: Phaser.GameObjects.Graphics };
  private now!: ReturnType<typeof looks>;
  private corner = { x: 0, y: 0 };
  private top = 0;

  /** x and y are the middle of its lower edge. `scale` is 0.5 for pictures with two dots for each unit. */
  constructor(private readonly scene: Phaser.Scene, private key: string, private name: string, public x: number, public y: number, private readonly origin: [number, number], depth = 10 + y * 0.001, wide = 12, private readonly scale = 1) {
    const image = () => scene.add.image(0, 0, key, name).setOrigin(0).setDepth(depth).setScale(scale);
    this.parts = { shade: scene.add.image(x + 1, y + 1, 'soft-shadow').setDepth(Math.min(depth - 0.0001, 9.1)).setScale((Math.max(8, wide) * 1.35) / 16).setAlpha(1), glow: image(), back: image(), item: image(), star: scene.add.graphics().setDepth(26.2) };
    this.show(key, name);
  }

  /** Changes the picture, such as a chest that opens. */
  show(key: string, name: string) {
    this.key = key; this.name = name;
    const f = this.scene.textures.getFrame(key, name), { x, y, scale } = this;
    this.now = looks(this.scene, key, name);
    this.corner = { x: x - f.realWidth * this.origin[0] * scale + f.x * scale, y: y - f.realHeight * this.origin[1] * scale + f.y * scale };
    this.top = this.corner.y;
    this.parts.item.setTexture(this.now.names.bright).setPosition(this.corner.x, this.corner.y);
    this.parts.glow.setTexture(this.now.names.glow).setPosition(this.corner.x - PAD * scale, this.corner.y - PAD * scale);
    this.parts.back.setPosition(this.corner.x - PAD * scale, this.corner.y - PAD * scale);
    this.update(false, 0);
  }

  update(near: boolean, time: number) {
    const { back, glow, item, star } = this.parts, still = calm(), { x } = this, y = this.top - 1, plain = this.quiet && !near;
    if (this.hidden) return;
    if (this.quiet) {
      back.setVisible(near);
      if (plain) item.setTexture(this.key, this.name).setPosition(this.corner.x - this.scene.textures.getFrame(this.key, this.name).x * this.scale, this.corner.y - this.scene.textures.getFrame(this.key, this.name).y * this.scale);
      else item.setTexture(this.now.names.bright).setPosition(this.corner.x, this.corner.y);
    }
    back.setTexture(this.now.names[near ? 'gold' : 'dark']);
    glow.setVisible(near).setAlpha(still ? 0.5 : 0.4 + 0.25 * Math.sin(time * 5));
    item.setTint(this.tint);
    star.clear();
    const at = (time * 0.42 + x * 0.013 + y * 0.029) % 1, k = still ? 0.6 : at > 0.5 ? 0 : Math.sin(at * 2 * Math.PI);
    if (this.used || this.quiet || near || k <= 0.05) return;
    const r = Math.round(1 + k * 4), q = r >> 1, cx = Math.round(x), cy = Math.round(y);
    star.fillStyle(0xffd060, k * 0.3).fillCircle(cx + 0.5, cy + 0.5, r + 3);
    star.fillStyle(0xffe48a, Math.min(1, k * 1.5)).fillRect(cx - r, cy, r * 2 + 1, 1).fillRect(cx, cy - r, 1, r * 2 + 1);
    star.fillStyle(0xffffff, Math.min(1, k * 1.5)).fillRect(cx - q, cy, q * 2 + 1, 1).fillRect(cx, cy - q, 1, q * 2 + 1);
    if (r > 3) star.fillRect(cx - 1, cy - 1, 3, 3);
  }

  /** For things that slide. */
  moveTo(x: number, y: number) {
    this.x = x; this.y = y;
    const depth = 10 + y * 0.001;
    for (const part of [this.parts.glow, this.parts.back, this.parts.item]) part.setDepth(depth);
    this.parts.shade.setPosition(x + 1, y + 1);
    this.show(this.key, this.name);
  }
  setVisible(shown: boolean) {
    this.hidden = !shown;
    for (const part of Object.values(this.parts)) part.setVisible(shown);
  }
  setAlpha(alpha: number) {
    for (const part of [this.parts.back, this.parts.item]) part.setAlpha(alpha);
  }

  destroy() {
    for (const part of Object.values(this.parts)) part.destroy();
  }
}
