// The Tikbalang, Aswang and Manananggal. Original drawings; the concept image only gave the idea.
// Five frames each: 0 calm, 1 warning, 2 attack, 3 tired, 4 calm (second pose).
import { canvas, seeded } from './canvas.mjs';

const LEAF = '0d2a2c', INK = '1a1020', WHITE = 'fff8ea', GOLD = 'f7c64a';
const [CALM, WARN, ATTACK, TIRED] = [0, 1, 2, 3];
const SKIN = ['8a4a44', 'c47a5e', 'eba982', 'fbcfa4', 'ffe6c4'], HAIR = ['150e1c', '2a1e30', '423046', '5e4660', '80647c'];
// Faces are flatter than bodies, or they look like shiny balls.
const FACE = ['d99a78', 'f0b48c', 'fbcfa4', 'fbcfa4', 'ffe0ba'], BACK = ['150e1c', '1d1424', '2a1e30', '3a2a40', '4e3a52'];

/** Draws one part on its own sheet and outlines it, so parts stay readable where they overlap. */
function part(c, draw, ink = INK, S = 140) {
  const sheet = canvas(S, S), t = sheet.cell(0, 0, S, S);
  draw(t);
  if (ink) t.outline(ink);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4; if (sheet.px[k + 3]) c.dot(x, y, sheet.px.subarray(k, k + 3).toString('hex')); }
}
/** Points on a smooth curve through [x, y, half width]. */
function curve(points) {
  const all = [];
  if (points.length === 1) return points;
  for (let i = 0; i < points.length - 1; i++) for (let s = 0; s <= 1; s += 0.03) {
    const [a, b, d, e] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    all.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * s + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * s * s + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * s ** 3)));
  }
  return all;
}
/** Round body parts, lit from the top left. `strands` adds hair or fur lines. */
function flesh(t, shapes, ramp, strands = 0) {
  const best = new Map();
  for (const shape of shapes) for (const [x, y, w0] of curve(shape)) {
    const w = Math.max(0.5, w0);
    for (let v = Math.floor(y - w); v <= y + w; v++) for (let u = Math.floor(x - w); u <= x + w; u++) {
      const nx = (u - x) / w, ny = (v - y) / w, d = nx * nx + ny * ny;
      if (d > 1) continue;
      const z = Math.sqrt(1 - d) * w, key = v * 1000 + u, old = best.get(key);
      if (!old || z > old[0]) best.set(key, [z, -0.5 * nx - 0.65 * ny + 0.5 * Math.sqrt(1 - d)]);
    }
  }
  for (const [key, [, lit]] of best) {
    const v = Math.floor(key / 1000), u = key - v * 1000, line = strands ? (Math.sin(u * 1.7 + v * 0.45) * 0.5 + Math.sin(u * 0.75 - v * 0.3 + 1) * 0.6) * strands : 0;
    t.dot(u, v, ramp[Math.max(0, Math.min(4, Math.floor((lit + 0.55 + line) * 3.4)))]);
  }
}
const body = (c, shapes, ramp, strands, ink) => part(c, (t) => flesh(t, shapes, ramp, strands), ink);

/** A bat wing: an arm from shoulder to wrist, and skin stretched between long fingers. */
function wing(c, S, W, tips, root, [bone, boneLight, dark, mid, light, bright]) {
  const pull = (a, b, k) => Array.from({ length: 9 }, (_, i) => { const s = i / 8, m = [(a[0] + b[0]) / 2 * (1 - k) + W[0] * k, (a[1] + b[1]) / 2 * (1 - k) + W[1] * k]; return [0, 1].map((n) => (1 - s) ** 2 * a[n] + 2 * s * (1 - s) * m[n] + s * s * b[n]); });
  const ends = [...tips, root];
  part(c, (t) => {
    ends.slice(1).forEach((b, i) => {
      const a = ends[i], angle = ([x, y]) => Math.atan2(y - W[1], x - W[0]), a0 = angle(a);
      let turn = angle(b) - a0; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const shape = [W, ...pull(a, b, 0.42)], inside = canvas(100, 100), probe = inside.cell(0, 0, 100, 100);
      if (i === ends.length - 2) shape.push(S);
      probe.poly(shape, 'ffffff');
      for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) {
        if (!inside.px[(y * 100 + x) * 4 + 3]) continue;
        let s = angle([x, y]) - a0; s = Math.atan2(Math.sin(s), Math.cos(s)) / turn;
        const far = Math.hypot(x - W[0], y - W[1]) / Math.hypot(a[0] - W[0], a[1] - W[1]);
        const v = Math.sin(Math.PI * Math.max(0, Math.min(1, s * 0.85 + 0.05))) * 0.75 + far * 0.5 - (s > 0.7 ? 0.35 : 0) + Math.sin(s * 19) * 0.08;
        t.dot(x, y, v < 0.45 ? dark : v < 0.8 ? mid : v < 1.08 ? light : bright);
      }
    });
    for (const tip of tips) { t.line(...W, ...tip, 1, bone); }
  });
  part(c, (t) => { flesh(t, [[[...S, 2.2], [...W, 1.5]]], [bone, bone, boneLight, boneLight, bright]); });
  c.line(W[0], W[1] - 1, W[0] + (W[0] < S[0] ? 1 : -1), W[1] - 4, 1, WHITE);
}
const mirrored = (points) => points.map(([x, y]) => [-x, y]);

export function drawMonsters(out) {
  const creature = (name, size, draw) => {
    const img = canvas(size * 5, size);
    for (let f = 0; f < 5; f++) draw(img.cell(f * size, 0, size, size), f === 4 ? CALM : f, f === 4 ? 1 : 0);
    img.save(out(name), 48);
  };

  // ---- Tikbalang: tall, half man and half horse. It faces right ----
  const FUR = ['3a1c18', '5e2f22', '86482e', 'a8643c', 'c98a55'], FAR = ['28131a', '42211d', '5e3224', '78432d', '8f5638'], MANE = ['140c14', '21141e', '34212c', '4c3240', '6a4a58'], HOOF = ['15101a', '2a2230', '453a4c', '6a5c70', '8d7e92'];
  const horse = (c, X, Y, k, f, step) => { // head at any size, so the dialogue face matches the body
    const p = (x, y, r) => (r === undefined ? [X + x * k, Y + y * k] : [X + x * k, Y + y * k, r * k]), big = k > 1.4, open = f === WARN || f === ATTACK;
    const box = (x, y, w, h, color) => c.rect(Math.round(X + x * k), Math.round(Y + y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), color);
    const blow = f === ATTACK ? -6 : step * 2;
    body(c, [[p(-2, -8, 3), p(-9, -4, 4), p(-13 + blow, 6, 3.4), p(-13 + blow, 16, 0.6)], [p(-4, -4, 4), p(-10, 5, 4), p(-12 + blow, 15, 2.6), p(-10 + blow, 24, 0.5)]], MANE, 0.35);
    part(c, (t) => t.poly([p(4, -5), p(9, -14), p(10, -3)], FAR[3]));
    if (open) { body(c, [[p(4, 7, 4), p(12, 12, 2.8)]], FAR); part(c, (t) => t.poly([p(6, 5), p(16, 9), p(12, 12)], '6e1f28'), null); for (const x of [9, 11.5]) box(x, 8.5 + (x - 9) * 0.4, 1, 1.4, WHITE); }
    body(c, [[p(0, 0, 8), p(3, 1, 7.4), p(9, 4, 5.6), p(15, 7, 5)]], FUR, big ? 0.05 : 0);
    part(c, (t) => flesh(t, [[p(14.5, 7, 4.4), p(16, 8, 4)]], ['5b3430', '835048', 'a8746a', 'c99a8a', 'e6c0ac']), null); // soft nose
    box(17, 5.5, 1.6, 1.6, INK); if (!open) c.line(...p(9, 9.4), ...p(17, 10.4), big ? 2 : 1, '2a1218');
    if (open) for (const x of [10, 12.5, 15]) box(x, 9.6 + (x - 10) * 0.18, 1.2, 1.8, WHITE);
    if (f === TIRED) { box(4, 0, 5, 1, INK); box(5, 1, 3, 1, FUR[0]); }
    else { part(c, (t) => t.poly([p(3.4, -2), p(9.4, -0.4), p(8.4, 2.6), p(4.4, 2.2)], f === CALM ? 'f04a34' : 'ff6a3c'), INK); box(6, -0.4, 1.4, 1.8, f === ATTACK ? 'fff2a8' : 'ffd766'); c.line(...p(2.4, -3.6), ...p(9.6, -1.4), big ? 3 : 1, INK); }
    body(c, [[p(-4, -7, 3), p(1, -8, 2.4), p(5, -6, 1.6), p(6.5, -2.5 + step * 0.6, 0.4)]], MANE, 0.35); // forelock
    part(c, (t) => { t.poly([p(-2, -6), p(0.5, -17), p(5.5, -7)], FUR[3]); t.poly([p(0, -8), p(1.2, -13.5), p(3.6, -8)], 'c98a7a'); }); // near ear
    for (const d of [0, 3, 6]) c.line(...p(-6 - d * 0.5, -5 + d), ...p(-15 + blow - d * 0.3, 5 + d * 1.6), big ? 2 : 1, d === 3 ? 'ffe08a' : 'd9a441'); // the three golden hairs
  };
  creature('tikbalang', 80, (c, f, step) => {
    const lean = [0, -4, 7, 1][f], low = [step, 1, 4, 9][f], P = (x, y, r, k = 1) => [x + lean * k, y + low, r];
    const hip = [36, 50 + low * 0.7];
    const legs = f === ATTACK ? { near: [[27, 61, 4.4], [19, 64, 2.8], [14, 71, 2.5]], far: [[50, 58, 4.2], [51, 66, 2.6], [57, 72, 2.4]] } : { near: [[37, 61 + low / 2, 4.8], [30, 67 + low / 5, 2.8], [32, 73, 2.5]], far: [[49, 60 + low / 2, 4.2], [44, 67 + low / 5, 2.6], [47, 72, 2.4]] };
    const arms = [
      { near: [[25, 44], [30, 53]], far: [[57, 43], [59, 52]] }, { near: [[19, 32], [13, 20]], far: [[58, 29], [64, 17]] },
      { near: [[46, 47], [60, 47]], far: [[62, 37], [72, 32]] }, { near: [[26, 53], [31, 65]], far: [[55, 53], [56, 65]] },
    ][f];
    const leg = ([knee, hock, foot], x, ramp) => { body(c, [[[x, hip[1], 7], knee, hock, foot]], ramp); part(c, (t) => { t.poly([[foot[0] - 3, 73], [foot[0] + 3, 73], [foot[0] + 5, 78], [foot[0] - 3, 78]], HOOF[2]); t.rect(Math.round(foot[0] - 2), 73, 2, 4, HOOF[3]); }); body(c, [[[foot[0] - 1, foot[1] - 0.5, 2.8], [foot[0] + 1, foot[1], 2.4]]], MANE, 0.3); };
    const arm = ([[ex, ey], [hx, hy]], sx, ramp) => {
      body(c, [[P(sx, 34, 5), [ex, ey, 3.7], [hx, hy, 2.8]]], ramp);
      body(c, [[[hx, hy, 3.6]]], ramp);
      const up = f === WARN ? -1 : 1; for (const d of [-3, 0, 3]) if (f === ATTACK) c.rect(Math.round(hx + 3), Math.round(hy + d), 3, 1, WHITE); else c.rect(Math.round(hx + d), Math.round(up > 0 ? hy + 3 : hy - 5), 1, 3, WHITE);
    };
    body(c, [[[29, hip[1] - 2, 2], [18 - lean * 0.6, hip[1] - 1, 3.4], [12 - lean * 0.6 + step, hip[1] + 7, 3.4], [15 - lean * 0.8 + step * 2, hip[1] + 17, 0.6]]], MANE, 0.35);
    leg(legs.far, 41, FAR); arm(arms.far, 47, FAR);
    leg(legs.near, 34, FUR);
    body(c, [[[hip[0], hip[1], 8], P(37, 42, 8.4, 0.6), P(39, 36, 10.6)]], FUR, 0.07);
    part(c, (t) => flesh(t, [[P(43, 36, 5), [hip[0] + 4 + lean * 0.4, hip[1] - 7, 3.6]]], ['8f5638', 'a8643c', 'c98a55', 'dfb07a', 'efcb98']), null); // lighter chest
    c.rect(Math.round(43 + lean), 32 + Math.round(low), 1, 7, FUR[2]); c.rect(Math.round(40 + lean), 41 + Math.round(low), 6, 1, FUR[2]);
    part(c, (t) => { const y = Math.round(hip[1]); t.poly([[31, y + 2], [43, y + 2], [42, y + 13], [37, y + 15], [32, y + 12]], 'b43240'); t.rect(32, y + 4, 2, 8, 'e0524c'); for (let i = 0; i < 3; i++) t.rect(33 + i * 3, y + 9, 2, 2, GOLD); t.rect(27, y - 1, 19, 4, 'b43240'); t.rect(27, y - 1, 19, 1, 'f58a72'); for (let x = 28; x < 45; x += 4) t.rect(x, y + 1, 2, 1, GOLD); }); // woven cloth
    const hx = 43 + lean * 1.4, hy = [17, 17, 24, 22][f] + low;
    body(c, [[P(39, 34, 8), [(39 + lean + hx) / 2 - 1, (34 + low + hy) / 2, 6.8], [hx, hy + 1, 6.6]]], FUR, 0.07);
    horse(c, hx, hy, 1, f, step);
    arm(arms.near, 31, FUR);
  });
  const face = canvas(56, 56), fc = face.cell(0, 0, 56, 56);
  fc.rect(0, 0, 56, 56, '1b2947'); fc.rect(0, 40, 56, 16, '16213c');
  body(fc, [[[20, 62, 17], [21, 46, 12], [23, 32, 11]]], FUR, 0.07);
  horse(fc, 24, 26, 1.55, CALM, 0);
  face.save(out('portraits/tikbalang'), 32);

  /** Two wings around the middle. Points are for the right wing. */
  const wings = (c, X, Y, f, step, [S, W, tips, root], colors) => {
    const k = [0, 1, -0.5, -0.8][f] + step * -0.35;
    const move = ([x, y]) => [x * (f === TIRED ? 0.9 : 1), y - k * Math.max(0, x - 8) * 0.38];
    const [s, w, r] = [S, W, root].map(move), t = tips.map(move);
    for (const flip of [(q) => q, mirrored]) { const at = (q) => flip([q]).map(([x, y]) => [Math.round(X + x), Math.round(Y + y)])[0]; wing(c, at(s), at(w), t.map(at), at(r), colors); }
  };
  const claw = (c, x, y, side, f, color) => { for (const d of [0, 1, 2]) c.line(x + side * (d - 0.5) * 1.6, y + 2, x + side * (d * 1.8 + (f === ATTACK ? 0.5 : 0)), y + 5, 1, color); };

  // ---- Kapre: a huge, hairy and gentle tree giant with a thick cigar ----
  const SHAG = ['18111a', '2b2024', '40302e', '57443a', '766050'], SKIN_K = ['4a3026', '6b4735', '8a6148', 'a67b5c', 'c49a76'];
  const kapreHead = (c, X, Y, k, f) => {
    const p = (x, y, r) => [X + x * k, Y + y * k, r * k], q = (x, y) => [X + x * k, Y + y * k];
    const box = (x, y, w, h, color) => c.rect(Math.round(X + x * k), Math.round(Y + y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), color);
    body(c, [[p(0, -5, 13), p(0, 2, 14)], [p(-10, 4, 6), p(-13, 13, 4), p(-14, 19, 0.6)], [p(10, 4, 6), p(13, 13, 4), p(14, 19, 0.6)]], SHAG, 0.4);
    for (const s of [-1, 1]) body(c, [[p(s * 13, 1, 3.2)]], SKIN_K);
    body(c, [[p(0, -1, 9.5), p(0, 4, 9)]], ['6b4735', '8a6148', 'a67b5c', 'a67b5c', 'b98d68']);
    body(c, [[p(-7, 9, 4), p(0, 11, 5), p(7, 9, 4)], [p(0, 12, 5), p(0, 19, 2.6), p(1, 23, 0.5)]], SHAG, 0.4); // beard
    body(c, [[p(-9, -9, 4), p(0, -11, 4.6), p(9, -9, 4)]], SHAG, 0.4);
    body(c, [[p(0, 2, 2.6), p(0, 4, 3.4)]], SKIN_K); // wide nose
    for (const s of [-1, 1]) {
      if (f === TIRED) { box(s * 5 - 2, 0, 4, 1, INK); continue; }
      box(s * 5 - 2, -2.5, 4, 4, INK); box(s * 5 - 1, -1.5, 3, 3, f === CALM ? 'f7c64a' : 'ff7a3c'); box(s * 5, -1, 1.2, 1.8, INK); box(s * 5 - 1, -1.5, 1, 1, WHITE);
      c.line(...q(s * 2.4, f === CALM ? -4 : -3), ...q(s * 8, f === CALM ? -4.4 : -5.4), k > 1.3 ? 3 : 2, SHAG[0]); // heavy brow
    }
    box(-3.5, 8.4, 7, f === ATTACK ? 3 : 1, '2a1218'); if (f === ATTACK) box(-2, 8.4, 1.4, 1.4, WHITE);
    // A thick cigar. The tip glows brighter when Kapre is about to blow embers.
    body(c, [[p(3, 9, 1.5), p(11, 11.5, 1.8)]], ['4a2a18', '6e4226', '8f5a34', 'a8703f', 'c48a52']);
    const hot = f === WARN || f === ATTACK; part(c, (t) => { t.oval(...q(12.6, 12), (hot ? 2.8 : 1.9) * k, (hot ? 2.6 : 1.8) * k, 'e8562c'); t.oval(...q(12.8, 11.6), 1.2 * k, 1.2 * k, 'ffd766'); }, '5a1c18');
  };
  creature('kapre', 96, (c, f, step) => {
    const X = 45.5, y = [0, -2, 2, 7][f] + step, lean = f === ATTACK ? 3 : 0;
    for (const s of [-1, 1]) { body(c, [[[X + s * 9, 64 + y * 0.6, 8.4], [X + s * 13, 75 + y * 0.3, 7], [X + s * 12, 86, 6]]], SHAG, 0.35); body(c, [[[X + s * 10, 90, 3.6], [X + s * 17, 91, 3.2]]], SKIN_K); }
    body(c, [[[X + lean, 45 + y, 17], [X, 58 + y, 17], [X, 65 + y, 13]]], SHAG, 0.35);
    part(c, (t) => flesh(t, [[[X + lean, 47 + y, 8], [X, 57 + y, 9]]], SKIN_K, 0.08), null);
    part(c, (t) => { const b = Math.round(66 + y * 0.8); t.poly([[X - 7, b], [X + 7, b], [X + 6, b + 14], [X, b + 17], [X - 6, b + 14]], 'a02c38'); for (const d of [4, 9]) t.rect(X - 5, b + d, 11, 1, GOLD); t.rect(X - 4, b + 2, 1, 11, 'd9525a'); t.rect(X - 16, b - 3, 33, 5, '7c5a2c'); t.rect(X - 16, b - 3, 33, 1, 'c49a52'); for (let x = X - 14; x < X + 15; x += 5) t.rect(x, b - 1, 2, 2, GOLD); }); // cloth, and the belt from the stories
    for (const s of [-1, 1]) {
      const [e, h] = [[[23, 55], [25, 69]], [[25, 36], [24, 20]], [[27, 46], [35, 36]], [[21, 60], [22, 76]]][f];
      body(c, [[[X + s * 15 + lean, 40 + y, 7], [X + s * e[0], e[1] + y, 6], [X + s * h[0], h[1] + y, 5]]], SHAG, 0.35);
      body(c, [[[X + s * h[0], h[1] + y + (f === WARN ? -4 : 4), 5]]], SKIN_K);
      for (const d of [-3, 0, 3]) c.rect(Math.round(X + s * h[0] + d), Math.round(h[1] + y + (f === WARN ? -10 : 8)), 2, 2, SKIN_K[3]);
    }
    kapreHead(c, X + lean, 25 + y, 1, f);
  });
  const kapreFace = canvas(56, 56), kc = kapreFace.cell(0, 0, 56, 56);
  kc.rect(0, 0, 56, 56, '1b2947'); kc.rect(0, 40, 56, 16, '16213c');
  body(kc, [[[26, 62, 26]]], SHAG, 0.35);
  kapreHead(kc, 26, 25, 1.5, CALM);
  kapreFace.save(out('portraits/kapre'), 32);

  // ---- Siyokoy: a big merman with green scales, webbed hands, fins, and bulging eyes ----
  const SCALE = ['0d2c36', '16505a', '23807a', '46b092', '9be0b0'], FIN = ['5a1f3e', '943052', 'd0505e', 'f08a72', 'ffc09a'], PALE = ['6f9a8c', 'a4c8a4', 'd4e8bc', 'eef6d2', 'fffbe6'];
  const fan = (c, at, tips, S = 100) => part(c, (t) => { // a fin: skin between thin bones
    for (let i = 0; i < tips.length - 1; i++) { const m = [0, 1].map((k) => (tips[i][k] + tips[i + 1][k]) / 2 * 0.82 + at[k] * 0.18); t.poly([at, tips[i], m, tips[i + 1]], FIN[i % 2 ? 2 : 1]); }
    for (const tip of tips) t.line(...at, ...tip, 1, FIN[3]);
  }, INK, S);
  const siyokoyHead = (c, X, Y, k, f) => {
    const p = (x, y, r) => [X + x * k, Y + y * k, r * k], q = (x, y) => [X + x * k, Y + y * k];
    const box = (x, y, w, h, color) => c.rect(Math.round(X + x * k), Math.round(Y + y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), color);
    const up = f === WARN ? 5 : f === TIRED ? -5 : 0;
    fan(c, q(0, -4), [q(-12, -12 - up), q(-7, -19 - up), q(0, -22 - up), q(7, -19 - up), q(12, -12 - up)]);
    for (const s of [-1, 1]) fan(c, q(s * 10, 1), [q(s * 18, -9 - up), q(s * 22, -1 - up * 0.5), q(s * 19, 7)]);
    for (const [x, e, d] of [[-7, -11, 19], [-2.5, -4, 23], [2.5, 4, 22], [7, 11, 18]]) body(c, [[p(x, 9, 2.4), p(x * 1.2, 14, 2), p(e, d, 0.8)]], SCALE); // short tentacles, like a beard
    body(c, [[p(0, -3, 11.5), p(0, 4, 12)]], SCALE);
    part(c, (t) => { for (let j = -11; j < 1; j += 3) for (let i = -8; i < 9; i += 4) t.rect(Math.round(X + (i + (j & 1 ? 2 : 0)) * k), Math.round(Y + (j - 2) * k), Math.max(1, Math.round(k)), 1, SCALE[1]); }, null);
    body(c, [[p(-6, 9, 4.4), p(0, 10, 4.8), p(6, 9, 4.4)]], PALE);
    const open = f === ATTACK ? 5 : f === WARN ? 3 : 1.4;
    part(c, (t) => { t.rect(Math.round(X - 8 * k), Math.round(Y + 5 * k), Math.round(16 * k), Math.max(2, Math.round(open * k)), '2a0f22'); for (let x = -7; x < 8; x += 3) { t.rect(Math.round(X + x * k), Math.round(Y + 5 * k), Math.max(1, Math.round(k)), Math.max(1, Math.round(2 * k)), WHITE); } });
    for (const s of [-1, 1]) { // bulging eyes on the sides of the head
      body(c, [[p(s * 7, -3, 5)]], f === TIRED ? SCALE : ['b87a1c', 'f0b83c', 'ffe27a', 'fff2b0', 'fffbe0']);
      if (f === TIRED) box(s * 7 - 3, -3, 6, 1, INK); else { box(s * 7 - 1 + (f === ATTACK ? 0 : 0), -6, 2, 6, INK); box(s * 7 - 3, -6, 1.4, 1.4, WHITE); }
    }
    for (const s of [-1, 1]) box(s * 2 - 0.5, 1, 1, 1, SCALE[0]);
  };
  creature('siyokoy', 96, (c, f, step) => {
    const X = 47, y = [2, 0, 4, 9][f] + step;
    // Webbed feet and strong legs.
    for (const s of [-1, 1]) {
      fan(c, [X + s * 11, 86], [[X + s * 4, 93], [X + s * 11, 94], [X + s * 18, 93], [X + s * 23, 90]]);
      body(c, [[[X + s * 8, 64 + y * 0.6, 8], [X + s * 13, 74 + y * 0.3, 6.4], [X + s * 11, 86, 4.4]]], SCALE);
      fan(c, [X + s * 15, 72 + y * 0.3], [[X + s * 21, 68 + y * 0.3], [X + s * 22, 75], [X + s * 17, 81]]);
    }
    body(c, [[[X, 44 + y, 16], [X, 56 + y, 13.5], [X, 64 + y, 12]]], SCALE);
    part(c, (t) => { flesh(t, [[[X, 47 + y, 8], [X, 60 + y, 7.4]]], PALE); }, null);
    for (let i = 0; i < 5; i++) c.rect(X - 6, 46 + y + i * 4, 13, 1, PALE[1]);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) c.line(X + s * 11, 41 + y + i * 3, X + s * 14, 40 + y + i * 3, 1, FIN[1]); // gills
    part(c, (t) => { const b = Math.round(66 + y * 0.8); for (let i = -7; i <= 7; i++) { const len = 9 + ((i * 7 + 70) % 5); t.rect(X + i * 2, b, 2, len, i % 3 ? '2f7a3a' : '58a848'); } t.rect(X - 15, b - 2, 31, 4, '7c5a2c'); t.rect(X - 15, b - 2, 31, 1, 'c49a52'); for (const x of [-11, -4, 3, 10]) { t.oval(X + x, b, 2.4, 2, 'f0cabc'); t.dot(X + x, b - 1, WHITE); } }); // seaweed and shells
    for (const s of [-1, 1]) {
      const [e, h] = [[[22, 54], [25, 67]], [[25, 38], [23, 22]], [[27, 45], [36, 37]], [[20, 60], [21, 76]]][f], hx = X + s * h[0], hy = h[1] + y;
      const down = f === WARN ? -1 : 1;
      fan(c, [X + s * e[0], e[1] + y], [[X + s * (e[0] + 9), e[1] + y - 6], [X + s * (e[0] + 11), e[1] + y + 2], [X + s * (e[0] + 5), e[1] + y + 8]]);
      fan(c, [hx, hy + 2 * down], [[hx - 6, hy + 9 * down], [hx - 1, hy + 12 * down], [hx + 4, hy + 11 * down], [hx + 8, hy + 7 * down]]);
      body(c, [[[X + s * 14, 41 + y, 6.4], [X + s * e[0], e[1] + y, 5], [hx, hy, 4]]], SCALE);
    }
    // The stolen Moon Stone hangs on his chest.
    c.line(X - 10, 37 + y, X, 50 + y, 1, 'c49a52'); c.line(X + 10, 37 + y, X, 50 + y, 1, 'c49a52');
    part(c, (t) => { t.oval(X, 52 + y, 4.4, 4.4, 'b8c8f4'); t.oval(X - 1, 51 + y, 2.6, 2.6, 'f4f8ff'); }, '3a4a7c');
    siyokoyHead(c, X, 24 + y, 1, f);
  });
  const siyokoyFace = canvas(56, 56), sc = siyokoyFace.cell(0, 0, 56, 56);
  sc.rect(0, 0, 56, 56, '1b2947'); sc.rect(0, 40, 56, 16, '16213c');
  body(sc, [[[28, 66, 24]]], SCALE);
  siyokoyHead(sc, 28, 29, 1.3, CALM);
  siyokoyFace.save(out('portraits/siyokoy'), 32);

  // ---- Bakunawa: the sea serpent that eats moons. It flies in long curves and faces right ----
  const SEA = ['141a3c', '24306a', '3a4f9c', '5c80c8', '9cc4ec'], UNDER = ['7a6a9c', 'b09cc8', 'd8c4e0', 'f0e0ec', 'fffaf4'], FINS = ['7a2450', 'c03c64', 'f0745c', 'ffc070'];
  const bakuHead = (c, x, y, open, f, k = 1) => { // `open` moves the jaws apart
    const at = (a, b) => [x + a * k, y + b * k], R = (a, b, w, h, col) => c.rect(Math.round(x + a * k), Math.round(y + b * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), col);
    for (const [tips, root] of [[[[-26, -20], [-31, -9], [-28, 2], [-22, 10]], [-7, -1]]]) part(c, (t) => { // the frill behind the head
      t.poly([at(...root), ...tips.flatMap((p, i) => (i ? [at((p[0] + tips[i - 1][0]) / 2 + 6, (p[1] + tips[i - 1][1]) / 2), at(...p)] : [at(...p)])), at(-4, 9)], FINS[1]);
      for (const p of tips) t.line(...at(...root), ...at(p[0] * 0.92, p[1] * 0.92), 1, FINS[3]);
    }, FINS[0]);
    for (const [a, b] of [[-9, -1], [-3, 1]]) body(c, [[[...at(a, -9), 3.2 * k], [...at(a - 9, -19 + b), 2.2 * k], [...at(a - 11, -28 + b), 0.8]]], ['8a5a2c', 'b8843c', 'e0b45c', 'f8dc8c', 'fff4c8']); // horns
    body(c, [[[...at(-6, 6), 7 * k], [...at(8, 9 + open * 0.8), 5 * k], [...at(22, 7 + open), 2.6 * k]]], SEA);
    if (open > 2) { part(c, (t) => t.poly([at(-2, 2), at(24, -1 - open * 0.3), at(22, 6 + open), at(0, 9)], '8c2448'), '40102c'); c.oval(...at(4, 5 + open * 0.3), 5 * k, 4 * k, 'cfe0ff'); c.oval(...at(3, 4 + open * 0.3), 3 * k, 2.4 * k, 'ffffff'); } // moonlight in its throat
    body(c, [[[...at(-8, -1), 9.5 * k], [...at(6, -2 - open * 0.35), 7.4 * k], [...at(18, 0 - open * 0.7), 5 * k], [...at(25, 0 - open * 0.8), 3.4 * k]]], SEA, 0.12);
    for (let i = 0; i < 5; i++) R(6 + i * 4.4, 4 - open * (0.32 + i * 0.09), 2, i % 2 ? 3 : 4, WHITE);
    if (open > 2) for (let i = 0; i < 4; i++) R(8 + i * 4, 3 + open * (0.72 + i * 0.04), 2, 3, WHITE);
    R(24, -4 - open * 0.8, 2, 1, INK);
    for (const s of [0, 1]) for (let i = 0; i < 14; i++) c.dot(...at(22 + Math.sin(i * 0.35 + s) * 5 + i * 0.4, 3 - open * 0.7 + i * (s ? 1.5 : -1.1) + (s ? open : 0)), FINS[2 + (i > 7 ? 1 : 0)]); // whiskers
    part(c, (t) => t.oval(...at(1, -7), 5 * k, 4.4 * k, SEA[3]));
    if (f === TIRED) R(-2, -7, 7, 1, INK); else { c.oval(...at(2, -7), 3.8 * k, 3.4 * k, f === CALM ? 'ffe28a' : 'ff9a4c'); R(2, -10, 1.4, 6, INK); R(0, -9, 1, 1, WHITE); }
    part(c, (t) => t.line(...at(-4, -12), ...at(6, -10), 2, SEA[1]), null);
  };
  creature('bakunawa', 128, (c, f, step) => {
    const w = step * 3;
    // The body as one long curve from the tail to the neck, and where the head is.
    const [path, head, open] = [
      [[[8, 34, 1.6], [16, 50 + w, 5], [34, 58 - w, 8], [46, 44, 9.6], [38, 26 + w, 10], [22, 34, 10], [24, 66, 11.6], [48, 88 - w, 12.6], [72, 84, 12], [82, 66 + w, 11], [84, 52, 10]], [88, 42 + w], 1.5],
      [[[10, 60, 1.6], [18, 74, 5], [36, 78, 8], [48, 62, 9.6], [38, 46, 10], [22, 54, 10], [22, 86, 11.6], [44, 104, 12.6], [66, 98, 12], [70, 74, 11], [70, 46, 10]], [78, 34], 15],
      [[[4, 40, 1.6], [12, 56, 5], [26, 62, 8], [38, 50, 9.6], [30, 36, 10], [16, 46, 10], [18, 72, 11.6], [40, 84, 12.6], [60, 74, 12], [76, 68, 11], [86, 68, 10]], [94, 67], 10],
      [[[8, 66, 1.6], [16, 80, 5], [32, 86, 8], [44, 74, 9.6], [34, 62, 10], [20, 72, 10], [20, 98, 11.6], [44, 110, 12.6], [66, 106, 12], [80, 108, 11], [88, 110, 10]], [96, 111], 0.5],
    ][f];
    const all = curve(path), n = all.length, side = (i) => { const [a, b] = [all[Math.max(0, i - 2)], all[Math.min(n - 1, i + 2)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
    // Tail fin.
    part(c, (t) => { const [x, y] = all[0]; for (const [a, b] of [[-7, -12], [1, -15], [9, -11]]) t.poly([[x - 2, y + 4], [x + a, y + b], [x + 4, y + 4]], FINS[a < 0 ? 1 : 2]); }, FINS[0]);
    const wingAt = (i, len, up) => { // fins like wings, two pairs
      const [x, y] = all[Math.floor(i * n)], lift = up + (f === WARN ? -10 : f === ATTACK ? 5 : f === TIRED ? 16 : step * 6);
      const tips = [[-len * 0.5, -len + lift], [-len * 0.95, -len * 0.62 + lift], [-len * 1.05, -len * 0.16 + lift], [-len * 0.8, len * 0.2 + lift * 0.6]];
      part(c, (t) => {
        t.poly([[x + 5, y - 3], ...tips.flatMap(([a, b], k) => (k ? [[x + (a + tips[k - 1][0]) * 0.4, y + (b + tips[k - 1][1]) * 0.4], [x + a, y + b]] : [[x + a, y + b]])), [x - 5, y + 5]], FINS[1]);
        tips.forEach(([a, b], k) => { t.line(x, y, x + a * 0.96, y + b * 0.96, 1, FINS[3]); t.line(x, y + 2, x + a * 0.6 - 2, y + b * 0.6 + 3, 2, FINS[k % 2 ? 2 : 1]); });
      }, FINS[0]);
    };
    wingAt(0.36, 25, 4);
    // Coils in order, so the front lies over the back. Each piece has its own fins, scales and belly.
    const pieces = 9;
    for (let k = 0; k < pieces; k++) {
      const from = Math.floor((k / pieces) * n), to = Math.min(n, Math.floor(((k + 1.25) / pieces) * n));
      part(c, (t) => { for (let i = from; i < to; i += 9) { const [x, y, r] = all[i], [a, b] = side(i); if (r > 3) t.poly([[x + a * r * 0.7 - b * 5, y + b * r * 0.7 + a * 5], [x + a * (r + 7), y + b * (r + 7)], [x + a * r * 0.7 + b * 5, y + b * r * 0.7 - a * 5]], FINS[2]); } }, FINS[0]);
      part(c, (t) => {
        flesh(t, all.slice(from, to).map((p) => [p]), SEA);
        for (let i = from; i < to; i += 2) { const [x, y, r] = all[i], [a, b] = side(i); if (r > 4) for (let q = 0.45; q <= 0.95; q += 0.1) t.dot(x - a * r * q, y - b * r * q, UNDER[q < 0.55 ? 1 : i % 8 < 2 ? 1 : b < 0 ? 3 : 2]); }
        for (let i = from; i < to; i += 6) { const [x, y, r] = all[i], [a, b] = side(i); if (r > 5) for (const q of [0.05, 0.45]) { t.dot(x + a * r * q, y + b * r * q, SEA[4]); t.dot(x + a * r * q + 1, y + b * r * q + 1, SEA[1]); } }
      }, k === pieces - 1 ? null : INK);
    }
    wingAt(0.86, 24, 2);
    bakuHead(c, head[0], head[1], open, f);
  });
  const bakuFace = canvas(56, 56), bc = bakuFace.cell(0, 0, 56, 56);
  bc.rect(0, 0, 56, 56, '141a38'); bc.oval(40, 14, 9, 9, 'f4f0d0'); bc.oval(38, 12, 7, 7, 'fffdf0'); bc.rect(0, 44, 56, 12, '10142c');
  body(bc, [[[4, 62, 14], [14, 48, 12], [22, 38, 11]]], SEA); bakuHead(bc, 27, 33, 1.5, CALM, 0.95);
  bakuFace.save(out('portraits/bakunawa'), 32);

  // ---- Buwaya: a very old crocodile. In the water only its eyes, nose and back show. It faces right ----
  const HIDE = ['1c2a1e', '34482c', '55683a', '7c8c4c', 'a8b46c'], BELLY = ['8a7a4c', 'b4a268', 'd8c88c', 'ece0ac', 'fbf4cc'];
  const spear = (c, x, y) => { c.line(x, y, x - 9, y - 19, 3, INK); c.line(x, y, x - 9, y - 19, 1, 'c08548'); c.rect(x - 13, y - 23, 5, 4, 'a02c38'); c.rect(x - 2, y - 3, 4, 3, 'aeb2c4'); };
  const crocHead = (c, hx, hy, open, f) => {
    // Lower jaw, mouth, then the long upper jaw.
    body(c, [[[hx - 4, hy + 5, 7], [hx + 10, hy + 7 + open * 0.8, 4.6], [hx + 25, hy + 6 + open, 3]]], HIDE, 0.2);
    if (open > 2) part(c, (t) => t.poly([[hx, hy + 2], [hx + 25, hy - open * 0.3], [hx + 24, hy + 4 + open], [hx + 2, hy + 6]], 'a83a48'), '5a1c2c');
    body(c, [[[hx - 5, hy, 8.4], [hx + 9, hy - open * 0.35, 5.4], [hx + 24, hy + 1 - open * 0.9, 3.8]]], HIDE, 0.25);
    for (let i = 0; i < 6; i++) { const x = hx + 5 + i * 3.6; c.rect(Math.round(x), Math.round(hy + 4 - open * (0.25 + i * 0.09)), 2, 3, WHITE); if (open > 2) c.rect(Math.round(x), Math.round(hy + 2 + open * (0.75 + i * 0.03)), 2, 2, WHITE); }
    c.rect(Math.round(hx + 24), Math.round(hy - 3 - open * 0.9), 2, 1, INK);
    part(c, (t) => t.oval(hx - 1, hy - 8, 4.6, 4.2, HIDE[3]));
    if (f === TIRED) c.rect(hx - 4, hy - 8, 6, 1, INK); else { c.oval(hx, hy - 8, 3, 2.8, f === CALM ? 'f7c64a' : 'ff8a3c'); c.rect(hx, hy - 10, 1, 5, INK); c.dot(hx - 1, hy - 10, WHITE); }
    for (const [x, y] of [[-9, 3], [-7, 7], [4, 0], [10, 0], [15, 0]]) c.rect(hx + x, Math.round(hy + y - open * 0.3), 2, 1, HIDE[1]); // old skin
  };
  const ridge = (c, points) => { for (const [x, y, h] of points) part(c, (t) => t.poly([[x - 4, y + 3], [x, y - h], [x + 4, y + 3]], HIDE[2])); };
  creature('buwaya', 96, (c, f, step) => {
    if (f === CALM) { // under the water
      const y = 60 + step;
      ridge(c, [[16, y + 4, 4], [25, y + 2, 7], [34, y, 9], [43, y + 1, 8], [51, y + 3, 6]]);
      spear(c, 36, y - 2);
      part(c, (t) => { t.oval(63, y - 1, 7, 6, HIDE[2]); t.oval(61, y - 4, 4, 3, HIDE[3]); t.oval(83, y + 3, 5, 3.4, HIDE[2]); });
      c.oval(64, y - 3, 3, 2.6, 'f7c64a'); c.rect(64, y - 5, 1, 5, INK); c.rect(84, y + 1, 2, 1, INK);
      for (const [x, w, d] of [[14, 9, 7], [36, 16, 6], [63, 10, 6], [84, 7, 7]]) { c.oval(x, y + d, w, 2.4, '3a8486'); c.oval(x, y + d + 0.6, w - 2, 1.4, '8fdcc4'); }
      for (const [x, d] of [[74, -4], [77, -8 - step * 2], [73, -12]]) { c.oval(x, y + d, 1.6, 1.6, '8fdcc4'); c.dot(x, y + d - 1, 'e6fff4'); }
      return;
    }
    const y = [0, -4, 0, 8][f], go = f === ATTACK ? 4 : 0;
    body(c, [[[36 + go, 66 + y, 11], [18, 72 + y * 0.6, 8], [7, 66 + y, 4.6], [5, 54 + y, 2]]], HIDE, 0.25); // tail
    const leg = (x, d) => { body(c, [[[x, 68 + y, 6], [x + d, 78 + y * 0.4, 4.4], [x + d + 3, 85, 3]]], HIDE); part(c, (t) => { for (const k of [0, 3, 6]) t.rect(x + d + k, 86, 2, 3, WHITE); }); };
    leg(32, -4); leg(55 + go, 2);
    body(c, [[[28, 67 + y, 11], [42 + go, 63 + y, 14], [56 + go, 60 + y, 11]]], HIDE, 0.25);
    part(c, (t) => flesh(t, [[[30, 76 + y, 3.4], [43 + go, 75 + y, 4], [56 + go, 69 + y, 3.4]]], BELLY), null);
    leg(38, -6); leg(60 + go, 3);
    ridge(c, [[12, 63 + y, 5], [20, 61 + y, 7], [29, 56 + y, 8], [38 + go, 51 + y, 9], [47 + go, 49 + y, 9], [55 + go, 50 + y, 7]]);
    spear(c, 36 + go, 52 + y);
    crocHead(c, 63 + go, [0, 50, 57, 64][f] + y, [0, 14, 7, 0.5][f], f);
  });
  const crocFace = canvas(56, 56), cc = crocFace.cell(0, 0, 56, 56);
  cc.rect(0, 0, 56, 56, '1b2947'); cc.rect(0, 40, 56, 16, '16213c');
  body(cc, [[[6, 56, 20], [20, 40, 12]]], HIDE, 0.25); crocHead(cc, 23, 33, 1, CALM);
  for (const x of [25, 31, 37]) cc.rect(x, 44, 1, 4, 'd8d0b0'); // a thin, old beard of moss
  crocFace.save(out('portraits/buwaya'), 32);

  // ---- Berberoka: a swamp ogre, swollen with the water it drank ----
  creature('berberoka', 96, (c, f, step) => {
    const MOSS = ['16282c', '244844', '3a6e5c', '5c9a74', '94c890'], WET = ['1c4a6c', '2a74a0', '48a8cc', '8cdcec', 'd8fafc'];
    const X = 47, y = [2, -1, 3, 9][f] + step, fat = f === WARN ? 4 : f === TIRED ? -4 : 0;
    for (const s of [-1, 1]) { body(c, [[[X + s * 13, 72, 8], [X + s * 15, 84, 7]]], MOSS, 0.3); part(c, (t) => t.ball(X + s * 17, 89, 8, 3.6, [MOSS[1], MOSS[2], MOSS[4]])); }
    body(c, [[[X, 46 + y, 17], [X, 60 + y, 23 + fat]]], MOSS, 0.3);
    part(c, (t) => { flesh(t, [[[X, 61 + y, 17 + fat]]], WET); for (const [x, d] of [[-8, 4], [5, 8], [9, -3]]) { t.oval(X + x, 62 + y + d + step, 2, 2, WET[4]); } t.poly([[X - 4, 56 + y], [X + 5, 53 + y], [X + 5, 59 + y]], 'f0a04c'); t.oval(X, 56 + y, 4, 2.4, 'f0a04c'); t.dot(X - 2, 55 + y, INK); }, MOSS[0]); // a round belly full of water, with a small fish
    for (const s of [-1, 1]) {
      const [e, h] = [[[27, 56], [27, 70]], [[25, 46], [14, 40]], [[30, 48], [38, 44]], [[25, 64], [26, 78]]][f];
      body(c, [[[X + s * 17, 42 + y, 7.6], [X + s * e[0], e[1] + y, 6.4], [X + s * h[0], h[1] + y, 6]]], MOSS, 0.3);
      for (const k of [-3, 0, 3]) body(c, [[[X + s * h[0] + k, h[1] + y + 5, 2.2]]], MOSS);
    }
    const hy = 27 + y; // a wide head, almost without a neck
    body(c, [[[X - 5, hy, 12], [X + 5, hy, 12]]], MOSS, 0.2);
    for (let i = -4; i <= 4; i++) part(c, (t) => t.limb(X + i * 3.2, hy - 9, X + i * 4.6, hy - 1 + (i % 2 ? 4 : 0) - (Math.abs(i) < 2 ? 5 : 0), 2, 0.8, ['1f5a34', '3f8a44', '8cc45a']), LEAF); // water weeds as hair
    for (const s of [-1, 1]) { part(c, (t) => t.oval(X + s * 6.5, hy, 4, 3.6, f === TIRED ? MOSS[2] : 'f4f0b0')); if (f === TIRED) c.rect(X + s * 6.5 - 3, hy, 6, 1, INK); else c.rect(Math.round(X + s * 6 - 1), hy - 1, 2, 3, f === CALM ? INK : 'b02838'); }
    part(c, (t) => t.oval(X, hy + 8, f === ATTACK ? 6 : 8, f === ATTACK ? 5 : f === WARN ? 1.6 : 2.4, '14202c'));
    if (f === ATTACK) for (const [x, d] of [[0, 10], [-4, 13], [4, 14]]) c.oval(X + x, hy + d, 2, 2.4, WET[3]); else for (const x of [-6, 5]) c.rect(X + x, hy + 6, 2, 4, WHITE);
  });

  // ---- Alimango: a mud crab as big as a dog. Its shell stops the sword until it is tired ----
  creature('alimango', 64, (c, f, step) => {
    const SH = ['2c2a3c', '4a4a5c', '6e7068', 'a09a70', 'd8cc94'], CL = ['4a1c30', '8a2f38', 'c8503c', 'ec8450', 'ffc488'], LG = ['3a2a3a', '64465a', '92685e', 'c0926e', 'e8c490'];
    const X = 31.5, y = [0, -2, 1, 5][f] + step;
    for (const s of [-1, 1]) for (const [i, a] of [[0, 0], [1, 1], [2, 0]]) body(c, [[[X + s * 14, 40 + y + i * 3, 2.4], [X + s * (24 - i), 38 + y + i * 5 - (a ? step * 2 : 0), 2], [X + s * (27 - i * 2), 51 + i * 3, 0.8]]], LG);
    body(c, [[[X - 9, 41 + y, 9.5], [X + 9, 41 + y, 9.5]]], SH);
    body(c, [[[X - 9, 38 + y, 9], [X, 36.5 + y, 10], [X + 9, 38 + y, 9]]], SH, 0.12);
    part(c, (t) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) t.poly([[X + s * (13 + i * 1.6), 31 + y + i * 3], [X + s * (18 + i * 1.4), 29 + y + i * 3], [X + s * (14.6 + i * 1.6), 35 + y + i * 3]], SH[3]); }, INK);
    for (const [x, v] of [[-7, 33], [7, 33], [0, 31]]) c.oval(X + x, v + y, 2.4, 1.4, SH[4]);
    c.line(X - 8, 40 + y, X + 8, 40 + y, 1, SH[1]);
    for (const s of [-1, 1]) { // eyes on stalks
      const ey = f === TIRED ? 32 : 24; part(c, (t) => t.limb(X + s * 4, 32 + y, X + s * 5, ey + y + 3, 1.2, 1.2, [LG[1], LG[2], LG[3]]));
      part(c, (t) => t.oval(X + s * 5, ey + y, 3, 3.2, f === TIRED ? LG[2] : f === CALM ? 'fff2b0' : 'ff9a4a')); if (f === TIRED) c.rect(Math.round(X + s * 5 - 2), ey + y, 4, 1, INK); else c.rect(Math.round(X + s * 5 - 0.5), ey + y - 1, 2, 3, INK);
      const [ax, ay, turn] = [[23, 34, 0], [21, 17, -1], [17, 46, 1], [24, 50, 1]][f], hx = X + s * ax, hy = ay + y; // the big claws
      body(c, [[[X + s * 15, 38 + y, 3], [hx + s * 2, (38 + hy + y) / 2 + 2, 3], [hx, hy + 3, 3.4]]], CL);
      body(c, [[[hx, hy, 6], [hx - s * 1, hy + (turn > 0 ? 5 : -5), 4]]], CL);
      const d = turn > 0 ? 1 : -1; for (const k of [-1, 1]) body(c, [[[hx + k * 3.4, hy + d * 5, 2.6], [hx + k * (f === ATTACK ? 2 : 4), hy + d * 9, 2], [hx + k * 1.4, hy + d * 13, 0.7]]], CL);
    }
    if (f !== TIRED) c.rect(X - 2, 43 + y, 5, 1, INK); else for (const x of [-3, 1]) c.oval(X + x, 45 + y, 1.6, 1.6, 'cfeef4');
  });

  // ---- Sigbin: like a dark goat with a low head and big ears. It walks backwards. It faces right ----
  creature('sigbin', 64, (c, f, step) => {
    const COAT = ['17121c', '2a2230', '42374a', '5d5066', '80728a'], SKIN_S = ['5a3a44', '7c5260', 'a0707c', 'c0929a', 'dcb8ba'];
    const y = [0, 2, -3, 4][f] + step, stretch = f === ATTACK ? 4 : 0;
    // A long tail like a whip, held over the back.
    body(c, [[[17 - stretch, 36 + y, 3], [8 - stretch, 26 + y, 2], [12, 12 + y + step, 1.6], [24 + step * 2, 9 + y, 0.8]]], COAT);
    const leg = (x, top, knee, foot, ramp) => { body(c, [[[x, top + y, 4.4], [knee, 49 + y / 2, 2.8], [foot, 56, 2]]], ramp); part(c, (t) => t.rect(Math.round(foot) - 2, 57, 5, 3, 'c8b48a')); };
    leg(24 - stretch, 42, 19 - stretch, 23 - stretch * 1.6, COAT); leg(43, 44, 45, 43 + stretch * 1.6, COAT);
    body(c, [[[19 - stretch, 36 + y, 9.4], [31, 38 + y, 8.4], [42 + stretch, 42 + y, 7]]], COAT, 0.3); // the back legs are taller
    leg(18 - stretch, 42, 13 - stretch, 17 - stretch * 1.6, COAT); leg(38, 46, 40, 37 + stretch * 1.6, COAT);
    for (let i = 0; i < 6; i++) c.line(16 + i * 5, 28 + y + i * 1.2, 14 + i * 5, 24 + y + i * 1.4, 1, COAT[3]); // rough fur on the spine
    const hx = 49 + stretch, hy = [46, 43, 38, 49][f] + y;
    // Big ears that open wide as a warning.
    const ear = f === WARN ? [[-8, -20], [6, -22]] : f === ATTACK ? [[-16, -8], [-13, -13]] : [[-12, 4], [-2, 10]];
    for (const [ex, ey] of ear) { body(c, [[[hx - 3, hy - 4, 2.6], [hx + ex * 0.6, hy + ey * 0.6, 4.4], [hx + ex, hy + ey, 1.4]]], COAT); c.line(hx + ex * 0.4, hy + ey * 0.45, hx + ex * 0.85, hy + ey * 0.85, 2, SKIN_S[2]); }
    body(c, [[[hx - 2, hy, 6.4], [hx + 5, hy + 3, 4.6], [hx + 8, hy + 4, 3.4]]], COAT);
    body(c, [[[hx + 8, hy + 4, 2.8]]], SKIN_S);
    if (f === TIRED) c.rect(hx, hy - 1, 4, 1, WHITE); else { c.rect(hx - 1, hy - 3, 5, 5, INK); c.rect(hx, hy - 2, 4, 3, f === CALM ? '8ee06a' : 'ff4a3a'); c.rect(hx + 2, hy - 2, 1, 3, INK); c.dot(hx, hy - 2, WHITE); }
    c.rect(hx + 10, hy + 3, 1, 1, INK); c.line(hx + 3, hy + 7, hx + 9, hy + 7, 1, INK);
    for (const x of [4, 7]) c.rect(hx + x, hy + 7, 1, f === CALM ? 2 : 3, WHITE);
  });

  // ---- Aswang: small and quick, with horns, wings and a pale face ----
  creature('aswang', 64, (c, f, step) => {
    const X = 31.5, y = [0, -2, 3, 4][f] + step, PALE = ['6e6480', '988ca8', 'c4b8ce', 'e4dbe6', 'fbf6f8'], COAT = ['1d1528', '322540', '4c3a5c', '6b5478', '8c7496'];
    wings(c, X, 34 + y, f, step, [[7, 0], [15, -22], [[30, -4], [23, 3], [15, 5]], [6, 7]], ['2e1230', '7a3a68', '5a1c48', '7e2a5c', 'a03c70', 'c45a88']);
    body(c, [[[X + 5, 49 + y, 2.4], [X + 9 + step, 54 + y, 1.6], [X + 14, 52 + y, 0.6]]], COAT); // tail
    for (const s of [-1, 1]) { const kick = f === ATTACK ? 3 : 0; body(c, [[[X + s * 3.5, 48 + y, 3.4], [X + s * 5.5 - kick, 54 + y, 2.4]]], COAT); for (const d of [-2, 0, 2]) c.rect(Math.round(X + s * 5.5 - kick + d), 57 + y, 1, 2, WHITE); }
    body(c, [[[X, 42 + y, 5.6], [X, 48 + y, 6]]], COAT, 0.25);
    part(c, (t) => flesh(t, [[[X, 43 + y, 2.6], [X, 48 + y, 3.4]]], PALE), null);
    for (const s of [-1, 1]) {
      const [e, h] = [[[10, 44], [12, 49]], [[12, 38], [14, 31]], [[11, 45], [7, 53]], [[8, 47], [10, 53]]][f];
      body(c, [[[X + s * 5, 40 + y, 2.4], [X + s * e[0], e[1] + y, 2], [X + s * h[0], h[1] + y, 2.2]]], COAT);
      if (f === WARN) for (const d of [-2, 0, 2]) c.rect(Math.round(X + s * h[0] + d), h[1] + y - 5, 1, 3, WHITE); else claw(c, X + s * h[0], h[1] + y, s, f, WHITE);
    }
    const hy = 28 + y;
    for (const s of [-1, 1]) { part(c, (t) => t.poly([[X + s * 8, hy], [X + s * 16, hy - 5], [X + s * 9, hy + 5]], PALE[2])); c.line(X + s * 10, hy, X + s * 13, hy - 2, 1, 'b06a80'); }
    body(c, [[[X, hy - 3, 11], [X, hy, 10.6]]], HAIR, 0.3);
    body(c, [[[X, hy + 1, 9.4], [X, hy + 3, 8.2]]], ['a79ab4', 'c4b8ce', 'e4dbe6', 'e4dbe6', 'f6eff4']);
    for (const s of [-1, 1]) body(c, [[[X + s * 7, hy - 9, 2.6], [X + s * 11, hy - 14, 2], [X + s * 9.5, hy - 19, 0.5]]], ['7a4a1c', 'b0742a', 'e0a83c', 'f7cf62', 'fff0b0']); // horns
    part(c, (t) => { t.poly([[X - 10, hy - 1], [X - 9, hy - 9], [X, hy - 13], [X + 9, hy - 9], [X + 10, hy - 1], [X + 7, hy - 5], [X + 5, hy - 1], [X + 2, hy - 6], [X - 1, hy + 1], [X - 4, hy - 6], [X - 7, hy - 1]], HAIR[1]); for (const [a, b] of [[-6, -8], [-2, -10], [3, -9]]) t.line(X + a, hy + b, X + a - 1, hy + b + 3, 1, HAIR[3]); }, null);
    for (const s of [-1, 1]) {
      const ex = Math.round(X + s * 4.5 - 1.5);
      if (f === TIRED) { c.rect(ex, hy + 3, 4, 1, INK); continue; }
      c.rect(ex, hy, 4, 5, INK); c.rect(ex + (s > 0 ? 0 : 1), hy + 1, 3, 4, f === CALM ? 'e8622c' : 'ff3d2e'); c.rect(ex + 1 + (s > 0 ? 0 : 1), hy + 2, 1, 2, INK); c.dot(ex + (s > 0 ? 0 : 1), hy + 1, 'ffe9a0');
      c.line(X + s * 2, hy, X + s * 7, hy - 2, 1, INK);
    }
    const wide = f === WARN || f === ATTACK; c.rect(28, hy + 7, 8, wide ? 4 : 1, '5e1226'); if (wide) c.rect(30, hy + 9, 4, 2, 'd0506a'); for (const x of [29, 34]) c.rect(x, hy + 7, 1, 2, WHITE);
  });

  // ---- Manananggal: a woman with long hair, fangs and wide bat wings. Her body ends at the waist ----
  creature('manananggal', 96, (c, f, step) => {
    const X = 47.5, y = [2, 0, 5, 7][f] + step, rand = seeded(5);
    wings(c, X, 44 + y, f, step, [[8, 0], [24, -25], [[45, 1], [35, 13], [23, 15]], [8, 13]], ['3a0f1c', '8a3038', '7c1c2a', 'a82c34', 'd2463e', 'f07050']);
    const sway = f === ATTACK ? 5 : step * 2, long = [[13, 8], [16, 1], [15, 9], [12, 11]][f];
    for (const s of [-1, 1]) body(c, [[[X + s * 7, 24 + y, 6], [X + s * 13, 36 + y, 5], [X + s * long[0], 48 + y - (f === WARN ? 4 : 0), 3.6], [X + s * (long[0] + 4) + sway, 54 + long[1] / 2 + y - (f === WARN ? 8 : 0), 0.5]], [[X + s * 5, 26 + y, 6], [X + s * 9, 42 + y, 4.4], [X + s * 9 + sway, 55 + y, 0.5]]], BACK, 0.35);
    // Torn hem and dark, empty space below the waist. No blood.
    for (const [x, len] of [[-7, 7], [-4, 11], [-1, 8], [2, 12], [5, 7]]) part(c, (t) => { const w = f === ATTACK ? 2 : 0; for (let i = 0; i < len; i++) t.rect(Math.round(X + x + Math.sin(i / 3 + x + step * 2) * 1.2 - (w * i) / len), 61 + y + i, i > len - 3 ? 1 : 3, 1, i < 2 ? '4a1020' : i % 4 === 3 ? '7c1f30' : 'a02838'); });
    const RED = ['5a1224', '8e1f33', 'b83244', 'd9525a', 'f08a80'];
    body(c, [[[X, 47 + y, 8], [X, 53 + y, 6.4], [X, 58 + y, 7]]], RED, 0.1);
    part(c, (t) => t.poly([[X - 5, 42 + y], [X + 5, 42 + y], [X + 1, 48 + y], [X - 1, 48 + y]], SKIN[3]), null); // neck
    c.line(X - 6, 43 + y, X, 49 + y, 1, GOLD); c.line(X + 6, 43 + y, X, 49 + y, 1, GOLD);
    part(c, (t) => { t.rect(40, 60 + y, 16, 3, GOLD); t.rect(40, 62 + y, 16, 1, 'a8742a'); for (let x = 41; x < 55; x += 3) t.rect(x, 61 + y, 1, 1, '8e1f33'); });
    for (const s of [-1, 1]) {
      const [e, h] = [[[15, 53], [22, 58]], [[17, 45], [22, 34]], [[14, 55], [11, 67]], [[12, 57], [15, 67]]][f];
      body(c, [[[X + s * 7, 46 + y, 3.4], [X + s * (7 + e[0]) / 2, (46 + e[1]) / 2 + y, 3.2]]], RED);
      body(c, [[[X + s * (e[0] - 2), e[1] - 2 + y, 2.2], [X + s * e[0], e[1] + y, 2], [X + s * h[0], h[1] + y, 2.1]]], SKIN);
      const up = f === WARN ? -1 : 1; // hand with long red nails
      part(c, (t) => { t.oval(X + s * h[0], h[1] + y, 2.4, 2.2, SKIN[3]); for (const d of [-2, 0, 2]) { const fx = X + s * h[0] + d, tx = fx + d * 0.6 + (up > 0 ? s : 0); t.line(fx, h[1] + y + up, tx, h[1] + y + up * 4, 1, SKIN[2]); t.line(tx, h[1] + y + up * 5, tx + (d > 0 ? 1 : d < 0 ? -1 : 0), h[1] + y + up * 7, 1, 'e0483e'); } });
    }
    const hy = 28 + y;
    body(c, [[[X, hy - 4, 14], [X, hy, 13]]], HAIR, 0.3);
    for (const s of [-1, 1]) part(c, (t) => t.poly([[X + s * 10, hy + 1], [X + s * 17, hy - 2], [X + s * 11, hy + 7]], SKIN[3]));
    body(c, [[[X, hy + 2, 11], [X, hy + 5, 9.4]]], FACE);
    part(c, (t) => { // parted hair, longer at the sides
      t.poly([[X, hy - 15], [X + 9, hy - 12], [X + 13, hy - 4], [X + 13, hy + 13], [X + 10, hy + 9], [X + 9.5, hy + 2], [X + 7, hy - 1], [X + 3, hy - 3], [X, hy - 9], [X - 3, hy - 3], [X - 7, hy - 1], [X - 9.5, hy + 2], [X - 10, hy + 9], [X - 13, hy + 13], [X - 13, hy - 4], [X - 9, hy - 12]], HAIR[1]);
      for (let i = 0; i < 26; i++) { const a = rand() * 2 - 1, x = X + a * 11, top = hy - 13 + a * a * 7; t.line(x, top + 1, x + a * 2, top + 4 + rand() * 2, 1, rand() < 0.55 ? HAIR[2] : HAIR[3]); }
      t.rect(47, hy - 14, 1, 6, HAIR[0]);
    }, null);
    c.line(X - 8, hy - 9, X - 4, hy - 11, 1, HAIR[4]); c.line(X + 3, hy - 11, X + 6, hy - 10, 1, HAIR[4]);
    for (const s of [-1, 1]) {
      const ex = Math.round(X + s * 5 - 2);
      if (f === TIRED) { c.rect(ex, hy + 5, 5, 1, INK); c.dot(s < 0 ? ex - 1 : ex + 5, hy + 4, INK); continue; }
      c.rect(ex, hy + 1, 4, 6, INK); c.rect(ex + (s < 0 ? 1 : 0), hy + 3, 3, 4, f === CALM ? 'a02838' : 'ff3d2e'); c.rect(ex + 1, hy + 4, 2, 2, INK); c.rect(ex + (s < 0 ? 1 : 0), hy + 2, 1, 2, WHITE);
      c.line(X + s * 3, hy - 1, X + s * 8, hy - 2 - (f === CALM ? 0 : 1), 1, HAIR[0]);
      c.rect(ex + (s < 0 ? -1 : 2), hy + 8, 2, 1, 'f0947e');
    }
    const open = f === WARN || f === ATTACK; c.rect(45, hy + 10, 6, open ? 4 : 2, '5e1226'); if (open) c.rect(46, hy + 12, 4, 2, 'd0506a'); for (const x of [45, 50]) c.rect(x, hy + 10, 1, open ? 3 : 2, WHITE);
  });
}
