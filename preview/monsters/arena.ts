// A big arena: the painted floor, the things that stand on it, and everything that lives there. The camera shows one part of it.
import { BOUNDS, SIZE, THINGS, WORLD, type Thing } from './arenas/aswang.layout.mjs';
export { BOUNDS, WORLD };
type Ctx = CanvasRenderingContext2D;
interface Stand extends Thing { image: HTMLCanvasElement; left: number; top: number; bend: number; seen: number }
const sheet = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
/** Plants move in the wind. The number is how far their top goes. */
const SWAY: Record<string, number> = { tree: 1.6, bush: 1.3, banana: 3, bamboo: 4.5, balete: 1.5 };
/** Flames: place, size, and color of the light. */
const candles = THINGS.filter((t) => t.kind === 'grave').map((t) => ({ x: t.x + (t.seed % 2 ? 15 : -13), y: t.y - 8, r: 20, flame: true })), lamps = [...THINGS.filter((t) => t.kind === 'lamp').map((t) => ({ x: t.x + 12, y: t.y - 37, r: 50, flame: false })), { x: 262, y: 146, r: 44, flame: false }, { x: 230, y: 140, r: 32, flame: false }];
const LIGHTS = [...candles, ...lamps];
/** Something watches from the trees. */
const EYES = [[78, 118], [196, 122], [372, 118], [640, 120], [906, 132], [50, 262], [920, 246], [916, 470], [44, 420]];
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export class BigArena {
  readonly bounds = BOUNDS; readonly start: [number, number] = [470, 400];
  /** The barrio has no water. */
  wet(_x: number, _y: number) { return false; }
  under(_c: Ctx, _cam: { x: number; y: number }, _view: [number, number]) {}
  readonly floor: HTMLCanvasElement; readonly stands: Stand[]; private time = 0; private flies = Array.from({ length: 34 }, (_, i) => ({ x: 70 + hash(i) * 820, y: 130 + hash(i + 50) * 370, s: hash(i + 99) * 9 })); private leaves = Array.from({ length: 16 }, (_, i) => ({ x: hash(i + 7) * 960, y: hash(i + 31) * 560, s: hash(i + 77) * 9 })); private fog: HTMLCanvasElement; private dark: HTMLCanvasElement; private glow: HTMLCanvasElement;
  constructor(pictures: Record<string, HTMLImageElement>, view: [number, number]) {
    const cut: Record<number, ImageData> = {}; const [floor, f] = sheet(WORLD.w, WORLD.h); this.floor = floor; f.drawImage(pictures['arena-ground'], 0, 0);
    const [work, wc] = sheet(WORLD.w, WORLD.h);
    this.stands = THINGS.map((t) => {
      if (!cut[t.pass]) { wc.clearRect(0, 0, WORLD.w, WORLD.h); wc.drawImage(pictures[`arena-${t.pass}`], 0, 0); const d = wc.getImageData(0, 0, WORLD.w, WORLD.h); for (let i = 0; i < d.data.length; i += 4) if (d.data[i] > 170 && d.data[i + 2] > 170 && d.data[i + 1] < 90) d.data[i + 3] = 0; cut[t.pass] = d; } // the pink goes away
      const [wide, up, down] = SIZE[t.kind], left = t.x - wide, top = t.y - up, [image, c] = sheet(wide * 2, up + down); c.putImageData(cut[t.pass], -left, -top, left, top, wide * 2, up + down);
      return { ...t, image, left, top, bend: 0, seen: 1 };
    }).sort((a, b) => a.y - b.y);
    work.width = 1;
    // The moon is high on the left, so shadows fall to the right.
    const [shade, s] = sheet(WORLD.w, WORLD.h); s.fillStyle = '#060a1c';
    for (const t of this.stands) { const [wide] = SIZE[t.kind], r = t.kind === 'tree' ? 40 : t.kind === 'balete' ? 104 : t.kind === 'kubo' ? 74 : t.kind === 'bamboo' ? 34 : t.kind === 'banana' ? 26 : wide * 0.62; s.beginPath(); s.ellipse(t.x + r * 0.16, t.y + r * 0.05, r, r * 0.34, 0.06, 0, 7); s.fill(); }
    f.globalAlpha = 0.42; f.drawImage(shade, 0, 0); f.globalAlpha = 1;
    const [w, h] = view, [fog, fc] = sheet(320, 160); this.fog = fog; const mist = fc.createImageData(320, 160);
    for (let y = 0; y < 160; y++) for (let x = 0; x < 320; x++) { const u = (x / 320) * Math.PI * 2, v = (y / 160) * Math.PI * 2, n = Math.sin(u * 2 + Math.sin(v + u) * 1.4) + Math.sin(v * 2 + Math.sin(u * 3) * 0.9) + Math.sin(u * 3 - v * 2) * 0.7, k = Math.max(0, Math.min(3, Math.floor((n - 0.35) * 2.2))); mist.data.set([150, 178, 200, k * 11], (y * 320 + x) * 4); }
    fc.putImageData(mist, 0, 0);
    const [dark, dc] = sheet(w, h); this.dark = dark; const edge = dc.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot((x - w / 2) / (w * 0.62), (y - h / 2) / (h * 0.68)), k = Math.max(0, Math.min(6, Math.floor((d - 0.62) * 13 + ((x + y) % 2) * 0.5))); edge.data.set([5, 8, 24, k * 22], (y * w + x) * 4); }
    dc.putImageData(edge, 0, 0);
    const [glow, gc] = sheet(128, 128); this.glow = glow; for (const [r, a] of [[62, 0.1], [46, 0.13], [30, 0.17], [16, 0.22]]) { gc.fillStyle = `rgba(255,160,70,${a})`; gc.beginPath(); gc.arc(64, 64, r, 0, 7); gc.fill(); }
  }
  /** Nobody walks through a well or a tree. `x`, `y` is the place of the feet. */
  block(x: number, y: number, r: number): [number, number] {
    for (const { solid, x: cx, y: cy } of this.stands) { if (!solid) continue; const a = solid[0] + r, b = solid[1] + r * 0.5, dx = (x - cx) / a, dy = (y - cy + solid[1] * 0.4) / b, d = Math.hypot(dx, dy); if (d >= 1) continue; const k = 1 / (d || 0.01); x = cx + (d ? dx : 0.01) * k * a; y = cy - solid[1] * 0.4 + dy * k * b; }
    return [x, y];
  }
  free(x: number, y: number) { const [a, b] = this.block(x, y, 22); return Math.hypot(a - x, b - y) < 1; }
  /** `who` are the feet of everybody. Plants shake when somebody runs past, and are see-through in front of somebody. */
  update(ms: number, who: { x: number; y: number; tall: number; fast: boolean }[]) {
    this.time += ms / 1000;
    for (const t of this.stands) {
      const [wide, up] = SIZE[t.kind]; let hide = false; for (const p of who) { if (p.y < t.y && p.y > t.y - up + 8 && Math.abs(p.x - t.x) < wide * 0.8 + 4) hide = true; if (p.fast && SWAY[t.kind] && Math.abs(p.x - t.x) < 26 && Math.abs(p.y - t.y) < 18) t.bend = Math.min(1, t.bend + ms * 0.01); }
      t.bend = Math.max(0, t.bend - ms * 0.0016); t.seen += ((hide ? 0.55 : 1) - t.seen) * Math.min(1, ms * 0.01);
    }
  }
  /** Things to draw together with the fighters, from far to near. */
  order(c: Ctx, cam: { x: number; y: number }, view: [number, number]): [number, () => void][] {
    return this.stands.filter((t) => t.left < cam.x + view[0] + 8 && t.left + t.image.width > cam.x - 8 && t.top < cam.y + view[1] && t.top + t.image.height > cam.y).map((t) => [t.y, () => {
      c.globalAlpha = t.seen; const power = SWAY[t.kind], { image } = t, { width: w, height: h } = image;
      if (!power) c.drawImage(image, t.left, t.top);
      else { const [, up] = SIZE[t.kind], gust = 0.55 + 0.45 * Math.sin(this.time * 0.6 - t.x * 0.008), q = Math.sin(this.time * 1.9 + t.seed * 1.7 - t.x * 0.012) * power * gust + Math.sin(this.time * 22 + t.seed) * t.bend * 2.4; for (let y = 0; y < h; ) { const off = (row: number) => { const k = Math.max(0, 1 - row / up); return Math.round(q * k * Math.sqrt(k) + (t.kind === 'balete' && row > 84 && row < 190 ? Math.sin(this.time * 2.2 + row * 0.05) * 0.8 : 0)); }; const at = off(y); let n = 1; while (y + n < h && off(y + n) === at) n++; c.drawImage(image, 0, y, w, n, t.left + at, t.top + y, w, n); y += n; } }
      c.globalAlpha = 1;
    }]);
  }
  /** Eyes in the dark. They close when somebody comes near. */
  eyes(c: Ctx, hero: { x: number; y: number }) { EYES.forEach(([x, y], i) => { const t = (this.time + i * 3.7) % (7 + (i % 4)), open = t < 3.6 && !(t > 1.7 && t < 1.82) && Math.hypot(hero.x - x, hero.y - y) > 74; if (!open) return; const look = Math.sign(Math.round((hero.x - x) / 60)); c.fillStyle = '#7a1420'; c.fillRect(x - 5, y - 1, 4, 3); c.fillRect(x + 2, y - 1, 4, 3); c.fillStyle = '#ff5a3c'; c.fillRect(x - 4 + (look > 0 ? 1 : 0), y, 2, 1); c.fillRect(x + 3 + (look > 0 ? 1 : 0), y, 2, 1); }); }
  /** Light, small animals, leaves and fog. */
  air(c: Ctx, cam: { x: number; y: number }, view: [number, number], still: boolean) {
    const t = this.time, inside = (x: number, y: number, r: number) => x > cam.x - r && x < cam.x + view[0] + r && y > cam.y - r && y < cam.y + view[1] + r;
    c.globalCompositeOperation = 'lighter';
    LIGHTS.forEach(({ x, y, r, flame }, i) => { if (!inside(x, y, r)) return; const beat = still ? 1 : 0.86 + 0.14 * Math.sin(Math.floor(t * 9) * 1.9 + i * 4) * Math.sin(Math.floor(t * 9) * 0.7 + i), q = Math.round(r * beat); c.globalAlpha = 0.62 * beat; c.drawImage(this.glow, x - q, y - q, q * 2, q * 2); if (flame) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; const n = Math.floor(t * 8 + i * 3) % 3; c.fillStyle = '#f08a2c'; c.fillRect(x - 1, y - 2 - (n === 1 ? 1 : 0), 3, 4 + (n === 1 ? 1 : 0)); c.fillStyle = '#fff0b0'; c.fillRect(x, y - 1, 1, 2); if (n === 2) { c.fillStyle = '#f08a2c'; c.fillRect(x + 1, y - 4, 1, 1); } c.globalCompositeOperation = 'lighter'; } });
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    lamps.slice(0, 2).forEach(({ x, y }, i) => { for (let k = 0; k < 4; k++) { const a = t * (2.6 + k * 0.7) + k * 2 + i, q = 9 + k * 3 + Math.sin(t * 3 + k) * 4; c.fillStyle = k % 2 ? '#e8dcb8' : '#b8a888'; const up = Math.floor(t * 14 + k) % 2; c.fillRect(Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a * 1.3) * q * 0.6), 2 - up, 1 + up); } }); // moths
    for (const p of this.flies) { const x = Math.round(p.x + Math.sin(t * 0.5 + p.s) * 24 + Math.sin(t * 1.3 + p.s * 2) * 7), y = Math.round(p.y + Math.cos(t * 0.43 + p.s * 3) * 15), k = Math.sin(t * 1.7 + p.s * 5); if (k < 0 || !inside(x, y, 6)) continue; c.globalAlpha = k * 0.22; c.fillStyle = '#b8f070'; c.fillRect(x - 2, y - 1, 5, 3); c.fillRect(x - 1, y - 2, 3, 5); c.globalAlpha = k; c.fillStyle = '#f0ffb0'; c.fillRect(x, y, 1, 1); }
    c.globalAlpha = 1; for (const p of this.leaves) { const y = (p.y + t * (13 + p.s)) % 600, x = Math.round((p.x + t * 9 + Math.sin(t * 1.6 + p.s) * 14) % 980); if (!inside(x, y, 4)) continue; c.fillStyle = p.s > 5 ? '#8a6a38' : '#5c7c44'; const turn = Math.floor(t * 4 + p.s) % 3; c.fillRect(x, Math.round(y), turn ? 3 : 1, turn === 1 ? 1 : 2); }
    const fog = (speed: number, alpha: number, up: number) => { const ox = Math.round(((-t * speed) % 320) - 320 - (cam.x % 320)), oy = Math.round(up - (cam.y % 160)); c.globalAlpha = alpha; for (let y = oy - 160; y < view[1]; y += 160) for (let x = ox; x < view[0]; x += 320) c.drawImage(this.fog, cam.x + x, cam.y + y); }; fog(7, 0.75, 0); fog(-4, 0.55, 70);
    c.globalAlpha = 1; c.drawImage(this.dark, cam.x, cam.y);
  }
}
