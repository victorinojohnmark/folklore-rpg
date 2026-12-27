// The new screens of the game, with the game's own words and items. Only for looking: the game never loads this file.
import { AREAS } from '../../src/data/areas'; import { CHARMS } from '../../src/data/charms'; import { CLOTHS } from '../../src/data/cloths'; import { DUNGEONS } from '../../src/data/dungeon'; import { ITEMS, RECIPES, type ItemId } from '../../src/data/items'; import { STORES } from '../../src/data/shop'; import { SONGS, type Note } from '../../src/data/songs'; import { CHAPTERS } from '../../src/data/story'; import { GOALS, LANDMARKS, VILLAGERS } from '../../src/data/text'; import { WEAPONS } from '../../src/data/weapons';
import { hasSeen, look, newWorld } from '../../src/systems/exploration'; import { makeWorld, type TiledMap } from '../../src/systems/worldgen';
import { KIND } from './places.mjs'; import { MAPS, PIECES } from './ui.mjs'; import { DOTS, paper } from './paper';
declare const ART: Record<string, string>, SWAMP: TiledMap, LIGHTS: number[][], FACES: string[], HERO: { ready: number };
type Ctx = CanvasRenderingContext2D; type Pic = HTMLCanvasElement;
interface Row { label: string; about: string; icon?: number; count?: string; level?: number; run?: () => void; side?: (n: number) => void }
interface Menu { title: () => string; rows: () => Row[]; grid?: boolean; back?: string }
const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E, W = 960, H = 544, game = $<HTMLCanvasElement>('game'), c = game.getContext('2d')!, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sheet = (w: number, h: number): [Pic, Ctx] => { const s = document.createElement('canvas'); s.width = w; s.height = h; return [s, s.getContext('2d', { willReadFrequently: true })!]; };
const pictures: Record<string, HTMLImageElement> = {}, pieces: Record<string, Pic[]> = {}, small: Pic[] = [], tiny: Pic[] = [], INK = '#0a0814', GOLD = '#ffe08a', PALE = '#d8d0c4', WHITE = '#fffaf0';
const state = { hp: 9, max: 12, coins: 128, time: 0.62, weapon: 'iron-bolo' as keyof typeof WEAPONS, wear: 0.7, charm: 'tagaliwas' as keyof typeof CHARMS, night: true, music: 7, sounds: 8, bag: { sinigang: 2, pandesal: 3, 'puto-bumbong': 1, herbs: 4, tamarind: 2, rice: 3, iron: 2, crab: 1, abaca: 2 } as Partial<Record<ItemId, number>> };
let screen = 'Playing', shownAt = 0, now = 0, pick = 0, top = 0, note = '', played: Note[] = [], song = '', songAt = -9, page = 0, typed = 0, floor: Pic, world: Pic, me = { x: 0, y: 0 }, marks: { label: string; x: number; y: number; goal: boolean }[] = [];
const speaker = { who: 'aling-rosa', pages: VILLAGERS['aling-rosa'].talks.find((t) => t.when === 'totoy-home')!.pages };

// ---- Drawing ----
/** Draws text with a dark edge. The font is only sharp at 16 and 32 dots. */
const text = (s: string, x: number, y: number, color = WHITE, o: { size?: number; align?: CanvasTextAlign; edge?: boolean } = {}) => { c.font = `${o.size ?? 16}px PressStart2P`; c.textAlign = o.align ?? 'left'; c.textBaseline = 'top'; if (o.edge !== false) { c.fillStyle = INK; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2]]) c.fillText(s, Math.round(x + a), Math.round(y + b)); } c.fillStyle = color; c.fillText(s, Math.round(x), Math.round(y)); };
const wide = (s: string, size = 16) => { c.font = `${size}px PressStart2P`; return c.measureText(s).width; };
const wrap = (s: string, w: number) => s.split('\n').flatMap((part) => { const lines: string[] = []; let line = ''; for (const word of part.split(' ')) { const next = line ? `${line} ${word}` : word; if (line && wide(next) > w) { lines.push(line); line = word; } else line = next; } return [...lines, line]; });
const put = (p: CanvasImageSource & { width: number; height: number }, x: number, y: number) => c.drawImage(p, Math.round(x - p.width / 2), Math.round(y - p.height / 2));
/** Makes a picture of any size from a small one: the corners stay, the sides and the middle are repeated. */
const made = new Map<string, Pic>();
function nine(kind: string, n: number, x: number, y: number, w: number, h: number, corner: number, middle: Pic | null = null) {
  const key = [kind, n, w, h, middle ? 1 : 0].join(); let s = made.get(key);
  if (!s) { const from = pieces[kind][n], [a, b] = [from.width - corner * 2, from.height - corner * 2]; let g: Ctx; [s, g] = sheet(w, h);
    const tile = (p: Pic, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => { for (let v = 0; v < dh; v += sh) for (let u = 0; u < dw; u += sw) { const e = Math.min(sw, dw - u), f = Math.min(sh, dh - v); g.drawImage(p, sx, sy, e, f, dx + u, dy + v, e, f); } };
    if (middle) tile(middle, 0, 0, middle.width, middle.height, 14, 14, w - 28, h - 28); else tile(from, corner, corner, a, b, corner, corner, w - corner * 2, h - corner * 2);
    if (middle) { g.fillStyle = 'rgba(10,8,20,.5)'; g.fillRect(14, 14, w - 28, h - 28); const edge = 20; tile(from, corner, 0, a, edge, 26, 0, w - 52, edge); tile(from, corner, from.height - edge, a, edge, 26, h - edge, w - 52, edge); tile(from, 0, corner, edge, b, 0, 26, edge, h - 52); tile(from, from.width - edge, corner, edge, b, w - edge, 26, edge, h - 52); }
    else { tile(from, corner, 0, a, corner, corner, 0, w - corner * 2, corner); tile(from, corner, from.height - corner, a, corner, corner, h - corner, w - corner * 2, corner); tile(from, 0, corner, corner, b, 0, corner, corner, h - corner * 2); tile(from, from.width - corner, corner, corner, b, w - corner, corner, corner, h - corner * 2); }
    const q = middle ? 28 : corner; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.drawImage(from, i ? from.width - q : 0, j ? from.height - q : 0, q, q, i ? w - q : 0, j ? h - q : 0, q, q); made.set(key, s); }
  c.drawImage(s, Math.round(x), Math.round(y));
}
/** A bamboo frame. It has a soft shadow, so it lies above the game. */
const frame = (x: number, y: number, w: number, h: number, middle: Pic | null = null) => { c.fillStyle = 'rgba(4,2,12,.45)'; c.fillRect(x + 6, y + 10, w, h); nine('frame', 0, x - 6, y - 6, w + 12, h + 12, 40, middle); };
const plank = (x: number, y: number, w: number, h: number, gold = 0) => { w = Math.round(w); x = Math.round(x); nine('plank', gold, x, y, w, h, h < 48 ? 18 : 24); for (const a of [x + 15, x + w - 15]) { c.fillStyle = INK; c.fillRect(a - 4, y + h / 2 - 4, 8, 8); c.fillStyle = '#d09838'; c.fillRect(a - 3, y + h / 2 - 3, 6, 6); c.fillStyle = '#fce8a0'; c.fillRect(a - 3, y + h / 2 - 3, 3, 3); } };
const heading = (s: string, x: number, y: number) => { plank(x, y, wide(s) + 72, 48, 1); text(s, x + 36, y + 17, GOLD); };
const slot = (x: number, y: number, w: number, h: number, on = false) => nine(on ? 'sloton' : 'slot', 0, x, y, w, h, 12);
/** A green sign on the thing you hold. */
const tick = (x: number, y: number) => { for (const [k, color] of [[2, INK], [0, '#a8f070']] as const) { c.fillStyle = color; for (let i = 0; i < 9; i++) c.fillRect(x - 6 + i * 2 - k / 2, y + (i < 3 ? i * 2 : 8 - i * 2 + 0) - k / 2, 3 + k, 4 + k); } };
const dark = (a: number) => { c.fillStyle = `rgba(8,8,24,${a})`; c.fillRect(0, 0, W, H); };
const bob = (n: number, speed = 4) => (still ? 0 : Math.round(Math.sin(now * speed) * n));

// ---- The place behind the screens ----
const flies = Array.from({ length: 22 }, (_, i) => ({ x: (i * 211) % W, y: 120 + ((i * 97) % 380), s: i * 1.7 }));
function place() {
  c.drawImage(floor, 0, 0, W, H);
  c.globalCompositeOperation = 'screen'; for (const [x, y, r, fire] of LIGHTS) { const k = (state.night ? 0.2 : 0.06) * (still ? 1 : 0.88 + Math.sin(now * 5 + x) * 0.05 + Math.sin(now * 13 + y) * 0.04) * (fire ? 1.2 : 1); c.globalAlpha = k; for (const [q, a] of [[1, 0.3], [0.7, 0.32], [0.42, 0.4]]) { c.fillStyle = `rgba(255,150,60,${a})`; c.beginPath(); c.ellipse(x * 2, y * 2, r * 2 * q, r * 1.7 * q, 0, 0, 7); c.fill(); } } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  const stand = (pic: HTMLImageElement, f: number, row: number, cell: number, x: number, y: number, foot: [number, number], flip = false) => { c.fillStyle = 'rgba(8,6,20,.36)'; c.beginPath(); c.ellipse(x, y - 1, 30, 9, 0, 0, 7); c.fill(); c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.drawImage(pic, f * cell, row * cell, cell, cell, -foot[0], -foot[1], cell, cell); c.restore(); };
  const f = still ? 0 : Math.floor(now * 9) % HERO.ready, k = still ? 0 : Math.floor(now * 7) % 8; stand(pictures['aling-rosa'], k, 0, 160, 558, 236, [80, 140], true); stand(pictures.totoy, (k + 3) % 8, 0, 160, 628, 250, [80, 140], true); stand(pictures.hero, f, 2, 176, 470, 244, [88, 120]);
  if (state.night) for (const { x, y, s } of flies) { const a = still ? 0.6 : Math.max(0, Math.sin(now * 1.3 + s * 3)); if (a < 0.1) continue; const u = Math.round((x + Math.sin(now * 0.5 + s) * 30) / 2) * 2, v = Math.round((y + Math.cos(now * 0.7 + s) * 18) / 2) * 2; c.globalAlpha = a * 0.3; c.fillStyle = '#c8f070'; c.fillRect(u - 2, v - 2, 6, 6); c.globalAlpha = a; c.fillStyle = '#f4ffb8'; c.fillRect(u, v, 2, 2); } c.globalAlpha = 1;
}
/** Hearts, coins, weapon, goal, time and the small map. */
function hud(goal = true) {
  plank(58, 10, 252, 78); c.drawImage(pieces.ring[0], 6, 2);
  c.save(); c.beginPath(); c.arc(54, 50, 31, 0, 7); c.clip(); c.drawImage(pictures.hero, (still ? 0 : Math.floor(now * 9) % HERO.ready) * 176 + 56, 24, 64, 64, 20, 22, 64, 64); c.restore();
  const n = state.max / 2, step = Math.min(28, 168 / (n - 1)); for (let i = 0; i < n; i++) { const k = state.hp >= i * 2 + 2 ? 0 : state.hp === i * 2 + 1 ? 1 : 2, beat = state.hp <= 4 && k < 2 ? bob(2, 9) : 0; put(pieces.heart[k], 120 + i * step, 34 + beat); }
  put(small[12], 118, 65); text(String(state.coins), 136, 58, GOLD); put(small[WEAPONS[state.weapon].icon], 214, 64); const v = Math.max(1, Math.round(50 * state.wear)); c.fillStyle = INK; c.fillRect(234, 59, 56, 12); c.fillStyle = '#3a2430'; c.fillRect(236, 61, 52, 8); c.fillStyle = state.wear > 0.25 ? '#7cc058' : '#e8505b'; c.fillRect(237, 62, v, 6); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(237, 62, v, 2);
  put(pieces.pause[0], 340, 34); put(small[17], 340, 78 + bob(1, 2));
  if (goal) { const s = GOALS.find((g) => g.when === 'found-cave')!.text, w = wide(s) + 60; plank(W - w - 104, 10, w, 40); text(s, W - w - 74, 22, GOLD); }
  c.drawImage(pieces.ring[0], W - 102, 2); clock(W - 54, 50); if (screen === 'Fight') return; slot(W - 144, 104, 136, 104); const [a, b] = [112, 80], x = Math.max(0, Math.min(world.width - a, me.x - a / 2)), y = Math.max(0, Math.min(world.height - b, me.y - b / 2)); c.drawImage(world, x, y, a, b, W - 132, 116, a, b); hat(W - 132 + me.x - x, 116 + me.y - y);
}
/** The part of the day that is over is dark. */
function clock(x: number, y: number) { const pic = pieces[state.night ? 'moon' : 'sun'][0]; put(pic, x, y); c.save(); c.beginPath(); c.arc(x, y, 31, 0, 7); c.clip(); c.fillStyle = 'rgba(12,10,36,.74)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.time); c.fill(); c.restore(); }
/** The player on a map: a small salakot. */
const hat = (x: number, y: number) => { x = Math.round(x); y = Math.round(y) + bob(1, 5); for (const [a, b, w, h, k] of [[-8, 1, 17, 4, INK], [-6, -2, 13, 5, INK], [-3, -5, 7, 6, INK], [-6, 1, 13, 2, '#e8503c'], [-4, -1, 9, 2, '#ff8c54'], [-1, -3, 3, 2, '#ffd070']] as const) { c.fillStyle = k; c.fillRect(x + a, y + b, w, h); } };

// ---- Screens ----
const say = (s: string) => { note = s; $('hint').textContent = s; };
const trade = (s: string) => () => say(`${s} (In this preview nothing is really bought or used.)`), need = (needs: Partial<Record<ItemId, number>>) => Object.entries(needs).map(([id, n]) => `${ITEMS[id as ItemId].name} ${state.bag[id as ItemId] ?? 0}/${n}`).join(', ');
const store = STORES.baryo, volume = (kind: 'music' | 'sounds', about: string): Row => ({ label: kind === 'music' ? 'Music' : 'Sounds', about: `${about} Press left or right to change it.`, level: state[kind], side: (n) => { state[kind] = Math.max(0, Math.min(10, state[kind] + n)); } });
const MENUS: Record<string, Menu> = {
  Bag: { grid: true, title: () => `Bag  ${Object.keys(state.bag).length}/12 slots`, rows: () => [...(['sword', 'bamboo-spear', 'iron-bolo'] as const).map((id) => ({ label: WEAPONS[id].name, icon: WEAPONS[id].icon, about: `${WEAPONS[id].about}${state.weapon === id ? '\nIn your hand.' : ''}`, count: state.weapon === id ? 'worn' : undefined, run: () => { state.weapon = id; state.wear = id === 'sword' ? 1 : 0.7; } })), ...(Object.entries(state.bag) as [ItemId, number][]).map(([id, n]) => ({ label: ITEMS[id].name, icon: ITEMS[id].icon, count: String(n), about: ITEMS[id].about, run: ITEMS[id].food ? () => { state.hp = Math.min(state.max, state.hp + ITEMS[id].food!.heal); if (n > 1) state.bag[id] = n - 1; else delete state.bag[id]; } : undefined })), { label: 'Charms', icon: CHARMS[state.charm].icon, about: `You wear: ${CHARMS[state.charm].name}.`, run: () => go('Charms') }, { label: 'Cloths', icon: CLOTHS.binakol.icon, about: `You wear: ${CLOTHS.binakol.name}.` }, { label: 'Flute', icon: 31, about: 'A bamboo flute from Apo Ines. Play a song you know.', run: () => go('Flute') }, { label: 'Journal', icon: 18, about: 'Read your story again.', run: () => go('Journal') }] },
  Store: { title: () => store.title, rows: () => (Object.entries(store.sells) as [ItemId, number][]).map(([id, price]) => ({ label: `${ITEMS[id].name}: ${price}`, icon: ITEMS[id].icon, about: `${ITEMS[id].about}\nYou have ${state.bag[id] ?? 0}.`, run: trade('You would buy one.') })) },
  Cook: { title: () => 'Cook', rows: () => RECIPES.map(({ makes, needs }) => ({ label: ITEMS[makes].name, icon: ITEMS[makes].icon, about: `${need(needs)}\n${ITEMS[makes].about}`, run: trade('You would cook this.') })) },
  Charms: { title: () => 'Wear one charm', back: 'Bag', rows: () => (Object.keys(CHARMS) as (keyof typeof CHARMS)[]).map((id) => ({ label: `${CHARMS[id].name}${state.charm === id ? ' - worn' : ''}`, icon: CHARMS[id].icon, about: CHARMS[id].about, run: () => { state.charm = id; } })) },
  Journal: { title: () => 'Your story', back: 'Bag', rows: () => CHAPTERS.map(({ title, about }, i) => ({ label: `${i + 1}. ${title}`, about })).reverse() },
  Paused: { title: () => 'Paused', rows: () => [{ label: 'Keep playing', about: 'The game waits for you.', run: () => go('Playing') }, volume('music', 'The songs.'), volume('sounds', 'Fights and nature.')] },
  Title: { title: () => '', rows: () => [{ label: 'Continue', about: '', run: () => go('Playing') }, { label: 'New Game', about: '', run: () => go('Chapter') }, { label: 'Settings', about: '', run: () => go('Paused') }] },
};
const NAMES = ['Playing', 'Fight', 'Talking', 'Bag', 'Store', 'Cook', 'Charms', 'Journal', 'Flute', 'Map', 'Dungeon map', 'Paused', 'New chapter', 'Title'], ROWS = 9, GRID = { x: 40, y: 122, cell: 78 }, LIST = { x: 24, y: 132, w: 520, row: 36 };
function go(name: string) { if (name === 'Chapter') name = 'New chapter'; screen = name; shownAt = now; pick = top = page = typed = 0; played = []; song = ''; say(''); for (const b of $('screens').children) b.setAttribute('aria-pressed', String(b.textContent === name)); }
/** The large picture and the words of the chosen row. */
function card(row: Row | undefined, x: number, y: number, w: number) {
  const h = 284; frame(x, y, w, h); const pic = row?.icon !== undefined; if (pic) { slot(x + 30, y + 30, 84, 84); put(pieces.icon[row!.icon!], x + 72, y + 72 + bob(2, 3)); }
  wrap(row?.label ?? 'Empty', w - (pic ? 160 : 64)).forEach((s, i) => text(s, x + (pic ? 130 : 32), y + 38 + i * 24, GOLD)); wrap(row?.about ?? 'Nothing here yet.', w - 62).forEach((s, i) => text(s, x + 32, y + (pic ? 132 : 88) + i * 24, PALE));
}
function menu(m: Menu) {
  const rows = m.rows(); pick = Math.max(0, Math.min(pick, rows.length - 1)); dark(0.5);
  if (m.grid) { const { x, y, cell } = GRID; frame(24, 104, cell * 4 + 34, cell * 4 + 72, pieces.banig[0]); for (let i = 0; i < 16; i++) { const a = x + (i % 4) * cell, b = y + Math.floor(i / 4) * cell, r = rows[i], on = i === pick; slot(a, b, 76, 76, on); if (!r) continue; put(pieces.icon[r.icon!], a + 38, b + 38 + (on ? bob(2, 5) : 0)); if (r.count === 'worn') tick(a + 58, b + 56); else if (r.count) text(r.count, a + 68, b + 52, WHITE, { align: 'right' }); }
    put(small[12], 262, 454); text(String(state.coins), 340, 447, GOLD, { align: 'right' }); heading(m.title(), 40, 70); card(rows[pick], 24 + cell * 4 + 50, 104, 540); return; }
  const shown = Math.min(ROWS, rows.length), { x, y, w, row } = LIST; top = Math.max(0, Math.min(rows.length - shown, Math.max(pick - ROWS + 1, Math.min(pick, top)))); frame(x, y, w, shown * row + 60); heading(m.title(), x + 16, y - 34);
  rows.slice(top, top + shown).forEach((r, i) => { const on = i + top === pick, b = y + 32 + i * row; if (on) { c.fillStyle = '#6c1c30'; c.fillRect(x + 24, b, w - 48, row - 2); c.fillStyle = '#a83440'; c.fillRect(x + 24, b, w - 48, 2); c.fillStyle = '#f0b848'; c.fillRect(x + 24, b + row - 4, w - 48, 2); put(pieces.point[0], x + 38 + bob(2, 7), b + row / 2 - 1); } if (r.icon !== undefined) put(small[r.icon], x + 70, b + row / 2 - 1); text(r.label, x + (r.icon === undefined ? 56 : 96), b + 10, on ? GOLD : WHITE); if (r.level !== undefined) for (let k = 0; k < 10; k++) { c.fillStyle = INK; c.fillRect(x + 200 + k * 26, b + 7, 22, 20); c.fillStyle = k < r.level ? '#d8a040' : '#2c2438'; c.fillRect(x + 202 + k * 26, b + 9, 18, 16); if (k < r.level) { c.fillStyle = '#fce8a0'; c.fillRect(x + 202 + k * 26, b + 9, 18, 4); c.fillStyle = '#8a5a2c'; c.fillRect(x + 202 + k * 26, b + 22, 18, 3); } } });
  if (rows.length > ROWS) { const tall = shown * row, bar = Math.round((tall * ROWS) / rows.length); c.fillStyle = INK; c.fillRect(x + w - 24, y + 32, 6, tall); c.fillStyle = '#e8c470'; c.fillRect(x + w - 24, y + 32 + Math.round(((tall - bar) * top) / (rows.length - ROWS)), 6, bar); }
  card(rows[pick], x + w + 18, y, 380);
}
function talking() {
  const lines = speaker.pages[page]; typed = still ? 999 : typed + 0.7; const x = 16, y = 366, w = 928, h = 162; frame(x, y, w, h); slot(x + 26, y + 22, 126, 126 - 6); const row = FACES.indexOf(speaker.who), shut = !still && now % 3.4 > 3.25 ? 1 : 0; c.save(); c.beginPath(); c.rect(x + 34, y + 30, 110, 104); c.clip(); c.drawImage(pictures.faces, shut * 116, row * 116, 116, 116, x + 31, y + 20 + (typed < lines.length ? bob(1, 14) : 0), 116, 116); c.restore();
  heading(VILLAGERS[speaker.who].name, x + 166, y - 28); let left = Math.floor(typed); wrap(lines, w - 220).forEach((s, i) => { text(s.slice(0, Math.max(0, left)), x + 178, y + 38 + i * 26); left -= s.length + 1; });
  if (typed >= lines.length) { c.save(); c.translate(x + w - 40, y + h - 32 + bob(3, 6)); c.rotate(Math.PI / 2); put(pieces.point[0], 0, 0); c.restore(); }
}
const ORDER: Note[] = ['up', 'right', 'down', 'left'], known = [SONGS.road, SONGS.moon, SONGS.lullaby, SONGS.tide, SONGS.respect];
function flute() {
  const x = 16, w = 560, h = 336, y = H - h - 12; frame(x, y, w, h); heading('Bamboo flute', x + 16, y - 34); put(pieces.flute[0], x + w / 2, y + 48); const last = played.slice(-8);
  for (let i = 0; i < 8; i++) { const a = x + 54 + i * 65; put(pieces.hole[0], a, y + 98); if (last[i]) put(pieces.note[ORDER.indexOf(last[i])], a, y + 98 - (i === last.length - 1 ? Math.max(0, bob(3, 8)) : 0)); }
  known.forEach((s, i) => { const b = y + 134 + i * 31, on = song === s.id && now - songAt < 3; if (on) { c.fillStyle = '#6c1c30'; c.fillRect(x + 26, b - 3, w - 52, 28); } text(s.name, x + 36, b + 4, on ? GOLD : PALE); s.notes.forEach((n, k) => put(tiny[ORDER.indexOf(n)], x + 340 + k * 30, b + 11)); });
  text(song && now - songAt < 3 ? `You played: ${known.find((s) => s.id === song)!.name}` : 'Arrows: play   Esc: stop', x + 36, y + h - 38, song && now - songAt < 3 ? '#a8e070' : '#a8a0b8');
}
function map() {
  dark(0.62); const x = (W - world.width) / 2, y = 42; frame(x - 14, y - 14, world.width + 28, world.height + 28); c.drawImage(world, x, y); const near: { x: number; y: number; w: number }[] = [];
  for (const m of marks) { const a = x + m.x, b = y + m.y, r = still ? 0 : (now * 0.9) % 1; if (m.goal) { c.strokeStyle = `rgba(200,40,40,${1 - r})`; c.lineWidth = 3; c.beginPath(); c.arc(a, b, 10 + r * 16, 0, 7); c.stroke(); } c.fillStyle = INK; c.beginPath(); c.arc(a, b, 8, 0, 7); c.fill(); c.fillStyle = m.goal ? '#e84038' : '#fff0c8'; c.beginPath(); c.arc(a, b, 5, 0, 7); c.fill(); const w = wide(m.label), u = Math.max(x + 8, Math.min(a - w / 2, x + world.width - w - 8)); let v = b + (m.y > world.height - 50 ? -30 : 14); if (near.some((n) => Math.abs(n.y - v) < 20 && Math.abs(n.x + n.w / 2 - u - w / 2) < (n.w + w) / 2)) v = b - 30; near.push({ x: u, y: v, w }); text(m.label, u, v, m.goal ? '#ffb090' : WHITE); }
  hat(x + me.x, y + me.y); const s = 'The land you know', w = wide(s) + 72; heading(s, W / 2 - w / 2, 4);
}
/** The rooms the player has been in, in this preview. */
const been = new Set(['cave-entrance', 'cave-hall', 'cave-puzzle', 'cave-treasure', 'cave-cross', 'cave-stones']), here = 'cave-cross', shutGates = new Set(['cross-lock', 'cracked-wall', 'shrine-lock', 'stairs-gate']);
function dungeonMap() {
  dark(0.62); const plan = DUNGEONS.cave, room = (id: string) => plan.rooms[id as keyof typeof plan.rooms]!, at = (id: string) => ({ x: 280 + room(id).x * 200, y: 88 + room(id).y * 80 }), known2 = new Set<string>(); frame(110, 22, 740, 508, pieces.banig[1]);
  for (const { rooms: [a, b], gate, stairs } of plan.links) { if (stairs || gate === 'cracked-wall' || !(been.has(a) || been.has(b))) continue; known2.add(a); known2.add(b); const [p, q] = [at(a), at(b)], shut = gate && shutGates.has(gate); c.fillStyle = INK; c.fillRect(Math.min(p.x, q.x) - 7, Math.min(p.y, q.y) - 7, Math.abs(p.x - q.x) + 14, Math.abs(p.y - q.y) + 14); c.fillStyle = shut ? '#5a4c5c' : '#c89c58'; c.fillRect(Math.min(p.x, q.x) - 4, Math.min(p.y, q.y) - 4, Math.abs(p.x - q.x) + 8, Math.abs(p.y - q.y) + 8); }
  for (const id of known2) { const { x, y } = at(id), on = id === here, seen = been.has(id); nine('room', on ? 1 : seen ? 0 : 2, x - 78, y - 24, 156, 48, 16); text(seen ? room(id).label : '?', x, y - 7, on ? GOLD : seen ? WHITE : '#7c7498', { align: 'center' }); if (seen && id === 'cave-stones') put(pieces.chest[0], x + 72, y - 18); if (on) { c.drawImage(pictures.hero, 60, 26, 56, 58, x - 84, y - 74 + bob(2, 4), 56, 58); } }
  for (const { rooms: [a, b], gate } of plan.links) if (gate && shutGates.has(gate) && gate !== 'stairs-gate' && gate !== 'cracked-wall' && known2.has(a) && known2.has(b)) put(pieces.lock[0], (at(a).x + at(b).x) / 2, (at(a).y + at(b).y) / 2);
  put(pieces.key[0], 740, 72); text('x1', 766, 65, GOLD); const w = wide(plan.title) + 72; heading(plan.title, W / 2 - w / 2, 2);
}
function chapter() {
  const t = still ? 2 : (now - shownAt) % 6, a = Math.min(1, t * 2, Math.max(0, (5.4 - t) * 2)); c.globalAlpha = a; c.fillStyle = 'rgba(8,8,24,.9)'; c.fillRect(0, 170, W, 190); const open = Math.min(1, t * 1.4) * W * 0.5; for (const y of [176, 346]) { c.fillStyle = '#54240c'; c.fillRect(W / 2 - open, y - 2, open * 2, 8); c.fillStyle = '#f4bc3c'; c.fillRect(W / 2 - open, y, open * 2, 3); } for (const y of [178, 348]) for (const x of [W / 2 - open * 0.5, W / 2 + open * 0.5]) { c.fillStyle = '#f4bc3c'; c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x, y - 8); c.lineTo(x + 10, y); c.lineTo(x, y + 8); c.fill(); }
  put(pieces.ring[0], W / 2, 176); put(pieces.moon[0], W / 2, 176); text('CHAPTER 2', W / 2, 248, GOLD, { align: 'center' }); text(CHAPTERS[1].title, W / 2, 288, WHITE, { size: 32, align: 'center' }); c.globalAlpha = 1;
}
function fight() {
  c.drawImage(pictures.arena, 240, 150, 480, 272, 0, 0, W, H); const f = still ? 0 : Math.floor(now * 9) % HERO.ready; c.fillStyle = 'rgba(8,6,20,.36)'; c.beginPath(); c.ellipse(480, 339, 30, 9, 0, 0, 7); c.fill(); c.drawImage(pictures.hero, f * 176, 3 * 176, 176, 176, 392, 220, 176, 176); hud(false);
  const part = still ? 0.66 : 0.66 + Math.sin(now * 0.7) * 0.2; frame(280, 474, 400, 48); c.fillStyle = INK; c.fillRect(300, 490, 360, 18); c.fillStyle = '#4c1420'; c.fillRect(302, 492, 356, 14); c.fillStyle = '#d83c38'; c.fillRect(302, 492, Math.round(356 * part), 14); c.fillStyle = '#ff9c78'; c.fillRect(302, 492, Math.round(356 * part), 4); for (let k = 1; k < 4; k++) { c.fillStyle = INK; c.fillRect(302 + k * 89, 492, 2, 14); } const s = 'Kapre', w = wide(s) + 72; heading(s, W / 2 - w / 2, 436);
}
function title() {
  const drift = still ? 0 : Math.round(Math.sin(now * 0.12) * 14); c.drawImage(pictures['sea-back'], 0, 0, 544, 272, -64 + drift * 0.4, 0, 1088, 544); c.drawImage(floorOf('sea-front'), 0, 0, 544, 272, -64 + drift, 0, 1088, 544); const g = c.createRadialGradient(480, 100, 20, 480, 100, 330); g.addColorStop(0, `rgba(140,180,255,${0.3 + bob(1, 1) * 0.02})`); g.addColorStop(1, 'rgba(20,30,90,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.drawImage(pictures.logo, 212, 0, 536, 292);
  const rows = MENUS.Title.rows(); frame(300, 316, 360, 156); rows.forEach((r, i) => { const on = i === pick, y = 340 + i * 36; if (on) { c.fillStyle = '#6c1c30'; c.fillRect(324, y, 312, 34); c.fillStyle = '#f0b848'; c.fillRect(324, y + 32, 312, 2); put(pieces.point[0], 342 + bob(2, 7), y + 17); } text(r.label, 480, y + 10, on ? GOLD : WHITE, { align: 'center' }); }); text('Arrows: move   Space: choose', 480, 506, PALE, { align: 'center' });
}
/** One painted layer with the pink taken out. */
const clean = (from: HTMLImageElement) => { const [s, g] = sheet(from.width, from.height); g.drawImage(from, 0, 0); const data = g.getImageData(0, 0, s.width, s.height), d = data.data; for (let i = 0; i < d.length; i += 4) if (d[i] > 236 && d[i + 1] < 24 && d[i + 2] > 236) d[i + 3] = 0; g.putImageData(data, 0, 0); return s; }, cleaned: Record<string, Pic> = {}, floorOf = (key: string) => (cleaned[key] ??= clean(pictures[key]));
function draw(at: number) {
  now = at / 1000; c.imageSmoothingEnabled = false; floor = pictures[state.night ? 'back-night' : 'back-day'] as unknown as Pic; const m = MENUS[screen];
  if (screen === 'Title') title(); else if (screen === 'Fight') fight(); else { place(); if (!['Map', 'Dungeon map'].includes(screen)) hud(!m); if (m) menu(m); else if (screen === 'Talking') talking(); else if (screen === 'Flute') flute(); else if (screen === 'Map') map(); else if (screen === 'Dungeon map') dungeonMap(); else if (screen === 'New chapter') chapter(); else { const t = (now - shownAt) % 9, a = still ? 1 : Math.max(0, Math.min(1, t * 3, (3 - t) * 3)); if (a) { c.globalAlpha = a; const s = AREAS.village.title, w = wide(s, 32) + 96; plank(W / 2 - w / 2, 118, w, 72, 1); text(s, W / 2, 140, WHITE, { size: 32, align: 'center' }); c.globalAlpha = 1; } } }
  requestAnimationFrame(draw);
}

// ---- Keys and taps ----
function press(k: string) {
  const m = MENUS[screen], move = (n: number) => { const all = m.rows().length; pick = m.grid ? (pick + n >= 0 && pick + n < all ? pick + n : pick) : (pick + n + all) % all; };
  if (screen === 'Flute' && k.startsWith('arrow')) { played.push(k.slice(5) as Note); if (played.length > 8) played = played.slice(-8); const hit = known.find((s) => s.notes.join() === played.slice(-s.notes.length).join()); if (hit) { song = hit.id; songAt = now; } return; }
  if (k === 'escape') return go(m?.back ?? 'Playing');
  if (screen === 'Talking' && (k === ' ' || k === 'enter')) { if (typed < speaker.pages[page].length) typed = 999; else if (page < speaker.pages.length - 1) { page++; typed = 0; } else go('Playing'); return; }
  if (m) { if (k === 'arrowup') move(m.grid ? -4 : -1); else if (k === 'arrowdown') move(m.grid ? 4 : 1); else if (k === 'arrowleft' || k === 'arrowright') { const n = k === 'arrowright' ? 1 : -1; if (m.grid) move(n); else m.rows()[pick].side?.(n); } else if (k === ' ' || k === 'enter') m.rows()[pick]?.run?.(); return; }
  const open = { b: 'Bag', m: 'Map', f: 'Flute', p: 'Paused', e: 'Talking' }[k]; if (open) go(open);
}
function begin() {
  for (const [kind, n] of Object.entries(PIECES)) { const all = floorOf('pieces'), [w, u, d] = KIND[kind].box; pieces[kind] = Array.from({ length: n }, (_, i) => { const [x, y] = MAPS.pieces.slots[`${kind}|${i}`], [s, g] = sheet(w * 2, u + d); g.drawImage(all, -x, -y); return s; }); }
  /** A dark line around a picture, so it stays clear on every background. */
  const edge = (p: Pic) => { const [s, g] = sheet(p.width + 4, p.height + 4), [k, q] = sheet(p.width, p.height); q.drawImage(p, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = INK; q.fillRect(0, 0, k.width, k.height); for (const [a, b] of [[1, 2], [3, 2], [2, 1], [2, 3], [1, 1], [3, 3], [1, 3], [3, 1]]) g.drawImage(k, a, b); g.drawImage(p, 2, 2); return s; };
  const half = (p: Pic, w: number) => { const [s, g] = sheet(w, w); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, w, w); const data = g.getImageData(0, 0, w, w), d = data.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0; g.putImageData(data, 0, 0); return s; };
  pieces.icon.forEach((p, i) => { small[i] = edge(half(p, 34)); pieces.icon[i] = edge(p); }); pieces.note.forEach((p, i) => { tiny[i] = half(p, 24); });
  const land = makeWorld(20261, SWAMP), wild = newWorld(() => 0.5), things = land.layers.find((l) => l.name === 'things')!.objects!, spots = new Map(things.filter((o) => LANDMARKS[o.name]).map((o) => [o.name, { x: o.x / 16, y: o.y / 16 }])); const from = spots.get('village') ?? { x: 4, y: 60 }, cave = spots.get('cave') ?? { x: 90, y: 60 };
  for (const to of [cave, spots.get('rice'), spots.get('swamp')]) if (to) for (let i = 0; i <= 12; i++) look(wild, from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12); world = paper(land, (x, y) => hasSeen(wild, x, y));
  marks = [...spots].filter(([, p]) => hasSeen(wild, p.x, p.y)).map(([name, p]) => ({ label: LANDMARKS[name].label, x: p.x * DOTS, y: p.y * DOTS, goal: name === 'cave' })); me = { x: (from.x + (cave.x - from.x) * 0.55) * DOTS, y: (from.y + (cave.y - from.y) * 0.55) * DOTS };
  for (const name of NAMES) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { go(name); game.focus({ preventScroll: true }); }; $('screens').append(b); }
  $('night').onclick = () => { state.night = !state.night; $('night').setAttribute('aria-pressed', String(state.night)); }; $('hurt').onclick = () => { state.hp = Math.max(1, state.hp - 1); }; $('heal').onclick = () => { state.hp = state.max; };
  addEventListener('keydown', (e) => { const k = e.key.toLowerCase(), onButton = (e.target as HTMLElement).tagName === 'BUTTON'; if (e.metaKey || e.ctrlKey || e.altKey || (onButton && (k === ' ' || k === 'enter'))) return; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); press(k); });
  game.onclick = (e) => { const r = game.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H, m = MENUS[screen]; game.focus({ preventScroll: true });
    if (!m) { if (screen === 'Playing' && Math.hypot(x - 340, y - 34) < 34) go('Paused'); else if (screen === 'Talking') press(' '); else if (['Map', 'Dungeon map'].includes(screen)) go('Playing'); return; }
    const rows = m.rows(), i = screen === 'Title' ? (x > 300 && x < 660 ? Math.floor((y - 340) / 36) : -1) : m.grid ? (x < GRID.x || x > GRID.x + GRID.cell * 4 || y < GRID.y ? -1 : Math.floor((x - GRID.x) / GRID.cell) + Math.floor((y - GRID.y) / GRID.cell) * 4) : x < LIST.x || x > LIST.x + LIST.w || y < LIST.y + 32 || y > LIST.y + 32 + ROWS * LIST.row ? -1 : Math.floor((y - LIST.y - 32) / LIST.row) + top; if (i < 0 || i >= rows.length) return; if (rows[i].side) { pick = i; rows[i].side!(x < LIST.x + 200 + 130 ? -1 : 1); } else if (pick === i) rows[i].run?.(); else pick = i; };
  go('Playing'); Object.assign(window, { ui: { go, press, get at() { return { screen, pick, page, song, note, state }; } } }); requestAnimationFrame(draw);
}
let left = Object.keys(ART).length; for (const [key, src] of Object.entries(ART)) { const i = new Image(); i.onload = () => { pictures[key] = i; if (!--left) document.fonts.load('16px PressStart2P').then(begin); }; i.src = src; }
