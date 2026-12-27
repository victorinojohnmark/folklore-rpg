// One of the painted places from arenas/places.mjs: the floor, the things on it, moving water, fire, fog, and what floats in the air.
import { KIND, PLACES, WORLD, type PlaceMap, type Thing } from './arenas/places.mjs';
import { wet } from './arenas/terrain.mjs';
import type { BigArena } from './arena';
type Ctx = CanvasRenderingContext2D; type Spot = { x: number; y: number }; type View = [number, number];
interface Stand extends Thing { pictures: HTMLCanvasElement[]; left: number; top: number; bend: number; seen: number }
const sheet = (w: number, h: number, read = false): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: read })!]; };
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Light colors for each place: [soft light, flame, bright middle]. */
const LIGHT: Record<string, [string, string, string]> = { fire: ['255,160,70', '#f08a2c', '#fff0b0'], moon: ['190,205,255', '#7c9ce8', '#ffffff'], glow: ['120,225,235', '#58c4b4', '#e8ffff'] };
const COLD = new Set(['sky']);
const GLOW: Record<string, string> = { balete: '255,120,80', shrine: '160,140,255', marsh: '110,200,255' };
/** Colors of water: glints, foam. */
const SEA: Record<string, [string, string]> = { coast: ['#4c98c8', '#b8f0f4'], beach: ['#58b0c8', '#e0fff8'], marsh: ['#3c7c80', '#8cccc0'], river: ['#6cc0e0', '#d8fcff'], roots: ['#58b898', '#c0f4d0'] };

export class PlaceArena implements Pick<BigArena, 'floor' | 'block' | 'free' | 'update' | 'order' | 'eyes' | 'air' | 'bounds' | 'start' | 'wet' | 'under'> {
  readonly floor: HTMLCanvasElement; readonly stands: Stand[]; readonly bounds; readonly start; private map: PlaceMap; private time = 0; private fog: HTMLCanvasElement; private dark: HTMLCanvasElement; private glows: Record<string, HTMLCanvasElement> = {};
  private motes: { x: number; y: number; s: number }[]; private leaves: { x: number; y: number; s: number }[]; private glints: { x: number; y: number; s: number; long: number }[] = []; private shore: number[] = []; private ripples: { x: number; y: number; age: number }[] = [];
  private lights: { x: number; y: number; r: number; color: string; flame: boolean; behind: number }[];
  constructor(readonly name: string, pictures: Record<string, HTMLImageElement>, view: View) {
    const map = this.map = PLACES[name]; this.bounds = map.bounds; this.start = map.start;
    const [floor, f] = sheet(WORLD.w, WORLD.h); this.floor = floor; f.drawImage(pictures[`${name}-ground`], 0, 0);
    const all = pictures[`${name}-things`], [, wc] = sheet(all.width, all.height, true); wc.drawImage(all, 0, 0); const cut = wc.getImageData(0, 0, all.width, all.height), d = cut.data; for (let i = 0; i < d.length; i += 4) if (d[i] > 235 && d[i + 2] > 235 && d[i + 1] < 40) d[i + 3] = 0; // the pink goes away
    const made: Record<string, HTMLCanvasElement> = {}, picture = (key: string, [w, u, dn]: [number, number, number]) => { if (!made[key]) { const [x, y] = map.slots[key], [image, c] = sheet(w * 2, u + dn); c.putImageData(cut, -x, -y, x, y, w * 2, u + dn); made[key] = image; } return made[key]; };
    this.stands = map.things.map((t) => { const k = KIND[t.kind]; return { ...t, pictures: k.frames ? Array.from({ length: k.frames }, (_, i) => picture(`${t.kind}|${i}`, k.box)) : [picture(`${t.kind}|${t.seed}`, k.box)], left: t.x - k.box[0], top: t.y - k.box[1], bend: 0, seen: 1 }; }).sort((a, b) => a.y - b.y);
    const [shade, s] = sheet(WORLD.w, WORLD.h); s.fillStyle = '#060a1c'; for (const t of this.stands) { const r = KIND[t.kind].shade; if (!r) continue; s.beginPath(); s.ellipse(t.x + r * 0.16, t.y + r * 0.05, r, r * 0.34, 0.06, 0, 7); s.fill(); } f.globalAlpha = 0.4; f.drawImage(shade, 0, 0); f.globalAlpha = 1;
    this.lights = this.stands.flatMap((t) => (t.kind === 'gate' && t.seed ? [] : KIND[t.kind].light ?? []).map(([dx, dy, r, color, flame]) => ({ x: t.x + dx, y: t.y + dy, r, color, flame: !!flame, behind: t.y }))); // a broken gate has no moon
    for (const [key, [rgb]] of Object.entries(LIGHT)) { const [glow, gc] = sheet(128, 128); for (const [r, a] of [[62, 0.1], [46, 0.13], [30, 0.17], [16, 0.22]]) { gc.fillStyle = `rgba(${key === 'fire' && COLD.has(name) ? '130,170,255' : (key === 'glow' && GLOW[name]) || rgb},${a})`; gc.beginPath(); gc.arc(64, 64, r, 0, 7); gc.fill(); } this.glows[key] = glow; }
    const many = { star: 70, bubble: 60, spray: 26, ash: 40 }[map.motes[0]] ?? 34; this.motes = Array.from({ length: many }, (_, i) => ({ x: hash(i) * 960, y: 90 + hash(i + 50) * 470, s: hash(i + 99) * 9 })); this.leaves = map.fall ? Array.from({ length: 16 }, (_, i) => ({ x: hash(i + 7) * 960, y: hash(i + 31) * 560, s: hash(i + 77) * 9 })) : [];
    if (SEA[name]) { for (let i = 0; i < 1500 && this.glints.length < 230; i++) { const x = hash(i + 0.3) * 960, y = hash(i + 0.7) * 576, q = wet(map, x, y); if (q > 10) this.glints.push({ x, y, s: hash(i + 0.9) * 9, long: 5 + Math.floor(hash(i + 0.1) * 12) }); } if (map.sea) for (let x = 0; x < 960; x += 3) { let y = map.sea + 60; while (y > 60 && wet(map, x, y) <= 0) y -= 2; this.shore.push(y); } }
    const [w, h] = view, [fog, fc] = sheet(320, 160), [r, g, b, thick] = map.fog; this.fog = fog; const mist = fc.createImageData(320, 160);
    for (let y = 0; y < 160; y++) for (let x = 0; x < 320; x++) { const u = (x / 320) * Math.PI * 2, v = (y / 160) * Math.PI * 2, n = Math.sin(u * 2 + Math.sin(v + u) * 1.4) + Math.sin(v * 2 + Math.sin(u * 3) * 0.9) + Math.sin(u * 3 - v * 2) * 0.7, k = Math.max(0, Math.min(3, Math.floor((n - 0.35) * 2.2))); mist.data.set([r, g, b, k * thick], (y * 320 + x) * 4); } fc.putImageData(mist, 0, 0);
    const [dark, dc] = sheet(w, h), deep = map.high || name === 'beach' ? 12 : name === 'palace' ? 14 : map.under ? 26 : 21; this.dark = dark; const edge = dc.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = Math.hypot((x - w / 2) / (w * 0.62), (y - h / 2) / (h * 0.68)), k = Math.max(0, Math.min(6, Math.floor((q - 0.62) * 13 + ((x + y) % 2) * 0.5))); edge.data.set([5, 8, 24, k * deep], (y * w + x) * 4); } dc.putImageData(edge, 0, 0);
  }
  /** Is there water under these feet? */
  wet(x: number, y: number) { return !!SEA[this.name] && !(this.name === 'river' && Math.abs(x - 250) < 27 && y < 272) && wet(this.map, x, y) > 1; }
  block(x: number, y: number, r: number): [number, number] {
    for (const t of this.stands) { const { solid, feet } = KIND[t.kind]; if (!solid) continue; for (const [cx, w, h] of feet ? feet.map(([dx, w]) => [t.x + dx * (t.seed % 2 ? -1 : 1), w, 8]) : [[t.x, solid[0], solid[1]]]) { const a = w + r, b = h + r * 0.5, dx = (x - cx) / a, dy = (y - t.y + h * 0.4) / b, d = Math.hypot(dx, dy); if (d >= 1) continue; const k = 1 / (d || 0.01); x = cx + (d ? dx : 0.01) * k * a; y = t.y - h * 0.4 + dy * k * b; } }
    return [x, y];
  }
  free(x: number, y: number) { const [a, b] = this.block(x, y, 22); return Math.hypot(a - x, b - y) < 1; }
  update(ms: number, who: { x: number; y: number; tall: number; fast: boolean }[]) {
    this.time += ms / 1000;
    for (const t of this.stands) { const { box: [wide, up], sway } = KIND[t.kind]; let hide = false; for (const p of who) { if (p.y < t.y && p.y > t.y - up + 8 && Math.abs(p.x - t.x) < wide * 0.8 + 4) hide = true; if (p.fast && sway && Math.abs(p.x - t.x) < 26 && Math.abs(p.y - t.y) < 18) t.bend = Math.min(1, t.bend + ms * 0.01); } t.bend = Math.max(0, t.bend - ms * 0.0016); t.seen += ((hide ? 0.5 : 1) - t.seen) * Math.min(1, ms * 0.01); }
    for (const p of who) if (p.fast && Math.random() < ms * 0.007 && this.wet(p.x, p.y)) this.ripples.push({ x: p.x, y: p.y, age: 0 }); for (const r of this.ripples) r.age += ms; this.ripples = this.ripples.filter((r) => r.age < 900);
  }
  /** What moves on the floor, below everybody: water, light from above, and rings around feet. */
  under(c: Ctx, cam: Spot, view: View) {
    const t = this.time, { name } = this, inside = (x: number, y: number, r: number) => x > cam.x - r && x < cam.x + view[0] + r && y > cam.y - r && y < cam.y + view[1] + r;
    if (SEA[name]) {
      const [glint, foam] = SEA[name], flow = name === 'river' ? 1 : 0;
      for (const p of this.glints) { const k = Math.sin(t * 1.1 + p.s * 5), x = p.x + (flow && p.y < 260 ? ((t * 26 + p.s * 40) % 60) - 30 : Math.sin(t * 0.6 + p.s) * 6), y = p.y + Math.sin(t * 0.9 + p.s * 3) * 2; if (k < 0 || !inside(x, y, 20)) continue; c.globalAlpha = k * 0.75; c.fillStyle = k > 0.86 ? foam : glint; const w = Math.round(p.long * (0.5 + k * 0.5)); c.fillRect(Math.round(x - w / 2), Math.round(y), w, 1); if (p.long > 11) c.fillRect(Math.round(x - w / 4), Math.round(y) + 2, w >> 1, 1); }
      if (this.shore.length) for (let wave = 0; wave < 3; wave++) { const q = (t * 0.16 + wave / 3) % 1, off = -34 + q * 42; c.globalAlpha = Math.min(1, Math.sin(q * Math.PI) * 1.2) * 0.8; c.fillStyle = foam; this.shore.forEach((y, i) => { const x = i * 3; if (!inside(x, y, 50)) return; const v = Math.round(y + off + Math.sin(x * 0.05 + wave * 2 + t) * 3); c.fillRect(x, v, 3, q > 0.6 ? 2 : 1); if (q > 0.7 && (i * 7 + wave) % 5 < 2) c.fillRect(x, v - 4, 2, 1); }); }
      c.globalAlpha = 1; for (const r of this.ripples) { const k = r.age / 900; c.globalAlpha = (1 - k) * 0.7; c.strokeStyle = foam; c.lineWidth = 1; c.beginPath(); c.ellipse(Math.round(r.x), Math.round(r.y), 7 + k * 17, 3 + k * 7, 0, 0, 7); c.stroke(); }
    }
    c.globalAlpha = 1;
    if (name === 'sky' || name === 'shrine') { const [x, y] = name === 'sky' ? [480, 330] : [480, 372]; c.globalCompositeOperation = 'lighter'; const k = 0.5 + 0.5 * Math.sin(t * 1.3); c.globalAlpha = 0.34 + k * 0.24; c.drawImage(this.glows.moon, x - 74, y - 40, 148, 80); c.globalAlpha = 0.7; c.fillStyle = '#cfe0ff'; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + t * 0.2; if ((i + Math.floor(t * 3)) % 6) continue; c.fillRect(Math.round(x + Math.cos(a) * 120), Math.round(y + Math.sin(a) * 62), 2, 1); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } // the last moon breathes
  }
  order(c: Ctx, cam: Spot, view: View): [number, () => void][] {
    return this.stands.filter((t) => { const p = t.pictures[0]; return t.left < cam.x + view[0] + 14 && t.left + p.width > cam.x - 14 && t.top < cam.y + view[1] && t.top + p.height > cam.y; }).map((t) => [t.y, () => {
      const { sway, box: [, up], drift } = KIND[t.kind], image = t.pictures[Math.floor(this.time * 5) % t.pictures.length], { width: w, height: h } = image; c.globalAlpha = t.seen;
      if (drift) c.drawImage(image, Math.round(t.left + Math.sin(this.time * 0.22 + t.x) * 10), Math.round(t.top + Math.sin(this.time * 0.5 + t.x) * 2));
      else if (!sway) c.drawImage(image, t.left, t.top);
      else { const slow = this.map.shafts ? 0.6 : 1, gust = 0.55 + 0.45 * Math.sin(this.time * 0.6 - t.x * 0.008), q = Math.sin(this.time * 1.9 * slow + t.seed * 1.7 - t.x * 0.012) * sway * gust + Math.sin(this.time * 22 + t.seed) * t.bend * 2.4, off = (row: number) => { const k = Math.max(0, 1 - row / up); return Math.round(q * k * Math.sqrt(k) + (t.kind === 'kelp' ? Math.sin(this.time * 1.6 + row * 0.07 + t.x) * 2.4 * k : t.kind === 'giant' && row > 120 && row < 260 ? Math.sin(this.time * 1.8 + row * 0.05) * 0.6 : 0)); }; for (let y = 0; y < h; ) { const at = off(y); let n = 1; while (y + n < h && off(y + n) === at) n++; c.drawImage(image, 0, y, w, n, t.left + at, t.top + y, w, n); y += n; } }
      c.globalAlpha = 1;
    }]);
  }
  eyes(c: Ctx, hero: Spot) { this.map.eyes.forEach(([x, y], i) => { const t = (this.time + i * 3.7) % (7 + (i % 4)), open = t < 3.6 && !(t > 1.7 && t < 1.82) && Math.hypot(hero.x - x, hero.y - y) > 74; if (!open) return; const look = hero.x - x > 30 ? 1 : 0; c.fillStyle = '#7a1420'; c.fillRect(x - 5, y - 1, 4, 3); c.fillRect(x + 2, y - 1, 4, 3); c.fillStyle = '#ff5a3c'; c.fillRect(x - 4 + look, y, 2, 1); c.fillRect(x + 3 + look, y, 2, 1); }); }
  air(c: Ctx, cam: Spot, view: View, still: boolean) {
    const t = this.time, inside = (x: number, y: number, r: number) => x > cam.x - r && x < cam.x + view[0] + r && y > cam.y - r && y < cam.y + view[1] + r, [kind, [a, b]] = this.map.motes;
    if (this.map.shafts) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const x = i * 160 - 40 + Math.sin(t * 0.3 + i * 2) * 22, w = 24 + (i % 3) * 14; c.globalAlpha = 0.05 + 0.035 * Math.sin(t * 0.7 + i * 1.7); c.fillStyle = '#a8f0ff'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0); c.lineTo(x + w - 130, 576); c.lineTo(x - 180, 576); c.fill(); } c.globalCompositeOperation = 'source-over'; } // light falls into the sea
    this.lights.forEach(({ x, y, r, color, flame }, i) => {
      if (!inside(x, y, r)) return; const beat = still ? 1 : color === 'fire' ? 0.86 + 0.14 * Math.sin(Math.floor(t * 9) * 1.9 + i * 4) * Math.sin(Math.floor(t * 9) * 0.7 + i) : 0.86 + 0.14 * Math.sin(t * 1.4 + i * 2), q = Math.round(r * beat);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55 * beat; c.drawImage(this.glows[color], x - q, y - q, q * 2, q * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      if (flame) for (let k = 0; k < 5; k++) { const age = (t * 1.1 + k / 5 + i * 0.37) % 1; c.globalAlpha = 1 - age; c.fillStyle = COLD.has(this.name) ? (age < 0.4 ? '#ffffff' : '#7cb0ff') : age < 0.4 ? '#ffe08a' : '#e8662c'; c.fillRect(Math.round(x + Math.sin(age * 7 + k * 2 + i) * 5), Math.round(y - 8 - age * 30), age < 0.3 ? 2 : 1, age < 0.5 ? 2 : 1); } c.globalAlpha = 1; // sparks
    });
    for (const p of this.motes) {
      const k = Math.sin(t * 1.7 + p.s * 5); let x = p.x + Math.sin(t * 0.5 + p.s) * 24 + Math.sin(t * 1.3 + p.s * 2) * 7, y = p.y + Math.cos(t * 0.43 + p.s * 3) * 15;
      if (kind === 'bubble' || kind === 'ember' || kind === 'spore' || kind === 'star') { const up = { bubble: 26, ember: 20, spore: 6, star: 5 }[kind]; y = (((p.y - t * (up + p.s)) % 600) + 600) % 600; x = p.x + Math.sin(t * 1.1 + p.s * 3) * (kind === 'ember' ? 12 : 6); } else if (kind === 'ash' || kind === 'spray') { x = (p.x + t * (14 + p.s * 2)) % 980; y = p.y + Math.sin(t * 0.8 + p.s) * 12; }
      x = Math.round(x); y = Math.round(y); if (!inside(x, y, 12)) continue;
      if (kind === 'bubble') { const r = 1 + (p.s > 5 ? 1 : 0) + (p.s > 8 ? 1 : 0); c.globalAlpha = 0.75; c.fillStyle = b; c.fillRect(x - r, y - r - 1, r * 2, 1); c.fillRect(x - r, y + r, r * 2, 1); c.fillRect(x - r - 1, y - r, 1, r * 2); c.fillRect(x + r, y - r, 1, r * 2); c.fillStyle = '#ffffff'; c.fillRect(x - r, y - r, 1, 1); continue; }
      if (kind === 'wisp' && p.s > 6.4) { const beat = 0.7 + 0.3 * Math.sin(t * 3 + p.s), n = Math.floor(t * 7 + p.s) % 2; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 * beat; c.drawImage(this.glows.glow, x - 22, y - 22, 44, 44); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.9; c.fillStyle = a; c.fillRect(x - 2, y - 2, 5, 5); c.fillRect(x - 1 + n, y - 5, 2, 3); c.fillStyle = '#ffffff'; c.fillRect(x - 1, y, 3, 2); continue; } // small cold fires, far cousins of the Santelmo
      if (k < 0) continue; c.globalAlpha = k * 0.22; c.fillStyle = b; c.fillRect(x - 2, y - 1, 5, 3); c.fillRect(x - 1, y - 2, 3, 5); c.globalAlpha = k * 0.95; c.fillStyle = a; c.fillRect(x, y, p.s > 6 ? 2 : 1, 1);
    }
    c.globalAlpha = 1; for (const p of this.leaves) { const y = (p.y + t * (13 + p.s)) % 600, x = Math.round((p.x + t * 9 + Math.sin(t * 1.6 + p.s) * 14) % 980); if (!inside(x, y, 4)) continue; c.fillStyle = this.map.fall![p.s > 5 ? 0 : 1]; const turn = Math.floor(t * 4 + p.s) % 3; c.fillRect(x, Math.round(y), turn ? 3 : 1, turn === 1 ? 1 : 2); }
    if (this.name === 'roots' && !still) for (let i = 0; i < 60; i++) { const age = (t * 1.6 + hash(i)) % 1, n = Math.floor(t * 1.6 + hash(i)), x = Math.round(cam.x + hash(i * 3 + n) * view[0]), y = Math.round(cam.y + hash(i * 7 + n) * view[1]); if (age < 0.5) { c.globalAlpha = 0.34; c.fillStyle = '#b8f0e0'; c.fillRect(x, y - Math.round((0.5 - age) * 120), 1, 6); } else { c.globalAlpha = (1 - age) * 0.9; c.fillRect(x - 2, y + 5, 5, 1); } } // rain
    const fog = (speed: number, alpha: number, up: number) => { const ox = Math.round((((-t * speed - cam.x) % 320) - 320) % 320), oy = Math.round(up - (cam.y % 160)); c.globalAlpha = alpha; for (let y = oy - 160; y < view[1]; y += 160) for (let x = ox; x < view[0]; x += 320) c.drawImage(this.fog, cam.x + x, cam.y + y); }; fog(7, 0.75, 0); fog(-4, 0.55, 70);
    c.globalAlpha = 1; c.drawImage(this.dark, cam.x, cam.y);
  }
}
