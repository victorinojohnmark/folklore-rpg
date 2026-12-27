// Walk through the four new burrows, only for looking. The game never loads this file. Rooms, texts and puzzle rules come from the game.
import { BATTLES } from '../../src/data/battles';
import { ITEMS } from '../../src/data/items';
import { CHESTS, FAN, GATES, PLACES } from '../../src/data/text';
import { StonePuzzle, type Tile } from '../../src/systems/StonePuzzle';
import { HIDDEN, LOOK, MANY, MAPS, furnish } from './burrows.mjs';
import { KIND } from './places.mjs';
import { ROOMS, type Thing } from './rooms.mjs';
import { signs } from '../signs';
declare const ART: Record<string, string>, HERO: { ready: number; start: number; run: number };
type Ctx = CanvasRenderingContext2D; type Spot = { x: number; y: number }; interface Stand extends Spot { kind: string; n: number; line: number } interface Use extends Spot { reach: number; run: () => void }
const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E, W = 480, H = 272, FINE = 2, game = $<HTMLCanvasElement>('game'), c = game.getContext('2d')!, TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sheet = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const s = document.createElement('canvas'); s.width = w; s.height = h; return [s, s.getContext('2d', { willReadFrequently: true })!]; }, hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const pieces: Record<string, HTMLCanvasElement[]> = {}, [fog, mc] = sheet(320, 160), [corners, ec] = sheet(W, H), glow = sheet(128, 128)[0], cold = sheet(128, 128)[0]; let hero2: HTMLCanvasElement;
const pictures: Record<string, HTMLImageElement> = {}; let left = Object.keys(ART).length; for (const [key, src] of Object.entries(ART)) { const i = new Image(); i.onload = () => { pictures[key] = i; if (!--left) begin(); }; i.src = src; }
const hero = { x: 240, y: 237, row: 3, time: 0, moving: false }, eye = { x: 0, y: 0 }, keys = new Set<string>(); let goal: Spot | null = null, time = 0, id = 'lungga-bamboo', flags = new Set<string>(), stones: StonePuzzle | null = null, slides: Spot[] = [], pushed = 0;
let things: Thing[] = [], fixed: Stand[] = [], uses: Use[] = [], pages: string[] = [], after: (() => void) | undefined, dark = 1, leaving: (() => void) | null = null, shake = 0, wind = 0, busy = false, lift = 0;
const room = () => ROOMS[id], shut = (o: Thing) => o.type === 'gate' && !flags.has(GATES[o.name].needs), inside = (o: Thing, x: number, y: number) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h;
/** Things from the game that stand on one tile, and the new big ones that nobody should walk through. */
const SOLID = new Set(['chest']), THICK = new Set(['cradle', 'straw', 'cane', 'husks', 'palmroot', 'ash', 'shroom', 'jar', 'candle', 'comb', 'shoot']);
/** Who eats in the Hungry Burrow. The small ones look like babies, until you come close. */
const EATERS: [string, number, number][] = [['tiyanak', 190, 104], ['aswang', 240, 112], ['tiyanak', 292, 106]], SHEET: Record<string, { size: number; from: number; n: number }> = { aswang: { size: 112, from: 47, n: 12 }, tiyanak: { size: 72, from: 0, n: 16 } }, hungry = () => id === 'lungga-cogon' && !flags.has('won-burrow-fight');
/** The far part of the Empty Burrow stays secret until the false wall falls. */
const secret = (y: number) => id === 'lungga-deep' && y < HIDDEN && !flags.has('burrow-wall-broken');

/** Things the player can use. They always stand out from the floor (see ../signs.ts). */
const ITEM = new Set(['box', 'boxopen', 'pushstone', 'honey']), DOOR = new Set(['bars', 'sidebars', 'crack']), PICK = new Set(['honey']), show = signs(pieces, KIND), picked = (o: Spot) => `picked-${id}-${o.x}-${o.y}`;
/** True when a thing has nothing more to give: no sparkle then. */
const done = (o: Thing) => secret(o.y) || (o.type === 'chest' ? flags.has(`opened-${o.name}`) : o.type === 'look' ? flags.has(`read-${o.name}`) : o.type === 'gather' ? flags.has(picked(o)) : true);

/** The lowest dot of each monster, where it stands. */
const feet: Record<string, number> = {};
function begin() {
  const all = pictures.pieces, [f, w] = sheet(all.width, all.height); w.drawImage(all, 0, 0); const data = w.getImageData(0, 0, f.width, f.height), d = data.data; for (let i = 0; i < d.length; i += 4) if (d[i] > 235 && d[i + 2] > 235 && d[i + 1] < 40) d[i + 3] = 0; w.putImageData(data, 0, 0);
  for (const [kind, n] of Object.entries(MANY)) pieces[kind] = Array.from({ length: n }, (_, i) => { const [x, y] = MAPS.pieces.slots[`${kind}|${i}`], [b, u, e] = KIND[kind].box, [s, sc] = sheet(b * 2, u + e); sc.drawImage(f, -x, -y); return s; });
  const p = pictures.hero, [s, sc] = sheet(p.width, p.height); sc.drawImage(p, 0, 0); sc.globalCompositeOperation = 'source-atop'; sc.fillStyle = 'rgba(24,18,80,.16)'; sc.fillRect(0, 0, p.width, p.height); hero2 = s;
  for (const [to, color] of [[glow, '255,160,70'], [cold, '128,136,255']] as const) { const g = to.getContext('2d')!; for (const [r, a] of [[62, 0.1], [46, 0.13], [30, 0.17], [16, 0.22]]) { g.fillStyle = `rgba(${color},${a})`; g.beginPath(); g.arc(64, 64, r, 0, 7); g.fill(); } }
  const mist = mc.createImageData(320, 160); for (let y = 0; y < 160; y++) for (let x = 0; x < 320; x++) { const u = (x / 320) * TAU, v = (y / 160) * TAU, n = Math.sin(u * 2 + Math.sin(v + u) * 1.4) + Math.sin(v * 2 + Math.sin(u * 3) * 0.9) + Math.sin(u * 3 - v * 2) * 0.7, k = Math.max(0, Math.min(3, Math.floor((n - 0.35) * 2.2))); mist.data.set([150, 146, 204, k * 9], (y * 320 + x) * 4); } mc.putImageData(mist, 0, 0);
  const edge = ec.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.hypot((x - W / 2) / (W * 0.62), (y - H / 2) / (H * 0.68)), k = Math.max(0, Math.min(6, Math.floor((e - 0.62) * 13 + ((x + y) % 2) * 0.5))); edge.data.set([6, 4, 20, k * 21], (y * W + x) * 4); } ec.putImageData(edge, 0, 0);
  for (const [name, size, n] of [['aswang', 112, 47], ['tiyanak', 72, 24]] as const) { const sc = sheet(size, size)[1]; sc.drawImage(pictures[name], -(n % 12) * size, -Math.floor(n / 12) * size); const px = sc.getImageData(0, 0, size, size).data; let y = size - 1; while (y > 0 && !px.subarray(y * size * 4, (y + 1) * size * 4).some((v, i) => i % 4 === 3 && v > 200)) y--; feet[name] = y; }
  restart(); buttons(); enter('lungga-bamboo', 'from-forest'); requestAnimationFrame(frame);
}
function restart() { flags = new Set(); $('fan').setAttribute('aria-pressed', 'false'); }
const free = (tile: Tile) => { const r = room(), t = r.solid[tile.y]?.[tile.x]; return tile.x > 0 && tile.y > 0 && tile.x < r.w && tile.y < r.h && !r.solids.includes(t) && !things.some((o) => shut(o) && inside(o, tile.x * 16 + 8, tile.y * 16 + 8)); };
/** Goes into a room. Stones return to their places, as in the game. */
function enter(to: string, at?: string) {
  id = to; lift = flags.has('burrow-wall-broken') ? 1 : 0; things = ROOMS[to].objects; fixed = furnish(to).map(([kind, x, y, n]) => ({ kind, x, y, n, line: y })); uses = []; hush(); goal = null; pushed = 0; busy = false;
  const of = (type: string) => things.filter((o) => o.type === type), tile = (o: Thing) => ({ x: Math.floor(o.x / 16), y: Math.floor(o.y / 16) }), use = (o: Thing, run: () => void, reach = 26) => uses.push({ x: o.x + o.w / 2, y: o.y + o.h / 2, reach, run });
  const plates = of('plate').map(tile); stones = plates.length ? new StonePuzzle(flags.has('burrow-stones-set') ? [...plates] : of('stone').map(tile), plates, free) : null; slides = stones ? stones.stones.map(({ x, y }) => ({ x: x * 16 + 8, y: y * 16 + 14 })) : [];
  for (const o of of('look')) use(o, () => { flags.add(`read-${o.name}`); const talk = PLACES[o.name]; say(talk.name, talk.talks.filter((t) => !t.when || flags.has(t.when)).at(-1)!.pages); }, 32);
  for (const o of of('gather')) use(o, () => { flags.add(picked(o)); say('Found', [`You found: ${ITEMS[o.name as keyof typeof ITEMS].name}.`]); });
  for (const o of of('chest')) use(o, () => { if (flags.has(`opened-${o.name}`)) return say('Chest', ['It is empty now.']); flags.add(`opened-${o.name}`).add(CHESTS[o.name].gives); say('Chest', CHESTS[o.name].pages); });
  for (const o of of('gate')) use(o, () => { if (!shut(o)) return; const g = GATES[o.name]; if (!g.crack && !g.smallKey && !(g.key && flags.has(g.key))) return say(g.smoke ? 'Smoke' : 'Gate', [g.locked]); flags.add(g.needs); if (g.crack) shake = 0.5; if (g.smoke) wind = 1; say(g.smoke ? 'Smoke' : 'Gate', [g.opened]); }, 34);
  const p = things.find((o) => o.name === at) ?? things.find((o) => o.type === 'point')!, spot = clear({ x: p.x, y: p.y }); hero.x = spot.x; hero.y = spot.y; if (at) hero.row = p.y < 80 ? 0 : p.y > ROOMS[to].h * 16 - 60 ? 3 : p.x < 60 ? 2 : p.x > ROOMS[to].w * 16 - 60 ? 1 : 0; dark = 1; look(true); $('where').textContent = LOOK[to].title;
  document.querySelectorAll('#go button').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.room === to)));
}
const clear = (p: Spot) => { for (let r = 0; r < 160; r += 8) for (let a = 0; a < 16; a++) { const x = p.x + Math.cos(Math.PI / 2 + (a / 16) * TAU) * r, y = p.y + Math.sin(Math.PI / 2 + (a / 16) * TAU) * r; if (!solidAt(x, y)) return { x, y }; } return p; };
function solidAt(x: number, y: number) {
  const r = room(); for (const [dx, dy] of [[-6, -3], [6, -3], [-6, 2], [6, 2]]) {
    const px = x + dx, py = y + dy, tx = Math.floor(px / 16), ty = Math.floor(py / 16); if (tx < 0 || tx >= r.w || ty < 0 || ty >= r.h) { if (things.some((o) => o.type === 'exit' && px > o.x - 20 && px < o.x + o.w + 20 && py > o.y - 20 && py < o.y + o.h + 20)) continue; return true; }
    if (r.solids.includes(r.solid[ty][tx]) || stones?.stones.some((s) => s.x === tx && s.y === ty)) return true;
    for (const o of things) if ((shut(o) && inside(o, px, py)) || (SOLID.has(o.type) && Math.abs(px - o.x) < 8 && py >= o.y - 6 && py < o.y + 8)) return true;
    for (const p of fixed) if (THICK.has(p.kind) && Math.abs(px - p.x) < Math.min(20, KIND[p.kind].shade || 9) && py > p.y - 9 && py < p.y + 4) return true;
  } return false;
}
const look = (now = false, ms = 16) => { const r = room(), x = Math.max(0, Math.min(r.w * 16 - W, hero.x - W / 2)), y = Math.max(0, Math.min(r.h * 16 - H, hero.y - 20 - H / 2)), k = now ? 1 : 1 - Math.exp(-ms * 0.007); eye.x += (x - eye.x) * k; eye.y += (y - eye.y) * k; };
const hush = () => { pages = []; $('talk').hidden = true; const done = after; after = undefined; done?.(); };
function say(name: string, lines: string[], done?: () => void) { lines = lines.filter(Boolean); if (!lines.length) return done?.(); pages = [...lines]; after = done; $('who').textContent = name; $('talk').hidden = false; $('line').textContent = pages[0]; keys.clear(); goal = null; }
const closest = () => uses.filter((u) => Math.hypot(u.x - hero.x, u.y - hero.y) < u.reach && alive(u)).sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))[0], alive = (u: Use) => !things.some((o) => o.type === 'gather' && flags.has(picked(o)) && o.x === u.x && o.y === u.y) && !things.some((o) => o.type === 'gate' && !shut(o) && u.x === o.x + o.w / 2 && u.y === o.y + o.h / 2);
function act() { if (busy) return; if (pages.length) { pages.shift(); if (!pages.length) return hush(); $('line').textContent = pages[0]; return; } closest()?.run(); }
const leave = (then: () => void) => { if (!busy) { busy = true; leaving = then; goal = null; } };
function buttons() {
  $('open').onclick = () => { for (const r of Object.values(ROOMS)) for (const o of r.objects) if (o.type === 'gate') flags.add(GATES[o.name].needs); flags.add('won-burrow-fight'); const { x, y } = hero; enter(id); if (!solidAt(x, y)) Object.assign(hero, { x, y }); look(true); game.focus(); }; $('again').onclick = () => { restart(); enter(id, 'from-forest'); game.focus(); }; $('fan').onclick = () => { if (flags.has(FAN)) flags.delete(FAN); else flags.add(FAN); $('fan').setAttribute('aria-pressed', String(flags.has(FAN))); game.focus(); }; $('talk').onclick = act;
  for (const to of Object.keys(ROOMS)) { const b = document.createElement('button'); b.textContent = LOOK[to].title; b.dataset.room = to; b.onclick = () => { enter(to); game.focus(); }; $('go').append(b); }
  addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if ((e.target as HTMLElement).tagName === 'BUTTON' && (k === ' ' || k === 'enter')) return; if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); if (k === 'e' || k === ' ' || k === 'enter') { if (!e.repeat) act(); return; } if (!pages.length) keys.add(k); goal = null; }); addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
  const at = (e: PointerEvent) => { const r = game.getBoundingClientRect(); return { x: eye.x + ((e.clientX - r.left) / r.width) * W, y: eye.y + ((e.clientY - r.top) / r.height) * H }; }; game.onpointerdown = (e) => { if (pages.length) return act(); const p = at(e), u = closest(); if (u && Math.abs(u.x - p.x) < 18 && p.y < u.y + 14 && p.y > u.y - 40) return act(); goal = p; game.setPointerCapture(e.pointerId); }; game.onpointermove = (e) => { if (goal && e.buttons) goal = at(e); }; game.onpointerup = game.onpointercancel = () => { goal = null; };
}

let fled = 0;
function update(ms: number) {
  const s = ms / 1000; time += s; hero.time += s; shake = Math.max(0, shake - s); wind = Math.max(0, wind - s * 0.8); fled = Math.max(0, fled - s * 1.4); if (flags.has('burrow-wall-broken')) lift = Math.min(1, lift + s * 1.1); slides.forEach((p, i) => { const t = stones!.stones[i], tx = t.x * 16 + 8, ty = t.y * 16 + 14, k = 90 * s; p.x += Math.max(-k, Math.min(k, tx - p.x)); p.y += Math.max(-k, Math.min(k, ty - p.y)); });
  if (leaving) { dark = Math.min(1, dark + s * 5); if (dark === 1) { const go = leaving; leaving = null; go(); } hero.moving = false; return; } dark = Math.max(0, dark - s * 3.4); if (pages.length) { hero.moving = false; return look(false, ms); }
  let dx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0), dy = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0); if (goal && !dx && !dy) { const a = goal.x - hero.x, b = goal.y - hero.y; if (Math.hypot(a, b) > 4) { dx = Math.abs(a) > 3 ? a : 0; dy = Math.abs(b) > 3 ? b : 0; } }
  const n = Math.hypot(dx, dy); hero.moving = n > 0; if (n) { const a = (dx / n) * 96 * s, b = (dy / n) * 96 * s; if (!solidAt(hero.x + a, hero.y)) hero.x += a; if (!solidAt(hero.x, hero.y + b)) hero.y += b; hero.row = Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3; push(Math.abs(dx) > Math.abs(dy) * 2 ? Math.sign(dx) : 0, Math.abs(dy) > Math.abs(dx) * 2 ? Math.sign(dy) : 0, ms); } else pushed = 0;
  for (const o of things) if (!busy && inside(o, hero.x, hero.y)) { if (o.type === 'exit') { hero.y -= 14; say('Way out', ['This hole goes up to the Whispering Forest. The forest has its own preview page.']); } else if (o.type === 'fight' && hungry()) { shake = 0.3; say('Something', [...(BATTLES[o.name as keyof typeof BATTLES] as { intro: string[] }).intro, 'The fight itself is in the monster preview, so here they only run away.'], () => { flags.add('won-burrow-fight'); fled = 1; }); } }
  look(false, ms);
}
function push(dx: number, dy: number, ms: number) {
  if (!stones || stones.solved || (dx !== 0) === (dy !== 0)) { pushed = 0; return; } const i = stones.at({ x: Math.floor((hero.x + dx * 14) / 16), y: Math.floor((hero.y + dy * 13) / 16) }); if (i < 0) { pushed = 0; return; }
  pushed += ms; if (pushed < 260) return; pushed = 0; const s = stones.stones[i], to = { x: s.x + dx, y: s.y + dy }; if (things.some((o) => ['lever', 'chest'].includes(o.type) && Math.floor(o.x / 16) === to.x && Math.floor(o.y / 16) === to.y)) return; if (stones.push(i, dx, dy) && stones.solved) { flags.add('burrow-stones-set'); shake = 0.3; say('Stones', ['The plates sink into the floor. The bars slide open!']); }
}

const put = (kind: string, x: number, y: number, n = 0) => { const [w, u] = KIND[kind].box; c.drawImage(pieces[kind][n], Math.round(x) - w, Math.round(y) - u); };
/** What the doors and puzzles look like now. */
function toys(): Stand[] {
  const out: Stand[] = [], add = (kind: string, x: number, y: number, n = 0, line = y) => out.push({ kind, x, y, n, line });
  for (const o of things) {
    if (o.type === 'chest' && !secret(o.y)) add(flags.has(`opened-${o.name}`) ? 'boxopen' : 'box', o.x, o.y + 7); if (o.type === 'plate') add('plate', o.x, o.y, 0, -1);
    if (shut(o)) { const g = GATES[o.name]; if (g.crack) add('crack', o.x + 16, 113); else if (!g.smoke) add('sidebars', o.x + 8, o.y + 32, 1, o.y + 32); }
  }
  for (const p of slides) add('pushstone', p.x, p.y); return out;
}
const DUST: Record<string, string[]> = { 'lungga-bamboo': ['#e0f0a0', '#fff4c0'], 'lungga-cogon': ['#ffd890', '#e8a070'], 'lungga-palms': ['#c8c0cc', '#ffb070'], 'lungga-deep': ['#a8f0f0', '#c8c8ff'] };
function paint() {
  const jolt = shake > 0 && !still ? Math.round(Math.sin(time * 70) * 2) : 0, cam = { x: Math.round(eye.x * 2) / 2 + jolt, y: Math.round(eye.y * 2) / 2 }, near = pages.length || busy ? undefined : closest(), all = [...fixed.filter((p) => !secret(p.y) && (!PICK.has(p.kind) || !things.some((o) => o.type === 'gather' && o.x === p.x && Math.abs(o.y - p.y) < 12 && flags.has(picked(o))))), ...toys()], list: [number, () => void][] = [];
  c.setTransform(FINE, 0, 0, FINE, -cam.x * FINE, -cam.y * FINE); c.imageSmoothingEnabled = false; c.fillStyle = '#0c0a14'; c.fillRect(cam.x, cam.y, W, H); c.drawImage(pictures[id], 0, 0); if (id === 'lungga-deep' && lift > 0) { c.globalAlpha = lift; c.drawImage(pictures['lungga-deep-open'], 0, 0); c.globalAlpha = 1; }
  const close = near && all.filter((p) => (ITEM.has(p.kind) || DOOR.has(p.kind)) && Math.abs(p.x - near.x) < 10 && Math.abs(p.y - near.y) < 20).sort((a, b) => Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(b.x - near.x, b.y - near.y))[0];
  for (const p of all) { const s = KIND[p.kind].shade; if (ITEM.has(p.kind)) show.shadow(c, p.kind, p.x, p.y); else if (s) { c.fillStyle = '#0c0818'; c.globalAlpha = 0.36; c.beginPath(); c.ellipse(p.x, p.y, s * 1.15, s * 0.34, 0, 0, 7); c.fill(); c.globalAlpha = 1; } if (p.kind === 'plate') { put('plate', p.x, p.y); if (!stones?.solved) { const k = still ? 0.5 : 0.5 + 0.5 * Math.sin(time * 2 + p.x); c.strokeStyle = '#ffe48a'; c.lineWidth = 1; c.globalAlpha = 0.35 + k * 0.55; c.strokeRect(Math.round(p.x) - 9.5, Math.round(p.y) - 9.5, 19, 19); c.globalAlpha = (1 - k) * 0.4; c.strokeRect(Math.round(p.x) - 12.5, Math.round(p.y) - 12.5, 25, 25); c.globalAlpha = 1; } } else list.push([p.line, () => { const u = KIND[p.kind].box[1], hide = u > 54 && hero.y < p.line - 3 && hero.y > p.y - u + 14 && Math.abs(hero.x - p.x) < KIND[p.kind].box[0] * 0.8; if (hide) c.globalAlpha = 0.55; if (ITEM.has(p.kind) || p === close) show.item(c, p.kind, p.x, p.y, p.n, p === close, time); else put(p.kind, p.x, p.y, p.n); c.globalAlpha = 1; }]); }
  if (hungry() || (id === 'lungga-cogon' && fled > 0)) EATERS.forEach(([name, x, y], i) => list.push([y, () => {
    const { size, from, n } = SHEET[name], foot = feet[name], k = 0.75, awake = name === 'aswang' || !!pages.length || fled > 0 || Math.hypot(hero.x - x, hero.y - y) < 92, at = name === 'tiyanak' && awake ? 24 + (Math.floor(time * 7 + i) % 4) : from + (Math.floor(time * (awake ? 7 : 5) + i * 5) % n), off = fled > 0 ? (1 - fled) * (i === 1 ? 0 : i - 1) * 120 : 0; c.fillStyle = '#0c0818'; c.globalAlpha = 0.45 * (fled || 1); c.beginPath(); c.ellipse(x + off, y, size * k * 0.28, size * k * 0.08, 0, 0, 7); c.fill(); c.globalAlpha = fled || 1; c.save(); c.translate(x + off, y - (fled > 0 ? (1 - fled) * 40 : 0)); if (hero.x < x) c.scale(-1, 1); c.drawImage(pictures[name], (at % 12) * size, Math.floor(at / 12) * size, size, size, (-size * k) / 2, -foot * k, size * k, size * k); c.restore(); c.globalAlpha = 1;
  }]));
  list.push([hero.y, () => { c.fillStyle = '#0c0818'; for (const [k, a] of [[1.3, 0.18], [1, 0.26]]) { c.globalAlpha = a; c.beginPath(); c.ellipse(hero.x, hero.y - 1, 16 * k, 4.8 * k, 0, 0, 7); c.fill(); } c.globalAlpha = 1; const col = hero.moving ? HERO.start + (Math.floor(hero.time * 1.7 * HERO.run) % HERO.run) : Math.floor(hero.time * 0.8 * HERO.ready) % HERO.ready; c.drawImage(hero2, col * 176, hero.row * 176, 176, 176, Math.round(hero.x * 2) / 2 - 44, Math.round(hero.y * 2) / 2 - 60, 88, 88); }]);
  list.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  if (id === 'lungga-palms') { // the old fire still smokes, and the smoke fills the corner
    const puff = (i: number, x: number, y: number, q: number, a: number) => { c.globalAlpha = a; c.fillStyle = ['#8c84a0', '#b0a8bc', '#6c6484'][i % 3]; c.beginPath(); c.arc(Math.round(x), Math.round(y), Math.round(q), 0, 7); c.fill(); }, shutNow = !flags.has('burrow-smoke-gone'), gone = shutNow ? 1 : wind;
    for (let i = 0; i < 16; i++) { const k = (time * 0.09 + i / 16) % 1; puff(i, 300 + Math.sin(k * 5 + i) * 5 + k * 26, 116 - k * 84, 2 + k * 7, Math.sin(k * Math.PI) * 0.3); }
    if (gone > 0.02) { for (let i = 0; i < 60; i++) { const away = shutNow ? 0 : (1 - wind) * 110 * (0.5 + hash(i)); puff(i, 392 + hash(i + 5) * 74 + Math.sin(time * 0.5 + i) * 5 + away * 0.3, 196 + hash(i + 9) * 52 + Math.sin(time * 0.4 + i * 2) * 3 - away, 7 + hash(i + 2) * 7, 0.32 * gone); } for (let i = 0; i < 26; i++) { const k = (time * 0.12 + hash(i)) % 1; puff(i, 376 + (hash(i + 5) - 0.5) * 18 + Math.sin(time * 0.7 + i) * 4 + (shutNow ? 0 : (1 - wind) * 90 * (0.5 + hash(i))), 244 - k * 40 - hash(i + 9) * 8, 5 + hash(i + 2) * 6, Math.sin(k * Math.PI) * 0.6 * gone); } } c.globalAlpha = 1;
  }
  c.globalCompositeOperation = 'lighter'; for (const p of all) for (const [ax, ay, q, color, flame] of KIND[p.kind].light ?? []) { const cool = (color as unknown as string) !== 'fire', beat = still ? 1 : cool ? 0.75 + 0.25 * Math.sin(time * 1.2 + p.x) : (0.88 + 0.12 * Math.sin(Math.floor(time * 9) * 1.9 + p.x)) * (1 - wind * 0.4); c.globalAlpha = (flame ? 0.7 : 0.4) * beat; c.drawImage(cool ? cold : glow, p.x + ax - q, p.y + ay - q, q * 2, q * 2); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  for (const p of all) if (['candle', 'ash'].includes(p.kind)) for (let i = 0; i < 4; i++) { const a = (time * 0.8 + i / 4 + hash(p.x)) % 1, up = p.kind === 'candle' ? 14 : 8; c.globalAlpha = 1 - a; c.fillStyle = a < 0.4 ? '#ffe08a' : '#e8662c'; c.fillRect(Math.round(p.x + Math.sin(a * 7 + i * 2) * 4 + wind * a * 20), Math.round(p.y - up - a * 22), 1, 1); } c.globalAlpha = 1;
  const wrap = (v: number, m: number) => ((v % m) + m) % m, colors = DUST[id] ?? ['#ffe0a0', '#b8a8ff']; for (let i = 0; i < 26; i++) { const s = hash(i + 99) * 9, x = Math.round(cam.x + wrap(hash(i) * 520 + Math.sin(time * 0.3 + s) * 18 + wind * 60 - cam.x, 520) - 20), y = Math.round(cam.y + wrap(hash(i + 50) * 312 - time * 3 - cam.y, 312) - 20), k = Math.sin(time * 1.1 + s * 5); if (k < 0) continue; c.fillStyle = colors[i % colors.length]; c.globalAlpha = k * 0.7; c.fillRect(x, y, 1, 1); } c.globalAlpha = 1;
  // Wind from the false wall, falling earth, and quiet bees around the honey.
  if (id === 'lungga-deep' && !flags.has('burrow-wall-broken')) for (let i = 0; i < 9; i++) { const k = (time * 0.55 + hash(i)) % 1; c.fillStyle = i % 3 ? '#c8c8e8' : '#ffe0a0'; c.globalAlpha = Math.sin(k * Math.PI) * 0.75; c.fillRect(Math.round(132 + hash(i + 3) * 26 + Math.sin(k * 6 + i) * 5), Math.round(100 + k * 44), 1, k > 0.5 ? 1 : 3); } c.globalAlpha = 1;
  if (id === 'lungga-deep' && lift > 0 && lift < 1) for (let i = 0; i < 40; i++) { const a = hash(i) * TAU, r = lift * (20 + hash(i + 4) * 60); c.globalAlpha = (1 - lift) * 0.7; c.fillStyle = ['#5c5c84', '#343454', '#9c9cc0'][i % 3]; c.beginPath(); c.arc(144 + Math.cos(a) * r, 104 + Math.sin(a) * r * 0.5, 2 + hash(i + 7) * 5, 0, 7); c.fill(); } c.globalAlpha = 1;
  if (!still) for (const o of things) if (o.type === 'gather' && !secret(o.y)) for (let i = 0; i < 3; i++) { const a = time * (1.3 + i * 0.3) + i * 2.1 + o.x, x = Math.round(o.x + Math.cos(a) * (10 + i * 3)), y = Math.round(o.y - 8 + Math.sin(a * 1.7) * 7); c.fillStyle = '#241420'; c.fillRect(x, y, 2, 1); c.fillStyle = '#ffd858'; c.fillRect(x + (Math.cos(a) > 0 ? 0 : 1), y, 1, 1); }
  const veil = (speed: number, alpha: number, up: number) => { const ox = Math.round((((-time * speed - cam.x) % 320) - 320) % 320), oy = Math.round(up - (cam.y % 160)); c.globalAlpha = alpha; for (let y = oy - 160; y < H; y += 160) for (let x = ox; x < W; x += 320) c.drawImage(fog, cam.x + x, cam.y + y); }, thick = id === 'lungga-palms' ? 1.3 : id === 'lungga-deep' ? 0.9 : 0.5; if (!still || thick) { veil(6, Math.min(1, 0.6 * thick), 0); veil(-4, Math.min(1, 0.5 * thick), 70); }
  c.globalAlpha = 1; c.drawImage(corners, cam.x, cam.y); const u = near;
  for (const o of things) if (!['stone', 'plate', 'step', 'eye', 'beam', 'lost', 'exit', 'point', 'fight', 'prop', 'gate'].includes(o.type) && !done(o)) { const p = all.find((q) => ITEM.has(q.kind) && Math.abs(q.x - o.x - o.w / 2) < 6 && Math.abs(q.y - o.y - o.h / 2) < 14); if (p) show.star(c, p.x + 7, p.y - show.top(p.kind, p.n) + 2, time); else if (o.type === 'look') show.star(c, o.x + o.w / 2 + 24, o.y + o.h / 2 - 12, time); }
  if (u && !close) show.corners(c, u.x, u.y, u.reach > 40 ? 40 : 31, u.reach > 40 ? 26 : 16, time);
  if (u) { const y = Math.max(cam.y + 12, Math.min(hero.y - 58, u.y - 34)) + Math.round(Math.sin(time * 4)); c.fillStyle = '#231a24'; c.fillRect(hero.x - 7, y - 9, 14, 13); c.fillStyle = '#fff4d8'; c.fillRect(hero.x - 6, y - 8, 12, 11); c.fillStyle = '#8c3a2c'; c.font = '8px PressStart2P, monospace'; c.textAlign = 'center'; c.fillText('E', hero.x + 0.5, y + 2); }
  if (dark > 0) { c.globalAlpha = dark; c.fillStyle = '#0a0812'; c.fillRect(cam.x - 4, cam.y, W + 8, H); c.globalAlpha = 1; }
}
let last = 0;
function frame(now: number) { const ms = Math.min(50, now - last || 16); last = now; update(ms); paint(); requestAnimationFrame(frame); }
Object.assign(window, { burrows: { hero, enter, solidAt, say: () => pages, uses: () => uses.map(({ x, y, reach }) => ({ x, y, reach })), flags: () => [...flags], set: (f: string) => flags.add(f), get id() { return id; }, get things() { return things; }, stones: () => stones?.stones, act, closest: () => closest() } });
