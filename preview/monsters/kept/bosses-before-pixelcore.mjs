// New poses and movement for the Santelmo, the Alimango and the bosses. Colors follow tools/art-monsters.mjs and tools/art-creatures.mjs.
import { body, between, curve, flesh, frame, INK, joint, mix, part, step, talons, WHITE } from './rig.mjs';
import { canvas } from '../../tools/canvas.mjs';

const wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2);
const add = ([a, b], [x, y]) => [a + x, b + y];
const GOLD = 'f7c64a';
/** A small square mark that turns with its frame. */
const mark = (c, [x, y], w, h, color) => c.rect(Math.round(x), Math.round(y), w, h, color);
/** Warnings end in a tremble. */
const tremble = (t, i, from = 0.65) => (t > from ? (i % 2 ? 1 : -1) : 0);

// ---------------------------------------------------------------- Santelmo
const FIRE = {
  calm: ['b83a1c', 'ee7a24', 'f7a830', 'ffd45e', 'fff0a8'], hot: ['7e1a20', 'd63420', 'f4642a', 'ffa03c', 'ffe07a'],
  white: ['c2471f', 'f4742a', 'ffc044', 'ffec98', 'ffffe8'], weak: ['3c2430', '6a363a', '94523e', 'b87648', 'd29c62'],
};
const BONE = { calm: ['c86a28', 'f0a840', 'ffdc84', 'fff2c0', 'fffbe6'], hot: ['a83420', 'f07a34', 'ffc060', 'ffe8a0', 'fffbe0'], white: ['e88434', 'ffc858', 'fff0b0', 'fffbe0', 'ffffff'], weak: ['5a3438', '8c5a48', 'b88860', 'd4ac80', 'e6c8a0'] };
/** Fire made of tongues, each a list of [x, y, half width]. Colors follow how deep a pixel is. */
const blaze = (c, size, tongues, p) => {
  const mask = Array.from({ length: size }, () => new Uint8Array(size));
  for (const tongue of tongues) for (const [x, y, r] of curve(tongue)) { const w = Math.max(0.45, r); for (let v = Math.floor(y - w); v <= y + w; v++) for (let u = Math.floor(x - w); u <= x + w; u++) if (mask[v]?.[u] !== undefined && (u - x) ** 2 + (v - y) ** 2 <= w * w) mask[v][u] = 1; }
  const clear = (x, y) => !mask[y]?.[x];
  mask.forEach((row, y) => row.forEach((on, x) => {
    if (!on) return;
    let deep = 0; while (deep < 7 && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => clear(x + u * (deep + 1), y + v * (deep + 1)))) deep++;
    c.dot(x, y, p[Math.max(0, Math.min(4, [0, 1, 2, 2, 3, 3, 4, 4][deep] - (clear(x + 3, y + 1) ? 1 : 0)))]);
  }));
};
const santelmo = {
  size: 80, before: 48, flying: true, loopMs: 900, again: 0.4, colors: 40,
  draw(c, P) {
    const { x: X, y: Y, heat, tall, wide, jaw, t, lean } = P, fire = FIRE[heat], bone = BONE[heat], tongues = [[[X, Y + 9, 9 + wide], [X, Y + 3, 12.5 + wide], [X, Y - 5, 11 + wide]]];
    for (let i = 0; i < 9; i++) { // each tongue has its own rhythm, and the wave climbs up along it
      const k = (i - 4) / 4, x = X + k * (11.5 + wide), long = (27 - Math.abs(k) * 11) * tall * (0.8 + 0.3 * wave(t * 2, i * 0.37)), sway = (s) => wave(t * 2, s * 0.5 + i * 0.23) * (1 + s * 3.4) + lean * s * s, root = Y - 6 + Math.abs(k) * 9;
      tongues.push([[x, root, 4.6 - Math.abs(k) * 1.4], [x + k * 2 + sway(0.4), root - long * 0.45, 3.2], [x + k * 2.6 + sway(0.75), root - long * 0.8, 1.7], [x + k * 2 + sway(1), root - long * 1.12, 0.4]]);
    }
    for (let i = 0; i < 4; i++) { // small flames circle around it
      const a = (t + i / 4) * Math.PI * 2, r = P.orbit, x = X + Math.cos(a) * r, y = Y + 3 + Math.sin(a) * r * 0.42, near = Math.sin(a) > 0, k = (near ? 1.05 : 0.75) * P.wisps;
      if (k > 0.2) blaze(c, 80, [[[x, y, 2.6 * k], [x + wave(t * 3, i * 0.3), y - 4 * k, 1.8 * k], [x - Math.sin(a) * 1.5 + wave(t * 3, i * 0.3 + 0.2) * 1.4, y - 8.5 * k, 0.4]]], near ? fire : fire.map((_, n) => fire[Math.max(0, n - 1)]));
    }
    blaze(c, 80, tongues, fire);
    for (let i = 0; i < 5; i++) { // sparks break away from the top
      const k = (t * 2 + i * 0.21) % 1, x = X + Math.sin(i * 2.4) * 11 + wave(k, i * 0.2) * 3 + lean * k, y = Y - 12 - 22 * tall - k * 12, r = (1 - k) * 2.2;
      if (r > 0.6 && y > 2) c.oval(x, y, r, r * 1.3, k < 0.4 ? fire[3] : fire[1]);
    }
    const p = frame(X + lean * 0.12, Y, P.tilt), g = jaw * 8;
    body(c, [[p(0, 7 + g, 6), p(0, 9 + g, 5.4)]], bone, 0, fire[0]); // the jaw
    if (g > 1) part(c, (s) => { s.poly([p(-7, 5), p(7, 5), p(5, 9 + g * 0.8), p(-5, 9 + g * 0.8)], '4a1018'); if (g > 4) s.oval(...p(0, 6 + g * 0.5), 3.4, g * 0.3, fire[3]); }, null);
    body(c, [[p(0, -4, 10.4), p(0, 1, 9.4)], [p(-6, 4, 3.6), p(6, 4, 3.6)]], bone, 0, null);
    for (const s of [-1, 1]) { // deep sockets, low in the middle, with a cold light inside
      part(c, (q) => { q.poly([p(s * 1.5, 0), p(s * 9, -5), p(s * 9.4, 0), p(s * 7, 3.4), p(s * 2.6, 3)], '2a1018'); }, null);
      if (heat === 'weak') mark(c, p(s * 5 - 1, 1), 2, 1, fire[3]); else { mark(c, p(s * 5.2 - 1, -1), 3, 2, heat === 'calm' ? '6cc8f0' : heat === 'hot' ? 'ff5a30' : 'ffffff'); c.dot(...p(s * 5.2, -1), 'ffffff'); }
      c.line(...p(s * 1.5, -2), ...p(s * 10, -7), 1, bone[1]);
    }
    c.line(...p(-1, 4), ...p(0, 2), 1, '2a1018'); c.line(...p(1, 4), ...p(0, 2), 1, '2a1018');
    for (let i = -3; i <= 3; i++) { mark(c, p(i * 1.9 - 0.5, 6), 1, 3, bone[4]); mark(c, p(i * 1.9 + 0.5, 6), 1, 2, '4a1018'); if (Math.abs(i) < 3) mark(c, p(i * 1.9 - 0.5, 7 + g), 1, 2, bone[3]); } // clenched teeth
    c.line(...p(-4, -13), ...p(-2, -9), 1, bone[1]); c.line(...p(-2, -9), ...p(-4, -7), 1, bone[1]); // an old crack
  },
};
{
  const N = { x: 40, y: 47, heat: 'calm', tall: 1, wide: 0, jaw: 0, t: 0, lean: 0, tilt: 0, orbit: 27, wisps: 1 }, IN = { ...N, heat: 'hot', tall: 0.55, wide: -1.5, orbit: 14, tilt: 0, y: 49 }, BIG = { ...N, heat: 'white', tall: 1.2, wide: 2, jaw: 1, orbit: 31, tilt: -5, y: 47 }, W = { ...N, heat: 'weak', tall: 0.32, wide: -1, jaw: 0.35, orbit: 22, wisps: 0.35, y: 53, tilt: 9 };
  Object.assign(santelmo, {
    move: (t) => [{ ...N, t, y: 47 + wave(t) * 2.4, lean: wave(t, 0.2) * 3, tilt: wave(t, 0.1) * 4 }, 'calm'],
    warn: (t, i) => { const P = between([[0, N], [0.45, IN], [0.75, IN], [1, { ...BIG, heat: 'hot', tall: 1.1 }]], t); return [{ ...P, t: t * 1.6, x: 40 + (t > 0.4 ? (i % 2 ? 1 : -1) : 0) }, 'hot']; },
    attack: (t) => [{ ...between([[0, BIG], [0.4, { ...BIG, tall: 1.3, wide: 3 }], [1, { ...N, heat: 'hot', jaw: 0.4 }]], t), t }, 'hot'],
    tired: (t) => [{ ...W, t, y: 53 + wave(t) * 1.2, tilt: 9 + wave(t, 0.2) * 3 }, 'shut'],
    hurt: (t) => [{ ...mix({ ...N, heat: 'weak', tall: 0.7, lean: 14, tilt: -20, jaw: 0.8, x: 37 }, N, t * 0.6), t }, 'shut'],
  });
}

// ---------------------------------------------------------------- Alimango
const SH = ['2c2a3c', '4a4a5c', '6e7068', 'a09a70', 'd8cc94'], CL = ['4a1c30', '8a2f38', 'c8503c', 'ec8450', 'ffc488'], LG = ['3a2a3a', '64465a', '92685e', 'c0926e', 'e8c490'];
const alimango = {
  size: 96, before: 64, walkPx: 26, loopMs: 420, again: 0.4,
  draw(c, P, eye) {
    const X = P.x, y = P.y, tilt = P.tilt, q = frame(X, 55 + y, tilt);
    const claw = (s, [hx, hy], angle, open, w = 1) => {
      const from = q(s * 14, -2), [elbow, end] = joint(from, [hx, hy], 12, 12, s * (P.fold ?? 1)), a = (angle * Math.PI) / 180, at = (n, side) => [end[0] + Math.cos(a) * n - Math.sin(a) * side, end[1] + Math.sin(a) * n + Math.cos(a) * side];
      body(c, [[[...from, 3.2], [...elbow, 3.4], [...end, 3.6]]], CL);
      body(c, [[[...at(2, 0), 6 * w], [...at(7, 0), 5 * w]]], CL);
      for (const k of [-1, 1]) body(c, [[[...at(9, k * 3.4), 2.9 * w], [...at(14, k * (3 + open * 3.4)), 2.2 * w], [...at(20, k * (0.8 + open * 3)), 0.7]]], CL);
      for (const n of [11, 14]) c.dot(...at(n, 0.8 + open * 1.4), WHITE);
    };
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { // eight legs, never all in the air
      const g = P.walk === null ? [0, 0] : step(P.walk + (i % 2) * 0.5 + (s > 0 ? 0.25 : 0), 5, 5), from = q(s * (12 - i), 2 + i), foot = [X + s * (30 - i * 3.6) * P.spread + g[0], 66 + i * 1.9 + g[1]], [knee, end] = joint(from, foot, 12, 14, -s);
      body(c, [[[...from, 2.4], [...knee, 2.1], [...end, 0.8]]], LG);
    }
    body(c, [[q(-9, 3, 9.5), q(9, 3, 9.5)]], SH);
    body(c, [[q(-9, 0, 9), q(0, -2, 10.4), q(9, 0, 9)]], SH, 0.12);
    part(c, (t) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) t.poly([q(s * (12 + i * 1.6), -9 + i * 3), q(s * (18.4 + i * 1.4), -12 + i * 3), q(s * (14.6 + i * 1.6), -4 + i * 3)], SH[3]); });
    for (const [a, b] of [[-7, -5], [7, -5], [0, -8]]) c.oval(...q(a, b), 2.4, 1.4, SH[4]);
    for (const [a, b] of [[-3, -2], [4, -3], [-10, 0], [10, 1]]) c.dot(...q(a, b), SH[1]);
    for (const s of [-1, 1]) { // eyes on stalks
      const top = q(s * 5 + P.look, -14 * P.stalk - 1), root = q(s * 4, -7);
      body(c, [[[...root, 1.4], [...top, 1.3]]], LG); part(c, (t) => t.oval(...top, 3, 3.2, eye === 'shut' ? LG[2] : eye === 'hot' ? 'ff7a3a' : 'fff2b0'));
      if (eye === 'shut') mark(c, [top[0] - 2, top[1]], 4, 1, INK); else mark(c, [top[0] - 0.5 + P.look * 0.3, top[1] - 1], 1, 3, INK);
    }
    for (const s of [-1, 1]) c.line(...q(s, 6), ...q(s * 4, 5 + P.chew), 1, INK);
    if (eye === 'shut') for (let i = 0; i < 4; i++) { const k = (P.t + i * 0.25) % 1; c.oval(...q(-5 + i * 3.2, 9 - k * 7), 0.8 + k * 1.6, 0.8 + k * 1.6, 'cfeef4'); }
    claw(-1, P.left, P.leftAngle, P.leftOpen); claw(1, P.right, P.rightAngle, P.rightOpen, 1.12);
  },
};
{
  const N = { x: 48, y: 0, tilt: 0, walk: null, spread: 1, look: 0, stalk: 1, chew: 0, t: 0, fold: 1, left: [24, 47], right: [72, 47], leftAngle: -80, rightAngle: -100, leftOpen: 0.4, rightOpen: 0.4 };
  const UP = { ...N, y: -5, tilt: -4, spread: 0.9, stalk: 1.25, left: [22, 32], right: [74, 30], leftAngle: -95, rightAngle: -85, leftOpen: 1, rightOpen: 1 };
  const RUN = { ...N, y: 1, tilt: 8, look: 2, left: [57, 66], right: [73, 50], leftAngle: 5, rightAngle: -8, leftOpen: 1, rightOpen: 1, stalk: 0.9 }, SNAP = { ...RUN, left: [61, 65], right: [74, 53], leftOpen: 0, rightOpen: 0, tilt: 12 };
  const FLOP = { ...N, y: 7, tilt: 3, spread: 1.12, stalk: 0.55, left: [27, 66], right: [69, 67], leftAngle: 150, rightAngle: 30, leftOpen: 0.7, rightOpen: 0.6 };
  Object.assign(alimango, {
    move: (t) => [{ ...N, t, walk: t, y: wave(t * 2) * 1.1, tilt: wave(t) * 2.5, look: wave(t, 0.2) * 1.5, chew: wave(t * 2), left: [24, 47 + wave(t, 0.1) * 2.4], right: [72, 47 + wave(t, 0.6) * 2.4], leftOpen: 0.4 + wave(t) * 0.35, rightOpen: 0.4 - wave(t) * 0.35 }, 'calm'],
    warn: (t, i) => { const P = between([[0, N], [0.3, { ...N, y: 4, left: [26, 56], right: [70, 56], leftOpen: 0, rightOpen: 0 }], [0.6, UP], [1, UP]], t), clack = t > 0.55 && i % 3 === 0; return [{ ...P, ...(clack ? { leftOpen: 0, rightOpen: 0 } : {}), x: 48 + tremble(t, i) }, t > 0.2 ? 'hot' : 'calm']; },
    attack: (t) => [{ ...between([[0, mix(UP, RUN, 0.5)], [0.25, RUN], [0.6, RUN], [0.75, SNAP], [1, SNAP]], t), walk: t * 2.5 }, 'hot'],
    tired: (t) => [{ ...FLOP, t, y: 7 + wave(t) * 0.9, stalk: 0.55 + wave(t, 0.2) * 0.06, leftOpen: 0.7 + wave(t, 0.3) * 0.2 }, 'shut'],
    hurt: (t) => [mix({ ...N, y: -3, tilt: -15, stalk: 0.4, spread: 0.85, left: [26, 40], right: [70, 36], leftOpen: 1, rightOpen: 1 }, N, t * 0.6), 'shut'],
  });
}

// ---------------------------------------------------------------- Kapre
const SHAG = ['18111a', '2b2024', '40302e', '57443a', '766050'], FARSHAG = ['120d14', '1e171c', '2e2324', '3e312c', '52433a'], SKIN_K = ['4a3026', '6b4735', '8a6148', 'a67b5c', 'c49a76'], FARSKIN = ['38241e', '50352a', '684938', '7e5d46', '94745a'];
const kapreHead = (c, P, eye) => {
  const p = frame(...P.head, P.tilt), g = P.jaw * 5;
  body(c, [[p(-3, -5, 13), p(-2, 2, 14)], [p(-12, 4, 6), p(-15, 13, 4), p(-16, 19, 0.6)]], SHAG, 0.4);
  body(c, [[p(-11, 2, 3.4)]], SKIN_K);
  body(c, [[p(4, -1, 9.6), p(5, 4, 8.6)]], ['6b4735', '8a6148', 'a67b5c', 'a67b5c', 'b98d68']);
  body(c, [[p(-4, 9 + g * 0.4, 4.4), p(4, 12 + g, 5.4), p(11, 9 + g * 0.8, 3.6)], [p(3, 13 + g, 5.6), p(5, 20 + g, 3.2), p(3, 27 + g, 0.6)], [p(-3, 11 + g * 0.5, 4), p(-4, 19 + g, 0.8)]], SHAG, 0.4);
  if (g > 1.5) part(c, (t) => { t.oval(...p(7, 9 + g * 0.4), 4.4, 1.6 + g * 0.6, '2a1218'); }, null); else c.line(...p(1, 9), ...p(10, 8.6), 1, '2a1218');
  if (g > 1.5) for (const x of [4, 10]) mark(c, p(x, 7.6), 1, 3, WHITE); // two old fangs
  body(c, [[p(-11, -8, 4.4), p(-2, -12, 5), p(8, -10, 4.2), p(12, -6, 2.4)]], SHAG, 0.4);
  body(c, [[p(7, 1, 2.6), p(8.4, 4, 3.4)]], SKIN_K); // a wide nose
  for (const [x, w] of [[1, 4], [11, 3]]) {
    if (eye === 'shut') { c.line(...p(x - 2, 0), ...p(x + 2, 0), 1, INK); continue; }
    part(c, (t) => t.oval(...p(x, -0.5), w * 0.6, 2, INK), null); part(c, (t) => t.oval(...p(x, -0.3), w * 0.45, 1.4, eye === 'hot' ? 'ff6a30' : 'f7c64a'), null); c.dot(...p(x + 0.6, -0.4), eye === 'hot' ? 'fff2a8' : INK);
  }
  c.line(...p(-3, eye === 'hot' ? -5 : -4), ...p(4, eye === 'hot' ? -2.4 : -3), 2, SHAG[0]); c.line(...p(8, eye === 'hot' ? -2.4 : -3), ...p(13, eye === 'hot' ? -4.6 : -4), 2, SHAG[0]);
  // The thick cigar glows when he breathes in, and smoke climbs from it.
  const tip = p(21, 11.4 + g * 0.3), glow = 1.9 + P.glow * 1.4;
  body(c, [[p(9, 8.8 + g * 0.3, 1.6), p(20, 11 + g * 0.3, 2)]], ['4a2a18', '6e4226', '8f5a34', 'a8703f', 'c48a52']);
  part(c, (t) => { t.oval(...tip, glow, glow, P.glow > 0.4 ? 'ff6a2c' : 'c8482c'); t.oval(tip[0], tip[1] - 0.4, glow * 0.5, glow * 0.5, 'ffd766'); }, '5a1c18');
  for (let i = 0; i < 4; i++) { const k = (P.t + i / 4) % 1, x = tip[0] + 1 + wave(k, i * 0.15) * 3 * k - P.lean * k * 8, y = tip[1] - 4 - k * 24; c.oval(x, y, 1 + k * 2.6, 1 + k * 2.2, k < 0.35 ? 'd8d0c8' : k < 0.7 ? 'a89ea0' : '7c7480'); }
};
const kapre = {
  size: 128, before: 96, walkPx: 36, loopMs: 1200, again: 0.4,
  // Two attacks: `warn` + `attack` is the jump slam, `raise` + `cast` is the ground slam. `slam` says when the fists land.
  extra: { attack: 18, raise: 12, cast: 14 }, slam: { jump: 0.7, ground: 0.3 },
  draw(c, P, eye) {
    const { hip, chest } = P;
    const leg = (toe, dx, ramp, skin) => { const from = add(hip, [dx, 3]), [knee, end] = joint(from, [toe[0] - 1, toe[1] - 4], 14, 13, -1); body(c, [[[...from, 9], [...knee, 7.4], [...end, 5.6]]], ramp, 0.35); body(c, [[[end[0], end[1] + 3, 3.8], [end[0] + 8, end[1] + 4, 3.4]]], skin); for (const d of [7, 10]) mark(c, [end[0] + d, end[1] + 5], 1, 2, 'd8c8a8'); };
    const arm = (hand, dx, ramp, skin) => {
      const from = add(chest, dx), [elbow, end] = joint(from, hand, 21, 20, 1); body(c, [[[...from, 7.8], [...elbow, 6.4], [...end, 5.2]]], ramp, 0.35);
      const a = Math.atan2(end[1] - elbow[1], end[0] - elbow[0]), at = (n, s) => [end[0] + Math.cos(a) * n - Math.sin(a) * s, end[1] + Math.sin(a) * n + Math.cos(a) * s];
      body(c, [[[...at(4, 0), 5.2]]], skin); for (const s of [-3, 0, 3]) body(c, [[[...at(8, s), 2], [...at(10, s * 0.9), 1.6]]], skin);
    };
    arm(P.farHand, [10, -3], FARSHAG, FARSKIN); leg(P.farToe, 7, FARSHAG, FARSKIN);
    body(c, [[[...hip, 14], [...mix(hip, chest, 0.5), 15.5 + P.breath * 0.5], [...chest, 16.5 + P.breath]]], SHAG, 0.35);
    part(c, (t) => flesh(t, [[[...add(chest, [6, 2]), 8.4 + P.breath * 0.7], [...add(mix(hip, chest, 0.4), [5, 0]), 8]]], SKIN_K, 0.08), null);
    c.line(...add(chest, [2, 5]), ...add(chest, [12, 4]), 1, SKIN_K[1]); c.line(...add(chest, [7, 1]), ...add(chest, [7, 8]), 1, SKIN_K[1]);
    leg(P.nearToe, -3, SHAG, SKIN_K);
    part(c, (t) => { const [x, y] = add(hip, [5, 2]), w = P.cloth; t.poly([[x - 7, y], [x + 8, y], [x + 7 + w, y + 14], [x + w, y + 18], [x - 6 + w, y + 14]], 'a02c38'); t.line(x - 4, y + 2, x - 4 + w * 0.8, y + 13, 1, 'd9525a'); for (const d of [5, 10]) t.line(x - 5 + w * d * 0.06, y + d, x + 6 + w * d * 0.06, y + d, 1, GOLD); const r = frame(hip[0] + 1, y - 2, P.lean * 6); for (let i = -14; i <= 14; i++) { mark(t, r(i, 0), 1, 4, i % 5 ? '7c5a2c' : GOLD); mark(t, r(i, 0), 1, 1, 'c49a52'); } });
    kapreHead(c, P, eye); arm(P.nearHand, [-6, -1], SHAG, SKIN_K);
  },
};
{
  const N = { hip: [54, 80], chest: [61, 61], head: [73, 41], tilt: 3, jaw: 0, glow: 0, breath: 0, lean: 0, cloth: 0, t: 0, nearToe: [49, 105], farToe: [67, 104], nearHand: [58, 92], farHand: [88, 86] };
  const CROUCH = { ...N, hip: [51, 91], chest: [62, 77], head: [77, 62], tilt: -6, glow: 1, lean: 0.4, nearHand: [36, 94], farHand: [58, 97], nearToe: [46, 105], farToe: [69, 104] };
  const LEAP = { ...N, hip: [54, 78], chest: [63, 57], head: [76, 39], tilt: -10, jaw: 0.7, glow: 1, lean: 0.6, cloth: -4, nearHand: [44, 86], farHand: [76, 84], nearToe: [42, 109], farToe: [55, 111] };
  const TOP = { ...N, hip: [54, 77], chest: [59, 56], head: [71, 40], tilt: -8, jaw: 1, glow: 1, breath: 2, cloth: 1, nearHand: [50, 16], farHand: [72, 14], nearToe: [55, 98], farToe: [71, 95] };
  const DROP = { ...N, hip: [51, 74], chest: [63, 59], head: [78, 47], tilt: 12, jaw: 1, glow: 1, lean: 0.6, cloth: 5, nearHand: [82, 28], farHand: [96, 34], nearToe: [47, 101], farToe: [65, 100] };
  const LAND = { ...N, hip: [48, 88], chest: [65, 78], head: [82, 67], tilt: 16, jaw: 1, glow: 1, breath: -1, lean: 1, cloth: -3, nearHand: [82, 97], farHand: [97, 94], nearToe: [38, 105], farToe: [64, 104] };
  const FISTS = { ...N, hip: [53, 81], chest: [56, 60], head: [66, 44], tilt: -14, jaw: 0.6, glow: 1, breath: 3, lean: -0.6, nearHand: [46, 20], farHand: [68, 17] };
  /** After a slam the whole body shakes for a moment. */
  const shaken = (P, k) => { const s = Math.sin(k * 40) * 2.2 * Math.max(0, 1 - k * 1.6); return { ...P, chest: add(P.chest, [0, s]), head: add(P.head, [0, s * 1.4]) }; };
  const SIT = { ...N, hip: [51, 90], chest: [59, 73], head: [71, 58], tilt: 17, breath: 0, lean: 0.5, nearHand: [72, 101], farHand: [90, 98], nearToe: [62, 105], farToe: [76, 104] };
  Object.assign(kapre, {
    move: (t) => { const b = wave(t * 2), a = step(t, 10, 8), f = step(t + 0.5, 10, 8); return [{ ...N, t, hip: [54, 80 + b * 1.3], chest: [61 + wave(t, 0.1), 61 + wave(t * 2, 0.1) * 1.8], head: [73 + wave(t, 0.2) * 1.4, 41 + wave(t * 2, 0.2) * 2], tilt: 3 + wave(t, 0.1) * 4, cloth: wave(t, 0.2) * 2.5, nearToe: add([50, 105], a), farToe: add([66, 104], f), nearHand: [58 + f[0] * 0.9, 92 + wave(t * 2, 0.2)], farHand: [86 + a[0] * 0.8, 86 + wave(t * 2, 0.2)] }, 'calm']; },
    // Low to the ground: he is about to jump.
    warn: (t, i) => [{ ...between([[0, N], [0.45, CROUCH], [1, { ...CROUCH, hip: [50, 93], chest: [61, 80], head: [77, 66], nearHand: [33, 91] }]], t), t, ...(t > 0.55 && i % 2 ? { cloth: 1.5 } : {}) }, t > 0.2 ? 'hot' : 'calm'],
    // Up, both fists over his head, and down on the ground.
    attack: (t) => [{ ...(t < 0.7 ? between([[0, CROUCH], [0.14, LEAP], [0.4, TOP], [0.56, TOP], [0.69, DROP]], t) : shaken(LAND, (t - 0.7) / 0.3)), t }, 'hot'],
    // Tall, both fists up: he is about to hit the ground. He beats his chest first.
    raise: (t, i) => { const P = between([[0, N], [0.4, { ...FISTS, nearHand: [74, 62], farHand: [82, 60] }], [0.75, FISTS], [1, { ...FISTS, breath: 4.5, chest: [55, 59], head: [64, 42], tilt: -18 }]], t); if (t > 0.15 && t < 0.5) { const hit = Math.floor(i / 2) % 2; P.nearHand = hit ? [74, 66] : [86, 52]; P.farHand = hit ? [92, 50] : [80, 66]; } return [{ ...P, t }, t > 0.2 ? 'hot' : 'calm']; },
    cast: (t) => [{ ...(t < 0.3 ? between([[0, FISTS], [0.3, { ...LAND, nearHand: [84, 82], farHand: [98, 80] }]], t) : shaken(LAND, (t - 0.3) / 0.7)), t }, 'hot'],
    tired: (t) => [{ ...SIT, t, chest: [59, 73 + wave(t) * 1.8], head: [71, 58 + wave(t, 0.12) * 2.4], breath: -wave(t) * 1.4, jaw: 0.25 + wave(t) * 0.2 }, 'shut'],
    hurt: (t) => [{ ...mix({ ...N, chest: [54, 62], head: [56, 44], tilt: -28, jaw: 0.8, lean: -1, nearHand: [68, 76], farHand: [86, 62], cloth: 4 }, N, t * 0.6), t }, 'shut'],
  });
}

// ---------------------------------------------------------------- Tikbalang
const FUR = ['3a1c18', '5e2f22', '86482e', 'a8643c', 'c98a55'], FARFUR = ['28131a', '42211d', '5e3224', '78432d', '8f5638'], MANE = ['140c14', '21141e', '34212c', '4c3240', '6a4a58'], HOOF = ['15101a', '2a2230', '453a4c', '6a5c70', '8d7e92'];
const horseHead = (c, P, eye) => {
  const p = frame(...P.head, P.tilt), g = P.jaw * 7, [bx, by] = P.blow;
  const lock = (x, y, w, long, n) => { const [a, b] = p(x, y); return [0, 0.35, 0.7, 1].map((k) => [a + bx * k * (long / 22) + wave(P.t * 2, k * 0.5 + n) * 2.4 * k, b + (long * (1 - Math.min(0.85, Math.abs(bx) / 26)) + by) * k, w * (1 - k * 0.86)]); };
  body(c, [lock(-4, -8, 4.4, 20, 0), lock(-8, -3, 4.6, 24, 0.3), lock(-10, 4, 4.4, 26, 0.6), lock(-11, 11, 4, 22, 0.9)], MANE, 0.35);
  part(c, (t) => t.poly([p(3, -6), p(7 - P.ear, -17 + P.ear), p(9, -4)], FARFUR[3]));
  if (g > 1) { body(c, [[p(3, 7 + g * 0.2, 4.2), p(13, 8 + g, 3)]], FARFUR); part(c, (t) => t.poly([p(5, 5), p(18, 8), p(14, 9 + g), p(7, 8 + g * 0.5)], '6e1f28'), null); for (let i = 0; i < 4; i++) mark(c, p(8 + i * 2, 6.6 + g * (0.6 + i * 0.1)), 1, 2, WHITE); }
  body(c, [[p(0, 0, 8.2), p(4, 1, 7.4), p(11, 4, 5.4), p(18, 6.4, 4.8)]], FUR);
  part(c, (t) => flesh(t, [[p(17.5, 6.6, 4.3), p(19.4, 7.4, 3.8)]], ['5b3430', '835048', 'a8746a', 'c99a8a', 'e6c0ac']), null);
  mark(c, p(20, 5), 2, 2, INK); if (g <= 1) c.line(...p(10, 9), ...p(20, 10.4), 1, '2a1218'); else for (let i = 0; i < 4; i++) mark(c, p(10 + i * 2.6, 8.4 + i * 0.4), 2, 2, WHITE);
  c.line(...p(9, 1), ...p(14, 3), 1, FUR[1]); // hollow cheek
  if (eye === 'shut') c.line(...p(3, 0), ...p(9, 1), 1, INK);
  else { part(c, (t) => t.poly([p(3, -2.6), p(10, -0.6), p(9, 2.6), p(4.6, 2.2)], eye === 'hot' ? 'ff5a30' : 'f04a34')); mark(c, p(6.4, -0.8), 1, 2, eye === 'hot' ? 'fff2a8' : 'ffd766'); c.line(...p(2, -4), ...p(10.4, -1.6), 1, INK); }
  body(c, [lock(3, -8, 2.6, 12, 0.2)], MANE, 0.35);
  part(c, (t) => { t.poly([p(-3, -6), p(0 - P.ear * 1.6, -19 + P.ear), p(5, -7)], FUR[3]); t.poly([p(-1, -7), p(0.4 - P.ear * 1.3, -15 + P.ear * 0.8), p(3, -8)], 'c98a7a'); });
  for (const n of [0, 1, 2]) { const h = lock(-6 - n * 1.6, -5 + n * 5, 0.5, 20 + n * 2, 0.15 + n * 0.2); for (let i = 0; i < 3; i++) c.line(h[i][0], h[i][1], h[i + 1][0], h[i + 1][1], 1, n === 1 ? 'ffe08a' : 'd9a441'); } // the three golden hairs
  if (P.steam > 0) for (let i = 0; i < 3; i++) { const k = (P.t * 2 + i / 3) % 1, [x, y] = p(24 + k * 9, 8 + k * 3); c.oval(x, y, 1 + k * 2, 1 + k * 1.6, k < 0.5 ? 'e8e4e8' : 'b0a8b4'); }
};
const tikbalang = {
  extra: { area: 14 },
  size: 128, before: 80, walkPx: 44, loopMs: 1100, again: 0.4, charge: 400,
  draw(c, P, eye) {
    const { hip, chest } = P;
    const hoof = ([x, y], a = 0) => { const q = frame(x, y, a); part(c, (t) => { t.poly([q(-3.4, -4), q(3, -4), q(5.4, 2), q(-3.6, 2)], HOOF[2]); t.line(...q(-2, -3), ...q(-2, 0), 2, HOOF[3]); }); body(c, [[q(-1, -6, 3.2), q(1, -5, 2.8)]], MANE, 0.3); };
    const leg = (toe, dx, ramp) => { const from = add(hip, [dx, 3]), hock = [toe[0] - 7, toe[1] - 13], [knee, end] = joint(from, hock, 14, 13.5, -1); body(c, [[[...from, 7.4], [...knee, 5.4], [...end, 3]]], ramp); body(c, [[[...end, 2.8], [toe[0] - 1, toe[1] - 5, 2.4]]], ramp); hoof(toe); };
    const arm = (hand, dx, ramp) => {
      const from = add(chest, dx), [elbow, end] = joint(from, hand, 17, 17, 1); body(c, [[[...from, 5.6], [...elbow, 3.9], [...end, 2.9]]], ramp);
      if (P.gallop > 0.5) return hoof(add(end, [0, 3]), P.handAngle);
      const a = Math.atan2(end[1] - elbow[1], end[0] - elbow[0]); talons(c, ...end, (a * 180) / Math.PI, 9, ramp, { palm: 3.6, spread: 24, nail: 'fff8ea', curl: 0.4 });
    };
    const tail = [[...add(hip, [-7, -3]), 2.4], [...add(hip, [-17 + P.blow[0] * 0.2, -4 + wave(P.t, 0.1) * 3]), 3.8], [...add(hip, [-23 + P.blow[0] * 0.5, 6 + P.blow[1] + wave(P.t, 0.25) * 4]), 3.6], [...add(hip, [-24 + P.blow[0] * 0.9, 17 + P.blow[1] * 1.6 + wave(P.t, 0.4) * 5]), 0.6]];
    body(c, [tail], MANE, 0.35);
    arm(P.farHand, [6, -1], FARFUR); leg(P.farToe, 4, FARFUR);
    body(c, [[[...hip, 8.4], [...mix(hip, chest, 0.5), 8.2], [...chest, 11]]], FUR, 0.07);
    part(c, (t) => flesh(t, [[[...add(chest, [5, 3]), 5.4], [...add(mix(hip, chest, 0.4), [4, 0]), 3.8]]], ['8f5638', 'a8643c', 'c98a55', 'dfb07a', 'efcb98']), null);
    leg(P.nearToe, -2, FUR);
    part(c, (t) => { const [x, y] = hip, w = P.blow[0] * 0.25; t.poly([[x - 7, y + 1], [x + 7, y + 1], [x + 6 + w, y + 13], [x + w, y + 16], [x - 6 + w, y + 13]], 'b43240'); t.line(x - 4, y + 4, x - 4 + w * 0.7, y + 12, 1, 'e0524c'); for (let i = -1; i < 2; i++) mark(t, [x + i * 3 + w * 0.6, y + 9], 2, 2, GOLD); const q = frame(x, y, P.belt); for (let i = -9; i <= 9; i++) { mark(t, q(i, -1), 1, 4, i % 4 ? 'b43240' : GOLD); mark(t, q(i, -1), 1, 1, 'f58a72'); } });
    body(c, [[[...add(chest, [1, -3]), 8.6], [...mix(chest, P.head, 0.55), 7], [...add(P.head, [-1, 1]), 6.8]]], FUR, 0.07);
    horseHead(c, P, eye); arm(P.nearHand, [-5, 1], FUR);
  },
};
{
  const N = { hip: [51, 73], chest: [60, 55], head: [70, 36], tilt: 8, jaw: 0, ear: 0, blow: [-3, 0], t: 0, belt: 0, steam: 0, gallop: 0, handAngle: 0, nearToe: [50, 100], farToe: [62, 99], nearHand: [62, 80], farHand: [80, 74] };
  const REAR = { ...N, hip: [48, 74], chest: [50, 53], head: [55, 32], tilt: -22, jaw: 1, blow: [5, 4], belt: -10, steam: 1, nearHand: [34, 28], farHand: [78, 28], nearToe: [44, 100], farToe: [66, 99] };
  const GALLOP = { ...N, hip: [42, 67], chest: [66, 67], head: [87, 57], tilt: 24, jaw: 0.7, ear: 7, blow: [-24, -4], belt: 60, steam: 1, gallop: 1 };
  const DOWN = { ...N, hip: [48, 84], chest: [60, 71], head: [75, 62], tilt: 28, jaw: 0.3, ear: 6, blow: [0, 2], belt: 14, steam: 1, nearHand: [70, 98], farHand: [84, 95], nearToe: [46, 100], farToe: [64, 99] };
  Object.assign(tikbalang, {
    move: (t) => { const a = step(t, 12, 9), f = step(t + 0.5, 12, 9); return [{ ...N, t, hip: [51, 73 + wave(t * 2) * 1.5], chest: [60, 55 + wave(t * 2, 0.1) * 1.8], head: [70 + wave(t, 0.2), 36 + wave(t * 2, 0.22) * 2.2], tilt: 8 + wave(t * 2, 0.3) * 4, ear: Math.max(0, wave(t, 0.3)) * 3, blow: [-3 + wave(t, 0.4) * 2, wave(t * 2, 0.3) * 2], nearToe: add([52, 100], a), farToe: add([60, 99], f), nearHand: [62 + f[0] * 0.9, 80 - Math.abs(f[0]) * 0.2], farHand: [78 + a[0] * 0.8, 74 - Math.abs(a[0]) * 0.2] }, 'calm']; },
    // It scrapes the ground with one hoof, then rears up and screams.
    warn: (t, i) => { const P = between([[0, N], [0.2, { ...DOWN, hip: [50, 75], chest: [61, 60], head: [74, 48] }], [0.45, { ...DOWN, hip: [50, 75], chest: [61, 60], head: [74, 49] }], [0.8, REAR], [1, REAR]], t); if (t > 0.1 && t < 0.5) P.nearToe = [50 + wave(t * 6) * 8, 98 - Math.max(0, wave(t * 6, 0.25)) * 5]; return [{ ...P, t, head: add(P.head, [tremble(t, i, 0.8), 0]) }, t > 0.15 ? 'hot' : 'calm']; },
    // It charges on all fours.
    attack: (t) => { const g = (late, r = 17) => step(t + late, r, 13), b = wave(t, 0.1); return [{ ...GALLOP, t, hip: [42, 67 + b * 4], chest: [66, 67 - b * 4], head: [87, 57 - wave(t, 0.2) * 5], tilt: 24 + wave(t, 0.25) * 7, blow: [-24, -4 + wave(t, 0.3) * 5], belt: 60 + b * 8, handAngle: wave(t) * 14, nearToe: add([42, 100], g(0)), farToe: add([46, 99], g(0.12)), nearHand: add([72, 96], g(0.5)), farHand: add([78, 95], g(0.62)) }, 'hot']; },
    // Up on two legs, then both front hooves smash down.
    area: (t) => { const HOOVES = { ...DOWN, hip: [49, 76], chest: [64, 66], head: [82, 58], tilt: 24, jaw: 1, blow: [-6, 6], belt: 16, gallop: 1, nearHand: [74, 94], farHand: [86, 92] }, k = (t - 0.3) / 0.7, s = t > 0.3 ? Math.sin(k * 36) * 2.4 * Math.max(0, 1 - k * 1.5) : 0; return [{ ...(t < 0.3 ? between([[0, REAR], [0.16, { ...REAR, chest: [51, 50], head: [57, 29], nearHand: [60, 22], farHand: [84, 24], gallop: 1 }], [0.3, HOOVES]], t) : { ...HOOVES, chest: [64, 66 + s], head: [82, 58 + s * 1.5] }), t }, 'hot']; },
    tired: (t) => [{ ...DOWN, t, chest: [60, 71 + wave(t) * 2], head: [75, 62 + wave(t, 0.12) * 2.6], jaw: 0.35 + wave(t) * 0.2 }, 'shut'],
    hurt: (t) => [{ ...mix({ ...N, chest: [54, 57], head: [55, 40], tilt: -34, jaw: 1, ear: 8, blow: [12, 0], nearHand: [66, 66], farHand: [80, 54] }, N, t * 0.6), t }, 'shut'],
  });
}

// ---------------------------------------------------------------- Siyokoy
const SCALE = ['0d2c36', '16505a', '23807a', '46b092', '9be0b0'], FARSCALE = ['0a222c', '113f48', '1b645f', '348a74', '6fb490'], FIN = ['5a1f3e', '943052', 'd0505e', 'f08a72', 'ffc09a'], PALE = ['6f9a8c', 'a4c8a4', 'd4e8bc', 'eef6d2', 'fffbe6'];
const fan = (c, at, tips) => part(c, (t) => { // a fin: skin between thin bones
  for (let i = 0; i < tips.length - 1; i++) { const m = [0, 1].map((k) => ((tips[i][k] + tips[i + 1][k]) / 2) * 0.82 + at[k] * 0.18); t.poly([at, tips[i], m, tips[i + 1]], FIN[i % 2 ? 2 : 1]); }
  for (const tip of tips) t.line(...at, ...tip, 1, FIN[3]);
});
const rays = (at, angle, spread, n, long) => Array.from({ length: n }, (_, i) => { const a = ((angle + (i / (n - 1) - 0.5) * spread) * Math.PI) / 180, l = long * (1 - Math.abs(i / (n - 1) - 0.45) * 0.35); return [at[0] + Math.cos(a) * l, at[1] + Math.sin(a) * l]; });
const siyokoyHead = (c, P, eye) => {
  const p = frame(...P.head, P.tilt), g = P.jaw * 9, turn = P.tilt, f = P.fins;
  fan(c, p(-2, -8), rays(p(-2, -8), -105 + turn - f * 10, 90 + f * 30, 6, 13 + f * 7));
  fan(c, p(-9, 1), rays(p(-9, 1), -170 + turn - f * 12, 75 + f * 30, 5, 13 + f * 5));
  for (const [x, l] of [[-6, 12], [-1, 16], [4, 15], [9, 11]]) body(c, [[p(x, 9 + g * 0.7, 2.4), p(x - 2 + wave(P.t, x * 0.05) * 2, 9 + g * 0.7 + l * 0.5, 2), p(x - 3 + wave(P.t, 0.2 + x * 0.05) * 4, 9 + g * 0.7 + l, 0.7)]], SCALE);
  body(c, [[p(-3, 8 + g * 0.6, 4.4), p(5, 10 + g, 4.8), p(12, 8 + g, 3.4)]], PALE);
  body(c, [[p(-2, -4, 11), p(1, 1, 11.4), p(8, 1, 7)]], SCALE);
  part(c, (t) => { for (let j = -11; j < 0; j += 3) for (let i = -9; i < 2; i += 4) mark(t, p(i + (j & 1 ? 2 : 0), j), 1, 1, SCALE[1]); }, null);
  part(c, (t) => t.poly([p(-6, 5), p(14, 4), p(14, 7 + g), p(4, 8 + g), p(-5, 6 + g * 0.5)], '2a0f22'), null);
  for (let i = 0; i < 8; i++) { const x = -4 + i * 2.4; c.line(...p(x, 5), ...p(x + 0.3, 6.5 + (i % 2) + P.jaw * 2), 1, WHITE); if (g > 3 && i > 0) c.line(...p(x, 7 + g * (0.5 + i * 0.06)), ...p(x, 5.6 + g * (0.5 + i * 0.06)), 1, 'd8e4d0'); }
  for (const [x, r] of [[4, 5], [13, 3.8]]) { // bulging eyes
    body(c, [[p(x, -5, r)]], eye === 'shut' ? SCALE : eye === 'hot' ? ['a83418', 'f0702c', 'ffb04a', 'ffd880', 'fff0c0'] : ['b87a1c', 'f0b83c', 'ffe27a', 'fff2b0', 'fffbe0']);
    if (eye === 'shut') c.line(...p(x - 3, -5), ...p(x + 3, -5), 1, INK); else { c.line(...p(x + 1, -8), ...p(x + 1, -3), 1, INK); mark(c, p(x - 2, -8), 1, 1, WHITE); }
  }
  if (eye === 'hot') { c.line(...p(-1, -10), ...p(8, -8), 2, SCALE[0]); }
  c.dot(...p(12, 1), SCALE[0]); c.dot(...p(14, 1), SCALE[0]);
};
const siyokoy = {
  extra: { area: 14 },
  size: 128, before: 96, walkPx: 40, loopMs: 1100, again: 0.4, mixed: true,
  draw(c, P, eye) {
    const { hip, chest } = P;
    const leg = (toe, dx, ramp) => { const from = add(hip, [dx, 3]), [knee, end] = joint(from, [toe[0] - 2, toe[1] - 5], 14, 13, -1); fan(c, [end[0], end[1] + 2], [[end[0] - 4, toe[1] + 3], [end[0] + 5, toe[1] + 4], [end[0] + 11, toe[1] + 3], [end[0] + 15, toe[1]]]); body(c, [[[...from, 8], [...knee, 6], [...end, 4]]], ramp); fan(c, knee, rays(knee, 200, 70, 3, 10)); };
    const arm = (hand, dx, ramp, angle) => {
      const from = add(chest, dx), [elbow, end] = joint(from, hand, 19, 19, 1); fan(c, elbow, rays(elbow, 175 - P.fins * 20, 80 + P.fins * 20, 4, 11 + P.fins * 3)); fan(c, end, rays(end, angle, 100, 5, 13));
      body(c, [[[...from, 6.8], [...elbow, 4.9], [...end, 4]]], ramp); for (const [x, y] of rays(end, angle, 100, 5, 14)) c.dot(x, y, WHITE);
    };
    arm(P.farHand, [9, -2], FARSCALE, P.farAngle); leg(P.farToe, 6, FARSCALE);
    const back = curve([[...add(hip, [-10, -6]), 1], [...add(mix(hip, chest, 0.5), [-13, -4]), 1], [...add(chest, [-12, -10]), 1]]), tips = [5, 22, 40, 58].map((i) => back[Math.min(i, back.length - 1)]);
    for (const [x, y] of tips) fan(c, [x + 5, y + 4], rays([x + 5, y + 4], 205 + P.fins * 12, 55, 3, 13 + P.fins * 5)); // a fin along the back
    body(c, [[[...hip, 11.5], [...mix(hip, chest, 0.5), 12.6], [...chest, 15.4]]], SCALE);
    part(c, (t) => flesh(t, [[[...add(chest, [6, 3]), 8], [...add(mix(hip, chest, 0.35), [5, 0]), 7]]], PALE), null);
    for (let i = 0; i < 5; i++) { const [x, y] = add(mix(chest, hip, i * 0.2), [5, 3]); c.line(x - 5, y, x + 6, y - 1, 1, PALE[1]); }
    for (let i = 0; i < 3; i++) c.line(...add(chest, [-7 + i * 3, -7]), ...add(chest, [-9 + i * 3, -1]), 1, FIN[1]);
    leg(P.nearToe, -3, SCALE);
    part(c, (t) => { const [x, y] = add(hip, [2, 2]); for (let i = -7; i <= 7; i++) { const l = 10 + ((i * 7 + 70) % 5); t.line(x + i * 1.8, y, x + i * 1.9 + P.cloth + wave(P.t, i * 0.09), y + l, 1, i % 3 ? '2f7a3a' : '58a848'); } const q = frame(x, y - 2, P.belt); for (let i = -13; i <= 13; i++) { mark(t, q(i, 0), 1, 3, '7c5a2c'); mark(t, q(i, 0), 1, 1, 'c49a52'); } for (const i of [-10, -3, 4, 10]) t.oval(...q(i, 2), 2.2, 1.9, 'f0cabc'); });
    const gem = add(chest, [8 + P.cloth * 0.3, 8]); c.line(...add(chest, [-4, -6]), ...gem, 1, 'c49a52'); c.line(...add(chest, [13, -5]), ...gem, 1, 'c49a52');
    part(c, (t) => { t.oval(...gem, 4.4, 4.4, 'b8c8f4'); t.oval(gem[0] - 1, gem[1] - 1, 2.6, 2.6, 'f4f8ff'); }, '3a4a7c'); // the stolen Moon Stone
    siyokoyHead(c, P, eye); arm(P.nearHand, [-6, 0], SCALE, P.nearAngle);
  },
};
{
  const N = { hip: [53, 80], chest: [62, 62], head: [76, 45], tilt: 4, jaw: 0.15, fins: 0, cloth: 0, belt: 0, t: 0, nearToe: [49, 106], farToe: [67, 105], nearHand: [62, 92], farHand: [90, 84], nearAngle: 80, farAngle: 60 };
  const FLARE = { ...N, hip: [51, 80], chest: [55, 60], head: [62, 40], tilt: -14, jaw: 1, fins: 1, belt: -6, nearHand: [34, 38], farHand: [90, 34], nearAngle: -110, farAngle: -60 };
  const LUNGE = { ...N, hip: [44, 78], chest: [66, 68], head: [86, 60], tilt: 10, jaw: 1, fins: 0.6, cloth: -9, belt: 24, nearToe: [26, 102], farToe: [34, 98], nearHand: [98, 84], farHand: [106, 58], nearAngle: 20, farAngle: -10 };
  const SPIT = { ...N, hip: [51, 81], chest: [65, 65], head: [83, 52], tilt: 4, jaw: 1, fins: 0.8, cloth: -3, belt: 8, nearHand: [88, 82], farHand: [100, 66], nearAngle: 10, farAngle: -10, nearToe: [40, 106], farToe: [72, 105] };
  const DOWN = { ...N, hip: [50, 89], chest: [60, 75], head: [73, 63], tilt: 20, jaw: 0.3, fins: -0.6, belt: 12, nearHand: [68, 102], farHand: [90, 100], nearAngle: 30, farAngle: 20, nearToe: [52, 106], farToe: [72, 105] };
  Object.assign(siyokoy, {
    move: (t) => { const a = step(t, 11, 8), f = step(t + 0.5, 11, 8); return [{ ...N, t, hip: [53, 80 + wave(t * 2) * 1.4], chest: [62 + wave(t, 0.1), 62 + wave(t * 2, 0.1) * 1.8], head: [76 + wave(t, 0.2) * 1.4, 45 + wave(t * 2, 0.2) * 2], tilt: 4 + wave(t, 0.1) * 5, fins: wave(t, 0.3) * 0.25, jaw: 0.15 + Math.max(0, wave(t)) * 0.2, cloth: wave(t, 0.2) * 3, nearToe: add([51, 106], a), farToe: add([64, 105], f), nearHand: [62 + f[0] * 0.9, 92 + wave(t * 2, 0.2)], farHand: [88 + a[0] * 0.8, 84 + wave(t * 2, 0.2)], nearAngle: 80 - f[0] * 2, farAngle: 60 - a[0] * 2 }, 'calm']; },
    warn: (t, i) => { const P = between([[0, N], [0.3, { ...DOWN, hip: [51, 84], jaw: 0, fins: -0.6 }], [0.75, FLARE], [1, FLARE]], t), s = tremble(t, i); return [{ ...P, t, fins: P.fins + s * 0.12, head: add(P.head, [s, 0]) }, t > 0.3 ? 'hot' : 'calm']; },
    attack: (t) => [{ ...between([[0, mix(FLARE, LUNGE, 0.5)], [0.2, LUNGE], [0.75, LUNGE], [1, { ...LUNGE, hip: [50, 82], nearToe: [38, 106], farToe: [66, 105], nearHand: [92, 98], farHand: [104, 88], nearAngle: 60, farAngle: 40, jaw: 0.4, cloth: 2 }]], t), t: t * 2 }, 'hot'],
    cast: (t) => [{ ...between([[0, mix(FLARE, SPIT, 0.5)], [0.25, SPIT], [0.7, { ...SPIT, head: [86, 53] }], [1, { ...SPIT, jaw: 0.4 }]], t), t }, 'hot'],
    // Both arms go up, then push the sea forward.
    area: (t) => [{ ...between([[0, FLARE], [0.15, { ...FLARE, head: [66, 38], fins: 1.2 }], [0.32, { ...LUNGE, hip: [51, 82], nearToe: [40, 106], farToe: [68, 105], nearHand: [92, 86], farHand: [104, 74], nearAngle: 10, farAngle: 0, fins: 1.2 }], [0.75, { ...LUNGE, hip: [51, 83], nearToe: [40, 106], farToe: [68, 105], nearHand: [94, 88], farHand: [105, 76], nearAngle: 10, farAngle: 0, fins: 1 }], [1, { ...N, jaw: 0.4, chest: [64, 64], head: [79, 50] }]], t), t }, 'hot'],
    tired: (t) => [{ ...DOWN, t, chest: [60, 75 + wave(t) * 1.8], head: [73, 63 + wave(t, 0.12) * 2.4], fins: -0.6 + wave(t) * 0.25, jaw: 0.35 + wave(t) * 0.2 }, 'shut'],
    hurt: (t) => [{ ...mix({ ...N, chest: [54, 63], head: [58, 48], tilt: -30, jaw: 1, fins: 1, cloth: 6, nearHand: [68, 72], farHand: [86, 58], nearAngle: 0, farAngle: -30 }, N, t * 0.6), t }, 'shut'],
  });
}

// ---------------------------------------------------------------- Berberoka
const MOSS = ['16282c', '244844', '3a6e5c', '5c9a74', '94c890'], FARMOSS = ['101e22', '1b3634', '2c5447', '467659', '6f9a70'], WET = ['1c4a6c', '2a74a0', '48a8cc', '8cdcec', 'd8fafc'];
const berberoka = {
  extra: { area: 14 },
  size: 128, before: 96, walkPx: 30, loopMs: 1200, again: 0.4,
  draw(c, P, eye) {
    const { hip, chest, head } = P, F = P.fat, belly = add(mix(hip, chest, 0.35), [5, 1]);
    const leg = (toe, dx, ramp) => { const from = add(hip, [dx, 5]); body(c, [[[...from, 9], [toe[0] - 1, toe[1] - 6, 7.4]]], ramp, 0.3); body(c, [[[toe[0], toe[1] - 1, 4.6], [toe[0] + 8, toe[1], 3.8]]], ramp); for (const d of [7, 10, 12]) c.dot(toe[0] + d, toe[1] + 2, 'd8e4b8'); };
    const arm = (hand, dx, ramp) => { const from = add(chest, dx), [elbow, end] = joint(from, hand, 19, 19, 1); body(c, [[[...from, 7.8], [...elbow, 6.4], [...end, 5.8]]], ramp, 0.3); const a = Math.atan2(end[1] - elbow[1], end[0] - elbow[0]); for (const s of [-3.6, 0, 3.6]) body(c, [[[end[0] + Math.cos(a) * 6 - Math.sin(a) * s, end[1] + Math.sin(a) * 6 + Math.cos(a) * s, 2.3], [end[0] + Math.cos(a) * 9 - Math.sin(a) * s, end[1] + Math.sin(a) * 9 + Math.cos(a) * s, 1.5]]], ramp); };
    arm(P.farHand, [11, -2], FARMOSS); leg(P.farToe, 9, FARMOSS);
    body(c, [[[...chest, 15.5], [...belly, 20 + F]]], MOSS, 0.3);
    part(c, (t) => { // a belly full of water: it moves, and small things live in it
      const R = 15 + F, m = add(belly, [4, 1]); flesh(t, [[[...m, R]]], WET);
      for (let x = -R; x <= R; x++) { const y = -R * 0.55 + P.slosh * (x / R) * 4 + Math.sin(x * 0.4 + P.t * 12.6) * 0.9; for (let v = -R; v < y; v++) if (x * x + v * v < (R - 1) ** 2) t.dot(m[0] + x, m[1] + v, v > y - 1.4 ? 'ffffff' : 'b8ecf4'); }
      for (let i = 0; i < 4; i++) { const k = (P.t + i * 0.27) % 1; t.oval(m[0] + Math.sin(i * 2.2) * R * 0.55 + wave(k), m[1] + R * (0.7 - k * 1.1), 1.3, 1.3, WET[4]); }
      const a = P.t * Math.PI * 2, fx = m[0] + Math.cos(a) * R * 0.45, fy = m[1] + 3 + Math.sin(a * 2) * 2, s = Math.sin(a) > 0 ? -1 : 1; t.poly([[fx - s * 3, fy], [fx - s * 7, fy - 3], [fx - s * 7, fy + 3]], 'f0a04c'); t.oval(fx, fy, 4, 2.3, 'f0a04c'); t.dot(fx + s * 2, fy - 1, INK);
    }, MOSS[0]);
    leg(P.nearToe, -4, MOSS);
    const p = frame(...head, P.tilt), g = P.jaw * 6, sway = P.sway;
    body(c, [[p(-5, 0, 12), p(6, 1, 11)], [p(2, 8, 8), p(8, 8 + g * 0.4, 7)]], MOSS, 0.2);
    part(c, (t) => t.oval(...p(9, 9 + g * 0.2), P.suck ? 3.4 : 7.6 - P.jaw * 1.4, P.suck ? 3.4 : 1.8 + g * 0.8, '14202c'), P.suck ? MOSS[4] : INK);
    if (!P.suck) for (const x of [4, 13]) c.line(...p(x, 7), ...p(x, 10 + P.jaw), 2, WHITE); // two flat tusks
    for (const [x, r] of [[3, 4], [13, 3.3]]) { part(c, (t) => t.oval(...p(x, 0), r, r - 0.3, eye === 'shut' ? MOSS[2] : 'f4f0b0')); if (eye === 'shut') c.line(...p(x - 3, 0), ...p(x + 3, 0), 1, INK); else mark(c, p(x + 0.4, -1), 2, 3, eye === 'hot' ? 'c02838' : INK); }
    if (eye === 'hot') { c.line(...p(-2, -5), ...p(7, -3), 2, MOSS[0]); c.line(...p(11, -3), ...p(17, -5), 2, MOSS[0]); }
    for (let i = -5; i <= 4; i++) { const a = p(i * 2.9, -9 - (Math.abs(i) < 3 ? 2 : 0)), l = 8 + (i % 2 ? 5 : 0) + (i < -2 ? 9 : i > -1 ? -4 : 0); body(c, [[[...a, 2.3], [a[0] + i * 0.7 + sway * 0.5, a[1] + l * 0.5, 1.9], [a[0] + i * 1.1 + sway + wave(P.t, i * 0.1) * 1.6, a[1] + l, 0.7]]], ['0d2a2c', '1f5a34', '3f8a44', '6cac50', '9cd06a']); }
    arm(P.nearHand, [-8, 0], MOSS);
    for (let i = 0; i < 3; i++) { const k = (P.t * 2 + i / 3) % 1; if (k < 0.8) mark(c, [hip[0] - 12 + i * 13, hip[1] + 8 + k * 16], 1, 2, WET[3]); } // it always drips
  },
};
{
  const N = { hip: [56, 83], chest: [59, 61], head: [71, 42], tilt: 2, jaw: 0.1, fat: 0, slosh: 0, sway: 0, suck: false, t: 0, nearToe: [49, 105], farToe: [72, 104], nearHand: [44, 90], farHand: [92, 82] };
  const FULL = { ...N, hip: [54, 83], chest: [55, 59], head: [62, 36], tilt: -16, suck: true, fat: 6, nearHand: [32, 62], farHand: [92, 58] }, POUR = { ...N, hip: [53, 83], chest: [65, 64], head: [84, 50], tilt: 10, jaw: 1, fat: -4, slosh: 1, sway: -4, nearHand: [46, 92], farHand: [94, 86], nearToe: [42, 105], farToe: [76, 104] };
  const DOWN = { ...N, hip: [54, 89], chest: [58, 72], head: [70, 58], tilt: 18, jaw: 0.4, fat: -5, nearHand: [46, 101], farHand: [90, 99] };
  Object.assign(berberoka, {
    move: (t) => { const a = step(t, 8, 7), f = step(t + 0.5, 8, 7); return [{ ...N, t, hip: [56 + wave(t) * 2, 83 + wave(t * 2) * 1.3], chest: [59 + wave(t, 0.08) * 2.6, 61 + wave(t * 2, 0.1) * 1.6], head: [71 + wave(t, 0.16) * 3, 42 + wave(t * 2, 0.2) * 2], tilt: 2 + wave(t, 0.1) * 6, slosh: wave(t, 0.25), sway: -wave(t, 0.25) * 3, nearToe: add([51, 105], a), farToe: add([70, 104], f), nearHand: [44 + f[0], 90], farHand: [92 + a[0], 82] }, 'calm']; },
    // It drinks until it is as round as a jar.
    warn: (t, i) => { const P = between([[0, N], [0.2, { ...N, head: [76, 48], tilt: 10, suck: true }], [0.8, FULL], [1, { ...FULL, fat: 7.5 }]], t), s = tremble(t, i, 0.7); return [{ ...P, t: t * 2, fat: P.fat + (i % 2) * 0.8, slosh: wave(t * 2), head: add(P.head, [s, 0]) }, t > 0.15 ? 'hot' : 'calm']; },
    attack: (t) => [{ ...between([[0, { ...mix(FULL, POUR, 0.5), suck: false }], [0.3, { ...POUR, fat: 1 }], [0.7, POUR], [1, { ...POUR, jaw: 0.4 }]], t), t }, 'hot'],
    // It throws its head back and spits the whole belly into the sky.
    area: (t, i) => { const UPWARD = { ...FULL, suck: false, jaw: 1, head: [64, 34], tilt: -42, fat: 6 }; return [{ ...between([[0, { ...FULL, suck: false }], [0.15, UPWARD], [0.8, { ...UPWARD, fat: -4 }], [1, { ...N, fat: -5, jaw: 0.4 }]], t), t: t * 2, slosh: wave(t * 3), sway: (i % 2) * 2 }, 'hot']; },
    tired: (t) => [{ ...DOWN, t, chest: [58, 72 + wave(t) * 1.8], head: [70, 58 + wave(t, 0.12) * 2.4], slosh: wave(t, 0.2) * 0.6, jaw: 0.4 + wave(t) * 0.2 }, 'shut'],
    hurt: (t) => [{ ...mix({ ...N, chest: [52, 62], head: [54, 45], tilt: -26, jaw: 1, slosh: -1.4, fat: 1, sway: 6, nearHand: [54, 74], farHand: [88, 60] }, N, t * 0.6), t }, 'shut'],
  });
}

// ---------------------------------------------------------------- Buwaya, the Old One
const CROC = ['1c2a1e', '34482c', '55683a', '7c8c4c', 'a8b46c'], FARCROC = ['151f18', '263622', '3f4e2c', '5c6a3a', '7c8850'], BELLY = ['8a7a4c', 'b4a268', 'd8c88c', 'ece0ac', 'fbf4cc'], SURFACE = 108;
const drawCroc = (c, P, eye) => {
  const { hip, chest } = P;
  const tail = curve([[...add(hip, [-6, 2]), 10], [...add(hip, [-20, 5 + P.tail * 0.3]), 7.4], [...add(hip, [-33, 2 + P.tail]), 4.8], [...add(hip, [-40, -7 + P.tail * 2]), 2.8], [...add(hip, [-39, -18 + P.tail * 2.8]), 0.8]]);
  const leg = (toe, from, ramp) => { const [knee, end] = joint(from, [toe[0] - 2, toe[1] - 4], 11, 11, from[0] < 60 ? -1 : 1); body(c, [[[...from, 6.4], [...knee, 5], [...end, 3.4]]], ramp); body(c, [[[end[0], end[1] + 3, 2.8], [end[0] + 5, end[1] + 4, 2.4]]], ramp); for (const d of [3, 6, 9]) mark(c, [end[0] + d, end[1] + 5], 2, 2, WHITE); };
  leg(P.farBack, add(hip, [4, 6]), FARCROC); leg(P.farFront, add(chest, [2, 5]), FARCROC);
  body(c, [tail.filter((_, i) => i % 8 === 0)], CROC, 0.25);
  body(c, [[[...hip, 11.5], [...add(mix(hip, chest, 0.5), [0, 0]), 13.6], [...chest, 11.6]]], CROC, 0.25);
  part(c, (t) => flesh(t, [[[...add(hip, [0, 9]), 3.4], [...add(mix(hip, chest, 0.5), [0, 11]), 4], [...add(chest, [3, 8]), 4]]], BELLY), null);
  const top = curve([[...add(hip, [-34, -3 + P.tail]), 3], [...add(hip, [-20, -2 + P.tail * 0.3]), 6], [...add(hip, [-6, -9]), 8], [...add(mix(hip, chest, 0.5), [0, -13]), 9], [...add(chest, [4, -11]), 6]]);
  top.forEach(([x, y, h], i) => { if (i % 15 === 7) part(c, (t) => t.poly([[x - 4, y + 4], [x - 1, y - h * P.ridge], [x + 4, y + 4]], CROC[2])); });
  { const [x, y] = add(mix(hip, chest, 0.5), [-3, -11]), a = P.shake; c.line(x, y, x - 9 + a, y - 20, 3, INK); c.line(x + 1, y, x - 8 + a, y - 20, 1, 'c08548'); part(c, (t) => t.poly([[x - 12 + a, y - 24], [x - 5 + a, y - 24], [x - 6 + a, y - 20], [x - 14 + a * 2, y - 18]], 'a02c38')); } // the spear of an old hunter
  leg(P.nearBack, add(hip, [-1, 6]), CROC);
  const p = frame(...P.head, P.tilt), g = P.jaw * 17;
  body(c, [[[...chest, 10], [...mix(chest, P.head, 0.5), 9.4], [...p(-4, 1), 8.6]]], CROC, 0.25);
  body(c, [[p(-4, 6, 6.6), p(10, 8 + g * 0.6, 4.6), p(27, 7 + g, 3)]], CROC, 0.2);
  if (g > 2) part(c, (t) => { t.poly([p(0, 2), p(27, 3 - g * 0.12), p(26, 5 + g), p(2, 8)], 'a83a48'); t.poly([p(4, 6), p(20, 5 + g * 0.72), p(18, 3 + g * 0.6), p(6, 4)], 'd8606c'); }, '5a1c2c');
  body(c, [[p(-5, 0, 8.6), p(9, 0 - g * 0.12, 5.6), p(26, 2 - g * 0.3, 4)]], CROC, 0.25);
  for (let i = 0; i < 7; i++) { const x = 5 + i * 3.4; c.line(...p(x, 4 - g * (0.05 + i * 0.035)), ...p(x, 7 - g * (0.05 + i * 0.035)), 2, WHITE); if (g > 3) c.line(...p(x, 5 + g * (0.35 + i * 0.075)), ...p(x, 3 + g * (0.35 + i * 0.075)), 2, 'e4dcc0'); }
  mark(c, p(27, -2 - g * 0.3), 2, 1, INK); for (const [a, b] of [[-9, 3], [-7, 7], [5, 0], [11, 0], [16, 1]]) mark(c, p(a, b), 2, 1, CROC[1]);
  part(c, (t) => t.oval(...p(-1, -8), 4.8, 4.4, CROC[3])); // the eye sits high, to look out of the water
  if (eye === 'shut') c.line(...p(-4, -8), ...p(2, -8), 1, INK); else { part(c, (t) => t.oval(...p(0, -8), 3.1, 2.8, eye === 'hot' ? 'ff7a2c' : 'f7c64a'), null); c.line(...p(0.5, -10), ...p(0.5, -6), 1, INK); mark(c, p(-1, -10), 1, 1, WHITE); }
  leg(P.nearFront, add(chest, [-1, 5]), CROC);
};
const buwaya = {
  extra: { area: 14 },
  size: 128, before: 96, loopMs: 1300, again: 0.45, water: true,
  draw(c, P, eye) {
    if (P.sink <= 0.02) return drawCroc(c, P, eye);
    // Under the water: everything below the waterline is hidden.
    const sheet = canvas(128, 128), t = sheet.cell(0, 0, 128, 128), d = P.sink * 37; drawCroc(t, P, eye);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const k = (y * 128 + x) * 4, v = y + d; if (sheet.px[k + 3] && v < SURFACE + Math.sin(x * 0.35 + P.t * 6.3) * 0.8) c.dot(x, v, sheet.px.subarray(k, k + 3).toString('hex')); }
    const y = SURFACE;
    for (const [x, w, n] of [[24, 13, 0], [56, 24, 0.3], [84, 13, 0.6], [108, 9, 0.8]]) { const r = w + wave(P.t, n) * 2.4; c.oval(x, y, r, 2.4, '3a8486'); c.oval(x, y + 0.6, r - 2, 1.4, '8fdcc4'); }
    for (let i = 0; i < 4; i++) { const k = (P.t * 2 + i * 0.27) % 1; c.oval(97 + Math.sin(i * 2) * 6, y - 3 - k * 9, 1 + k, 1 + k, k > 0.7 ? 'e6fff4' : '8fdcc4'); }
  },
};
{
  const N = { hip: [46, 82], chest: [68, 80], head: [82, 74], tilt: 0, jaw: 0, tail: 0, ridge: 1, shake: 0, sink: 1, t: 0, nearBack: [40, 104], farBack: [54, 103], nearFront: [68, 104], farFront: [80, 103] };
  const UP = { ...N, sink: 0 }, ROAR = { ...UP, hip: [44, 84], chest: [64, 74], head: [74, 58], tilt: -26, jaw: 1, tail: -5, ridge: 1.4 }, LUNGE = { ...UP, hip: [44, 78], chest: [69, 74], head: [86, 68], tilt: -4, jaw: 1, tail: 4, ridge: 1.2, nearBack: [26, 100], farBack: [34, 97], nearFront: [82, 98], farFront: [92, 95] }, BITE = { ...LUNGE, head: [89, 74], tilt: 8, jaw: 0, hip: [46, 80], nearBack: [36, 104], farBack: [48, 103], nearFront: [76, 104], farFront: [88, 103], tail: -7 };
  const FLAT = { ...UP, hip: [46, 91], chest: [68, 90], head: [84, 90], tilt: 6, jaw: 0.12, tail: 5, ridge: 0.8, nearBack: [36, 104], farBack: [54, 103], nearFront: [74, 104], farFront: [86, 103] };
  Object.assign(buwaya, {
    move: (t) => [{ ...N, t, hip: [46, 82 + wave(t, 0.2) * 1.4], chest: [68, 80 + wave(t, 0.1) * 1.4], head: [82, 74 + wave(t) * 1.6], tail: wave(t, 0.4) * 7, shake: wave(t, 0.3) * 1.5 }, 'calm'],
    warn: (t, i) => { const P = between([[0, N], [0.4, { ...UP, head: [80, 68], tilt: -8, jaw: 0.3 }], [0.75, ROAR], [1, ROAR]], t), s = tremble(t, i); return [{ ...P, t, head: add(P.head, [s, 0]), shake: s * 1.5 }, t > 0.1 ? 'hot' : 'calm']; },
    attack: (t) => [{ ...between([[0, mix(ROAR, LUNGE, 0.5)], [0.22, LUNGE], [0.58, LUNGE], [0.7, BITE], [1, BITE]], t), t, shake: wave(t * 3) * 2 }, 'hot'],
    // It bursts out of the water, straight up, and falls back on its belly.
    area: (t) => [{ ...between([[0, { ...ROAR, sink: 0.6 }], [0.14, { ...ROAR, sink: 0, chest: [64, 66], head: [76, 50], tilt: -40, jaw: 1, tail: 10 }], [0.5, { ...ROAR, sink: 0, chest: [64, 68], head: [77, 53], tilt: -36, jaw: 1, tail: 8 }], [0.68, BITE], [1, BITE]], t), t, shake: wave(t * 3) * 2 }, 'hot'],
    tired: (t) => [{ ...FLAT, t, chest: [68, 90 + wave(t) * 1.4], head: [84, 90 + wave(t, 0.1) * 1.2], jaw: 0.16 + wave(t) * 0.1, tail: 5 + wave(t, 0.3) * 2 }, 'shut'],
    hurt: (t) => [{ ...mix({ ...FLAT, head: [78, 80], tilt: -20, jaw: 0.7, tail: -6, shake: 5 }, FLAT, t * 0.7), t }, 'shut'],
  });
}

// ---------------------------------------------------------------- Bakunawa
// A long teal serpent with a golden belly, bone spikes and colored whiskers. He carries the moon he stole.
const TEAL = ['061a26', '0b3346', '125a6e', '1f8492', '5cc0ba'], GILT = ['5a3210', '8c561a', 'c4842a', 'e6b04a', 'f8dc90'], SPIKE = ['6a6458', 'a49a86', 'cfc6ae', 'ece4cc', 'fffaf0'], MOONROCK = ['4a4c58', '6e717c', '9699a2', 'bcbfc6', 'e4e6ea'], GOLDHORN = ['6e4210', 'a86c18', 'd99a28', 'f4c44a', 'ffe894'], RED = ['5c1024', '92183a', 'c62c48', 'e85a5c', 'ff9c88'], PURPLE = ['32164c', '552878', '7c42a6', 'a86cd0', 'd8a8ee'];
/** A long whisker that streams behind the head. `root` and `to` are seen from the head. */
const ribbon = (c, p, P, root, to, w, ramp, late, bow = 0) => body(c, [[0, 0.25, 0.5, 0.75, 1].map((k) => p(root[0] + (to[0] - root[0]) * k * (1 + P.wind * 0.12), root[1] + (to[1] - root[1]) * k * (1 - P.wind * 0.35) - Math.sin(k * Math.PI) * bow + wave(P.t, k * 0.6 + late) * 5 * k, Math.max(0.5, w * (1 - k * 0.85))))], ramp);
const bakunawaHead = (c, P, eye) => {
  const q = frame(...P.head, P.tilt), Z = 1.14, p = (x, y, r) => (r === undefined ? q(x * Z, y * Z) : q(x * Z, y * Z, r * Z)), g = P.jaw * 13, f = P.flare;
  ribbon(c, p, P, [16, -5], [-46, -12 - f * 5], 1.8, RED, 0.1, 10); ribbon(c, p, P, [-4, 6], [-30, 20 + f * 4], 2.4, PURPLE, 0.35, -3);
  // The bone mane: long thin spikes, swept back.
  part(c, (t) => { for (const [x, y, a, b] of [[-2, -7, -15, -20], [-6, -6, -24, -15], [-9, -3, -28, -7], [-10, 1, -27, 2], [-9, 5, -22, 10]]) { const tip = p(a - f * 2, b - (b < 0 ? f * 3 : -f * 3) + wave(P.t, a * 0.02) * 1.4); t.poly([p(x + 2, y - 3), tip, p(x + 1, y + 4)], SPIKE[2]); t.line(...p(x + 1, y - 1), ...tip, 1, SPIKE[4]); } }, SPIKE[0]);
  ribbon(c, p, P, [-1, -7], [-38, -5 - f * 4], 2.8, GOLDHORN, 0.2, 9);
  // Lower jaw, mouth, tongue.
  body(c, [[p(-6, 5, 6), p(6, 7 + g * 0.6, 4.2), p(17, 6 + g, 3), p(23, 4 + g * 1.05, 2)]], TEAL); part(c, (t) => flesh(t, [[p(-4, 9, 3), p(7, 10 + g * 0.65, 2.2), p(17, 8.4 + g, 1.4)]], GILT), null);
  if (g > 2) {
    part(c, (t) => t.poly([p(-1, 1), p(25, -1 - g * 0.2), p(21, 4 + g), p(6, 6 + g * 0.6), p(-2, 6)], '5a1428'), '2c0a18');
    body(c, [[p(3, 4 + g * 0.3, 2.2), p(12, 3 + g * 0.7, 2), p(20, 1 + g * 0.6 + wave(P.t * 2) * 1.5, 1.2), p(26, -1 + g * 0.6 + wave(P.t * 2, 0.2) * 2, 0.6)]], PURPLE, 0, null);
  }
  // Skull with a long snout: high brow, a dip, then the nose.
  body(c, [[p(-8, 0, 8.4), p(2, -3 - g * 0.15, 7.4), p(12, -1.4 - g * 0.35, 4.8), p(20, -1.6 - g * 0.5, 4.2), p(26, -2 - g * 0.6, 3.4)]], TEAL, 0.14);
  body(c, [[p(24, -5 - g * 0.6, 2.2)]], TEAL); mark(c, p(26, -4.6 - g * 0.6), 2, 1, INK);
  for (const [x, y] of [[9, -5.4], [13, -5], [17, -5.2]]) part(c, (t) => t.poly([p(x - 2, y - g * 0.4), p(x - 4, y - 5 - g * 0.4), p(x + 2, y - g * 0.4)], SPIKE[3]), SPIKE[0]); // small bones on the nose
  for (let i = 0; i < 7; i++) { // long uneven teeth
    const x = 5 + i * 3.3, up = 2.6 - g * (0.2 + i * 0.055), long = [3, 5, 3, 4, 3, 6, 4][i] * (g > 2 ? 1 : 0.7); part(c, (t) => t.poly([p(x - 1.2, up), p(x + 0.4, up + long), p(x + 1.4, up)], WHITE), null);
    if (g > 2 && i < 5) { const down = 5 + g * (0.62 + i * 0.09); part(c, (t) => t.poly([p(x, down), p(x + 1, down - [5, 3, 4, 3, 5][i]), p(x + 2.4, down)], WHITE), null); }
  }
  // Deep eye under a gold brow.
  const eyeOf = () => {
    part(c, (t) => t.oval(...p(4, -3.8 - g * 0.15), 5, 3.4, '04101a'), null);
    if (eye === 'shut') return c.line(...p(0, -3.4), ...p(8, -2.8), 1, TEAL[4]);
    part(c, (t) => t.poly([p(-0.4, -5.6), p(8.6, -2.8), p(5, -1), p(1, -2)], eye === 'hot' ? 'ff5a28' : 'ffc83c'), null); mark(c, p(4, -3.9), 1, 3, eye === 'hot' ? 'fff2a8' : INK);
  };
  body(c, [[p(-10, 5, 3.4), p(-3, 6.5, 3), p(3, 4.6, 1.6)]], TEAL, 0.2); c.line(...p(-4, -1), ...p(3, 2), 1, TEAL[1]); c.line(...p(9, 0.6 - g * 0.3), ...p(20, 0.4 - g * 0.5), 1, TEAL[1]); // cheek and lip
  ribbon(c, p, P, [9, -7], [-34, -15 - f * 4], 3, GOLDHORN, 0, 8); body(c, [[p(-3, -9, 2), p(4, -8.6, 2), p(9.6, -6 - g * 0.2, 1)]], GOLDHORN); eyeOf();
  ribbon(c, p, P, [0, 7], [-22, 26 + f * 4], 2.6, PURPLE, 0.15, -4); ribbon(c, p, P, [21, 0 - g * 0.4], [-20, 13 + f * 3], 1.4, RED, 0.3, -14);
};
const bakunawa = {
  extra: { area: 14 },
  size: 176, before: 128, flying: true, loopMs: 1900, again: 0.4, mixed: true, colors: 72,
  draw(c, P, eye) {
    // The body is one long curve. A wave runs along it from the neck to the tail.
    const n0 = P.path.length, path = P.path.map(([x, y, r], i) => { const k = 1 - i / (n0 - 1), a = wave(P.t, k * 1.3) * P.wave * (0.2 + k); const [q, s] = [P.path[Math.max(0, i - 1)], P.path[Math.min(n0 - 1, i + 1)]], l = Math.hypot(s[0] - q[0], s[1] - q[1]) || 1; return [x - ((s[1] - q[1]) / l) * a, y + ((s[0] - q[0]) / l) * a, r]; });
    path.push([...frame(...P.head, P.tilt)(-10, 2), 9]);
    const all = curve(path), n = all.length, side = (i) => { const [a, b] = [all[Math.max(0, i - 2)], all[Math.min(n - 1, i + 2)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }; // points to his back
    const DARK = ['05141e', '08283a', '0d4456', '176474', '3d9292'], claws = { palm: 3.2, spread: 27, nail: 'f0d890', curl: 0.55 };
    /** An arm or a leg from the body to a hand. */
    const limb = (from, hand, l1, l2, bend, ramp, long = 9) => { const [elbow, end] = joint(from, hand, l1, l2, bend); body(c, [[[...from, 6], [...elbow, 4.4], [...end, 3]]], ramp, 0.12); part(c, (t) => t.poly([[elbow[0] - 2, elbow[1] - 2], [elbow[0] - 8 * bend, elbow[1] + 3], [elbow[0] + 1, elbow[1] + 3]], SPIKE[3]), SPIKE[0]); talons(c, ...end, (Math.atan2(end[1] - elbow[1], end[0] - elbow[0]) * 180) / Math.PI, long, ramp, claws); return end; };
    const leg = (k, dx, dy, ramp) => { const [x, y] = all[Math.floor(k * (n - 1))]; limb([x, y], [x + dx + wave(P.t, k) * 2, y + dy + wave(P.t, k + 0.2) * 2], 13, 12, 1, ramp, 8); };
    const shoulder = [P.path[11][0] + 2, P.path[11][1] - 1];
    limb(add(shoulder, [6, -4]), P.farHand, 27, 27, 1, DARK); leg(0.36, 14, 17, DARK);
    /** The body from one point to another: slanted muscles on the back, golden plates on the belly. */
    const tube = (t, from, to) => {
      for (let h = from * 2; h < to * 2 - 1; h++) {
        const i = h >> 1, j = Math.min(n - 1, i + (h & 1)), [x, y, r] = [0, 1, 2].map((q) => (all[i][q] + all[j][q]) / 2), [a, b] = side(i);
        for (let v = -1; v <= 1; v += 0.55 / Math.max(1, r)) {
          const lit = -0.5 * a * v - 0.65 * b * v + 0.5 * Math.sqrt(1 - v * v), shade = (k) => Math.max(0, Math.min(4, Math.floor((lit + 0.5 + k) * 3.2)));
          let color;
          if (r > 3 && v < -0.36) { const plate = i % 6; color = plate === 0 || v > -0.42 ? GILT[0] : GILT[Math.max(1, shade(plate === 1 ? 0.35 : 0.12))]; }
          else { const m = Math.sin(i * 0.42 + v * 2.6), fine = Math.sin(i * 1.3 - v * 7) > 0.93 ? -0.18 : 0; color = TEAL[shade(r > 5 ? (m > 0.9 ? -0.42 : m > 0.62 ? 0.12 : m < -0.7 ? -0.12 : 0) + fine : fine)]; }
          t.dot(x + a * r * v, y + b * r * v, color);
        }
      }
    };
    const pieces = 14;
    for (let k = 0; k < pieces; k++) { // piece after piece, so the front lies over the back
      const from = Math.floor((k / pieces) * n), to = Math.min(n, Math.floor(((k + 1.3) / pieces) * n));
      part(c, (t) => { for (let i = from - (from % 6); i < to; i += 6) { if (!all[i]) continue; const [x, y, r] = all[i], [a, b] = side(i), long = (r > 4 ? 4.5 : 2.5) + (i % 12 ? 0 : 2) + Math.max(0, i / n - 0.8) * 34; t.poly([[x + a * r * 0.7 + b * 3, y + b * r * 0.7 - a * 3], [x + a * (r + long) + b * long * 0.7, y + b * (r + long) - a * long * 0.7], [x + a * r * 0.7 - b * 3, y + b * r * 0.7 + a * 3]], SPIKE[i % 12 ? 2 : 3]); } }, SPIKE[0]);
      part(c, (t) => tube(t, from, to));
      if (k) part(c, (t) => tube(t, Math.max(0, from - 5), from + 5), null); // hides the line where two pieces meet
    }
    leg(0.4, 6, 20, TEAL);
    // The stolen moon, held in his claws.
    const [mx, my] = P.ball, R = P.ballSize;
    if (P.glow > 0.05) part(c, (t) => { for (let v = -24; v <= 24; v++) for (let u = -24; u <= 24; u++) { const d = Math.hypot(u, v), far = R + 2 + P.glow * 6; if (d <= far && (d < R + 2 + P.glow * 2.5 || (u + v) % 2 === 0)) t.dot(mx + u, my + v, d < R + 2 + P.glow * 2.5 ? 'cfe0ff' : '7f9ae0'); } }, null);
    body(c, [[[mx, my, R]]], P.glow > 0.55 ? ['8fa0c8', 'b8c8e8', 'dce6fa', 'f4f8ff', 'ffffff'] : MOONROCK, 0.05);
    part(c, (t) => { for (const [u, v, w] of [[-4, -3, 3], [4, 3, 2.4], [2, -7, 1.6], [-5, 5, 1.8], [7, -3, 1.4]]) { t.oval(mx + u, my + v, w, w * 0.85, P.glow > 0.55 ? 'b0c0e4' : '666a78'); t.oval(mx + u + 0.6, my + v + 0.6, w * 0.6, w * 0.5, P.glow > 0.55 ? 'cddaf4' : '858994'); } }, null);
    talons(c, ...P.farHand, P.farAngle, 9, DARK, claws);
    limb(shoulder, P.nearHand, 27, 27, 1, TEAL, 10);
    bakunawaHead(c, P, eye);
  },
};
{
  const N = { path: [[30, 136, 1.4], [35, 153, 4], [57, 160, 6], [84, 151, 8], [112, 149, 9], [133, 134, 10], [126, 114, 11], [97, 109, 12], [62, 113, 12.4], [38, 95, 12.2], [48, 72, 11.8], [73, 64, 11.2], [86, 46, 9.8]], head: [109, 32], tilt: 2, jaw: 0.35, glow: 0, flare: 0, wind: 0.2, wave: 3.4, ball: [118, 82], ballSize: 12, nearHand: [106, 92], farHand: [120, 68], farAngle: 60, t: 0 };
  const lower = (list, dx, dy) => N.path.slice(0, 13 - list.length).map(([x, y, r]) => [x + dx, y + dy, r]).concat(list);
  const COIL = { ...N, path: lower([[34, 96, 12.2], [40, 72, 11.8], [62, 60, 11.2], [70, 42, 9.8]], -4, 1), head: [90, 27], tilt: -16, jaw: 1, glow: 0.8, flare: 1, wave: 1.6, ball: [112, 74], nearHand: [99, 84], farHand: [112, 60] };
  const DART = { ...N, path: [[2, 58, 1.4], [8, 75, 4], [22, 86, 6], [38, 82, 8], [48, 67, 9], [60, 56, 10], [74, 58, 11], [82, 72, 12], [86, 88, 12.4], [95, 98, 12.2], [106, 97, 11.8], [115, 91, 11.2], [122, 87, 9.8]], head: [135, 88], tilt: 7, jaw: 1, glow: 0.4, flare: -0.6, wind: 1, wave: 4.5, ball: [118, 116], nearHand: [106, 124], farHand: [130, 114], farAngle: 120 };
  const BREATH = { ...N, path: lower([[38, 95, 12.2], [46, 73, 11.8], [70, 66, 11.2], [88, 52, 9.8]], 0, 0), head: [112, 42], tilt: 8, jaw: 1, glow: 1, flare: 0.8, wave: 1.8, ball: [138, 86], nearHand: [122, 92], farHand: [130, 74], farAngle: 40 };
  const LIFT = { ...COIL, path: lower([[34, 98, 12.2], [38, 78, 11.8], [56, 66, 11.2], [58, 50, 9.8]], -4, 1), head: [76, 40], tilt: -26, jaw: 1, glow: 1, flare: 1.2, ball: [118, 23], nearHand: [104, 32], farHand: [120, 39], farAngle: -80 };
  const FALL = { ...N, path: [[24, 136, 1.4], [32, 153, 4], [56, 161, 6], [82, 157, 8], [104, 153, 9], [118, 143, 10], [112, 130, 11], [90, 126, 12], [60, 129, 12.4], [38, 114, 12.2], [46, 96, 11.8], [70, 92, 11.2], [90, 102, 9.8]], head: [112, 116], tilt: 12, jaw: 0.3, flare: -0.8, wave: 1, ball: [148, 140], nearHand: [132, 146], farHand: [146, 124], farAngle: 80 };
  Object.assign(bakunawa, {
    move: (t) => { const y = wave(t, 0.1) * 2.5; return [{ ...N, t, head: [109 + wave(t, 0.1) * 2.5, 32 + wave(t) * 3.4], tilt: 2 + wave(t, 0.8) * 5, jaw: 0.35 + wave(t, 0.3) * 0.15, flare: wave(t, 0.2) * 0.3, glow: 0.15 + wave(t, 0.4) * 0.15, ball: [118, 82 + y], nearHand: [106, 92 + y], farHand: [120, 68 + y] }, 'calm']; },
    warn: (t, i) => { const P = between([[0, N], [0.7, COIL], [1, { ...COIL, glow: 1.2 }]], t), s = tremble(t, i); return [{ ...P, t, head: add(P.head, [s, 0]), flare: P.flare + s * 0.1 }, t > 0.2 ? 'hot' : 'calm']; },
    attack: (t) => [{ ...between([[0, mix(COIL, DART, 0.4)], [0.25, DART], [0.75, DART], [0.88, { ...DART, jaw: 0.1, tilt: 11 }], [1, { ...DART, jaw: 0.1, wave: 3 }]], t), t: t * 2 }, 'hot'],
    // He pushes the moon forward, and its stones fly.
    cast: (t) => [{ ...between([[0, mix(COIL, BREATH, 0.5)], [0.25, BREATH], [0.7, { ...BREATH, glow: 0.7 }], [1, { ...BREATH, glow: 0.1, jaw: 0.5 }]], t), t }, 'hot'],
    // He lifts the moon over his head and calls its light down.
    area: (t) => [{ ...between([[0, COIL], [0.14, { ...LIFT, glow: 1.5 }], [0.85, { ...LIFT, glow: 1 }], [1, N]], t), t: t * 2, flare: 1 + wave(t * 3) * 0.2, wave: 1.6 + wave(t * 2) * 0.8 }, 'hot'],
    tired: (t) => [{ ...FALL, t, head: [112, 116 + wave(t, 0.1) * 1.6], jaw: 0.3 + wave(t) * 0.12 }, 'shut'],
    hurt: (t) => [{ ...mix({ ...N, head: [96, 28], tilt: -28, jaw: 1, flare: 1.2, wave: 6 }, N, t * 0.6), t }, 'shut'],
  });
}

export const BOSSES = { santelmo, alimango, kapre, tikbalang, siyokoy, berberoka, buwaya, bakunawa };
