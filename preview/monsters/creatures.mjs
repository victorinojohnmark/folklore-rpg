// Sigbin, Tiyanak, Santelmo and Alimango, painted with pixelcore in the style of the Manananggal: clear color areas, plum shadows, bright eyes in dark sockets.
// Their poses and movement stay in monsters.mjs and bosses.mjs. All of them face right.
import { layer } from './pixelcore.mjs';
import { curve, frame, joint, mix, step } from './rig.mjs';

const wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2), add = ([a, b], [x, y]) => [a + x, b + y], rad = (d) => (d * Math.PI) / 180;
const HAIR = ['0e0a18', '1a1426', '2a2338', '40375a', '5c5480'], DUSK = ['150e20', '2a1c38', '45304f', '664a68', '8c6c84'], FARDUSK = ['100a1a', '1e142a', '32223c', '4a3450', '644c66'];
const CRIMSON = ['2a0c1e', '4c1428', '7a2034', 'a63440', 'd05a50'], BONE = ['5c4660', '9c8290', 'd2bca4', 'f4e8cc', 'fffaea'], PIT = '1a0a20', FLAT = { flat: true, seam: false, outline: false };
export const strands = (k) => ({ pattern: (u, v) => (Math.sin(u * 1.7 - v * 0.45) + Math.sin(u * 0.75 + v * 0.3 + 1) > k ? 1 : 0) });
/** Long fingers with pale nails. */
export const claws = (f, [x, y], angle, long, spread, skin, nail, palm = 2.3, curl = 0.3) => {
  f.oval(skin, [x, y], palm, palm);
  for (const k of [-1.5, -0.5, 0.5, 1.5]) { const a = rad(angle + k * spread), b = a + curl, m = [x + Math.cos(a) * long * 0.55, y + Math.sin(a) * long * 0.55]; f.tube(skin, [[x, y, 1], [...m, 0.8]]); f.tube(nail, [[...m, 0.7], [m[0] + Math.cos(b) * long * 0.5, m[1] + Math.sin(b) * long * 0.5, 0.5]]); }
};
/** The poses of the Santelmo and the Alimango were made for a smaller picture. This leaves 8 more pixels on each side for flames and claws. */
const shift = (c) => ({ dot: (x, y, k) => c.dot(x + 8, y + 8, k), rect: (x, y, w, h, k) => c.rect(x + 8, y + 8, w, h, k), oval: (x, y, a, b, k) => c.oval(x + 8, y + 8, a, b, k), line: (a, b, d, e, w, k) => c.line(a + 8, b + 8, d + 8, e + 8, w, k) });
/** Two glowing eyes. */
const GLOW = { hot: ['c01c24', 'ff4a2c', 'ffe08a'], calm: ['9c1830', 'f0382c', 'ffc070'] };

// ---------------------------------------------------------------- Sigbin: high hips, a low head, ears it can clap, a whip of a tail, and a bad smell
const MOSS = ['2a1f3e', '4c4a5c', '788a6c', 'b0c08a', 'e6eebc'], FARMOSS = ['1e1830', '35354c', '525f56', '727e62', '919a74'];
export function drawSigbin(c, P, eye) {
  const { hip, chest } = P, p = frame(...P.head, P.tilt), g = P.jaw * 12, T = P.tail, S = 112, t = P.t ?? 0;
  const smell = eye === 'shut' ? 1.3 : 1; // the smell: small puffs that rise from its back end
  for (let i = 0; i < 4; i++) { const k = (t + i * 0.27) % 1, x = hip[0] - 13 - i * 4 - k * 6 + wave(k, i * 0.3) * 2, y = hip[1] + 6 - k * 26, r = Math.sin(k * Math.PI) * 2.3 * smell; if (r > 0.8 && x > 3) { c.oval(x, y, r, r * 0.8, '5a6a44'); c.dot(x - 1, y - 1, '9cae62'); } }
  const hind = (f, ankle, dx, skin, hoof) => {
    const from = add(hip, [dx, 5]), a = rad(P.foot), turn = ([x, y]) => [ankle[0] + x * Math.cos(a) - y * Math.sin(a), ankle[1] + x * Math.sin(a) + y * Math.cos(a)], hock = turn([-7, -9]), [knee, end] = joint(from, hock, 14, 13, -1);
    f.tube(skin, [[...from, 7.4], [...mix(from, knee, 0.5), 6.6], [...knee, 3.6]]); f.tube(skin, [[...knee, 3.6], [...mix(knee, end, 0.5), 2.9], [...end, 2.3]]); f.tube(skin, [[...end, 2.2], [...turn([-2, -1]), 1.7]]);
    f.poly(hoof, [turn([-5, -3]), turn([1, -3]), turn([5, 3.6]), turn([0, 3.6]), turn([-0.5, 1.5]), turn([-1.4, 3.6]), turn([-5, 3.6])]);
  };
  const fore = (f, hand, angle, dx, skin, dark, nail) => { const from = add(chest, dx), [elbow, end] = joint(from, hand, 13, 13, 1); f.tube(skin, [[...from, 4.2], [...elbow, 2.7], [...mix(elbow, end, 0.45), 2.2]]); f.tube(dark, [[...mix(elbow, end, 0.45), 2.1], [...end, 1.8]]); claws(f, end, angle, 9, 20, dark, nail, 2.2); };
  /** An ear like a big leaf with a torn edge. `P.ear` is where its tip points. */
  const ear = (f, dx, dy, skin, inner, vein) => {
    const [x, y] = [P.ear[0] * 1.12 + dx, P.ear[1] * 1.12 + dy], n = Math.hypot(x, y) || 1, at = (k, w) => p(-5 + x * k - (y / n) * w, -4 + y * k + (x / n) * w);
    f.poly(skin, [at(-0.02, 3), at(0.25, 6.6), at(0.55, 6.6), at(0.8, 4), at(1.06, 0), at(0.84, -3.6), at(0.74, -2.6), at(0.6, -6), at(0.28, -6.2), at(-0.02, -3)]);
    f.poly(inner, [at(0.1, 1.6), at(0.32, 4.4), at(0.6, 4), at(0.92, 0), at(0.6, -3), at(0.3, -3.8), at(0.1, -1.6)]); for (const w of [-2, 1.6]) f.line(vein, at(0.18, w * 0.4), at(0.7, w));
  };
  const tail = curve([[...add(hip, [-8, 0]), 3.8], [...add(hip, [-17, 3 + T[1] * 0.2]), 2.8], [...add(hip, [-23 + T[0] * 0.4, -7 + T[1] * 0.5]), 2.1], [...add(hip, [-20 + T[0] * 0.8, -20 + T[1] * 0.9]), 1.5], [...add(hip, [-13 + T[0] * 1.2, -27 + T[1] * 1.2]), 1.1]]), tip = tail[tail.length - 1];
  layer(c, S, 'sigbin-far', { tuft: [HAIR, strands(1)], tail: [MOSS], leg: [FARMOSS], hoof: [FARDUSK], arm: [FARMOSS], hand: [FARDUSK], nail: [BONE.slice(0, 3), { flat: true }] }, (f) => {
    for (const [a, l] of [[-0.6, 9], [0, 11], [0.6, 8]]) f.tube('tuft', [[tip[0], tip[1], 2.2], [tip[0] + 4 + T[0] * 0.2, tip[1] - 3 + a * 4, 1.8], [tip[0] + l + T[0] * 0.3, tip[1] - 2 + a * 8 + T[1] * 0.1, 0.5]]);
    f.tube('tail', tail.filter((_, i) => i % 11 === 0)); hind(f, P.farFoot, 5, 'leg', 'hoof'); fore(f, P.farHand, P.farAngle, [5, 0], 'arm', 'hand', 'nail');
  });
  const mid = add(mix(hip, chest, 0.52), [0, -3]), top = curve([[...add(hip, [-6, -7]), 1], [...add(hip, [2, -9.5]), 1], [...add(mid, [0, -6]), 1], [...add(chest, [-1, -7]), 1]]);
  layer(c, S, 'sigbin-body', { spike: [BONE], trunk: [MOSS, { pattern: (u, v) => (Math.sin(u * 0.62 - v * 0.2) > 0.86 ? -1 : 0) }], neck: [MOSS, { join: 'trunk' }], leg: [MOSS], hoof: [DUSK], arm: [MOSS], hand: [DUSK], nail: [BONE.slice(1), { flat: true }] }, (f) => {
    top.forEach(([x, y], i) => { if (i % 15 !== 7) return; const k = i / top.length, long = 6 + Math.sin(k * Math.PI) * 5 + P.crest * 4, a = rad(-118 + k * 30 + P.crest * 10); f.poly('spike', [[x - 2.6, y + 3], [x + Math.cos(a) * long, y + Math.sin(a) * long], [x + 2.8, y + 3]]); });
    f.tube('trunk', [[...add(hip, [0, 0]), 9.4], [...mid, 6.6], [...chest, 8]]); f.tube('neck', [[...add(chest, [2, -1]), 6.2], [...mix(chest, P.head, 0.6), 5], [...p(-5, 0), 5]]);
    hind(f, P.nearFoot, -1, 'leg', 'hoof'); fore(f, P.nearHand, P.nearAngle, [-1, 1], 'arm', 'hand', 'nail');
  });
  const n = [chest[0] - hip[0], chest[1] - hip[1]]; for (let i = 0; i < 3; i++) { const x = hip[0] + n[0] * (0.58 + i * 0.13), y = hip[1] + n[1] * (0.58 + i * 0.13); c.line(x, y - 2, x + 1.5, y + 3.4, 1, MOSS[1]); c.line(x + 1, y - 2.4, x + 2.4, y + 2, 1, MOSS[4]); } // it is starved
  layer(c, S, 'sigbin-head', { farEar: [FARMOSS], farIn: [CRIMSON.slice(0, 3), { flat: true, seam: false }], mane: [HAIR, strands(0.9)], beard: [HAIR], jaw: [MOSS], mouth: [['3a0c20', '5c1428', 'a8303c'], { flat: true }], tongue: [['6a1c34', '943044', 'c8505c', 'f08a88']], skull: [MOSS], pit: [[PIT, PIT, PIT], FLAT], ear: [MOSS], inner: [CRIMSON, { seam: false }], vein: [[CRIMSON[4], CRIMSON[4], CRIMSON[4]], FLAT] }, (f) => {
    ear(f, 7, -1, 'farEar', 'farIn', 'farIn');
    for (const [x, y, l, s] of [[-9, -5, 13, 0], [-6, -9, 15, 0.3], [-1, -11, 12, 0.6]]) { const q = p(x, y), b = P.blow; f.tube('mane', [[...q, 3.6], [q[0] - l * 0.5 - b * 0.8, q[1] - 2 + l * 0.14 - s * 4, 2.8], [q[0] - l - b * 1.6, q[1] + l * 0.4 - b * 0.9 + wave(t, s) * 1.5, 0.5]]); }
    f.tube('beard', [[...p(9, 8 + g * 0.7), 2.2], [...p(8, 12 + g * 0.8), 1.7], [...p(5 - P.blow * 0.4, 17 + g * 0.8), 0.5]]); // a goat's beard
    f.tube('jaw', [p(-1, 4, 4), p(8, 7 + g * 0.6, 2.7), p(17, 7 + g, 2)]); f.poly('mouth', [p(1, 3), p(18, 5), p(17, 6.6 + g), p(5, 5.6 + g * 0.55)]);
    if (P.tongue > 0.3) f.tube('tongue', [p(8, 7 + g * 0.5, 1.7), p(11, 10 + g * 0.5 + P.tongue * 3, 1.9), p(10 + P.sway, 13 + g * 0.5 + P.tongue * 5, 1.2)]);
    f.tube('skull', [p(-4, -4, 8.2), p(1, -3, 7.6), p(9, 0.6, 4.8), p(17, 2.6, 3.5)]); f.poly('pit', [p(-1, -6), p(4, -5.4), p(8.4, -1.4), p(6, 2.2), p(1, 1.8)]); ear(f, 0, 0, 'ear', 'inner', 'vein');
  });
  for (let i = 0; i < 7; i++) { const x = 5 + i * 2, y = 5.4 - i * 0.05; c.line(...p(x, y), ...p(x, y + (i % 2 ? 1 : 2.6) + P.jaw), 1, BONE[3]); if (g > 3 && i % 2) c.line(...p(x, 5.6 + g * (0.52 + i * 0.07)), ...p(x, 4 + g * (0.5 + i * 0.07)), 1, BONE[2]); }
  c.line(...p(18.6, 0.6), ...p(19.4, 1.8), 1, PIT); c.line(...p(-1, -7.6), ...p(8, -3.2), 1, MOSS[4]); for (const d of [0, 3]) c.line(...p(9 + d, -2 + d * 0.5), ...p(10 + d, 0 + d * 0.4), 1, MOSS[1]);
  if (eye === 'shut') c.line(...p(1, -1), ...p(6, 0), 1, MOSS[3]);
  else { const [rim, glow, core] = GLOW[eye]; c.line(...p(0.6, -4), ...p(6, -1.4), 1, rim); c.line(...p(0.8, -3), ...p(6.2, -0.4), 1, glow); c.line(...p(1, -2), ...p(6, 0.6), 1, glow); c.line(...p(2, -0.8), ...p(5, 0.8), 1, glow); c.line(...p(3.6, -2.4), ...p(3.6, 0), 1, PIT); c.dot(...p(2.4, -2), core); c.dot(...p(4.8, -0.8), core); }
}

// ---------------------------------------------------------------- Tiyanak: a crying baby, and what is under the blanket
const LINEN = ['5a4a70', '9a88a0', 'ccbcb8', 'eee2cc', 'fffaea'], COLD = ['261c3c', '46405e', '6e6c88', '9c9cb0', 'ccccd4'], PALE = ['5a5274', '8482a0', 'b0b0c4', 'd6d6de', 'f0eeea'], FARCOLD = ['1c1430', '342e4a', '524e6a', '74728a', '9290a4'], ROSY = ['8a4a5c', 'c8806e', 'f0b494', 'fcd6b4', 'fff0d8'];
const bundle = (c, P) => {
  const X = 36 + P.x, y = P.y, hx = X + P.lean * 1.4, hy = 35.5 + y, w = P.fat, S = 72;
  layer(c, S, 'tiyanak-bundle', { hood: [LINEN], wrap: [LINEN], fold: [LINEN], hem: [CRIMSON, { flat: true, base: 3 }], dark: [['2a1a34', '3a2444', '4a3052'], { flat: true }], baby: [ROSY], evil: [PALE], hair: [HAIR] }, (f) => {
    f.oval('hood', [hx, 34 + y], 8.6, 8.8);
    f.tube('wrap', [[X - 5 - w, 46, 5.4], [X + 5 + w, 46, 5.4]]); f.oval('wrap', [X + P.lean * 0.4, 43 + y * 0.4], 9.4 + w, 7.4);
    f.poly('fold', [[X - 9 - w, 41], [X + 2, 45], [X + 10 + w, 40 + y * 0.3], [X + 10 + w, 45], [X + 2, 50.6], [X - 9 - w, 47]]); for (let i = -2; i <= 2; i++) f.oval('hem', [X + i * 4 + 0.5, 47.6 - Math.abs(i - 0.4) * 0.8], 1, 1);
    f.oval('dark', [hx, hy], 6.4, 6.6); f.oval(P.evil ? 'evil' : 'baby', [hx, hy + 0.8], 5.4, 5.4); f.poly('hair', [[hx - 5, hy - 2], [hx - 2, hy - 6], [hx + 3, hy - 6], [hx + 5, hy - 2], [hx + 2, hy - 3], [hx + 1, hy - 0.6], [hx - 1, hy - 3]]);
  });
  if (P.evil) {
    for (const s of [-1, 1]) { c.rect(Math.round(hx + s * 2.6 - 1), Math.round(hy - 1), 3, 3, PIT); c.rect(Math.round(hx + s * 2.6 - 0.5), Math.round(hy - 0.4), 2, 2, 'ff4a2c'); c.dot(hx + s * 2.6, hy, 'ffe08a'); }
    for (let n = -4; n <= 4; n++) { const q = Math.round(hy + 4 - (n * n) / 8); c.rect(Math.round(hx + n), q, 1, 2, n % 2 ? '220614' : BONE[3]); }
  } else {
    for (const s of [-1, 1]) { c.line(hx + s * 4, hy + 0.4, hx + s * 2, hy + 1.6, 1, '4a2038'); c.rect(Math.round(hx + s * 3.4), Math.round(hy + 3), 2, 1, 'f08a84'); const d = (P.t * 2 + (s > 0 ? 0.5 : 0)) % 1; c.rect(Math.round(hx + s * 3.6), Math.round(hy + 2 + d * 8), 1, 2, d > 0.8 ? 'd8f4ff' : '7cc8ee'); c.dot(hx + s * 3, hy + 2, '7cc8ee'); }
    c.oval(hx, hy + 4, 1.2 + P.cry * 0.8, 0.8 + P.cry * 1.5, '6a1830'); if (P.cry > 0.6) c.dot(hx, hy + 5, 'e8707c');
  }
  if (P.claws) layer(c, S, 'tiyanak-reach', { hand: [COLD], nail: [BONE.slice(1), { flat: true }] }, (f) => { for (const s of [-1, 1]) { f.tube('hand', [[X + s * 7, 44, 2], [X + s * (9 + P.claws * 2), 42 - P.claws * 5, 1.6]]); claws(f, [X + s * (9 + P.claws * 2), 42 - P.claws * 5], -90 + s * 40, 7, 26, 'hand', 'nail', 1.8); } });
};
export function drawTiyanak(c, P, eye) {
  if (P.bundle) return bundle(c, P);
  const { hip, chest } = P, p = frame(...add(P.head, [0, -1]), P.tilt), [tx, ty] = P.cape, S = 72, e = P.ear, g = P.jaw * 5.4;
  const leg = (f, toe, dx, skin, dark, nail) => { const from = add(hip, [dx, 1]), [knee, end] = joint(from, toe, 5.4, 5.4, -1); f.tube(skin, [[...from, 3.3], [...knee, 2.7], [...end, 1.9]]); f.tube(dark, [[...end, 1.7], [end[0] + 3.4, end[1] + 0.6, 1.3]]); for (const d of [1.5, 4]) f.oval(nail, [end[0] + d + 1, end[1] + 1.4], 0.7, 0.7); };
  const arm = (f, hand, angle, dx, skin, dark, nail) => { const from = add(chest, [dx, 0]), [elbow, end] = joint(from, hand, 7, 7.5, 1); f.tube(skin, [[...from, 2.4], [...elbow, 1.9]]); f.tube(dark, [[...elbow, 1.8], [...end, 1.4]]); claws(f, end, angle, 8, P.spread, dark, nail, 1.8); };
  layer(c, S, 'tiyanak-far', { sheet: [LINEN], hem: [CRIMSON, { flat: true, base: 3 }], arm: [FARCOLD], dark: [FARDUSK], nail: [BONE.slice(0, 4), { flat: true }], leg: [FARCOLD] }, (f) => {
    const [x, y] = chest; // it still drags the blanket
    f.poly('sheet', [[x - 3, y - 3], [x + 5, y - 2], [x + 5 + tx * 0.3, y + 7 + ty * 0.4], [x + 5 + tx * 0.8, y + 14 + ty], [x + 1 + tx * 0.8, y + 11 + ty * 0.9], [x - 4 + tx, y + 14 + ty], [x - 8 + tx, y + 10 + ty * 0.8], [x - 13 + tx, y + 12 + ty], [x - 9 + tx * 0.4, y + 3 + ty * 0.5]]);
    for (const [a, b] of [[-11, 10], [-5, 11.6], [2, 11]]) f.oval('hem', [x + a + tx * 0.94, y + b + ty * 0.92], 1, 1);
    arm(f, P.farHand, P.farAngle, 3, 'arm', 'dark', 'nail'); leg(f, P.farToe, 2.5, 'leg', 'dark', 'nail');
  });
  layer(c, S, 'tiyanak-body', { trunk: [COLD], leg: [COLD], dark: [DUSK], nail: [BONE.slice(1), { flat: true }], scarf: [LINEN] }, (f) => {
    f.tube('trunk', [[...hip, 5.4], [...add(mix(hip, chest, 0.5), [1, 0]), 5.6], [...chest, 4.2]]); leg(f, P.nearToe, -1.5, 'leg', 'dark', 'nail'); f.tube('scarf', [[...add(chest, [-4, -2]), 2], [...add(chest, [1, 0.4]), 2.2], [...add(chest, [5, -2]), 1.6]]);
  });
  layer(c, S, 'tiyanak-head', { farEar: [FARCOLD], back: [HAIR], skull: [PALE], hair: [HAIR, strands(1.1)], ear: [COLD], inner: [CRIMSON, { seam: false }], pit: [[PIT, PIT, PIT], FLAT] }, (f) => {
    f.poly('farEar', [p(7, -4), p(15 - e * 0.5, -10 + e), p(10, 3)]); f.oval('back', p(-1.4, -3), 9.6, 8.8);
    f.oval('skull', p(0.6, -1), 9.4, 8.8, P.tilt); f.tube('skull', [p(1.5, 3, 7), p(3, 5.6 + g * 0.6, 4.8)]);
    f.poly('hair', [p(-9, 3), p(-11.6, -2), p(-9, -5), p(-11, -10), p(-6, -9.4), p(-5, -14), p(-0.6, -10.6), p(2.6, -14.6), p(4.6, -10), p(9, -11.4), p(8.6, -7.4), p(11, -5), p(8, -5), p(6.6, -2.6), p(4, -6.4), p(2, -3), p(0, -6.6), p(-2.6, -2.4), p(-5, -5), p(-6, 0)]);
    f.poly('ear', [p(-6, -2), p(-12, -6 + e * 0.6), p(-19 - e * 0.3, -9 + e * 1.1), p(-14, -1 + e * 0.6), p(-7, 4)]); f.poly('inner', [p(-7, -0.6), p(-11, -4 + e * 0.6), p(-16 - e * 0.3, -7 + e), p(-12, -1 + e * 0.5), p(-7.6, 2)]);
    f.oval('pit', p(-1.2, 1), 2.7, 2.4); f.oval('pit', p(6.4, 1), 2.2, 2.3);
  });
  for (const [x, w] of [[-1.2, 1.8], [6.4, 1.4]]) {
    if (eye === 'shut') { c.line(...p(x - 1.6, 1.6), ...p(x + 1.6, 1.2), 1, COLD[3]); continue; }
    c.oval(...p(x, 1), w, 1.6, 'f0382c'); c.oval(...p(x + 0.4, 1.2), w * 0.45, 1, 'ff8a4a'); c.dot(...p(x + 0.6, 0.6), 'ffe08a');
  }
  for (const [a, b, d, h] of [[-4.6, -2.4, 1.6, -0.6], [9.4, -2.6, 4.8, -0.6]]) c.line(...p(a, b), ...p(d, h), 1, '3a3454');
  c.dot(...p(3.2, 3.6), PIT); c.dot(...p(4.6, 3.6), PIT);
  for (let n = -7; n <= 7; n++) { // a grin from ear to ear
    const x = 2.4 + n * 0.95, top = 6 - (n * n) / 13, low = top + 1.4 + g * (1 - (n * n) / 60);
    c.line(...p(x, top), ...p(x, low), 1, '220614'); if (n % 2 === 0) c.line(...p(x, top), ...p(x, top + 0.6 + P.jaw * 1.8), 1, BONE[4]); else { if (Math.abs(n) < 6) c.line(...p(x, low), ...p(x, low - (g > 2 ? 1 : 0)), 1, BONE[2]); }
  }
  layer(c, S, 'tiyanak-near', { arm: [COLD], dark: [DUSK], nail: [BONE.slice(1), { flat: true }] }, (f) => arm(f, P.nearHand, P.nearAngle, -2, 'arm', 'dark', 'nail'));
}

// ---------------------------------------------------------------- Santelmo: a lost soul, a skull that burns, with a cold light inside
const FIRES = { calm: ['5a1838', 'b83428', 'f07c28', 'ffc44a', 'fff2b0'], hot: ['4a0e30', 'a01c2c', 'ec4a28', 'ff9838', 'ffe48a'], white: ['7a1c38', 'dc4a28', 'ffa83c', 'ffe682', 'fffff0'], weak: ['2c1a38', '54304a', '8a4e4c', 'b87c54', 'dcae74'] };
const SOUL = { calm: ['1c2468', '2c58b0', '4aa4e0', 'b4f0ff'], hot: ['3c1458', '7c2c8c', 'd05aa8', 'ffc0d8'], white: ['2c58b0', '4aa4e0', 'a0e8ff', 'ffffff'], weak: ['1c1840', '2c3468', '4a6490', '7c9cb4'] };
const SKULLS = { calm: ['58304c', 'a8705c', 'e6bc86', 'fbe8bc', 'fffbea'], hot: ['5a1a3a', 'b04c3c', 'f09c5a', 'ffd694', 'fff4d0'], white: ['8a3c40', 'e09450', 'ffdc94', 'fff6d4', 'ffffff'], weak: ['3a2a4c', '6c5468', '9c8488', 'c8b4a4', 'e6d8c4'] };
export function drawSantelmo(cell, P) {
  const c = shift(cell), { x: X, y: Y, heat, tall, wide, jaw, t, lean } = P, S = 96, fire = FIRES[heat], soul = SOUL[heat], bone = SKULLS[heat], g = jaw * 8, flat = (color) => [[color, color, color], FLAT];
  /** Tongues of fire at one depth. k 1 is the outer edge, 0 the core. */
  const blaze = (f, name, k) => {
    f.oval(name, [X, Y + 1], (11.6 + wide) * (0.6 + k * 0.4) + k * 2, (13 + wide) * (0.55 + k * 0.45));
    for (let i = 0; i < 9; i++) {
      const s = (i - 4) / 4, x = X + s * (10.6 + wide), long = (31 - Math.abs(s) * 5) * tall * (0.78 + 0.32 * wave(t * 2, i * 0.37)) * (0.34 + k * 0.66), sway = (q) => wave(t * 2, q * 0.5 + i * 0.23) * (1 + q * 3.6) + lean * q * q, root = Y - 5 + Math.abs(s) * 8, w = 0.25 + k * 0.75;
      f.tube(name, [[x, root, 4.6 * w], [x + s * 4 + sway(0.4), root - long * 0.42, 3.9 * w], [x + s * 3.4 + sway(0.75), root - long * 0.8, 2.3 * w], [x + s * 0.6 + sway(1), root - long * 1.12, 0.7]]);
    }
  };
  /** The soul hangs under the skull like a torn cloth of cold fire. */
  const ghost = (f, name, k) => { const long = (heat === 'weak' ? 10 : 17) * (0.45 + k * 0.55); for (let i = 0; i < 5; i++) { const s = (i - 2) / 2, x = X + s * 6.4 - lean * 0.1, q = (n) => wave(t * 2, n * 0.4 + i * 0.27) * n * 3 - lean * n * 0.5; f.tube(name, [[x, Y + 9 + g * 0.6, 4 * (0.3 + k * 0.7)], [x * 0.8 + X * 0.2 + q(0.5), Y + 12 + g * 0.6 + long * (0.5 - Math.abs(s) * 0.14), 2.8 * (0.25 + k * 0.75)], [x * 0.5 + X * 0.5 + q(1), Y + 12 + g * 0.6 + long * (1 - Math.abs(s) * 0.4), 0.5]]); } };
  const wisp = (near) => { for (let i = 0; i < 4; i++) { const a = (t + i / 4) * Math.PI * 2; if (Math.sin(a) > 0 !== near) continue; const r = P.orbit, x = X + Math.cos(a) * r, y = Y + 5 + Math.sin(a) * r * (near ? 0.72 : 0.42), k = (near ? 1.05 : 0.8) * P.wisps; if (k < 0.2) continue; layer(c, S, `wisp-${heat}-${near}`, { a: flat(soul[near ? 1 : 0]), b: flat(soul[near ? 2 : 1]), c: flat(soul[near ? 3 : 2]) }, (f) => { for (const [name, w, l] of [['a', 3.1, 10], ['b', 2.1, 6.5], ['c', 1.1, 2.6]]) f.tube(name, [[x, y, w * k], [x + wave(t * 3, i * 0.3), y - l * 0.45 * k, w * 0.7 * k], [x - Math.sin(a) * 1.5 + wave(t * 3, i * 0.3 + 0.2) * 1.4, y - l * k, 0.5]]); }, { outline: null }); } };
  wisp(false);
  layer(c, S, `santelmo-fire-${heat}`, { s0: flat(soul[0]), s1: flat(soul[1]), s2: flat(soul[2]), f0: flat(fire[0]), f1: flat(fire[1]), f2: flat(fire[2]), f3: flat(fire[3]), f4: flat(fire[4]) }, (f) => { ghost(f, 's0', 1); ghost(f, 's1', 0.66); ghost(f, 's2', 0.3); [1, 0.8, 0.56, 0.32, 0.1].forEach((k, i) => blaze(f, `f${i}`, k)); }, { outline: null });
  for (let i = 0; i < 6; i++) { const k = (t * 2 + i * 0.21) % 1, x = X + Math.sin(i * 2.4) * 12 + wave(k, i * 0.2) * 3 + lean * k, y = Y - 14 - 22 * tall - k * 12, r = (1 - k) * 1.7; if (r > 0.5 && y > -5) c.rect(Math.round(x), Math.round(y), r > 1 ? 2 : 1, r > 1 ? 2 : 1, k < 0.4 ? fire[3] : fire[2]); }
  const p = frame(X + lean * 0.12, Y, P.tilt), dark = heat === 'weak' ? '1e1430' : '2c0a24';
  layer(c, S, `santelmo-skull-${heat}`, { jaw: [bone, { base: 3 }], mouth: [['3a0a24', '4a0e2a', '5c1430'], { flat: true }], skull: [bone, { base: 3 }], cheek: [bone, { join: 'skull', base: 3 }], pit: flat(dark) }, (f) => {
    f.tube('jaw', [p(-6, 6 + g * 0.6, 2.6), p(-3.4, 11 + g, 3), p(3.4, 11 + g, 3), p(6, 6 + g * 0.6, 2.6)]); f.poly('mouth', [p(-6.4, 5), p(6.4, 5), p(5, 9.4 + g), p(-5, 9.4 + g)]);
    f.oval('skull', p(0, -4.4), 11, 9.8, P.tilt); f.oval('skull', p(0, 2), 7.6, 5.4, P.tilt); for (const s of [-1, 1]) f.oval('cheek', p(s * 7, 2.6), 3.4, 2.5, P.tilt + s * 24);
    for (const s of [-1, 1]) f.poly('pit', [p(s * 1.6, -0.6), p(s * 4, -4.6), p(s * 9, -5.8), p(s * 9.8, -1), p(s * 7, 2.4), p(s * 3, 2)]); f.poly('pit', [p(0, 0.6), p(-2, 4), p(-0.4, 3.4), p(0.4, 3.4), p(2, 4)]);
  }, { outline: heat === 'weak' ? '1e1430' : fire[0] });
  if (g > 3) layer(c, S, `santelmo-throat-${heat}`, { a: flat(soul[1]), b: flat(soul[3]) }, (f) => { f.oval('a', p(0, 6.6 + g * 0.5), 4, g * 0.3); f.oval('b', p(0, 7 + g * 0.5), 2.2, g * 0.16); }, { outline: null });
  for (const s of [-1, 1]) { // a cold light, deep in the sockets
    if (heat === 'weak') { c.rect(...p(s * 5.4 - 1, -1).map(Math.round), 2, 1, soul[3]); continue; }
    c.oval(...p(s * 5.6, -1.6), 2.3, 1.7, soul[1]); c.oval(...p(s * 5.4, -1.6), 1.5, 1.1, soul[2]); c.dot(...p(s * 5.2, -1.8), 'ffffff'); c.dot(...p(s * 5.2 + 1, -1.8), soul[3]);
  }
  for (let i = -3; i <= 3; i++) { // teeth, and the thread that once kept the mouth shut
    c.line(...p(i * 1.8, 5.4), ...p(i * 1.8, 7.4), 1, bone[4]); if (Math.abs(i) < 3) c.line(...p(i * 1.8, 8.6 + g), ...p(i * 1.8, 7.6 + g), 1, bone[3]);
    if (i % 2 === 0) { const y = 4 - Math.abs(i) * 0.2; if (g < 4) c.line(...p(i * 2, y), ...p(i * 2 + 0.6, 10 + g), 1, dark); else { c.line(...p(i * 2, y), ...p(i * 2, y + 2.4), 1, dark); c.line(...p(i * 2, 9 + g), ...p(i * 2.2, 11.4 + g), 1, dark); } }
  }
  for (const [a, b, d, e] of [[-4, -13.4, -2, -10], [-2, -10, -4.4, -7.6], [-2, -10, 0.4, -8.6]]) c.line(...p(a, b), ...p(d, e), 1, bone[1]); // an old crack
  wisp(true);
}

// ---------------------------------------------------------------- Alimango: a giant mud crab. The shell is armor.
const SHELL = ['26264e', '34546a', '4c8480', '86b48e', 'd2e4aa'], RIDGE = ['3a2c4c', '7a6a6c', 'c0ac86', 'ecdcae', 'fff6d4'], CLAW = ['3c1034', '7c1e38', 'c03c34', 'ee7440', 'ffb870'], TIP = ['7a5468', 'c8a08c', 'f4dcb4', 'fff6e0'], LIMB = ['20163a', '3c2e5a', '624c78', '906e90', 'c49ca4'], FARLIMB = ['181030', '2c2248', '463860', '665478', '866e8a'], WEED = ['14283a', '1e4a42', '3a7448', '74a44c'];
export function drawAlimango(cell, P, eye) {
  const c = shift(cell);
  const X = P.x, y = P.y, S = 112, q = frame(X, 55 + y, P.tilt), t = P.t ?? 0;
  layer(c, S, 'alimango-legs', { paddle: [FARLIMB], leg: [LIMB], tip: [DUSK] }, (f) => {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { // eight legs, never all in the air. The last pair is flat, for swimming
      const g = P.walk === null ? [0, 0] : step(P.walk + (i % 2) * 0.5 + (s > 0 ? 0.25 : 0), 5, 5), from = q(s * (13 - i), 2 + i), foot = [X + s * (31 - i * 3.4) * P.spread + g[0], 65 + i * 2 + g[1]];
      if (i === 0) { const a = q(s * 22 * P.spread, -5 + g[1] * 0.4), b = q(s * 30 * P.spread, -1 + g[1] * 0.6); f.tube('paddle', [[...from, 2.6], [...a, 2.2]]); f.oval('paddle', b, 5, 3, s * 40 + P.tilt); continue; }
      const [knee, end] = joint(from, foot, 12, 14, -s); f.tube('leg', [[...from, 3], [...knee, 2.5]]); f.tube('leg', [[...knee, 2.4], [...mix(knee, end, 0.55), 1.8]]); f.tube('tip', [[...mix(knee, end, 0.55), 1.6], [...end, 0.6]]);
    }
  });
  layer(c, S, 'alimango-shell', { belly: [RIDGE], plate: [RIDGE], spine: [TIP], shell: [SHELL], dome: [SHELL, { join: 'shell' }], rim: [SHELL, { base: 3 }], shellDot: [RIDGE], weed: [WEED] }, (f) => {
    f.tube('belly', [q(-9, 7, 6.6), q(9, 7, 6.6)]); f.poly('plate', [q(-7, 5), q(7, 5), q(5, 12), q(-5, 12)]);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) f.poly('spine', [q(s * (11 + i * 1.8), -8 + i * 2.8), q(s * (17.6 + i * 1.5), -12.6 + i * 3), q(s * (14.6 + i * 1.7), -3.6 + i * 2.6)]);
    f.oval('shell', q(0, 0), 20.5, 9.4, P.tilt); f.oval('dome', q(0, -4), 14.5, 8.6, P.tilt); for (const s of [-1, 1]) f.tube('rim', [q(s * 4, 6.6, 1.5), q(s * 12, 5.4, 1.5), q(s * 18.4, 1.6, 1.3)]);
    for (const [a, b, r] of [[-11, -2, 2], [-8, -6.6, 1.5], [12, -3, 1.7]]) f.oval('shellDot', q(a, b), r + 0.5, r); // barnacles
    for (const [a, l] of [[8, 9], [10.5, 12], [13, 8]]) f.tube('weed', [q(a, -8 + (a - 8) * 0.9, 1.5), q(a + 2, -4 + (a - 8), 1.4), q(a + 2 + wave(t * 1, a * 0.1) * 1.5, -4 + l, 0.6)]);
  });
  // carved lines make the shell look hard, like a face that frowns
  for (const s of [-1, 1]) { c.line(...q(s * 2, -3), ...q(s * 7, -6), 1, SHELL[1]); c.line(...q(s * 7, -6), ...q(s * 10, -4), 1, SHELL[1]); c.line(...q(s * 2, -4), ...q(s * 7, -7), 1, SHELL[4]); c.line(...q(s * 3, 1.6), ...q(s * 9, 0), 1, SHELL[1]); c.line(...q(s * 3, 0.6), ...q(s * 9, -1), 1, SHELL[3]); }
  for (const [a, b] of [[-11, -2], [-8, -6.6], [12, -3]]) c.dot(...q(a, b), PIT);
  for (const s of [-1, 1]) { c.line(...q(s * 0.8, 8), ...q(s * (3 + P.chew * 0.6), 11), 1, PIT); c.line(...q(s * 4, 7.6), ...q(s * (5 - P.chew * 0.5), 10), 1, RIDGE[1]); }
  layer(c, S, 'alimango-eyes', { stalk: [LIMB], socket: [[PIT, PIT, PIT], { flat: true }], lid: [LIMB] }, (f) => { for (const s of [-1, 1]) { const top = q(s * 5 + P.look, -15 * P.stalk - 1), root = q(s * 4, -9); f.tube('stalk', [[...root, 1.9], [...top, 1.6]]); f.oval(eye === 'shut' ? 'lid' : 'socket', top, 3.4, 3.4); } });
  for (const s of [-1, 1]) {
    const [a, b] = q(s * 5 + P.look, -15 * P.stalk - 1), [rim, glow, core] = eye === 'hot' ? GLOW.hot : ['c88a28', 'ffd850', 'fffbd0'];
    if (eye === 'shut') { c.line(a - 2, b + 0.6, a + 2, b + 0.6, 1, PIT); continue; }
    c.oval(a, b, 2.4, 2.4, rim); c.oval(a, b, 1.8, 1.9, glow); c.dot(a - 1, b - 1, core); c.rect(Math.round(a + P.look * 0.3), Math.round(b - 1), 1, 3, PIT); c.line(a - s * 3, b - 1, a + s * 2, b - 3.4, 1, LIMB[3]);
  }
  if (eye === 'shut') for (let i = 0; i < 5; i++) { const k = (t + i * 0.37) % 1, [a, b] = q([-7, 5, -1, 8, -4][i] + wave(k, i * 0.2), 9 - k * 10), r = 0.8 + k * 1.6; c.oval(a, b, r, r, '8cc8dc'); c.dot(a - 0.6, b - 0.6, 'f4ffff'); } // it is out of breath
  const claw = (s, [hx, hy], angle, open, w) => {
    const from = q(s * 15, 0), [elbow, end] = joint(from, [hx, hy], 12, 12, s * (P.fold ?? 1)), a = rad(angle), at = (n, side, r) => { const o = [end[0] + Math.cos(a) * n * w - Math.sin(a) * side * w, end[1] + Math.sin(a) * n * w + Math.cos(a) * side * w]; if (r) o.push(r * w); return o; };
    layer(c, S, `alimango-claw`, { arm: [CLAW], spike: [TIP], palm: [CLAW], finger: [CLAW], tip: [TIP] }, (f) => {
      f.tube('arm', [[...from, 3.4], [...elbow, 3.8]]); f.tube('arm', [[...elbow, 3.8], [...end, 4]]); for (const k of [-1, 1]) f.poly('spike', [at(1, k * 5), at(3, k * 9.4), at(6, k * 5)]);
      f.tube('palm', [at(0, 0, 4.6), at(5, 0, 7), at(9, 0, 6)]);
      for (const k of [-1, 1]) { const o = open * 3.6; f.tube('finger', [at(9, k * 3.8, 3.1), at(14, k * (4.8 + o), 2.7), at(17, k * (4.2 + o), 2)]); f.tube('tip', [at(17, k * (3.4 + o), 1.9), at(20, k * (2 + o * 0.9), 1.4), at(22.4, k * (0.4 + o * 0.7), 0.6)]); }
    });
    for (const k of [-1, 1]) for (const n of [12, 14.6]) c.dot(...at(n, k * (1 + open * 3)), TIP[3]); // small teeth inside the claw
    c.line(...at(4, -3), ...at(8, -3), 1, CLAW[4]); c.line(...at(4, -4), ...at(7, -4), 1, CLAW[4]);
  };
  claw(-1, P.left, P.leftAngle, P.leftOpen, 0.98); claw(1, P.right, P.rightAngle, P.rightOpen, 1.14); // one claw is bigger, for breaking shells
}
