import type { AreaId } from '../data/areas';
import type { Note, Song } from '../data/songs';
import type { MenuItem } from '../scenes/UIScene';
import { DIM, GOLD, INK, PALE, WHITE, pieces, small, tiny, wide, wrap, type Brush } from './brush';

/** How each screen looks. Everything is in dots: the screen is 960 x 540. UIScene decides what is shown, and when. */
export const W = 960, H = 540;
const SHUT = '#5a4c5c', ROPE = '#c89c58';

// ---- The corners: hearts, coins, weapon, keys, goal, time ----
export const LEFT = { w: 372, h: 150 }, RIGHT = { x: 372, w: 588, h: 212 };
/** Middle of the pause button. */
export const PAUSE = { x: 340, y: 34 };
/** What the small map shows, inside its slot. */
export const MINI = { x: W - 132, y: 116, w: 112, h: 80 };
export interface Gear { hp: number; maxHp: number; coins: number; weapon: number; wear: number | null; amulet: boolean; pause: boolean; keys: number | null; head: number; beat: number }

export function drawGear(b: Brush, { hp, maxHp, coins, weapon, wear, amulet, pause, keys, head, beat }: Gear) {
  const { c } = b;
  b.plank(58, 10, 252, 78);
  c.drawImage(pieces.ring[0], 6, 2);
  c.save(); c.beginPath(); c.arc(54, 50, 31, 0, 7); c.clip(); b.hero(20, 22, head); c.restore();
  const n = maxHp / 2, step = Math.min(28, 168 / (n - 1)); // closer together when there are many
  for (let i = 0; i < n; i++) {
    const k = hp >= i * 2 + 2 ? 0 : hp === i * 2 + 1 ? 1 : 2;
    b.put(pieces.heart[k], 120 + i * step, 34 + (k < 2 ? beat : 0));
  }
  b.put(small[12], 118, 65); b.text(String(coins), 136, 58, GOLD);
  b.put(small[weapon], 214, 64);
  if (wear !== null) {
    const v = Math.max(wear > 0 ? 1 : 0, Math.round(50 * wear));
    b.box(234, 59, 56, 12, INK); b.box(236, 61, 52, 8, '#3a2430'); b.box(237, 62, v, 6, wear > 0.25 ? '#7cc058' : '#e8505b'); b.box(237, 62, v, 2, 'rgba(255,255,255,.4)');
  }
  if (pause) b.put(pieces.pause[0], PAUSE.x, PAUSE.y);
  if (amulet) b.put(small[17], PAUSE.x, 78);
  if (keys !== null) { b.plank(8, 98, 116, 46); b.put(pieces.key[0], 48, 121); b.text(`x${keys}`, 68, 114, GOLD); }
}

export interface Day { goal: string; night: boolean; eighths: number; mini: boolean }
/** The part of the day that is over is dark. */
export function drawDay(b: Brush, { goal, night, eighths, mini }: Day) {
  const { c } = b, right = RIGHT.w, x = right - 54, y = 50;
  if (goal) {
    const lines = wrap(goal, 430), w = Math.max(...lines.map((s) => wide(s))) + 60;
    b.plank(right - w - 104, 10, w, 16 + lines.length * 24);
    lines.forEach((s, i) => b.text(s, right - w - 74, 22 + i * 24, GOLD));
  }
  c.drawImage(pieces.ring[0], right - 102, 2);
  b.put(pieces[night ? 'moon' : 'sun'][0], x, y);
  c.save(); c.beginPath(); c.arc(x, y, 31, 0, 7); c.clip(); c.fillStyle = 'rgba(12,10,36,.74)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - eighths / 8)); c.fill(); c.restore();
  if (mini) b.slot(right - 144, 104, 136, 104);
}

// ---- Rooms of a dungeon ----
export interface RoomMark { id: AreaId; label: string; been: boolean; named: boolean; here: boolean; chest: boolean }
export interface RoomLink { rooms: [AreaId, AreaId]; open: boolean; stairs?: boolean; small: boolean }
export interface Rooms { title: string; rooms: RoomMark[]; links: RoomLink[]; at: (id: AreaId) => { x: number; y: number }; keys: number }

/** The small map inside a dungeon: a block for each room. */
export function drawMiniRooms(b: Brush, { rooms, links, at }: Rooms) {
  const left = RIGHT.w - 132, middle = (id: AreaId) => ({ x: left + at(id).x * 36 + 18, y: 116 + at(id).y * 13 + 6 });
  for (const { rooms: [p, q], open, stairs } of links) {
    if (stairs) continue;
    const [u, v] = [middle(p), middle(q)];
    b.box(Math.min(u.x, v.x) - 1, Math.min(u.y, v.y) - 1, Math.abs(u.x - v.x) + 3, Math.abs(u.y - v.y) + 3, open ? ROPE : '#c84a38');
  }
  for (const { id, been, here, chest } of rooms) {
    const { x, y } = middle(id);
    b.box(x - 14, y - 6, 28, 11, INK); b.box(x - 12, y - 4, 24, 7, here ? '#d83c38' : been ? '#a87c48' : '#44384c'); b.box(x - 12, y - 4, 24, 2, here ? '#ff9c78' : been ? '#d8ac6c' : '#5c4c64');
    if (chest) { b.box(x - 4, y - 4, 8, 7, INK); b.box(x - 3, y - 3, 6, 5, GOLD); }
  }
}

/** The large map of a dungeon: rooms, doors, chests that are left, and the player. */
export function drawDungeon(b: Brush, { title, rooms, links, at, keys }: Rooms, bob: number) {
  const { c } = b, middle = (id: AreaId) => ({ x: 280 + at(id).x * 200, y: 100 + at(id).y * 72 }), side = 824;
  b.dark(0.62); b.frame(110, 22, 740, 500, pieces.banig[1]);
  const way = (x: number, y: number, w: number, h: number, open: boolean, layer: number) => (layer ? b.box(x - 4, y - 4, w + 8, h + 8, open ? ROPE : SHUT) : b.box(x - 7, y - 7, w + 14, h + 14, INK));
  // All dark edges first, so the ropes join where they meet.
  for (const layer of [0, 1]) for (const { rooms: [m, n], open, stairs } of links) {
    const [p, q] = [middle(m), middle(n)];
    if (stairs) { // around the other rooms, on the right side
      way(p.x, p.y, side - p.x, 0, open, layer); way(q.x, q.y, side - q.x, 0, open, layer); way(side, Math.min(p.y, q.y), 0, Math.abs(p.y - q.y), open, layer);
    } else way(Math.min(p.x, q.x), Math.min(p.y, q.y), Math.abs(p.x - q.x), Math.abs(p.y - q.y), open, layer);
  }
  for (const { id, label, been, named, here, chest } of rooms) {
    const { x, y } = middle(id);
    b.nine('room', here ? 1 : been ? 0 : 2, x - 78, y - 24, 156, 48, 16);
    b.text(named ? label : '?', x, y - 7, here ? GOLD : been ? WHITE : '#9c94b4', { align: 'center' });
    if (chest) b.put(pieces.chest[0], x + 72, y - 18);
  }
  for (const { rooms: [m, n], open, stairs, small: key } of links) {
    if (open) continue;
    const [p, q] = [middle(m), middle(n)], [x, y] = [stairs ? side : (p.x + q.x) / 2, (p.y + q.y) / 2];
    if (key) b.put(pieces.lock[0], x, y);
    else { b.box(x - 14, y - 10, 28, 20, INK); for (const k of [-10, -2, 6]) { b.box(x + k, y - 8, 5, 16, '#c88c34'); b.box(x + k, y - 8, 2, 16, '#fce8a0'); } }
  }
  const me = rooms.find((r) => r.here);
  if (me) { const { x, y } = middle(me.id); c.save(); c.beginPath(); c.rect(x - 90, y - 80, 70, 62); c.clip(); b.hero(x - 88, y - 78 + bob, 0); c.restore(); }
  b.put(pieces.key[0], 740, 62); b.text(`x${keys}`, 766, 55, GOLD);
  const w = wide(title) + 72; b.heading(title, W / 2 - w / 2, 2);
}

// ---- The land ----
export interface Land { title: string; picture: HTMLCanvasElement; dots: number; player: { x: number; y: number }; places: { label: string; x: number; y: number; goal: boolean }[] }
/** `ring` goes from 0 to 1 again and again. */
export function drawLand(b: Brush, { title, picture, dots, player, places }: Land, ring: number, bob: number) {
  const { c } = b, zoom = Math.max(1, Math.floor(Math.min(904 / picture.width, 512 / picture.height))), [w, h] = [picture.width * zoom, picture.height * zoom], x = Math.round((W - w) / 2), y = Math.min(H - 14 - h, Math.max(14, Math.round((H + 24 - h) / 2)));
  const at = (p: { x: number; y: number }) => ({ x: x + Math.round((p.x / 16) * dots * zoom), y: y + Math.round((p.y / 16) * dots * zoom) });
  b.dark(0.62); b.frame(x - 14, y - 14, w + 28, h + 28); c.drawImage(picture, x, y, w, h);
  const near: { x: number; y: number; w: number }[] = [];
  for (const place of places) {
    const { x: u, y: v } = at(place), long = wide(place.label), left = Math.max(x + 8, Math.min(u - long / 2, x + w - long - 8));
    if (place.goal) { c.strokeStyle = `rgba(200,40,40,${1 - ring})`; c.lineWidth = 3; c.beginPath(); c.arc(u, v, 10 + ring * 16, 0, 7); c.stroke(); }
    for (const [r, color] of [[8, INK], [5, place.goal ? '#e84038' : '#fff0c8']] as const) { c.fillStyle = color; c.beginPath(); c.arc(u, v, r, 0, 7); c.fill(); }
    let top = v + (v > y + h - 50 ? -30 : 14);
    if (near.some((n) => Math.abs(n.y - top) < 20 && Math.abs(n.x + n.w / 2 - left - long / 2) < (n.w + long) / 2)) top = v - 30;
    near.push({ x: left, y: top, w: long });
    b.text(place.label, left, top, place.goal ? '#ffb090' : WHITE);
  }
  const me = at(player); b.hat(me.x, me.y + bob);
  const long = wide(title) + 72; b.heading(title, W / 2 - long / 2, 2);
}

// ---- Talking ----
export const TALK = { y: 324, h: 216, lines: 4 };
/** Where the words start, and how much room they have. */
export const talkRoom = (face: boolean) => (face ? { x: 194, w: 720 } : { x: 48, w: 864 });
/** `y` counts from TALK.y. */
export function drawTalk(b: Brush, { name, face, text, done, shut, nod, bob }: { name: string; face: string; text: string; done: boolean; shut: boolean; nod: number; bob: number }) {
  const { c } = b, x = 16, y = 366 - TALK.y, w = 928, h = 162, room = talkRoom(!!face);
  b.frame(x, y, w, h);
  if (face) {
    b.slot(x + 26, y + 22, 126, 120);
    c.save(); c.beginPath(); c.rect(x + 34, y + 30, 110, 104); c.clip(); b.face(face, shut, x + 31, y + 20 + nod); c.restore();
  }
  if (name) b.heading(name, face ? x + 166 : x + 20, y - 28);
  text.split('\n').forEach((line, i) => b.text(line, room.x, y + 38 + i * 26));
  if (done) { c.save(); c.translate(x + w - 40, y + h - 32 + bob); c.rotate(Math.PI / 2); b.put(pieces.point[0], 0, 0); c.restore(); }
}

// ---- The flute ----
/** The pictures of the notes are in this order. */
const ORDER: Note[] = ['up', 'right', 'down', 'left'];
export interface Playing { title: string; notes: Note[]; songs: Song[]; hint: string }
export function drawFlute(b: Brush, { title, notes, songs, hint }: Playing, bob: number) {
  const x = 16, w = 560, h = 181 + songs.length * 31, y = H - h - 12, last = notes.slice(-8);
  b.frame(x, y, w, h); b.heading(title, x + 16, y - 34); b.put(pieces.flute[0], x + w / 2, y + 48);
  for (let i = 0; i < 8; i++) {
    const a = x + 54 + i * 65;
    b.put(pieces.hole[0], a, y + 98);
    if (last[i]) b.put(pieces.note[ORDER.indexOf(last[i])], a, y + 98 - (i === last.length - 1 ? bob : 0));
  }
  songs.forEach((song, i) => {
    const top = y + 134 + i * 31, on = song.notes.join() === last.slice(-song.notes.length).join();
    if (on) b.box(x + 26, top - 3, w - 52, 28, '#6c1c30');
    b.text(song.name, x + 36, top + 4, on ? GOLD : PALE);
    song.notes.forEach((n, k) => b.put(tiny[ORDER.indexOf(n)], x + 340 + k * 30, top + 11));
  });
  b.text(hint, x + 36, y + h - 38, DIM);
}

// ---- Menus ----
export const GRID = { x: 40, y: 122, cell: 78, columns: 4, rows: 4 };
/** Longer lists scroll. `most` is how many rows fit on the screen. */
export const LIST = { x: 24, y: 132, w: 520, row: 36, most: 9, level: 200 };
export const CARD = { x: LIST.x + LIST.w + 18, w: 380, h: 284 };
/** The Up and Down buttons of long lists on a touch screen. */
export const SCROLL = { y: 468, h: 52 };
export interface Shown { title: string; items: MenuItem[]; selected: number; top: number; grid: boolean; touch: boolean; coins: number }

/** The large picture and the words of the chosen row. Returns where it ends. */
function card(b: Brush, item: MenuItem | undefined, x: number, y: number, w: number, bob: number) {
  const picture = item?.icon !== undefined, about = wrap(item?.about ?? 'Nothing here yet.', w - 62), from = picture ? 132 : 88, h = Math.max(CARD.h, from + about.length * 24 + 24);
  b.frame(x, y, w, h);
  if (picture) { b.slot(x + 30, y + 30, 84, 84); b.put(pieces.icon[item!.icon!], x + 72, y + 72 + bob); }
  wrap(item?.label ?? 'Empty', w - (picture ? 160 : 64)).forEach((s, i) => b.text(s, x + (picture ? 130 : 32), y + 38 + i * 24, GOLD));
  about.forEach((s, i) => b.text(s, x + 32, y + from + i * 24, PALE));
  return y + h;
}
export function drawMenu(b: Brush, { title, items, selected, top, grid, touch, coins }: Shown, bob: number) {
  const item = items[selected] as MenuItem | undefined, again = touch && item && !item.adjust ? 'Tap again to choose' : '';
  b.dark(0.5);
  if (grid) {
    const { x, y, cell, columns, rows } = GRID, wood = cell * columns + 34;
    b.frame(24, 104, wood, cell * rows + 72, pieces.banig[0]);
    for (let i = 0; i < columns * rows; i++) {
      const u = x + (i % columns) * cell, v = y + Math.floor(i / columns) * cell, it = items[i], on = i === selected && !!it;
      b.slot(u, v, 76, 76, on);
      if (it?.icon === undefined) continue;
      b.put(pieces.icon[it.icon], u + 38, v + 38 + (on ? bob : 0));
      if (it.held) b.tick(u + 58, v + 56);
      else if (it.count) b.text(it.count, u + 68, v + 52, WHITE, { align: 'right' });
    }
    b.put(small[12], 262, 454); b.text(String(coins), 340, 447, GOLD, { align: 'right' });
    b.heading(title, 40, 70);
    const end = card(b, item, 24 + wood + 16, 104, 540, bob);
    if (again) b.text(again, 24 + wood + 26, end + 16, GOLD);
    return;
  }
  const { x, y, w, row, most } = LIST, shown = Math.max(1, Math.min(most, items.length)), long = items.length > most;
  b.frame(x, y, w, shown * row + 60); b.heading(title, x + 16, y - 34);
  items.slice(top, top + shown).forEach((it, i) => {
    const on = i + top === selected, v = y + 32 + i * row;
    if (on) { b.chosen(x + 24, v, w - 48, row - 2); b.put(pieces.point[0], x + 38 + bob, v + row / 2 - 1); }
    if (it.icon !== undefined) b.put(small[it.icon], x + 70, v + row / 2 - 1);
    b.text(it.label, x + (it.icon === undefined ? 56 : 96), v + 10, on ? GOLD : WHITE);
    if (it.level !== undefined) b.level(x + LIST.level, v + 7, it.level);
  });
  if (long) { // how far down the list is
    const tall = shown * row, bar = Math.round((tall * most) / items.length);
    b.box(x + w - 24, y + 32, 6, tall, INK); b.box(x + w - 24, y + 32 + Math.round(((tall - bar) * top) / (items.length - most)), 6, bar, '#e8c470');
    if (touch) ['Up', 'Down'].forEach((label, i) => { const half = CARD.w / 2; b.plank(CARD.x + i * half, SCROLL.y, half - 8, SCROLL.h, 1); b.text(label, CARD.x + i * half + half / 2 - 4, SCROLL.y + 19, GOLD, { align: 'center' }); });
  }
  const end = card(b, item, CARD.x, y, CARD.w, bob);
  if (again && !(long && end > SCROLL.y - 34)) b.text(again, CARD.x + 10, end + 16, GOLD);
}

// ---- Names over the game ----
export const BAND = { y: 124, h: 246 };
/** A dark band with the number and title of a new chapter. `open` goes from 0 to 1: the two lines grow from the middle. */
export function drawChapter(b: Brush, number: number, title: string, open: number) {
  const { c } = b, half = open * W * 0.5;
  b.box(0, 46, W, 190, 'rgba(8,8,24,.9)');
  for (const y of [52, 222]) {
    b.box(W / 2 - half, y - 2, half * 2, 8, '#54240c'); b.box(W / 2 - half, y, half * 2, 3, '#f4bc3c');
    for (const x of [W / 2 - half / 2, W / 2 + half / 2]) { c.fillStyle = '#f4bc3c'; c.beginPath(); c.moveTo(x - 10, y + 2); c.lineTo(x, y - 6); c.lineTo(x + 10, y + 2); c.lineTo(x, y + 10); c.fill(); }
  }
  b.put(pieces.ring[0], W / 2, 52); b.put(pieces.moon[0], W / 2, 52);
  const size = wide(title, 32) > W - 40 ? 16 : 32;
  b.text(`CHAPTER ${number}`, W / 2, 118, GOLD, { align: 'center' }); b.text(title, W / 2, 156, WHITE, { size, align: 'center' });
}
/** The name of a place, or a short message. */
export const NAME = { y: 92, h: 84 };
export function drawName(b: Brush, title: string) {
  const size = wide(title, 32) + 96 > W ? 16 : 32, w = wide(title, size) + 96;
  b.plank(W / 2 - w / 2, 6, w, 72, 1); b.text(title, W / 2, size === 32 ? 28 : 36, WHITE, { size, align: 'center' });
}

// ---- Fights ----
/** The health of a boss, with its name on a plank above. The sheet is 420 x 116. */
export function drawBossBar(b: Brush, name: string, part: number) {
  const w = Math.round(356 * part);
  b.frame(10, 50, 400, 48);
  b.box(30, 66, 360, 18, INK); b.box(32, 68, 356, 14, '#4c1420'); b.box(32, 68, w, 14, '#d83c38'); b.box(32, 68, w, 4, '#ff9c78');
  for (let k = 1; k < 4; k++) b.box(32 + k * 89, 68, 2, 14, INK);
  b.heading(name, 210 - (wide(name) + 72) / 2, 12);
}
/** The way out. `side` is -1 or 1 when it is farther to the left or right. The sheet is 176 x 84. */
export function drawExit(b: Brush, side: number, held: number) {
  b.plank(18, 14, 140, 64);
  b.text(side < 0 ? '< RUN' : side > 0 ? 'RUN >' : 'RUN', 88, 24, GOLD, { align: 'center' });
  if (held > 0) { b.box(42, 50, 92, 14, INK); b.box(44, 52, 88, 10, '#3a2430'); b.box(44, 52, Math.round(88 * held), 10, '#f0b848'); } else b.text('Hold v', 88, 48, WHITE, { align: 'center' });
}
