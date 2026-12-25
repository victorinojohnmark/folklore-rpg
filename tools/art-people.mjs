// People and the Manananggal, drawn pixel by pixel at game size.
// An adult is about 3 heads tall: head 13 pixels, body 11, legs 13. Children have shorter bodies and legs.
import { canvas } from './canvas.mjs';

const INK = '1f1522', WHITE = 'fffaf0';
const W = 32, H = 44, SOLE = 42;
const FAIR = ['b8704e', 'e8a878', 'ffd0a0'], TAN = ['8e5238', 'c4825a', 'e6ac7e'], PALE = ['a9b2dc', 'e6ebfc', 'ffffff'];

const LOOKS = {
  player: { skin: FAIR, hair: ['241a2c', '3e2f48', '65506e'], shirt: ['b9b2c4', 'eee8ec', 'ffffff'], legs: ['1f3a6e', '2f5ca6', '5588d0'], shoes: ['3a2018', '6b3e28', '96603c'], vest: ['4e2d24', '7a4a30', 'a56c40'], scarf: ['8f1f30', 'd2323c', 'f4695c'], spiky: true },
  'aling-rosa': { skin: FAIR, hair: ['6d6a86', 'a5a2bc', 'dcdaec'], shirt: ['23503f', '3f7d62', '6cb08d'], skirt: ['432c57', '6a4785', '9470b2'], shoes: ['3a2018', '6b3e28', '96603c'], shawl: ['b09058', 'e0cc98', 'fff3cf'], bun: true, body: 10, leg: 11 },
  'mang-tomas': { skin: TAN, hair: ['221612', '3d2a1c', '61432c'], shirt: ['4c6a2c', '7ba046', 'b0cd74'], legs: ['4b3421', '755637', '9c7a52'], shoes: ['5a3c22', '8c6238', 'b98a52'], shawl: ['a5a5b6', 'dedee8', 'ffffff'], hat: true },
  'aling-nena': { skin: FAIR, hair: ['17101e', '33243a', '5e4465'], shirt: ['9c4218', 'e06c28', 'ffa65c'], skirt: ['651a28', '96293b', 'c2505e'], shoes: ['3a2018', '6b3e28', '96603c'], apron: true, band: 'f2b63d', tail: true },
  totoy: { skin: TAN, hair: ['2a1a10', '54371f', '84603a'], shirt: ['1d4f86', '3a86c8', '8accf6'], legs: ['6c3018', 'a04a28', 'cc7446'], shoes: ['2c5c40', '4a9060', '7cc088'], shorts: true, spiky: true, body: 8, leg: 9 },
  'white-lady': { skin: PALE, hair: ['14121f', '272438', '454060'], shirt: ['7f8cc4', 'c8d2f0', 'ffffff'], skirt: ['7f8cc4', 'c8d2f0', 'ffffff'], long: true, gown: true, ghost: true },
  engkantada: { skin: ['c98a62', 'f4c298', 'ffe4c4'], hair: ['9a6420', 'd8a03a', 'ffe08a'], shirt: ['2a7a56', '52b482', 'b0f0c8'], skirt: ['2a7a56', '52b482', 'b0f0c8'], long: true, gown: true, crown: true },
};

/**
 * view: 'down', 'side' (facing right) or 'up'. Frames: stand, step, other step, attack, blink.
 * Shapes are lists of rows, each with a first and last pixel, so every edge can be rounded.
 */
function person(cell, look, view, frame, flip) {
  const r = (x, y, w, h, c) => cell.rect(flip ? W - x - w : x, y, w, h, c);
  /** One row, lit from the left. */
  const row = (y, a, b, [d, m, l]) => { r(a, y, b - a + 1, 1, m); if (b - a > 1) { r(a, y, b - a > 8 ? 2 : 1, 1, l); r(b - (b - a > 7 ? 1 : 0), y, b - a > 7 ? 2 : 1, 1, d); } };
  const shape = (y, rows, p) => rows.forEach(([a, b], i) => row(y + i, a, b, p));
  const both = (x, y, w, h, c) => { r(x, y, w, h, c); r(W - x - w, y, w, h, c); };
  const { skin, hair, shirt, skirt, shoes, legs: pants, body: T = 11, leg: L = 13 } = look;
  const step = frame === 1 ? 1 : frame === 2 ? -1 : 0, bob = step && !look.gown ? 1 : 0, float = look.ghost && frame === 4 ? 1 : 0;
  const side = view === 'side', up = view === 'up', hit = frame === 3;
  const hip = SOLE - L - float, top = hip - T + bob, h = top - 13;
  const eye = look.ghost ? '2c3560' : INK, iris = look.ghost ? '6f7cc0' : look.crown ? '2f8a5c' : '7a4a34';

  // ---- Hair that hangs behind the body ----
  if (look.long && !up) {
    if (side) shape(h + 6, [...Array(12).fill([8, 14]), [8, 13], [8, 13], [7, 12], [7, 12], [7, 11], [8, 11], [8, 9]], [hair[0], hair[0], hair[1]]);
    else { shape(h + 6, [...Array(8).fill([8, 23]), ...Array(4).fill([7, 24]), [7, 23], [8, 24], [8, 23]], [hair[0], hair[0], hair[1]]); both(8, h + 21, 2, 2, hair[0]); }
  }
  if (look.tail && side) { shape(h + 4, [[6, 9], [5, 9], [4, 8], [4, 8], [4, 8], [4, 8], [4, 8], [5, 8], [5, 8], [5, 8], [5, 7], [6, 7]], hair); r(8, h + 4, 1, 3, look.band); }

  // ---- Legs ----
  const boot = (y, a, b, dark) => { const p = dark ? [shoes[0], shoes[0], shoes[1]] : shoes; row(y, a, b, p); row(y + 1, a, b, p); row(y + 2, a, b + (side ? 1 : 0), p); r(a, y + 3, b - a + 1 + (side ? 1 : 0), 1, shoes[0]); };
  const thigh = (x, lift, lean, dark) => {
    const n = L - 4 - lift, tone = (p) => (dark ? [p[0], p[0], p[1]] : p);
    for (let i = 0; i < n; i++) {
      const t = i / n, dx = Math.round(lean * t), bare = look.shorts && t >= 0.45;
      row(hip + i, x + dx + (bare ? 1 : 0), x + dx + (t < 0.5 && !bare ? 4 : 3) + (bare ? 0 : 0), tone(bare ? skin : pants));
    }
    boot(hip + n, x + lean, x + lean + (side ? 3 : 4), dark);
  };
  if (pants) {
    if (side) { thigh(step ? 14 : 12, step ? 1 : 0, step * -4, true); thigh(14, 0, step * 4, false); }
    else { thigh(11, step > 0 ? 3 : 0, 0, false); const l = step < 0 ? 3 : 0; thigh(16, l, 0, false); r(15, hip + 2, 2, L - 6, INK); r(15, hip, 2, 2, pants[0]); }
  } else {
    if (!look.gown) for (const [x, k] of side ? [[12, step], [15, -step]] : [[11, step > 0 ? 1 : 0], [17, step < 0 ? 1 : 0]]) { r(x + (side ? k * 2 : 0), SOLE - 3 - (side ? 0 : k), side ? 5 : 4, 2, shoes[1]); r(x + (side ? k * 2 : 0), SOLE - 1 - (side ? 0 : k), side ? 5 : 4, 1, shoes[0]); }
    const start = hip - 2, end = (look.gown ? SOLE - 1 : SOLE - 3) - float, n = end - start;
    for (let i = 0; i < n; i++) {
      const t = i / n, half = (side ? 3.6 : 4.4) + (look.gown ? 4 : 3.2) * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5), sway = Math.round((step * 1.4 + (look.ghost ? float : 0)) * t);
      const a = Math.round(15.5 - half) + sway, b = Math.round(15.5 + half) + sway;
      row(start + i, a, b, skirt);
      // Folds spread out toward the hem.
      for (const [f, tone] of [[-0.42, 0], [0.1, 0], [0.5, 0], [-0.2, 2], [0.28, 2]]) if (t > 0.2 + Math.abs(f) * 0.3) r(Math.round(15.5 + sway + f * half * 1.5), start + i, 1, 1, skirt[tone]);
    }
    const a = Math.round(15.5 - (side ? 7 : 8)) + Math.round(step * 1.4);
    if (look.gown) for (const [x, w] of [[1, 3], [6, 2], [10, 3], [side ? 13 : 14, 1]]) r(a + x, end, w, 1, skirt[x > 9 ? 0 : 1]);
    else { r(a + 1, end - 3, side ? 13 : 15, 1, skirt[2]); r(a + 1, end - 1, side ? 13 : 15, 1, skirt[0]); }
  }

  // ---- Body ----
  r(14, top - 2, 4, 3, skin[0]);
  const torso = Array.from({ length: hip - top }, (_, i) => {
    const t = i / (hip - top), waist = t > 0.55 && t < 0.9 && !look.shorts ? 1 : 0;
    if (side) return [i === 0 ? 13 : 12 + (waist ? 1 : 0), i === 0 ? 18 : t < 0.55 ? 19 : 18];
    return [i === 0 ? 12 : 11 + waist, i === 0 ? 19 : 20 - waist];
  });
  shape(top, torso, shirt);
  if (!side && !up && !look.scarf) { r(14, top, 4, 1, skin[1]); r(15, top + 1, 2, 1, skin[1]); }
  if (look.vest) {
    torso.forEach(([a, b], i) => {
      if (up) row(top + i, a, b, look.vest);
      else if (side) row(top + i, a, a + 3, look.vest);
      else { row(top + i, a, a + 2, look.vest); row(top + i, b - 2, b, [look.vest[0], look.vest[0], look.vest[1]]); }
    });
    r(side ? 12 : 11, hip - 2, side ? 7 : 10, 2, look.vest[0]); if (!up) r(side ? 17 : 15, hip - 2, 2, 2, 'f0c04a');
  } else if (pants && !look.shorts) { r(side ? 12 : 11, hip - 1, side ? 7 : 10, 1, pants[0]); if (!side && !up) for (const y of [3, 6]) r(15, top + y, 1, 1, shirt[0]); }
  if (look.shorts) r(side ? 12 : 11, top + 4, side ? 8 : 10, 1, shirt[2]);
  if (look.crown || look.ghost) r(side ? 13 : 12, hip - 3, side ? 6 : 8, 1, look.crown ? 'ffe08a' : shirt[0]);
  if (look.apron) {
    const [d, m] = ['cfb488', 'f6e8ca'];
    if (up) { r(12, hip - 3, 8, 1, m); shape(hip - 4, [[13, 14], [13, 18], [14, 17]], [d, m, m]); r(14, hip - 1, 1, 5, m); r(17, hip - 1, 1, 4, d); }
    else { const a = side ? 15 : 12, b = side ? 19 : 19; for (let i = 3; i < T + 7; i++) row(top + i, a - (i > T ? 1 : 0), b + (i > T ? (side ? 2 : 1) : 0), [d, m, m]); r(a, hip - 3, b - a + 1, 1, d); r(side ? 16 : 14, hip + 1, side ? 3 : 4, 3, d); r(side ? 16 : 14, hip + 2, side ? 3 : 4, 2, 'e8d4ac'); }
  }

  // ---- Arms, swinging against the legs ----
  const n = T, cuff = look.gown ? n - 2 : Math.round(n * 0.45);
  if (side) {
    if (hit) { for (let i = 0; i < 4; i++) { r(14, top + 1 + i, 5, 1, shirt[i === 0 ? 2 : i === 3 ? 0 : 1]); if (i < 3) r(19, top + 1 + i, 7, 1, skin[i === 0 ? 2 : i === 2 ? 0 : 1]); } r(24, top + 1, 3, 4, skin[1]); r(24, top + 4, 3, 1, skin[0]); }
    else for (let i = 0; i < n; i++) {
      const dx = Math.round((-step * 4 * i) / n) + (step ? 0 : i > n * 0.6 ? 1 : 0), sleeve = i < cuff, wide = i === 0 ? [15, 17] : sleeve ? [14, look.gown && i > n * 0.5 ? 18 : 17] : [14, 16];
      r(wide[0] + dx - 1, top + 1 + i, 1, 1, look.vest && sleeve ? look.vest[0] : shirt[0]); // a dark edge keeps the arm clear of the body
      row(top + 1 + i, wide[0] + dx, wide[1] + dx, sleeve ? shirt : skin);
      if (i >= n - 2) r(14 + dx, top + 1 + i, 4, 1, skin[i === n - 1 ? 0 : 1]);
    }
  } else {
    const arm = (left, short) => {
      for (let i = 0; i < n - short; i++) {
        const out = i > n * 0.45 ? 1 : 0, a = i === 0 ? 9 : 8 - out + (i === 0 ? 1 : 0), b = 10 - out, p = i < cuff ? shirt : skin;
        const x = left ? a : 31 - b; r(x, top + 1 + i, b - a + 1, 1, p[1]); r(left ? a : 31 - a, top + 1 + i, 1, 1, left ? p[2] : p[0]);
        if (i >= n - short - 1) r(x, top + 1 + i, b - a + 1, 1, skin[0]);
      }
    };
    both(11, top + 3, 1, n - 5, look.vest ? look.vest[0] : shirt[0]);
    arm(true, step < 0 ? 2 : 0);
    if (!hit) arm(false, step > 0 ? 2 : 0);
    else if (up) { shape(top, [[20, 22], [20, 23], [20, 23]], shirt); shape(top - 7, [[22, 24], ...Array(6).fill([22, 24])], skin); }
    else { shape(top + 1, [[20, 22], [20, 23], [20, 23], [20, 23]], shirt); shape(top + 5, [[20, 22], [20, 22], [19, 22], [19, 21], [19, 21], [18, 21], [18, 22], [18, 22]], skin); r(18, top + 13, 5, 1, skin[0]); }
  }

  // ---- Scarf or shawl ----
  if (look.scarf) {
    const s = look.scarf;
    if (side) { shape(top - 2, [[13, 19], [12, 20], [12, 20], [14, 19]], s); shape(top - 1, [[9, 12], [7, 11], [6, 10], [7, 8]], [s[0], s[1], s[1]]); }
    else { shape(top - 2, [[12, 19], [11, 20], [11, 20]], s); if (up) shape(top + 1, [[12, 19], [13, 18], [15, 16]], s); else { shape(top + 1, [[12, 19], [13, 18], [14, 17], [15, 16]], s); r(14, top, 3, 1, s[0]); } }
  } else if (look.shawl && look.hat) { r(side ? 13 : 18, top, 3, 8, look.shawl[1]); r(side ? 13 : 18, top, 1, 8, look.shawl[2]); r(side ? 15 : 20, top + 1, 1, 7, look.shawl[0]); r(12, top - 1, 8, 2, look.shawl[1]); r(12, top, 8, 1, look.shawl[0]); }
  else if (look.shawl) { shape(top - 1, side ? [[13, 18], [11, 19], [11, 20], [11, 20], [12, 19]] : [[12, 19], [10, 21], [9, 22], [9, 22], [11, 20], [13, 18]], look.shawl); if (!side && !up) { r(15, top + 4, 2, 2, 'd05a4a'); r(15, top - 1, 2, 1, skin[1]); } r(side ? 12 : 11, top + (side ? 3 : 2), side ? 7 : 3, 1, look.shawl[0]); }

  // ---- Head: 14 wide, 13 tall, round ----
  const cap = [[12, 19], [10, 21], [9, 22], [9, 22]];
  if (up) {
    shape(h, [...cap, ...Array(5).fill([9, 22]), [9, 22], [10, 21], [11, 20]], hair);
    for (const [x, y, l] of [[12, 8, 3], [15, 9, 3], [18, 8, 3]]) r(x, h + y, 1, l, hair[0]);
    if (!look.long) both(9, h + 7, 1, 2, skin[0]);
  } else if (side) {
    shape(h, [...cap, [8, 22], [8, 22], [8, 21], [8, 20], [8, 19], [9, 18], [9, 16], [10, 15], [11, 14]], hair);
    shape(h + 5, [[17, 21], [16, 22], [16, 22], [16, 23], [15, 22], [15, 22], [15, 21], [16, 20]], [skin[1], skin[1], skin[1]]);
    r(15, h + 11, 6, 1, skin[0]); r(16, h + 12, 4, 1, skin[0]); r(18, h + 10, 2, 1, look.ghost ? skin[0] : 'f0967c');
    shape(h + 7, [[12, 14], [12, 14], [13, 14]], [skin[0], skin[1], skin[1]]); r(13, h + 8, 1, 1, skin[0]); // ear
    if (frame === 4) r(19, h + 9, 3, 1, eye); else { r(19, h + 7, 2, 1, eye); r(20, h + 8, 1, 2, eye); r(19, h + 8, 1, 2, iris); }
    r(21, h + 11, 1, 1, skin[0]);
    for (const [x, w, y] of [[15, 2, 5], [15, 1, 6], [18, 2, 5], [21, 1, 5]]) r(x, h + y, w, 1, hair[1]);
  } else {
    shape(h, [...cap, [9, 22], [9, 22], [9, 22], [9, 22], [9, 22], [10, 21], [10, 21]], hair);
    shape(h + 5, [...Array(6).fill([11, 20]), [12, 19], [13, 18]], [skin[1], skin[1], skin[1]]);
    r(20, h + 6, 1, 5, skin[0]); r(13, h + 12, 6, 1, skin[0]); both(10, h + 8, 1, 2, skin[1]); r(21, h + 8, 1, 2, skin[0]);
    for (const x of [12, 18]) if (frame === 4) r(x, h + 9, 2, 1, eye); else { r(x, h + 7, 2, 3, eye); r(x + (x === 12 ? 1 : 0), h + 9, 1, 1, iris); r(x + (x === 12 ? 0 : 1), h + 7, 1, 1, WHITE); }
    if (!look.ghost) { r(11, h + 10, 2, 1, 'f0967c'); r(19, h + 10, 2, 1, 'f0967c'); }
    r(15, h + 11, 2, 1, look.ghost ? '7f8bc0' : '9e4238');
    for (const [x, w, y] of [[11, 3, 5], [11, 1, 6], [15, 2, 5], [16, 1, 6], [19, 2, 5], [20, 1, 6]]) r(x, h + y, w, 1, hair[1]);
  }
  r(12, h + 1, 5, 1, hair[2]); r(10, h + 2, 4, 1, hair[2]); r(10, h + 3, 2, 1, hair[2]); r(19, h + 2, 3, 1, hair[0]); r(21, h + 1, 1, 5, hair[0]);

  // ---- Hair styles and hats ----
  if (look.spiky) for (const [x, y, w, c] of [[11, 0, 2, 1], [12, -1, 2, 1], [15, -1, 3, 1], [16, -2, 2, 1], [20, 0, 2, 1], [21, -1, 1, 1], [8, 3, 1, 1], [7, 5, 2, 1], [23, 2, 1, 0], [23, 5, 1, 0]]) r(x, h + y, w, 1, hair[c]);
  if (look.bun) { const x = side ? 7 : 13; shape(h - 4, [[x + 1, x + 4], [x, x + 5], [x, x + 5], [x, x + 5], [x + 1, x + 4]], hair); r(x + 1, h - 3, 2, 1, hair[2]); r(x + 1, h + 1, 5, 1, 'd05a4a'); }
  if (look.band) { r(9, h + 3, 14, 1, look.band); r(10, h + 2, 12, 1, look.band); r(11, h + 2, 4, 1, 'ffe08a'); }
  if (look.tail && up) { shape(h + 5, [[14, 17], [13, 18], [13, 18], [13, 18], [13, 18], [13, 18], [13, 18], [14, 18], [14, 17], [14, 17], [14, 17], [15, 16]], hair); r(14, h + 5, 4, 1, look.band); }
  if (look.tail && !up && !side) shape(h + 5, [[23, 24], [23, 25], [23, 26], [23, 26], [23, 26], [23, 26], [23, 25], [23, 25], [24, 25]], [hair[0], hair[1], hair[1]]);
  if (look.long) {
    if (up) { shape(h + 4, [...Array(9).fill([8, 23]), ...Array(5).fill([7, 24]), [8, 24], [8, 23], [9, 22]], hair); for (const [x, a, l] of [[11, 5, 12], [14, 7, 12], [18, 5, 13], [21, 8, 9]]) r(x, h + a, 1, l, hair[x === 11 ? 2 : 0]); both(10, h + 21, 3, 2, hair[0]); }
    else if (!side) { shape(h + 5, [[9, 10], [8, 10], [8, 10], [8, 10], [8, 10], [8, 10], [8, 11], [8, 11], [7, 10], [7, 10], [7, 10], [7, 9], [8, 9]], [hair[1], hair[1], hair[2]]); shape(h + 5, [[21, 22], [21, 23], [21, 23], [21, 23], [21, 23], [21, 23], [20, 23], [20, 23], [21, 24], [21, 24], [21, 24], [22, 24], [22, 23]], [hair[0], hair[1], hair[1]]); }
    else shape(h + 5, [[8, 14], [8, 14], [8, 12], [8, 12], [8, 13], [8, 14], [8, 14], [8, 13], [8, 12], [8, 12]], hair);
  }
  if (look.crown) { r(11, h + 1, 10, 1, 'd9a441'); for (const [x, t] of [[11, 1], [13, 2], [15, 3], [16, 3], [18, 2], [20, 1]]) r(x, h + 1 - t, 1, t, 'ffe08a'); r(15, h, 2, 2, 'e8505b'); }
  if (look.hat) { // salakot
    for (let i = 0; i < 9; i++) { const half = Math.round(1 + i * 1.35), rim = i % 3 === 2; r(16 - half, h - 3 + i, half * 2, 1, rim ? 'c08a40' : 'e2b45c'); r(16 - half, h - 3 + i, Math.ceil(half * 0.7), 1, rim ? 'e2b45c' : 'f8dc90'); r(16 + half - Math.floor(half * 0.5), h - 3 + i, Math.floor(half * 0.5), 1, 'a87434'); }
    r(5, h + 6, 22, 1, '8a5c2a'); r(15, h - 4, 2, 1, 'd05a4a');
  }
  cell.outline(INK);
}

function drawManananggal(out) {
  const SIZE = 96, M = 48, SKIN = ['a8644e', 'e2a07c', 'ffcfa8'], HAIR = ['150d1a', '2c1c34', '50385c'], CLOTH = ['5e1226', 'a02438', 'd84a50'], GOLD = 'f0c04a';
  const sheet = canvas(SIZE * 5, SIZE);
  for (let f = 0; f < 5; f++) {
    const c = sheet.cell(f * SIZE, 0, SIZE, SIZE), r = c.rect;
    const y = [0, -3, 3, 5, 1][f], lift = [0, 13, -9, -15, 3][f], warn = f === 1, bite = f === 2, tired = f === 3;
    // Wide bat wings: an arm bone, three finger bones and skin between them.
    for (const s of [-1, 1]) {
      const at = (x, py) => [M + s * x, py + y];
      const root = at(5, 38), wrist = at(23, 22 - lift * 0.7), low = at(6, 54);
      const tips = [at(46, 30 - lift), at(40, 52 - lift * 0.6), at(24, 62 - lift * 0.25)];
      const dips = [at(37, 40 - lift * 0.7), at(27, 51 - lift * 0.4), at(14, 53)];
      c.poly([root, wrist, tips[0], dips[0], tips[1], dips[1], tips[2], dips[2], low], '6a1730');
      c.poly([wrist, tips[0], dips[0]], 'b03040'); c.poly([wrist, dips[0], tips[1]], '8c2038');
      c.poly([wrist, tips[1], dips[1]], 'b03040'); c.poly([wrist, dips[1], tips[2]], '8c2038'); c.poly([wrist, tips[2], dips[2], root], '9c2a3c');
      for (const [a, b, w] of [[root, wrist, 3], [wrist, tips[0], 2], [wrist, tips[1], 2], [wrist, tips[2], 1]]) c.line(...a, ...b, w, '2e0c1c');
      c.line(wrist[0], wrist[1] - 1, wrist[0] + s * 2, wrist[1] - 6, 2, 'e8d8b8'); // thumb claw
    }
    // Long loose hair behind the body.
    c.poly([[M - 9, 24 + y], [M + 9, 24 + y], [M + 13, 50 + y], [M + 9, 60 + y], [M + 6, 53 + y], [M - 5, 53 + y], [M - 9, 62 + y], [M - 13, 50 + y]], HAIR[0]);
    // Body in a wrapped red top, narrow at the waist.
    r(M - 2, 34 + y, 5, 5, SKIN[0]);
    for (let i = 0; i < 24; i++) {
      const wide = i < 3 ? 6 + i : i < 10 ? 8 : i < 18 ? 8 - (i - 9) * 0.35 : 5 + (i - 17) * 0.3, w = Math.round(wide), yy = 37 + y + i, p = i < 4 ? SKIN : CLOTH;
      r(M - w, yy, w * 2, 1, p[1]); r(M - w, yy, 2, 1, p[2]); r(M + w - 3, yy, 3, 1, p[0]);
    }
    for (const dy of [41, 48]) r(M - 7, dy + y, 14, 1, GOLD);
    r(M - 5, 54 + y, 10, 1, GOLD);
    // The clean cut at the waist: torn cloth hangs from it, and there is nothing below.
    r(M - 7, 60 + y, 14, 2, '2a0a16'); r(M - 6, 60 + y, 12, 1, 'f07a68');
    for (const [x, len] of [[-7, 5], [-4, 2], [-1, 4], [2, 2], [5, 6]]) { r(M + x, 61 + y, 2, len, CLOTH[1]); r(M + x + 1, 61 + y, 1, len - 1, CLOTH[0]); }
    // Arms with long claws.
    for (const s of [-1, 1]) {
      const [ex, ey, hx, hy] = warn ? [15, 38, 19, 28] : bite ? [14, 48, 12, 60] : tired ? [11, 52, 12, 62] : [14, 48, 19, 56];
      c.limb(M + s * 8, 40 + y, M + s * ex, ey + y, 2.5, 2.1, SKIN); c.limb(M + s * ex, ey + y, M + s * hx, hy + y, 2.1, 1.8, SKIN);
      for (const k of [-2, 0, 2]) c.line(M + s * hx + k, hy + y, M + s * hx + k + s, hy + y + (warn ? -5 : 5), 1, 'f4e4c4');
    }
    // Head.
    const h = 20 + y;
    c.oval(M - 0.5, h + 7, 9, 9, HAIR[1]); r(M - 6, h + 5, 12, 9, SKIN[1]); r(M - 5, h + 14, 10, 1, SKIN[1]); r(M - 3, h + 15, 6, 1, SKIN[0]); r(M + 4, h + 6, 2, 8, SKIN[0]);
    r(M - 7, h + 3, 14, 3, HAIR[1]); for (const [x, n] of [[-7, 5], [-5, 2], [-2, 1], [2, 1], [4, 2], [6, 5]]) r(M + x, h + 5, 2, n, HAIR[1]);
    r(M - 5, h, 6, 1, HAIR[2]); r(M - 7, h + 2, 4, 1, HAIR[2]);
    for (const s of [-1, 1]) { const x = s < 0 ? M - 10 : M + 7; r(x, h + 6, 3, 24, HAIR[1]); r(x + (s < 0 ? 0 : 2), h + 8, 1, 18, s < 0 ? HAIR[2] : HAIR[0]); r(x + (s < 0 ? 0 : 1), h + 30, 2, 5, HAIR[1]); }
    for (const x of [M - 5, M + 2]) if (tired) r(x, h + 9, 3, 1, INK); else { r(x, h + 7, 3, 3, INK); r(x + 1, h + 8, 1, 2, 'ff5a3c'); r(x, h + 8, 1, 1, 'ffe08a'); }
    if (!tired) { r(M - 6, h + 6, 3, 1, HAIR[0]); r(M + 3, h + 6, 3, 1, HAIR[0]); }
    const open = bite ? 4 : warn ? 3 : 2;
    r(M - 3, h + 12, 6, open, '5e1226'); r(M - 3, h + 12, 1, bite ? 3 : 2, WHITE); r(M + 2, h + 12, 1, bite ? 3 : 2, WHITE); // fangs
    r(M + 5, h + 2, 3, 3, WHITE); r(M + 6, h + 3, 1, 1, GOLD); // sampaguita flower
    c.outline(INK);
  }
  sheet.save(out('manananggal'));

  // Her lower half, left standing. The same cloth, waist and size as the upper half. Second frame: just hit.
  const legs = canvas(64, 40);
  for (let f = 0; f < 2; f++) {
    const c = legs.cell(f * 32, 0, 32, 40), r = c.rect, sway = f * 2;
    for (const x of [10, 17]) { r(x, 30, 4, 7, SKIN[1]); r(x, 30, 1, 7, SKIN[2]); r(x + 3, 30, 1, 7, SKIN[0]); r(x - 1, 36, 6, 2, SKIN[1]); r(x - 1, 37, 6, 1, SKIN[0]); }
    for (let y = 6; y < 32; y++) {
      const k = (y - 6) / 26, w = Math.round(6 + Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.5) * 3.5), x = 16 - w + Math.round(sway * (1 - k));
      r(x, y, w * 2, 1, CLOTH[1]); r(x, y, 3, 1, CLOTH[2]); r(x + w * 2 - 5, y, 5, 1, CLOTH[0]); if (k > 0.2) r(x + w - 2, y, 1, 1, CLOTH[0]);
    }
    for (const y of [24, 29]) { r(7, y, 18, 1, GOLD); for (let x = 8; x < 24; x += 3) r(x, y + 1, 1, 1, GOLD); }
    c.oval(15.5 + sway, 6, 6.5, 2.4, 'f07a68'); c.oval(15.5 + sway, 6, 5.2, 1.5, '2a0a16'); r(10 + sway, 9, 12, 1, GOLD); // open waist, dark inside
    if (f) for (const [x, y] of [[4, 4], [27, 3], [15, 1]]) r(x, y, 2, 2, GOLD);
    c.outline(INK);
  }
  legs.save(out('manananggal-legs'));
}

export function drawPeople(out) {
  for (const [name, look] of Object.entries(LOOKS)) {
    const sheet = canvas(W * 5, H * 4);
    [['down'], ['side', true], ['side'], ['up']].forEach(([view, flip], row) => {
      for (let f = 0; f < 5; f++) person(sheet.cell(f * W, row * H, W, H), look, view, f, flip);
    });
    sheet.save(out(name));
  }
  drawManananggal(out);
}
