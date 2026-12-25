// People and the Manananggal, drawn pixel by pixel at game size.
// An adult is about 3.5 heads tall: head 12 pixels, body 12, legs 15. Children have shorter bodies and legs.
import { canvas } from './canvas.mjs';

const INK = '1f1522', WHITE = 'fffaf0';
const W = 32, H = 44, SOLE = 42;
const FAIR = ['b8704e', 'e8a878', 'ffd0a0'], TAN = ['8e5238', 'c4825a', 'e6ac7e'], PALE = ['9aa4cc', 'd4dcf4', 'f6f8ff'];

const LOOKS = {
  player: { skin: FAIR, hair: ['241a2c', '3e2f48', '65506e'], shirt: ['b9b2c4', 'eee8ec', 'ffffff'], legs: ['1f3a6e', '2f5ca6', '5588d0'], shoes: ['3a2018', '6b3e28', '96603c'], vest: ['4e2d24', '7a4a30', 'a56c40'], scarf: ['8f1f30', 'd2323c', 'f4695c'], spiky: true },
  'aling-rosa': { skin: FAIR, hair: ['6d6a86', 'a5a2bc', 'dcdaec'], shirt: ['23503f', '3f7d62', '6cb08d'], skirt: ['432c57', '6a4785', '9470b2'], shoes: ['3a2018', '6b3e28', '96603c'], shawl: ['b09058', 'e0cc98', 'fff3cf'], bun: true, body: 11, leg: 13 },
  'mang-tomas': { skin: TAN, hair: ['221612', '3d2a1c', '61432c'], shirt: ['4c6a2c', '7ba046', 'b0cd74'], legs: ['4b3421', '755637', '9c7a52'], shoes: ['5a3c22', '8c6238', 'b98a52'], shawl: ['a5a5b6', 'dedee8', 'ffffff'], hat: true },
  'aling-nena': { skin: FAIR, hair: ['17101e', '33243a', '5e4465'], shirt: ['9c4218', 'e06c28', 'ffa65c'], skirt: ['651a28', '96293b', 'c2505e'], shoes: ['3a2018', '6b3e28', '96603c'], apron: true, band: 'f2b63d', tail: true },
  totoy: { skin: TAN, hair: ['2a1a10', '54371f', '84603a'], shirt: ['1d4f86', '3a86c8', '8accf6'], legs: ['6c3018', 'a04a28', 'cc7446'], shoes: ['2c5c40', '4a9060', '7cc088'], shorts: true, spiky: true, body: 9, leg: 10 },
  'white-lady': { skin: PALE, hair: ['14121f', '272438', '454060'], shirt: ['a9b4da', 'dfe6fa', 'ffffff'], skirt: ['a9b4da', 'dfe6fa', 'ffffff'], long: true, gown: true, ghost: true },
  engkantada: { skin: ['c98a62', 'f4c298', 'ffe4c4'], hair: ['9a6420', 'd8a03a', 'ffe08a'], shirt: ['2a7a56', '52b482', 'b0f0c8'], skirt: ['2a7a56', '52b482', 'b0f0c8'], long: true, gown: true, crown: true },
};

/** view: 'down', 'side' (facing right) or 'up'. Frames: stand, step, other step, attack, blink. */
function person(cell, look, view, frame, flip) {
  const r = (x, y, w, h, c) => cell.rect(flip ? W - x - w : x, y, w, h, c);
  const { skin, hair, shirt, skirt, shoes, body: T = 12, leg: L = 14 } = look;
  const step = frame === 1 ? 1 : frame === 2 ? -1 : 0, bob = step && !look.gown ? 1 : 0;
  const side = view === 'side', up = view === 'up', hit = frame === 3;
  const hip = SOLE - L, top = hip - T + bob, h = top - 12; // hip line, shoulders, top of the head
  const pants = look.legs;

  // Long hair and ponytail that hang behind.
  if (look.long && !up) { if (side) { r(9, h + 5, 7, 20, hair[0]); r(10, h + 6, 3, 17, hair[1]); r(9, h + 25, 4, 2, hair[0]); } else { r(8, h + 5, 16, 17, hair[0]); r(9, h + 22, 3, 3, hair[0]); r(20, h + 22, 3, 3, hair[0]); r(8, h + 8, 2, 12, hair[1]); } }
  if (look.tail && side) { r(7, h + 4, 4, 3, hair[1]); r(6, h + 6, 4, 12, hair[0]); r(7, h + 7, 1, 9, hair[2]); r(8, h + 4, 1, 3, look.band); }

  // Legs, or a skirt with feet below it.
  const leg = (x, lift, lean, dark) => {
    const p = dark ? [pants[0], pants[0], pants[0]] : pants, s = dark ? [skin[0], skin[0], skin[0]] : skin;
    const n = L - 3 - lift;
    for (let i = 0; i < n; i++) {
      const dx = Math.round((lean * i) / n), c = look.shorts && i > n * 0.5 ? s : p;
      r(x + dx, hip + i, 4, 1, c[1]); r(x + dx + 3, hip + i, 1, 1, c[0]); r(x + dx, hip + i, 1, 1, c[2]);
    }
    const y = hip + n, dx = lean;
    r(x + dx, y, side ? 5 : 4, 3, shoes[1]); r(x + dx, y, 4, 1, shoes[2]); r(x + dx, y + 2, side ? 5 : 4, 1, shoes[0]);
  };
  if (skirt) {
    const end = look.gown ? SOLE - 1 - (look.ghost && frame === 4 ? 1 : 0) : SOLE - 3;
    if (!look.gown) for (const [x, k] of side ? [[13, step], [16, -step]] : [[12, step > 0 ? 1 : 0], [17, step < 0 ? 1 : 0]]) { r(x + (side ? k * 2 : 0), SOLE - 3, 4, side ? 3 : 3 - k, shoes[1]); r(x + (side ? k * 2 : 0), SOLE - 1 - (side ? 0 : k), 4, 1, shoes[0]); }
    for (let y = hip - 1; y < end; y++) {
      const k = (y - hip + 1) / (end - hip), wide = (side ? 4 : 5) + Math.round(k * (look.gown ? 3 : 2.4)), sway = Math.round(step * k);
      const x = 16 - wide + sway;
      r(x, y, wide * 2, 1, skirt[1]); r(x, y, 2, 1, skirt[2]); r(x + wide * 2 - 3, y, 3, 1, skirt[0]);
      if (k > 0.25) { r(x + wide - 1, y, 1, 1, skirt[0]); r(x + wide + (side ? 1 : 2), y, 1, 1, skirt[2]); }
    }
    if (look.gown) for (const x of [9, 13, 18, 21]) r(x, end, 2, 1, skirt[x === 21 ? 0 : 1]);
    else r(9 + (side ? 1 : 0) + step, end - 2, side ? 12 : 14, 1, skirt[2]);
  } else if (side) { leg(step ? 14 : 12, step ? 1 : 0, step * -4, true); leg(14, 0, step * 4, false); }
  else { leg(11, step > 0 ? 3 : 0, 0, false); leg(17, step < 0 ? 3 : 0, 0, false); r(15, hip, 2, 2, pants[0]); }

  // One arm: sleeve, forearm, hand.
  const arm = (x, y, len, [d, m, l], lit) => {
    const sleeve = look.gown ? len - 3 : Math.round(len * 0.45);
    r(lit ? x + 1 : x, y, 2, 1, m); r(x, y + 1, 3, sleeve - 1, m); r(lit ? x : x + 2, y + 1, 1, sleeve - 1, lit ? l : d); // round shoulder
    r(x, y + sleeve, 3, len - sleeve, skin[1]); r(lit ? x : x + 2, y + sleeve, 1, len - sleeve, lit ? skin[2] : skin[0]);
  };
  const reach = (x, y, len) => { r(x, y, 3, 3, shirt[1]); r(x, y, 3, 1, shirt[2]); r(x + 3, y, len - 3, 3, skin[1]); r(x + 3, y, len - 3, 1, skin[2]); r(x + 3, y + 2, len - 3, 1, skin[0]); };

  // Body.
  const bx = side ? 12 : 11, bw = side ? 8 : 10, tall = hip - top;
  r(14, top - 1, 4, 2, skin[0]);
  r(bx, top, bw, tall, shirt[1]); r(bx, top + 1, 1, tall - 1, shirt[2]); r(bx + bw - 2, top + 1, 2, tall - 1, shirt[0]);
  if (look.gown || look.apron) { r(bx, hip - 4, 1, 3, INK); r(bx + bw - 1, hip - 4, 1, 3, INK); } // waist
  if (!side && !up && !look.scarf) { r(14, top, 4, 1, skin[1]); r(15, top + 1, 2, 1, skin[1]); }
  if (look.vest) {
    const v = look.vest;
    if (up) { r(bx, top, bw, tall, v[1]); r(bx + 1, top, 1, tall, v[2]); r(bx + bw - 2, top, 2, tall, v[0]); }
    else if (side) { r(bx, top, 5, tall, v[1]); r(bx, top, 1, tall, v[2]); r(bx + 4, top, 1, tall, v[0]); }
    else { r(11, top, 3, tall, v[1]); r(11, top, 1, tall, v[2]); r(18, top, 3, tall, v[1]); r(20, top, 1, tall, v[0]); }
    r(bx, hip - 2, bw, 2, v[0]); if (!up) r(side ? 18 : 15, hip - 2, 2, 2, 'f0c04a');
  } else if (pants) { r(bx, hip - 1, bw, 1, pants[0]); if (!side && !up && !look.shorts) for (const y of [4, 7]) r(15, top + y, 1, 1, shirt[0]); }
  if (look.shorts) { r(bx, top + 4, bw, 1, shirt[2]); }
  if (look.apron && !up) { const a = side ? 15 : 12, w = side ? 6 : 8; r(a, top + 5, w, 18, 'f4e4c4'); r(a + w - 1, top + 5, 1, 18, 'cfb488'); r(a, top + 11, w, 1, 'cfb488'); r(a + 2, top + 15, w - 4, 3, 'dcc49a'); }
  if (look.apron && up) { r(11, hip - 2, 10, 1, 'f4e4c4'); r(14, hip - 3, 4, 3, 'f4e4c4'); r(15, hip, 1, 5, 'f4e4c4'); r(17, hip, 1, 4, 'cfb488'); }
  if (look.crown || look.ghost) r(bx, hip - 3, bw, 1, look.crown ? 'ffe08a' : shirt[0]);

  // Arms swing against the legs.
  const len = T;
  if (side) {
    if (hit) reach(15, top + 2, 11);
    else for (let i = 0; i < len; i++) {
      const dx = Math.round((-step * 3 * i) / len), sleeve = i < (look.gown ? len - 3 : len * 0.45), p = sleeve ? shirt : skin;
      r(13 + dx, top + 1 + i, 4, 1, p[1]); r(13 + dx, top + 1 + i, 1, 1, sleeve && look.vest ? shirt[2] : p[2]); r(16 + dx, top + 1 + i, 1, 1, p[0]);
      if (i === len - 1) r(13 + dx, top + 1 + i, 4, 1, skin[0]);
    }
  } else {
    arm(8, top + 1, len - (step > 0 ? 0 : step < 0 ? 2 : 0), shirt, true);
    if (hit && up) { r(21, top + 1, 3, 3, shirt[1]); r(22, top - 6, 3, 8, skin[1]); r(24, top - 6, 1, 8, skin[0]); }
    else if (hit) { r(21, top + 1, 3, 4, shirt[1]); r(20, top + 5, 3, 9, skin[1]); r(19, top + 12, 4, 3, skin[2]); r(19, top + 14, 4, 1, skin[0]); }
    else arm(21, top + 1, len - (step < 0 ? 0 : step > 0 ? 2 : 0), shirt, false);
    r(11, top + 2, 1, len - 4, look.vest ? look.vest[0] : shirt[0]); r(20, top + 2, 1, len - 4, look.vest ? look.vest[0] : shirt[0]);
  }
  const cloth = look.scarf ?? look.shawl;
  if (cloth) {
    const [d, m, l] = cloth;
    if (look.scarf) { r(bx, top - 1, bw, 3, m); r(bx, top - 1, bw - 3, 1, l); r(bx + bw - 3, top + 1, 3, 1, d); if (side) { r(16, top + 2, 4, 2, m); r(9, top, 3, 2, m); r(8, top + 1, 2, 3, d); } else if (!up) { r(13, top + 2, 6, 1, m); r(14, top + 3, 4, 1, m); r(15, top + 4, 2, 2, d); } else { r(13, top + 2, 6, 2, m); r(15, top + 4, 2, 1, d); } }
    else if (look.hat) { r(side ? 13 : 18, top, 3, 9, m); r(side ? 13 : 18, top, 1, 9, l); r(side ? 15 : 20, top + 1, 1, 8, d); r(bx + 1, top, bw - 2, 1, m); }
    else { for (let i = 0; i < 5; i++) { const w = side ? 10 : 16 - i * 2; r(16 - w / 2, top + i, w, 1, i === 4 ? d : m); r(16 - w / 2, top + i, 2, 1, l); } if (!up && !side) r(15, top + 5, 2, 2, 'd05a4a'); }
  }

  // Head. 12 wide, 12 tall.
  if (up) { r(11, h, 10, 12, hair[1]); r(10, h + 1, 12, 9, hair[1]); r(12, h + 1, 5, 2, hair[2]); r(10, h + 8, 12, 2, hair[0]); r(11, h + 10, 10, 1, hair[0]); r(13, h + 11, 6, 1, skin[0]); r(20, h + 3, 2, 6, hair[0]); }
  else {
    r(11, h, 10, 11, hair[1]); r(10, h + 1, 12, 8, hair[1]);
    if (side) {
      r(14, h + 4, 7, 7, skin[1]); r(15, h + 11, 5, 1, skin[0]); r(21, h + 7, 1, 2, skin[1]); r(13, h + 6, 2, 3, skin[1]); r(13, h + 7, 1, 1, skin[0]);
      r(14, h + 10, 6, 1, skin[0]); r(18, h + 4, 3, 1, skin[2]);
      if (frame === 4) r(18, h + 8, 2, 1, INK); else { r(18, h + 6, 2, 3, INK); r(19, h + 6, 1, 1, WHITE); }
      r(19, h + 10, 2, 1, skin[0]);
      r(14, h + 3, 7, 1, hair[1]); r(18, h + 4, 2, 1, hair[1]); r(15, h + 4, 2, 2, hair[1]); r(10, h + 7, 3, 3, hair[0]);
    } else {
      r(11, h + 4, 10, 7, skin[1]); r(12, h + 11, 8, 1, skin[0]); r(10, h + 6, 1, 3, skin[1]); r(21, h + 6, 1, 3, skin[0]); r(20, h + 5, 1, 6, skin[0]); r(12, h + 9, 1, 1, look.ghost ? skin[0] : 'f09a80'); r(19, h + 9, 1, 1, look.ghost ? skin[0] : 'f09a80');
      for (const x of [12, 18]) if (frame === 4) r(x, h + 8, 2, 1, INK); else { r(x, h + 6, 2, 3, look.ghost ? '33406e' : INK); r(x, h + 6, 1, 1, WHITE); }
      r(15, h + 10, 2, 1, look.ghost ? '7480ae' : 'a8483e');
      r(11, h + 3, 10, 2, hair[1]); r(11, h + 5, 1, 2, hair[1]); r(20, h + 5, 1, 2, hair[0]); r(14, h + 5, 2, 1, hair[1]); r(17, h + 4, 1, 1, skin[2]);
    }
    r(12, h + 1, 5, 1, hair[2]); r(11, h + 2, 2, 1, hair[2]); r(20, h + 2, 2, 3, hair[0]);
  }
  if (look.spiky) for (const [x, y, w] of [[12, -1, 3], [16, -1, 2], [19, -1, 2], [9, 3, 1], [22, 2, 1], [13, -2, 1]]) r(x, h + y, w, 1, hair[1]);
  if (look.bun) { const x = side ? 9 : 13; r(x, h - 4, 6, 4, hair[1]); r(x + 1, h - 5, 4, 1, hair[1]); r(x + 1, h - 4, 2, 2, hair[2]); r(x + 5, h - 3, 1, 3, hair[0]); r(x, h, 6, 1, 'd05a4a'); }
  if (look.band) { r(10, h + 2, 12, 1, look.band); r(11, h + 1, 3, 1, 'ffe08a'); }
  if (look.tail && up) { r(14, h + 5, 4, 14, hair[0]); r(15, h + 5, 1, 12, hair[2]); r(14, h + 6, 4, 1, look.band); }
  if (look.tail && !up && !side) { r(22, h + 5, 2, 10, hair[0]); r(22, h + 6, 1, 6, hair[1]); }
  if (look.long) {
    if (up) { r(9, h + 4, 14, 18, hair[1]); r(20, h + 4, 3, 18, hair[0]); r(10, h + 22, 3, 3, hair[1]); r(15, h + 22, 4, 2, hair[0]); for (const x of [11, 16]) r(x, h + 5, 1, 15, hair[2]); }
    else if (!side) { r(9, h + 4, 2, 15, hair[1]); r(21, h + 4, 2, 15, hair[0]); r(9, h + 6, 1, 9, hair[2]); }
  }
  if (look.crown) { r(11, h + 1, 10, 1, 'd9a441'); for (const [x, t] of [[11, 1], [13, 2], [15, 3], [16, 3], [18, 2], [20, 1]]) r(x, h + 1 - t, 1, t, 'ffe08a'); r(15, h, 2, 2, 'e8505b'); }
  if (look.hat) { // salakot
    for (let i = 0; i < 9; i++) { const w = 3 + Math.round(i * 2.4), x = 16 - Math.ceil(w / 2); r(x, h - 4 + i, w, 1, i % 3 === 2 ? 'c08a40' : 'e2b45c'); r(x, h - 4 + i, Math.ceil(w * 0.35), 1, i % 3 === 2 ? 'e2b45c' : 'f8dc90'); r(x + w - Math.floor(w * 0.25), h - 4 + i, Math.floor(w * 0.25), 1, 'a87434'); }
    r(5, h + 5, 22, 1, '8a5c2a'); r(15, h - 5, 2, 1, 'd05a4a');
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
