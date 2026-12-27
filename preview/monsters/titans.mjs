// The bosses, painted with pixelcore: Tikbalang, Kapre, Siyokoy, Berberoka and the Old One.
// Same color rules as the Manananggal, but bigger, and each carries the place it guards. Their poses and movement stay in bosses.mjs.
import { stage } from './pixelcore.mjs';
import { claws, strands } from './creatures.mjs';
import { curve, frame, joint, mix } from './rig.mjs';

/** How much bigger than their poses, and the size of one picture. */
export const ZOOM = 1.36, SIZE = 224, GIANT = { zoom: 1.52, size: 272 };
const wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2), add = ([a, b], [x, y]) => [a + x, b + y], rad = (d) => (d * Math.PI) / 180, polar = ([x, y], a, l) => [x + Math.cos(rad(a)) * l, y + Math.sin(rad(a)) * l];
const HAIR = ['0c0816', '1a1228', '2c2342', '463a66', '6c5e96'], CRIMSON = ['2a0c1e', '541430', '8a2038', 'c03c40', 'ec7454'], GOLD = ['4c2820', '94581e', 'd8982c', 'ffd45c', 'fff4b8'], BONE = ['5c4660', '9c8290', 'd2bca4', 'f4e8cc', 'fffaea'];
const BARK = ['1e1226', '3a2434', '5c3e40', '86624e', 'b48e68'], LEAF = ['14242e', '1e4a3a', '3a7844', '70a84c', 'b4d868'], PIT = '160818', FLAT = { flat: true, seam: false, outline: false }, one = (c) => [[c, c, c], FLAT];
/** One lock of hair or fur: thick at the root, a point at the end. `bend` turns it. */
const lock = (f, name, at, angle, long, w, bend = 0) => { const m = polar(at, angle, long * 0.5), e = polar(m, angle + bend, long * 0.55); f.tube(name, [[...at, w], [...m, w * 0.72], [...e, 0.4]]); };
/** A limb with muscle: from the body, over the joint, to the wrist. */
const limb = (f, name, from, mid, end, [a, b, c]) => { f.tube(name, [[...from, a], [...mix(from, mid, 0.45), a * 0.98], [...mid, b]]); f.tube(name, [[...mid, b], [...mix(mid, end, 0.35), b * 1.06], [...end, c]]); };
/** A ring around a limb, between two places. */
const ring = (f, name, a, b, k, r, w = 1.3) => { const m = mix(a, b, k), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; f.tube(name, [[m[0] + n[0] * r, m[1] + n[1] * r, w], [m[0] - n[0] * r, m[1] - n[1] * r, w]]); };
/** A small twig with leaves. */
const twig = (f, wood, leaf, at, angle, long, n = 3) => { const e = polar(at, angle, long); f.tube(wood, [[...at, 1.3], [...e, 0.6]]); for (let i = 0; i < n; i++) { const q = mix(at, e, 0.45 + (i / n) * 0.6), a = angle + (i % 2 ? 48 : -48), m = polar(q, a, 2.6); f.oval(leaf, m, 2.7, 1.4, a); } };
/** A fin: skin between long thin bones. */
const fin = (f, skin, bone, at, tips) => { const edge = [at]; tips.forEach((q, i) => { edge.push(q); if (tips[i + 1]) edge.push(mix(at, mix(q, tips[i + 1], 0.5), 0.76)); }); f.poly(skin, edge); for (const q of tips) f.tube(bone, [[...mix(at, q, 0.12), 0.9], [...q, 0.45]]); };
const rays = (at, angle, spread, n, long) => Array.from({ length: n }, (_, i) => polar(at, angle + (i / (n - 1) - 0.5) * spread, long * (1 - Math.abs(i / (n - 1) - 0.42) * 0.55)));

// ---------------------------------------------------------------- Tikbalang: the guardian of the forest. Three golden spines stand in its mane
const COAT = ['28122c', '54263a', '8c4a40', 'c47e4e', 'f0bc7c'], FARCOAT = ['1c0e24', '3a1c30', '603238', '8a5640', 'ac7a54'], HOOF = ['140c1e', '2a2036', '4a3e58', '766a84', 'b0a4b8'], BELLY = ['5c2e3c', '9a5e48', 'd49c68', 'f4cc94', 'fff0c4'];
/** Long horse legs: the whole body is lifted, but hands that touch the ground stay there. */
const tall = (P) => { const up = (100 - P.hip[1]) * (0.5 - P.gallop * 0.32), lift = ([x, y], k = 1) => [x, y - up * k], hand = (q) => lift(q, P.gallop > 0.5 ? 0 : Math.max(0, Math.min(1, (98 - q[1]) / 14))); return { ...P, hip: lift(P.hip), chest: lift(P.chest), head: lift(P.head), nearHand: hand(P.nearHand), farHand: hand(P.farHand) }; };
export function drawTikbalang(cell, pose, eye) {
  const s = stage(cell, SIZE, ZOOM, 102), P = tall(pose), { hip, chest } = P, p = frame(...P.head, P.tilt), g = P.jaw * 7, [bx, by] = P.blow, t = P.t, run = P.gallop > 0.5, hot = eye === 'hot';
  const hoof = (f, [x, y], a, name, hair) => { const q = frame(x, y, a); for (const [u, l] of [[-3, 9], [0, 10], [3, 8]]) lock(f, hair, q(u, -8), 90 + a + u * 9 + bx * 0.6, l * 0.8, 2.4); f.poly(name, [q(-4, -4), q(3.4, -4.4), q(7, 2.6), q(-4.4, 2.6)]); };
  const leg = (f, toe, dx, skin, dark, hair) => { const from = add(hip, [dx, 3]), hock = [toe[0] - 7, toe[1] - 17], [knee, end] = joint(from, hock, 18, 17, -1); limb(f, skin, from, knee, end, [8.6, 5.6, 3]); f.tube(skin, [[...end, 3.2], [toe[0] - 1, toe[1] - 5, 2.4]]); lock(f, hair, end, 170, 7, 2); hoof(f, toe, 0, dark, hair); };
  const arm = (f, hand, dx, skin, dark, hair, nail, gold) => {
    const from = add(chest, dx), [elbow, end] = joint(from, hand, 20, 20, 1); limb(f, skin, from, elbow, end, [6.8, 4.2, 2.8]); lock(f, hair, elbow, Math.atan2(elbow[1] - end[1], elbow[0] - end[0]) * 57.3 + 20, 8, 2.2); ring(f, gold, from, elbow, 0.62, 4.6); 
    if (run) return hoof(f, add(end, [0, 3]), P.handAngle, dark, hair);
    for (const k of [0.45, 0.62, 0.8]) ring(f, gold, elbow, end, k, 3.2, 0.9); claws(f, end, Math.atan2(end[1] - elbow[1], end[0] - elbow[0]) * 57.3, 13, 21, dark, nail, 3.4, 0.35);
  };
  const long = Math.min(1, Math.abs(bx) / 26);
  /** A lock of the mane. It hangs when the Tikbalang stands and streams when it runs. */
  const mane = (f, name, x, y, l, w, n) => { const q = p(x, y); f.tube(name, [0, 0.35, 0.7, 1].map((k) => [q[0] - 5 * k + bx * k * (l / 19) + wave(t * 2, k * 0.5 + n) * 2.6 * k, q[1] + (l * (1 - long * 0.85) + by) * k - Math.sin(k * 3) * 3 * long, Math.max(0.4, w * (1 - k * 0.95))])); };
  s.layer('tik-far', { tail: [HAIR, strands(0.9)], leg: [FARCOAT], hair: [HAIR], hoof: [HOOF.slice(0, 4)], arm: [FARCOAT], gold: [GOLD.slice(0, 4)], nail: [BONE.slice(0, 4), { flat: true }] }, (f) => {
    for (const [a, w, l] of [[0, 4.4, 1], [4, 3.4, 0.8], [-3, 3, 1.14]]) f.tube('tail', [[...add(hip, [-7, -3]), 2.6], [...add(hip, [-17 + bx * 0.2, -6 + a * 0.4 + wave(t, 0.1) * 3]), w], [...add(hip, [-24 * l + bx * 0.5, 6 + a + by + wave(t, 0.25) * 4]), w * 0.85], [...add(hip, [-23 * l + bx * 0.85 - a, 20 * l * (1 - long * 0.5) + by * 1.6 + wave(t, 0.4) * 5]), 0.5]]);
    arm(f, P.farHand, [7, -2], 'arm', 'hoof', 'hair', 'nail', 'gold'); leg(f, P.farToe, 4, 'leg', 'hoof', 'hair');
  });
  s.layer('tik-body', { trunk: [COAT], chest: [BELLY, { join: 'trunk' }], neck: [COAT, { join: 'trunk' }], leg: [COAT], hair: [HAIR], hoof: [HOOF], cloth: [CRIMSON], trim: [GOLD, { flat: true, base: 2 }], belt: [GOLD], bead: [BONE] }, (f) => {
    f.tube('trunk', [[...hip, 8.4], [...mix(hip, chest, 0.45), 7.4], [...chest, 12.6]]); f.oval('chest', add(chest, [5, 2]), 6.4, 7.2, 20); f.tube('chest', [[...mix(hip, chest, 0.6), 4.6], [...add(hip, [3, -2]), 3.6]]);
    f.tube('neck', [[...add(chest, [1, -4]), 9.8], [...mix(chest, P.head, 0.55), 7.6], [...add(P.head, [-1, 1]), 7]]); for (const [x, a, l] of [[-9, 200, 9], [-6, 220, 8], [-11, 175, 9]]) lock(f, 'hair', add(chest, [x, -2]), a, l, 2.4, -30);
    leg(f, P.nearToe, -2, 'leg', 'hoof', 'hair');
    const [x, y] = hip, w = bx * 0.25; f.poly('cloth', [[x - 8, y + 1], [x + 8, y + 1], [x + 8 + w, y + 14], [x + 4 + w, y + 13], [x + w, y + 20], [x - 4 + w, y + 14], [x - 8 + w, y + 16]]); f.poly('trim', [[x - 8 + w * 0.7, y + 9], [x + 8 + w * 0.7, y + 9], [x + 8 + w * 0.8, y + 10.6], [x - 8 + w * 0.8, y + 10.6]]);
    const q = frame(x, y, P.belt); f.tube('belt', [q(-7, 0, 1.6), q(0, 1, 1.6), q(7, 0, 1.6)]); f.oval('belt', q(4, 1), 3, 3);
    for (let i = 0; i < 6; i++) { const a = add(chest, [-4 + i * 3.2, -5 + Math.sin((i / 5) * Math.PI) * 6]); f.poly('bead', [[a[0] - 1.2, a[1]], [a[0] + 1.2, a[1]], [a[0] + 0.2, a[1] + (i % 2 ? 5 : 3.4)]]); }
  });
  for (let i = 0; i < 3; i++) { const a = add(mix(chest, hip, 0.42 + i * 0.16), [-1, 0]); s.line(a, add(a, [5, 1.6]), COAT[1]); s.line(add(a, [0, -1]), add(a, [5, 0.6]), COAT[3]); }
  s.layer('tik-head', { farEar: [FARCOAT], back: [HAIR, strands(0.8)], spine: [GOLD], jaw: [FARCOAT], mouth: [['3a0c20', '6e1c30', 'a8303c'], { flat: true }], skull: [COAT], nose: [['3c1c34', '6a3c4c', 'a07070', 'd4a898', 'f4d8c4'], { join: 'skull' }], pit: one(PIT), ear: [COAT], inner: [CRIMSON, { flat: true, base: 3 }], brow: [BONE], fore: [HAIR, strands(0.8)] }, (f) => {
    f.poly('farEar', [p(3, -6), p(8 - P.ear, -20 + P.ear), p(10, -4)]);
    for (const [x, y, l, w, n] of [[-3, -8, 27, 4.6, 0], [-7, -4, 31, 5, 0.3], [-10, 3, 32, 5, 0.6], [-12, 10, 28, 4.6, 0.9], [-13, 17, 22, 4, 1.1]]) mane(f, 'back', x, y, l, w, n);
    for (const [x, y, a, l] of [[-3, -8, -112, 13], [-8, -4, -136, 15], [-11, 3, -160, 13]]) { const q = p(x, y), e = polar(q, a + P.tilt - long * 30, l + 4), n = polar([0, 0], a + P.tilt + 90, 2); f.poly('spine', [add(q, n), e, add(q, [-n[0], -n[1]])]); } // the three golden spines
    f.tube('jaw', [p(2, 6 + g * 0.2, 5), p(12, 9 + g, 3.4), p(18, 9.6 + g * 1.05, 2.8)]); lock(f, 'back', p(12, 11 + g), 100, 9, 2.4, 20); if (g > 1) f.poly('mouth', [p(5, 5), p(21, 9), p(18, 9 + g), p(7, 8 + g * 0.5)]);
    f.tube('skull', [p(-1, 0, 8.8), p(5, 0.6, 7.6), p(12, 4, 5), p(19, 6.6, 4.6)]); f.tube('nose', [p(18.6, 6.4, 4.7), p(21.6, 7.6, 4.2)]); f.poly('pit', [p(1.6, -5), p(10, -2.6), p(11.4, 1), p(8, 3.6), p(3, 2.6)]);
    f.tube('brow', [p(0.6, -5.6, 1.6), p(6, -5, 1.9), p(11.6, -1.6, 1)]);
    f.poly('ear', [p(-4, -6), p(-2 - P.ear * 1.6, -24 + P.ear), p(5, -8)]); f.poly('inner', [p(-1.6, -8), p(-0.8 - P.ear * 1.4, -19 + P.ear), p(2.6, -9)]);
    mane(f, 'fore', 1, -10, 17, 3.4, 0.2); mane(f, 'fore', -4, -8, 22, 3.4, 0.5);
  });
  s.box(p(22.5, 5), 3, 3, PIT); s.line(p(12, 0.6), p(17, 3), COAT[4]); s.line(p(9, 6), p(15, 8), COAT[1]);
  for (let i = 0; i < 6; i++) { s.box(p(9 + i * 2.2, 7.8 + i * 0.5), 2, g > 1 ? 4 : 2, BONE[i % 2 ? 3 : 4]); if (g > 1) s.box(p(8.6 + i * 1.8, 6.6 + g * (0.62 + i * 0.07)), 2, 3, BONE[2]); }
  if (eye === 'shut') s.line(p(3.6, 0.4), p(9.6, 1), COAT[3]);
  else { for (let i = 0; i < 3; i++) s.line(p(4, -1.6 + i), p(10 - i * 0.6, -0.4 + i), ['ffb03c', hot ? 'ff5428' : 'ff8a2c', 'c02c28'][i], 2); s.box(p(6.4, -1), 3, 3, 'fff6c0'); if (hot) for (let i = 1; i < 5; i++) s.box(add(p(4 - i * 3, -1.4 - i * 0.8), [0, wave(t * 3, i * 0.2)]), i < 3 ? 2 : 1, 1, i < 3 ? 'ff7a2c' : 'c02c28'); }
  if (P.steam > 0) for (let i = 0; i < 5; i++) { const k = (t * 2 + i / 5) % 1, q = p(25 + k * 14, 8 + k * 4 + (i % 2) * 2); s.oval(q, 1 + k * 2.4, 1 + k * 1.8, k < 0.4 ? 'f4ecf0' : k < 0.75 ? 'b8a8bc' : '746480'); }
  s.layer('tik-near', { hair: [HAIR], arm: [COAT], hoof: [HOOF], gold: [GOLD], nail: [BONE.slice(1), { flat: true }], wood: [BARK], leaf: [LEAF] }, (f) => {
    for (const [x, a, l] of [[-9, 215, 11], [-6, 240, 10], [-11, 185, 11]]) lock(f, 'hair', add(chest, [x + 1, -3]), a - long * 20, l, 2.8, -26);
    arm(f, P.nearHand, [-5, 1], 'arm', 'hoof', 'hair', 'nail', 'gold'); twig(f, 'wood', 'leaf', add(chest, [-9, -5]), -118, 9, 4); twig(f, 'wood', 'leaf', add(chest, [-5, -7]), -78, 7, 3);
  });
}

// ---------------------------------------------------------------- Kapre: the giant of the balete tree. Part of the tree went with him
const MANE = ['0c0816', '1c1024', '321c38', '523050', '7c5068'];
const FUR = ['120a1c', '281a30', '463040', '6c4e50', '9c7a66'], FARFUR = ['0e0818', '1c1226', '322232', '4c3640', '6a504e'], SKIN = ['3a1e34', '6a3c42', '9c6450', 'cc946a', 'f0c898'], FARSKIN = ['2a162c', '4a2a38', '704844', '946854', 'b48a6c'];
export function drawKapre(cell, P, eye) {
  const s = stage(cell, GIANT.size, GIANT.zoom, 109), { hip, chest } = P, q0 = frame(...P.head, P.tilt), p = (x, y, r) => (r === undefined ? q0(x * 1.08, y * 1.08) : q0(x * 1.08, y * 1.08, r * 1.08)), g = P.jaw * 6, t = P.t, hot = eye === 'hot', pat = strands(0.75);
  const leg = (f, toe, dx, fur, skin, nail) => { const from = add(hip, [dx, 3]), [knee, end] = joint(from, [toe[0] - 1, toe[1] - 4], 14, 13, -1); limb(f, fur, from, knee, end, [10.4, 8.4, 5.8]); for (const k of [-1, 0, 1]) lock(f, fur, add(end, [k * 4 - 1, -3]), 95 - k * 16, 9, 3); f.tube(skin, [[end[0], end[1] + 3, 4.4], [end[0] + 9, end[1] + 4, 4]]); for (const d of [7, 10, 13]) f.oval(nail, [end[0] + d, end[1] + 6], 1.1, 1.3); };
  const arm = (f, hand, dx, fur, skin, other, nail) => {
    const from = add(chest, dx), [elbow, end] = joint(from, hand, 21, 20, 1), a = Math.atan2(end[1] - elbow[1], end[0] - elbow[0]), at = (n, m) => [end[0] + Math.cos(a) * n - Math.sin(a) * m, end[1] + Math.sin(a) * n + Math.cos(a) * m];
    limb(f, fur, from, elbow, end, [9.6, 7.4, 6.2]); for (const [k, q, l] of [[0.35, 1, 9], [0.7, 1, 10], [1, 1, 11]]) lock(f, fur, add(mix(from, elbow, k), [-3, 2]), 130 - q * 10, l, 3.2, -24); for (const k of [0.3, 0.6, 0.9]) lock(f, fur, mix(elbow, end, k), a * 57.3 + 62, 11, 3.2, -26);
    f.oval(skin, at(5, 0), 6.4, 6.4); [-4.6, -1.5, 1.6, 4.6].forEach((m, i) => { const name = i % 2 ? skin : other; f.tube(name, [[...at(8, m), 2.3], [...at(12, m * 0.94), 2.2]]); f.oval(nail, at(14, m * 0.9), 1, 1); });
  };
  s.layer('kap-far', { arm: [FARFUR, pat], hand: [FARSKIN], hand2: [FARSKIN], nail: [BONE.slice(0, 3), { flat: true }], leg: [FARFUR, pat], foot: [FARSKIN] }, (f) => { arm(f, P.farHand, [11, -3], 'arm', 'hand', 'hand2', 'nail'); leg(f, P.farToe, 7, 'leg', 'foot', 'nail'); });
  s.layer('kap-body', { wood: [BARK], leaf: [LEAF], hump: [FUR, pat], trunk: [FUR, pat], belly: [SKIN, { seam: false }], leg: [FUR, pat], foot: [SKIN], nail: [BONE, { flat: true }], cloth: [CRIMSON], trim: [GOLD, { flat: true, base: 2 }], belt: [GOLD], charm: [BONE] }, (f) => {
    const top = add(chest, [-9, -9]); // branches of the balete still grow from his back
    for (const [x, y, a, l] of [[-4, 2, -148, 26], [0, -3, -122, 30], [7, -5, -98, 24]]) { const q = add(top, [x, y]), sway = a + wave(t, a * 0.01) * 2, m = polar(q, sway, l * 0.55), e = polar(m, sway + 22, l * 0.5); f.tube('wood', [[...q, 3], [...m, 2], [...e, 0.8]]); f.tube('wood', [[...m, 1.6], [...polar(m, sway - 38, l * 0.36), 0.7]]); twig(f, 'wood', 'leaf', e, sway + 30, 7, 4); twig(f, 'wood', 'leaf', polar(m, sway - 38, l * 0.34), sway - 40, 6, 4); twig(f, 'wood', 'leaf', m, sway + 70, 6, 3); }
    const mid = mix(hip, chest, 0.5); for (let i = 0; i < 6; i++) lock(f, 'hump', add(mix(chest, hip, i / 5), [-13, -6]), 165 + i * 8, 11, 4, -28);
    f.tube('trunk', [[...hip, 14.6], [...mid, 16.4 + P.breath * 0.5], [...chest, 18.4 + P.breath]]); f.oval('belly', add(chest, [8, 3]), 9 + P.breath * 0.6, 8 + P.breath * 0.6, 10); f.oval('belly', add(mix(hip, chest, 0.38), [7, 0]), 9, 8.6);
    for (const [x, y] of [[-1, 9], [4, 11], [10, 10]]) lock(f, 'trunk', add(chest, [x, y - 16]), 75 + x * 2, 9, 3); leg(f, P.nearToe, -3, 'leg', 'foot', 'nail');
    const [x, y] = add(hip, [4, 3]), w = P.cloth; f.poly('cloth', [[x - 9, y], [x + 10, y], [x + 10 + w, y + 15], [x + 5 + w, y + 14], [x + 1 + w, y + 22], [x - 4 + w, y + 15], [x - 8 + w, y + 17]]); for (const d of [6, 10]) f.poly('trim', [[x - 9 + w * d * 0.05, y + d], [x + 10 + w * d * 0.05, y + d], [x + 10 + w * d * 0.06, y + d + 1.5], [x - 9 + w * d * 0.06, y + d + 1.5]]);
    const q = frame(hip[0] + 1, y - 2, P.lean * 6); f.tube('belt', [q(-13, -1, 1.8), q(0, 0.6, 1.8), q(13, -1, 1.8)]); f.oval('belt', q(8, 0.4), 4, 4); for (const i of [-10, -4, 13]) f.poly('charm', [q(i - 1.6, 2), q(i + 1.6, 2), q(i + 0.4, 8)]); 
  });
  { const a = add(chest, [8, 3]); s.line(add(a, [-6, 3]), add(a, [0, 5]), SKIN[1]); s.line(add(a, [0, 5]), add(a, [7, 3]), SKIN[1]); s.line(add(a, [1, -4]), add(a, [0, 4]), SKIN[1]); const b = frame(hip[0] + 1, hip[1] + 1, P.lean * 6)(8, 0.4); s.oval(b, 2.4, 2.4, GOLD[0]); s.oval([b[0] - 0.3, b[1] - 0.4], 1.6, 1.6, 'e8504c'); s.box([b[0] - 1, b[1] - 1.4], 2, 1, 'ffc0a0'); }
  const tip = p(25, 12 + g * 0.3), glow = 2.4 + P.glow * 1.7;
  s.layer('kap-head', { back: [MANE, pat], ear: [SKIN], beard: [MANE, pat], face: [SKIN], mouth: [['1c0614', '3a0c1c', '5c1828'], { flat: true }], fang: [BONE], lip: [MANE, pat], pit: one(PIT), nose: [SKIN], brow: [MANE, pat], hair: [MANE, pat], leaf: [LEAF], wood: [BARK], cigar: [['3a1c20', '6a3a24', '9c6234', 'c88e4c', 'ecc078']] }, (f) => {
    for (const [x, y, a, l] of [[-10, -8, 205, 15], [-13, 0, 185, 16], [-13, 7, 165, 17], [-10, 12, 140, 18], [-6, -14, 228, 13]]) lock(f, 'back', p(x, y), a + P.tilt, l, 5.4, -34);
    f.oval('back', p(-3, -3), 13.6, 14); f.oval('ear', p(-10.6, 2), 3.6, 4.4); f.oval('ear', p(-13, -1), 2, 3.4, -30);
    for (const [x, y, a, l] of [[-7, 9, 116, 13], [-2, 12, 100, 16], [4, 13, 90, 19], [9, 12, 78, 15], [13, 9, 62, 10]]) lock(f, 'beard', p(x, y + g * 0.8), a + wave(t, x * 0.04) * 4 - P.lean * 8, l, 5.2, 14);
    f.oval('face', p(5, 0), 10.6, 9.8); if (g > 1.5) { f.poly('mouth', [p(0, 7), p(13, 7), p(12, 9 + g * 1.3), p(1, 9 + g * 1.3)]); for (const x of [2.6, 10.6]) f.poly('fang', [p(x - 1.6, 9 + g * 1.4), p(x + 1.6, 9 + g * 1.4), p(x + 0.2, 4 + g * 0.6)]); } else for (const x of [1.6, 11.4]) f.poly('fang', [p(x - 1.4, 10.6), p(x + 1.4, 10.6), p(x, 5.4)]);
    for (const [x, a, l] of [[1, 130, 10], [6, 95, 6], [11, 50, 9]]) lock(f, 'lip', p(x, 7), a, l, 2.8); // moustache
    f.poly('pit', [p(-2.6, -3.6), p(5, -2.6), p(5, 2.2), p(-1, 2.4)]); f.poly('pit', [p(9.4, -2.6), p(15, -3.8), p(14.6, 1.8), p(9.8, 2.2)]);
    f.tube('nose', [p(7.6, -3, 2.4), p(8.4, 3.4, 3.6)]); f.oval('nose', p(5.2, 4.6), 2, 1.8); f.oval('nose', p(11.6, 4.6), 2, 1.8); f.tube('nose', [p(-1, -4.6, 1.6), p(8, -3.4, 2.4), p(14, -4.6, 1.4)]); f.tube('brow', [p(-4.6, hot ? -7 : -5.4, 1.4), p(1, -5.6, 2.4), p(6, hot ? -2.8 : -4.2, 1.6)]); f.tube('brow', [p(10.4, hot ? -2.8 : -4.2, 1.5), p(14, -5.4, 2), p(17.4, hot ? -7.4 : -6, 0.8)]);
    for (const [x, y, a, l] of [[-9, -9, 226, 15], [-5, -12, 240, 16], [0, -13, 252, 15], [5, -13, 262, 12], [10, -11, 280, 9], [-11, -5, 208, 15]]) lock(f, 'hair', p(x, y), a + P.tilt, l, 5.4, a > 270 ? 24 : -24); f.tube('hair', [p(-9, -8, 5), p(1, -12, 4.6), p(11, -9.6, 2.6)]); for (const [x, a] of [[-5, 112], [1, 100]]) lock(f, 'hair', p(x, -10), a + P.tilt, 7, 2.2);
    twig(f, 'wood', 'leaf', p(-6, -14), -128 + P.tilt, 12, 5); twig(f, 'wood', 'leaf', p(5, -15), -66 + P.tilt, 10, 4);
    f.tube('cigar', [p(9, 9 + g * 0.3, 2), p(24, 11.8 + g * 0.3, 2.9)]);
  });
  for (const [x, w] of [[1.6, 2.6], [12, 2.2]]) { if (eye === 'shut') { s.line(p(x - 2.4, 0.4), p(x + 2.4, 0.4), SKIN[3]); continue; } s.oval(p(x, -0.2), w, 1.9, hot ? 'd8341c' : 'c8741c'); s.oval(p(x + 0.3, -0.1), w * 0.7, 1.2, hot ? 'ff7a2c' : 'ffc040'); s.box(p(x, -0.8), 2, 2, 'fff6c0'); }
  s.line(p(17, 8.8 + g * 0.3), p(17.6, 13.4 + g * 0.3), CRIMSON[3], 2);
  if (P.glow > 0.4) for (let i = 0; i < 14; i++) { const q = polar(tip, i * 25.7 + t * 90, glow + 2.4); s.dot(q, 'c8401c'); }
  s.oval(tip, glow, glow, 'a8281c'); s.oval(tip, glow * 0.75, glow * 0.75, 'ff6a24'); s.oval([tip[0], tip[1] - 0.5], glow * 0.42, glow * 0.42, 'ffe88c');
  for (let i = 7; i >= 0; i--) { const k = (t + i / 8) % 1, q = [tip[0] + 1 + wave(k * 1.3, i * 0.11) * 5 * k - P.lean * k * 10, tip[1] - 4 - k * 36], r = (1 + k * 5) * (k > 0.8 ? (1 - k) * 5 : 1); if (r < 0.5) continue; s.oval([q[0] + 0.7, q[1] + 0.7], r, r * 0.85, k < 0.5 ? '806c84' : '4c3c5a'); s.oval(q, r * 0.8, r * 0.66, k < 0.3 ? 'f0e4dc' : k < 0.6 ? 'b8a4b0' : '806c84'); }
  s.layer('kap-near', { arm: [FUR, pat], hand: [SKIN], hand2: [SKIN], nail: [BONE, { flat: true }], moss: [LEAF], cap: [CRIMSON], stem: [BONE] }, (f) => {
    arm(f, P.nearHand, [-7, -1], 'arm', 'hand', 'hand2', 'nail'); const q = add(chest, [-8, -8]); for (const [x, y, r] of [[-5, 1, 4], [1, -1.6, 4.6], [6, 0, 3.4]]) f.oval('moss', add(q, [x, y]), r, 2.6); for (const [x, l] of [[-6, 7], [-2, 10], [3, 8]]) lock(f, 'moss', add(q, [x, 1]), 96, l, 1.6); // moss and mushrooms on his shoulder
    for (const [x, h] of [[-3, 5], [2, 7]]) { f.tube('stem', [[...add(q, [x, -1]), 1], [...add(q, [x, -h]), 1]]); f.oval('cap', add(q, [x, -h - 0.6]), 3, 1.9); }
  });
  for (let i = 0; i < 7; i++) { const a = t * Math.PI * 2 + i * 0.9, q = [chest[0] - 4 + Math.cos(a) * (30 + (i % 3) * 6), chest[1] - 6 + Math.sin(a * (i % 2 ? 1 : 2) + i) * 26]; if (Math.sin(a * 2 + i) > -0.3) { s.box(q, 2, 2, 'ffd45c'); s.dot(add(q, [-1, 0]), 'e0702c'); } } // fireflies, or sparks of his cigar
}

// ---------------------------------------------------------------- Siyokoy: a tyrant of the deep sea with a crown of coral and a stolen Moon Stone
const SCALE = ['1a1438', '1c3a5c', '1e7078', '40b494', 'b0f4bc'], FARSCALE = ['140f2c', '162c48', '185460', '2e846e', '6cb48c'], SAIL = ['3a0f34', '701a40', 'b03048', 'e8604c', 'ffac70'], PALE = ['4c4c74', '7c94a0', 'b8d4b8', 'e8f4cc', 'fffff0'], CORAL = ['5c1444', 'a42858', 'e8506c', 'ff9080', 'ffd0b0'], KELP = ['0c2030', '144438', '2c7440', '64a848', 'a8d860'];
export function drawSiyokoy(cell, P, eye) {
  const s = stage(cell, SIZE, ZOOM, 109), { hip, chest } = P, p = frame(...P.head, P.tilt), g = P.jaw * 9, F = P.fins, t = P.t, hot = eye === 'hot', T = P.tilt;
  const leg = (f, toe, dx, skin, web, bone) => { const from = add(hip, [dx, 3]), [knee, end] = joint(from, [toe[0] - 2, toe[1] - 5], 14, 13, -1); fin(f, web, bone, knee, rays(knee, 205, 80, 4, 14)); limb(f, skin, from, knee, end, [9, 6.4, 4]); fin(f, web, bone, [end[0] - 1, end[1] + 1], [[end[0] - 5, toe[1] + 3], [end[0] + 5, toe[1] + 3.4], [end[0] + 12, toe[1] + 3], [end[0] + 18, toe[1] + 0.6]]); };
  const arm = (f, hand, dx, skin, web, bone, nail, angle) => {
    const from = add(chest, dx), [elbow, end] = joint(from, hand, 19, 19, 1), back = Math.atan2(elbow[1] - (from[1] + end[1]) / 2, elbow[0] - (from[0] + end[0]) / 2) * 57.3, toFace = Math.cos(rad(back)) * (P.head[0] - elbow[0]) + Math.sin(rad(back)) * (P.head[1] - elbow[1]) > 6; fin(f, web, bone, elbow, rays(elbow, toFace ? back + 180 : back, 100 + F * 20, 5, 17 + F * 4));
    limb(f, skin, from, elbow, end, [8, 5.2, 4]); const tips = rays(end, angle, 112, 5, 16); fin(f, web, bone, end, tips); f.oval(skin, end, 4.6, 4.6); for (const q of tips) { f.tube(skin, [[...end, 1.7], [...mix(end, q, 0.7), 1.1]]); f.tube(nail, [[...mix(end, q, 0.74), 1.1], [...mix(end, q, 1.18), 0.4]]); }
  };
  s.layer('siy-far', { web: [SAIL.slice(0, 4)], bone: [SAIL.slice(1), { flat: true }], arm: [FARSCALE], nail: [BONE.slice(0, 4), { flat: true }], leg: [FARSCALE] }, (f) => { arm(f, P.farHand, [10, -2], 'arm', 'web', 'bone', 'nail', P.farAngle); leg(f, P.farToe, 6, 'leg', 'web', 'bone'); });
  const back = curve([[...add(hip, [-8, -2]), 1], [...add(mix(hip, chest, 0.5), [-11, -3]), 1], [...add(chest, [-9, -11]), 1]]), gem = add(chest, [9 + P.cloth * 0.3, 9]);
  s.layer('siy-body', { web: [SAIL], bone: [SAIL.slice(2), { flat: true }], arms: [SCALE], trunk: [SCALE], belly: [PALE, { join: 'trunk' }], leg: [SCALE], kelp: [KELP, strands(0.9)], belt: [GOLD], shell: [BONE] }, (f) => {
    for (const [k, l] of [[0.04, 13], [0.35, 18], [0.66, 21], [0.96, 18]]) { const q = back[Math.floor(k * (back.length - 1))]; fin(f, 'web', 'bone', [q[0] + 4, q[1] + 3], rays([q[0] + 4, q[1] + 3], 210 + F * 12 + k * 12, 62, 4, l + F * 6)); }
    for (const [x, n, l] of [[-8, 0, 19], [-3, 0.3, 23], [6, 0.6, 21], [10, 0.8, 17]]) f.tube('arms', [0, 0.35, 0.7, 1].map((k) => [hip[0] + x + P.cloth * k + wave(t, k * 0.5 + n) * 3.4 * k, hip[1] + 3 + l * k, 2.9 * (1 - k * 0.8)])); // short tentacles, as in some stories
    f.tube('trunk', [[...hip, 11.6], [...mix(hip, chest, 0.5), 12.4], [...chest, 17]]); f.oval('belly', add(chest, [8, 3]), 8.4, 8, 10); f.tube('belly', [[...add(mix(hip, chest, 0.6), [6, 0]), 7.6], [...add(hip, [5, -2]), 6]]); leg(f, P.nearToe, -3, 'leg', 'web', 'bone');
    const [x, y] = add(hip, [2, 2]); for (let i = -4; i <= 4; i++) { const l = 11 + ((i * 7 + 70) % 5) * 1.6; f.tube('kelp', [[x + i * 3, y, 2.2], [x + i * 3.1 + P.cloth * 0.5 + wave(t, i * 0.09), y + l * 0.55, 1.9], [x + i * 3.2 + P.cloth + wave(t, 0.2 + i * 0.09) * 2, y + l, 0.5]]); }
    const q = frame(x, y - 2, P.belt); f.tube('belt', [q(-13, 0, 2), q(0, 1, 2.2), q(13, 0, 2)]); for (const i of [-9, -2, 5, 11]) { f.oval('shell', q(i, 2.4), 3, 2.8); f.oval('shell', q(i, 5), 1.2, 1.4); }
  });
  for (let i = 0; i < 5; i++) { const q = add(mix(chest, hip, i * 0.2), [7, 4]); s.line(add(q, [-5, 0]), add(q, [6, -1]), PALE[1]); }
  for (let i = 0; i < 9; i++) { const q = add(mix(chest, hip, (i % 5) * 0.22), [-9 + (i % 2) * 4 - (i > 4 ? 2 : 0), -4 + i]); s.box(q, 3, 1, SCALE[4]); s.box(add(q, [0, 0.8]), 3, 1, SCALE[1]); }
  for (let i = 0; i < 3; i++) s.line(add(chest, [-5 + i * 3, -10]), add(chest, [-7 + i * 3, -3]), SAIL[2], 2); // gills
  s.line(add(chest, [-4, -9]), gem, GOLD[3]); s.line(add(chest, [14, -7]), gem, GOLD[3]);
  for (let i = 0; i < 20; i++) s.dot(polar(gem, i * 18 + t * 50, 8 + (i % 2) * 2 + wave(t, i * 0.1)), i % 2 ? '6c9cf0' : 'c4dcff'); s.layer('siy-gem', { claw: [GOLD], gem: [['3c50a4', '7c9ce8', 'b8d4ff', 'eef6ff', 'ffffff']] }, (f) => { for (const a of [45, 135, 225, 315]) f.tube('claw', [[...polar(gem, a, 6.6), 1.3], [...polar(gem, a, 4), 1]]); f.oval('gem', gem, 5.2, 5.2); });
  s.layer('siy-head', { web: [SAIL], bone: [SAIL.slice(2), { flat: true }], coral: [CORAL], beard: [SCALE], jaw: [PALE], mouth: [['12061c', '2a0c2c', '4c1838'], { flat: true }], low: [BONE, { flat: true, base: 3 }], skull: [SCALE], pale: [PALE, { join: 'skull' }], pit: one('0c0818'), tooth: [BONE.slice(2), { flat: true, base: 2 }], brow: [SCALE] }, (f) => {
    fin(f, 'web', 'bone', p(-6, -2), rays(p(-6, -2), -168 + T - F * 12, 96 + F * 26, 6, 24 + F * 6)); fin(f, 'web', 'bone', p(-2, -6), rays(p(-2, -6), -112 + T - F * 10, 60 + F * 30, 5, 24 + F * 7));
    for (const [x, a, l] of [[-3, -112, 13], [3, -92, 17], [9, -70, 13]]) { const q = p(x, -9), m = polar(q, a + T, l * 0.55), e = polar(q, a + T + 5, l); f.tube('coral', [[...q, 2.3], [...m, 1.9], [...e, 1.2]]); f.tube('coral', [[...m, 1.5], [...polar(m, a + T - 42, l * 0.44), 1]]); f.tube('coral', [[...mix(q, m, 0.7), 1.4], [...polar(mix(q, m, 0.7), a + T + 46, l * 0.42), 1]]); }
    for (const [x, l, n] of [[-7, 15, 0], [-2, 21, 0.2], [4, 24, 0.4], [9, 20, 0.6], [14, 13, 0.8]]) f.tube('beard', [0, 0.35, 0.7, 1].map((k) => { const q = p(x, 9 + g * 0.8); return [q[0] - 3 * k + wave(t, k * 0.5 + n) * 4 * k + P.cloth * k * 0.6, q[1] + l * k, 2.9 * (1 - k * 0.8)]; }));
    f.tube('jaw', [p(-5, 6 + g * 0.5, 4.6), p(5, 10 + g, 5), p(16, 7 + g, 3.4)]); f.poly('mouth', [p(-6, 3), p(18, 2.4), p(18, 6 + g), p(6, 9 + g), p(-5, 6 + g * 0.6)]);
    for (let i = 0; i < 6; i++) { const x = -1 + i * 3.4, y = 7.6 + g * (0.72 + i * 0.05); f.poly('low', [p(x - 1.3, y + 1), p(x + 1.3, y + 1), p(x + 0.8, y - 3 - (i % 2) * 2.4 - P.jaw * 2.4)]); }
    f.tube('skull', [p(-4, -3, 11.4), p(3, -3, 10.4), p(11, -1, 7), p(17, 0, 4.4)]); f.tube('pale', [p(4, 3.2, 2.6), p(17, 2.6, 2.4)]);
    for (let i = 0; i < 8; i++) { const x = -3 + i * 2.9; f.poly('tooth', [p(x - 1.2, 3.8), p(x + 1.2, 3.8), p(x + 0.4, 7.4 + (i % 2 ? 0 : 2.6) + P.jaw * 2.6)]); }
    f.oval('pit', p(5, -4.4), 4.8, 3.8); f.oval('pit', p(14.6, -4), 3.2, 3.2); f.tube('brow', [p(-2, -9.4, 2.2), p(6, hot ? -7.4 : -8.6, 2.4), p(11, -6, 1.6)]); f.tube('brow', [p(12, -6.6, 1.4), p(17.4, hot ? -8 : -7.4, 1.6)]);
  });
  for (const [x, w] of [[5.4, 3], [14.8, 2]]) { if (eye === 'shut') { s.line(p(x - 2.6, -4), p(x + 2.4, -4), SCALE[3]); continue; } s.oval(p(x, -4), w, 2.4, hot ? 'd8341c' : 'c88a1c'); s.oval(p(x, -4), w * 0.76, 1.8, hot ? 'ff8a34' : 'ffe05c'); s.line(p(x + 0.6, -5.8), p(x + 0.6, -2.4), '0c0818'); s.box(p(x - 1.4, -5), 2, 1, 'fffff0'); }
  for (const [x, y] of [[-8, -4], [-5, -8], [-9, 1], [-4, 0], [-1, -10]]) { s.box(p(x, y), 2, 1, SCALE[4]); s.box(p(x + 0.2, y + 0.8), 2, 1, SCALE[1]); } s.box(p(18.6, -1.6), 1, 2, '0c0818');
  s.layer('siy-near', { web: [SAIL], bone: [SAIL.slice(2), { flat: true }], arm: [SCALE], nail: [BONE.slice(1), { flat: true }], shell: [BONE], rib: [BONE.slice(0, 3), { flat: true, seam: false }], coral: [CORAL] }, (f) => {
    arm(f, P.nearHand, [-7, 0], 'arm', 'web', 'bone', 'nail', P.nearAngle); const q = add(chest, [-8, -4]); // a giant clam is his armor
    for (const [x, y, a, l] of [[-8, -4, -140, 9], [-2, -8, -104, 10]]) { f.tube('coral', [[...add(q, [x, y]), 1.9], [...polar(add(q, [x, y]), a, l), 1]]); f.tube('coral', [[...polar(add(q, [x, y]), a, l * 0.5), 1.4], [...polar(add(q, [x, y]), a + 34, l), 0.9]]); }
    f.poly('shell', [add(q, [6, -7]), add(q, [0, -9.6]), add(q, [-8, -7]), add(q, [-12, 0]), add(q, [-11, 6]), add(q, [-7.6, 5]), add(q, [-5, 8.6]), add(q, [-1.6, 6]), add(q, [2, 8]), add(q, [4.6, 4]), add(q, [8, 4])]); for (const e of [[-10.6, 3.4], [-5, 6.4], [2, 5.6]]) f.line('rib', add(q, [3.4, -6]), add(q, e));
  });
}

// ---------------------------------------------------------------- Berberoka: the ogre that drinks a whole pond, with everything in it
const MOSS = ['161a34', '1e3e4a', '2e6c5c', '5ca470', 'b0dc8c'], FARMOSS = ['10122a', '182e3c', '22504a', '407858', '78a470'], WATER = ['1a2c6c', '205c9c', '34a0cc', '84e0ec', 'e4fffa'], WEED = ['0e1c30', '18483c', '2e8044', '78b848', 'c8ec6c'];
export function drawBerberoka(cell, P, eye) {
  const s = stage(cell, SIZE, ZOOM, 109), { hip, chest, head } = P, F = P.fat, t = P.t, hot = eye === 'hot', belly = add(mix(hip, chest, 0.35), [7, 1]), R = 17.5 + F, p = frame(...head, P.tilt), g = P.jaw * 6, pat = strands(1);
  const leg = (f, toe, dx, skin, nail) => { const from = add(hip, [dx, 4]); f.tube(skin, [[...from, 10.4], [...mix(from, [toe[0] - 1, toe[1] - 6], 0.5), 9.8], [toe[0] - 1, toe[1] - 6, 7.8]]); f.tube(skin, [[toe[0] - 1, toe[1] - 1.6, 5.4], [toe[0] + 9, toe[1] - 0.6, 4.6]]); for (const d of [6, 10, 13]) f.oval(nail, [toe[0] + d, toe[1] + 2], 1.6, 1.5); };
  const arm = (f, hand, dx, skin, other, nail) => { const from = add(chest, dx), [elbow, end] = joint(from, hand, 19, 19, 1), a = Math.atan2(end[1] - elbow[1], end[0] - elbow[0]), at = (n, m) => [end[0] + Math.cos(a) * n - Math.sin(a) * m, end[1] + Math.sin(a) * n + Math.cos(a) * m]; limb(f, skin, from, elbow, end, [9.6, 7.8, 6.4]); for (const k of [0.3, 0.7]) lock(f, skin, add(mix(from, elbow, k), [-4, 1]), 118, 10, 2.6); f.oval(skin, at(4, 0), 6.6, 6.6); [-4.4, 0, 4.4].forEach((m, i) => { f.tube(i % 2 ? skin : other, [[...at(8, m), 2.8], [...at(12, m * 1.1), 2.3]]); f.tube(nail, [[...at(13, m * 1.1), 1.4], [...at(17, m * 0.9), 0.4]]); }); };
  s.layer('ber-far', { arm: [FARMOSS, pat], hand: [FARMOSS], nail: [BONE.slice(0, 4), { flat: true }], leg: [FARMOSS, pat] }, (f) => { arm(f, P.farHand, [12, -2], 'arm', 'hand', 'nail'); leg(f, P.farToe, 9, 'leg', 'nail'); });
  s.layer('ber-body', { reed: [WEED], head: [BARK], trunk: [MOSS, pat], lip: [MOSS], water: [WATER, { finish: 'gloss' }] }, (f) => {
    for (const [x, y, a, l] of [[-12, -6, -128, 27], [-8, -10, -112, 33], [-14, 0, -146, 22], [-3, -11, -100, 26]]) { const q = add(chest, [x, y]), e = polar(q, a + wave(t, x * 0.05) * 3 + P.sway, l); f.tube('reed', [[...q, 1.5], [...e, 0.8]]); if (x !== -14) f.tube('head', [[...mix(q, e, 0.72), 2.2], [...mix(q, e, 0.94), 2.2]]); lock(f, 'reed', q, a - 22, l * 0.7, 1.7, -30); } // reeds grow on its back
    f.tube('trunk', [[...chest, 17.6], [...add(belly, [-5, 0]), 20.4 + F]]); f.oval('lip', belly, R + 2.2, R + 2); f.oval('water', belly, R, R);
  });
  { // the pond inside: it moves, it shines, and fish still swim in it
    const inside = (x, y) => x * x + y * y < (R - 1.4) ** 2; for (let x = -R; x <= R; x += 0.5) { const y = -R * 0.5 + P.slosh * (x / R) * 5 + Math.sin(x * 0.4 + t * 12.6) * 1; for (let v = -R; v < y; v += 0.5) if (inside(x, v)) s.dot([belly[0] + x, belly[1] + v], v > y - 1.3 ? 'ffffff' : v > y - 2.6 ? 'a8ecf0' : x < -R * 0.2 ? '3c7c94' : '2a5878'); }
    for (let i = 0; i < 6; i++) { const k = (t + i * 0.27) % 1, x = Math.sin(i * 2.2) * R * 0.6 + wave(k), y = R * (0.72 - k * 1.1); if (inside(x, y)) s.box([belly[0] + x, belly[1] + y], i % 2 ? 2 : 3, i % 2 ? 2 : 3, i % 2 ? 'e4fffa' : '84e0ec'); }
    for (const [i, color, light, k] of [[0, 'e86830', 'ffc05c', 1.15], [1, 'c83c50', 'ff9c80', 0.85], [2, 'e0b040', 'fff0a0', 0.75]]) { const a = (t + i / 3) * Math.PI * 2, x = Math.cos(a) * R * 0.5, y = 2 + i * R * 0.18 + Math.sin(a * 2 + i) * 2, d = Math.sin(a) > 0 ? -1 : 1, q = (u, v) => [belly[0] + x + u * d * k, belly[1] + y + v * k]; if (!inside(Math.abs(x) + 5, y)) continue; s.line(q(-3, 0), q(-6, -2.6), color, 2); s.line(q(-3, 0), q(-6, 2.6), color, 2); s.oval(q(0, 0), 4 * k, 2.3 * k, color); s.oval(q(0.4, -0.7), 2.8 * k, 1 * k, light); s.dot(q(2.4, -0.4), PIT); }
    s.line(add(belly, [-R * 0.62, R * 0.2]), add(belly, [-R * 0.5, R * 0.55]), 'e4fffa', 2);
  }
  s.layer('ber-leg', { leg: [MOSS, pat], nail: [BONE, { flat: true }] }, (f) => leg(f, P.nearToe, -5, 'leg', 'nail'));
  s.layer('ber-head', { back: [WEED, strands(0.8)], ear: [MOSS], skull: [MOSS], mouth: [['0c0a20', '1a1834', '2c2c50'], { flat: true }], lips: [['2c3450', '4c6c6c', '84a47c', 'c4d494', 'f0f4c0']], jaw: [MOSS], tusk: [BONE], pit: one('0c0a1c'), brow: [MOSS], nose: [MOSS], weed: [WEED, strands(0.8)], pad: [LEAF], petal: [['a4386c', 'e06c90', 'ffb0b4', 'ffe4d8']] }, (f) => {
    const hang = (name, x, y, l, w, n) => { const q = p(x, y); f.tube(name, [[...q, w], [q[0] - 2 + P.sway * 0.4 + wave(t, n) * 1, q[1] + l * 0.5, w * 0.86], [q[0] - 3 + P.sway + wave(t, n + 0.2) * 2.4, q[1] + l, 0.5]]); };
    for (const [x, y, l, w, n] of [[-9, -8, 32, 4, 0], [-13, -3, 34, 4, 0.2], [-5, -10, 26, 4, 0.4], [-15, 3, 27, 3.4, 0.6]]) hang('back', x, y, l, w, n);
    f.poly('ear', [p(-9, -2), p(-20, -7), p(-15, 1), p(-19, 5), p(-8, 6)]); f.tube('skull', [p(-4, -1, 12.6), p(6, 0, 11.4)]);
    if (P.suck) { f.tube('jaw', [p(-1, 8, 6.4), p(8, 10, 6)]); f.oval('lips', p(12, 8), 5.6, 6); f.oval('mouth', p(13, 8), 3.4, 3.8); for (const x of [2, 5]) f.poly('tusk', [p(x - 1.8, 13), p(x + 1.8, 13), p(x - 1, 4)]); }
    else { f.tube('jaw', [p(-5, 8 + g * 0.3, 7), p(5, 12 + g, 6.4), p(14, 10 + g, 4.6)]); f.poly('mouth', [p(-3, 5), p(17, 4.6), p(17, 8 + g), p(7, 10 + g), p(-2, 8 + g * 0.6)]); for (const [x, l] of [[0, 9], [14, 10]]) f.poly('tusk', [p(x - 2.4, 9.4 + g), p(x + 2.4, 9.4 + g), p(x + (x ? 2.4 : -1.4), 8 + g - l)]); for (const x of [5, 9]) f.poly('tusk', [p(x - 1.4, 9.8 + g), p(x + 1.4, 9.8 + g), p(x, 5.6 + g)]); for (const x of [3, 7, 11]) f.poly('tusk', [p(x - 1.4, 4.6), p(x + 1.4, 4.6), p(x, 7.6 + P.jaw)]); }
    f.poly('pit', [p(-1, -4.6), p(7, -3), p(7, 1.6), p(1, 1.8)]); f.poly('pit', [p(11, -3), p(17, -4.6), p(16.4, 1), p(11.4, 1.6)]); f.tube('nose', [p(9, -3, 2.4), p(10, 1.6, 3.2)]); f.oval('nose', p(12.6, 2.4), 1.8, 1.6); f.tube('brow', [p(-3, -6.4, 2.4), p(5, hot ? -3.8 : -5.4, 3), p(9, -4, 2.4)]); f.tube('brow', [p(10, -4, 2.2), p(18, hot ? -6.6 : -6, 2.2)]);
    for (const [x, y, l, n] of [[-8, -10, 22, 0.1], [-4, -12, 14, 0.3], [1, -12.4, 9, 0.5], [6, -11.6, 7, 0.7], [11, -10, 9, 0.9], [15, -7.6, 17, 1.1]]) hang('weed', x, y, l, 3.3, n); f.tube('weed', [p(-10, -8, 3.6), p(1, -12, 3.8), p(13, -8.4, 3)]);
    const l = p(-3, -14.6); f.oval('pad', l, 8, 2.4, P.tilt); for (const a of [-150, -120, -90, -60, -30]) f.oval('petal', polar(add(l, [0, -1]), a + P.tilt, 3.6), 3.2, 1.6, a + P.tilt); // a water lily
  });
  for (const [x, w] of [[3.4, 2.6], [13.6, 2]]) { if (eye === 'shut') { s.line(p(x - 2, -0.6), p(x + 2, -0.6), MOSS[3]); continue; } s.oval(p(x, -0.8), w, 1.9, hot ? 'd8341c' : 'b8901c'); s.oval(p(x, -0.8), w * 0.7, 1.3, hot ? 'ff8a34' : 'f8f06c'); s.box(p(x, -1.3), 2, 2, 'fffff0'); }
  s.layer('ber-near', { arm: [MOSS, pat], hand: [MOSS], nail: [BONE, { flat: true }], pad: [LEAF], vine: [WEED] }, (f) => { arm(f, P.nearHand, [-10, 0], 'arm', 'hand', 'nail'); const q = add(chest, [-11, -7]); for (const [x, l] of [[-6, 13], [-1, 17], [4, 11]]) f.tube('vine', [[...add(q, [x, 0]), 1.5], [...add(q, [x - 1 + P.sway * 0.4, l * 0.6]), 1.3], [...add(q, [x - 1 + P.sway + wave(t, x * 0.1), l]), 0.4]]); f.oval('pad', add(q, [-4, 0]), 6.4, 2.6, -16); f.oval('pad', add(q, [4, -1.6]), 5.4, 2.4, 12); });
  for (let i = 0; i < 7; i++) { const k = (t * 2 + i / 7) % 1; if (k < 0.85) s.box([hip[0] - 16 + ((i * 11) % 40), hip[1] + 4 + k * 22], 1, 3, WATER[3]); } // it always drips
}

// ---------------------------------------------------------------- Buwaya, the Old One: older than the village. Its back is a small island
const CROC = ['1c1430', '343448', '586450', '8c9c60', 'd0d48c'], FARCROC = ['140e24', '262638', '404a40', '626e4c', '8a9462'], CREAM = ['6c4c54', 'a88468', 'e0c48c', 'faecb8', 'fffbe0'], STONE = ['2c2440', '544c60', '847c80', 'b8b09c', 'e8e0c0'], GUM = ['3c0c2c', '781c3c', 'b8384c', 'e8706c'];
const oldOne = (cell, P, eye) => {
  const s = stage(cell, SIZE, ZOOM, 109), { hip, chest } = P, t = P.t, hot = eye === 'hot', H = 1.2, q0 = frame(...P.head, P.tilt), p = (x, y, r) => (r === undefined ? q0(x * H - 3, y * H - 1) : q0(x * H - 3, y * H - 1, r * H)), g = P.jaw * 17;
  const tail = curve([[...add(hip, [-6, 1]), 11.4], [...add(hip, [-20, 5 + P.tail * 0.3]), 8.4], [...add(hip, [-32, 2 + P.tail]), 5.6], [...add(hip, [-39, -8 + P.tail * 2]), 3.4], [...add(hip, [-38, -21 + P.tail * 2.8]), 0.8]]);
  const leg = (f, toe, from, skin, nail) => { const [knee, end] = joint(from, [toe[0] - 2, toe[1] - 4], 11, 11, from[0] < 60 ? -1 : 1); limb(f, skin, from, knee, end, [8, 6, 4]); f.tube(skin, [[end[0], end[1] + 2.4, 3.6], [end[0] + 6, end[1] + 3.6, 3]]); for (const d of [2, 6, 10]) f.poly(nail, [[end[0] + d - 1, end[1] + 3.4], [end[0] + d + 1.4, end[1] + 3.4], [end[0] + d + 3, end[1] + 7]]); };
  s.layer('old-far', { leg: [FARCROC], nail: [BONE.slice(0, 4), { flat: true }] }, (f) => { leg(f, P.farBack, add(hip, [4, 6]), 'leg', 'nail'); leg(f, P.farFront, add(chest, [2, 5]), 'leg', 'nail'); });
  const mid = mix(hip, chest, 0.5), top = curve([[...add(hip, [-36, -6 + P.tail * 1.4]), 3], [...add(hip, [-22, -2 + P.tail * 0.4]), 6], [...add(hip, [-8, -10]), 9], [...add(mid, [0, -14]), 11], [...add(chest, [5, -12]), 7]]);
  s.layer('old-body', { wood: [BARK], leaf: [LEAF], back: [STONE], ridge: [STONE], tail: [CROC], trunk: [CROC], belly: [CREAM, { join: 'trunk' }], moss: [LEAF], neck: [CROC, { join: 'trunk' }], leg: [CROC], nail: [BONE, { flat: true }] }, (f) => {
    for (const [x, y, a, l] of [[-8, -8, -112, 15], [4, -11, -72, 13], [14, -9, -96, 11]]) twig(f, 'wood', 'leaf', add(mid, [x, y]), a + wave(t, x * 0.05) * 4, l, 6); // young trees on its back
    top.forEach(([x, y, h], i) => { const n = i % 11; if (n !== 5) return; const name = i % 2 ? 'back' : 'ridge', w = 3 + h * 0.22, tall = h * P.ridge * 1.15; f.poly(name, [[x - w, y + 6], [x - w * 0.7 - 1, y - tall * 0.4], [x - 2.4, y - tall], [x + w * 0.6, y - tall * 0.35], [x + w, y + 6]]); });
    f.tube('tail', tail.filter((_, i) => i % 5 === 0)); f.tube('trunk', [[...hip, 12.6], [...mid, 15], [...chest, 13]]); f.tube('belly', [[...add(hip, [1, 9]), 4], [...add(mid, [0, 11.4]), 4.6], [...add(chest, [4, 8]), 4.8]]); f.tube('neck', [[...chest, 12], [...mix(chest, P.head, 0.55), 11.4], [...p(-5, 1), 10]]);
    for (const [x, y, r] of [[-15, -8, 5], [-6, -12, 6.4], [6, -13, 6], [16, -10, 5]]) f.oval('moss', add(mid, [x, y]), r, 2.6, x * 1.6); for (const [x, l] of [[-17, 9], [-11, 14], [-4, 10], [3, 15], [10, 11], [17, 13]]) lock(f, 'moss', add(mid, [x, -10 + Math.abs(x) * 0.12]), 92 + wave(t, x * 0.06) * 5, l, 1.9); leg(f, P.nearBack, add(hip, [-1, 6]), 'leg', 'nail');
  });
  for (let i = 0; i < 16; i++) { const k = (i % 8) / 7, q = add(mix(add(hip, [-4, 0]), add(chest, [-2, 0]), k), [0, -2 + (i > 7 ? 6 : 0) + (i % 2) * 2]); s.box(q, 3, 2, CROC[1]); s.box(add(q, [0, -0.7]), 3, 1, CROC[4]); }
  for (let i = 1; i < 7; i++) { const q = tail[Math.floor((i / 7) * (tail.length - 1))]; s.line([q[0], q[1] - q[2] * 0.4], [q[0] - 1, q[1] + q[2] * 0.7], CROC[1]); }
  { const [x, y] = add(mid, [-2, -13]), a = P.shake, e = [x - 13 + a, y - 31]; s.layer('old-spear', { wood: [['3c1c24', '74402c', 'b87c44', 'e8b870']], rag: [CRIMSON], iron: [STONE] }, (f) => { f.tube('rag', [[...mix([x, y], e, 0.7), 1.6], [...add(mix([x, y], e, 0.7), [-7 + a, 3 + wave(t) * 1.4]), 2.4], [...add(mix([x, y], e, 0.7), [-13 + a * 2, 9 + wave(t, 0.2) * 2]), 0.6]]); f.tube('wood', [[x, y, 1.5], [...e, 1.4]]); f.tube('rag', [[...mix([x, y], e, 0.68), 2], [...mix([x, y], e, 0.8), 2]]); f.tube('iron', [[...mix([x, y], e, 0.02), 2.1], [...mix([x, y], e, 0.16), 1.9]]); }); } // the spear of an old hunter
  const up = (x) => 4 - g * (0.05 + ((x - 5) / 3.4) * 0.035), low = (x) => 6 + g * (0.3 + ((x - 5) / 3.4) * 0.08);
  s.layer('old-head', { moss: [LEAF], jaw: [CROC], chin: [CREAM, { join: 'jaw' }], mouth: [GUM, { flat: true, base: 1 }], tongue: [GUM.slice(1)], low: [BONE], skull: [CROC], horn: [STONE], tooth: [BONE], hood: [CROC], pit: one(PIT) }, (f) => {
    for (const [x, l] of [[-2, 12], [4, 16], [10, 13], [17, 10]]) lock(f, 'moss', p(x, 11 + g * (0.3 + x * 0.02)), 95 + wave(t, x * 0.05) * 6, l, 1.7); f.tube('jaw', [p(-5, 6, 7.4), p(9, 8 + g * 0.55, 5), p(20, 7.4 + g * 0.84, 3.8), p(28, 6 + g, 3.2)]); f.tube('chin', [p(0, 11 + g * 0.2, 2.6), p(12, 11.4 + g * 0.64, 2), p(25, 8.6 + g * 0.96, 1.4)]);
    if (g > 2) { f.poly('mouth', [p(-1, 1), p(28, 2 - g * 0.24), p(27, 5 + g), p(12, 7 + g * 0.6), p(1, 8)]); f.tube('tongue', [p(3, 6 + g * 0.1, 2.6), p(12, 5 + g * 0.5, 2.8), p(20, 4 + g * 0.72, 1.6)]); }
    for (let i = 0; i < 6; i++) { const x = 7 + i * 3.7; f.poly('low', [p(x - 1.4, low(x) + 1.6), p(x + 1.4, low(x) + 1.6), p(x, low(x) - [4.6, 3, 5.6, 3.4, 5, 6.4][i])]); }
    f.tube('skull', [p(-6, -1, 9.4), p(3, -1.4 - g * 0.06, 7.4), p(14, 0.2 - g * 0.18, 5), p(25, 1 - g * 0.3, 5)]); f.oval('skull', p(27, -2.6 - g * 0.32), 3.4, 2.8); for (const [x, y, a, l] of [[-9, -7, -150, 10], [-12, -1, -172, 11], [-11, 6, 166, 9]]) { const q = p(x, y), e = polar(q, a + P.tilt, l), n = polar([0, 0], a + P.tilt + 90, 2.6); f.poly('horn', [add(q, n), e, add(q, [-n[0], -n[1]])]); }
    for (let i = 0; i < 7; i++) { const x = 5 + i * 3.5; f.poly('tooth', [p(x - 1.5, up(x) - 0.4), p(x + 1.5, up(x) - 0.4), p(x + 0.2, up(x) + [5, 7.6, 4.6, 7, 4.4, 5.6, 8][i])]); }
    f.oval('hood', p(-1, -7.6), 6.6, 5.4); f.oval('pit', p(0.8, -7.2), 4.6, 3.8); f.tube('hood', [p(-5, -10.6, 2), p(1, -11.4, 2.4), p(6.4, -8.6, 1.5)]); for (const x of [-4, 1]) f.poly('horn', [p(x - 1.8, -11.6), p(x - 3.4, -17), p(x + 2, -12)]);
  });
  if (eye === 'shut') s.line(p(-2.6, -7), p(4, -6.6), CROC[3]); else { s.oval(p(1, -7), 3.5, 2.8, hot ? 'c82c1c' : 'b8741c'); s.oval(p(1, -7), 2.8, 2.2, hot ? 'ff8a2c' : 'ffd040'); s.line(p(1.4, -9.2), p(1.4, -4.8), PIT, 2); s.box(p(-1, -8.6), 2, 2, 'fffbe0'); if (hot) for (let i = 1; i < 5; i++) s.box(p(-2 - i * 2.6, -8 - i * 0.7 + wave(t * 3, i * 0.2)), i < 3 ? 2 : 1, 1, i < 3 ? 'ff8a2c' : 'c82c1c'); }
  s.box(p(28, -4 - g * 0.32), 3, 2, PIT); for (const [a, b] of [[8, -3], [12, -2.4], [16, -2], [20, -2]]) { s.box(p(a, b - g * (a * 0.012)), 3, 1, CROC[4]); s.box(p(a, b + 1 - g * (a * 0.012)), 3, 1, CROC[1]); } s.line(p(6, -1), p(11, 3 - g * 0.1), CREAM[2]); s.line(p(8, -2), p(13, 2 - g * 0.14), CREAM[2]); // old scars
  s.layer('old-near', { leg: [CROC], nail: [BONE, { flat: true }] }, (f) => leg(f, P.nearFront, add(chest, [-1, 5]), 'leg', 'nail'));
};
/** `sheet` is an empty picture. The part below the water is left out. */
export function drawOldOne(c, P, eye, sheet, pixels) {
  if (P.sink <= 0.02) return oldOne(c, P, eye);
  oldOne(sheet, P, eye); const at = (x, y) => [SIZE / 2 + (x - 64) * ZOOM, SIZE / 2 + 45 + (y - 109) * ZOOM], [, line] = at(0, 108), down = P.sink * 41 * ZOOM, t = P.t;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const k = (y * SIZE + x) * 4, v = y + down; if (pixels[k + 3] && v < line + Math.sin(x * 0.28 + t * 6.3)) c.dot(x, v, pixels.subarray(k, k + 3).toString('hex')); }
  for (const [x, w, n] of [[24, 14, 0], [56, 25, 0.3], [86, 16, 0.6], [110, 10, 0.8]]) { const [a, b] = at(x, 108), r = (w + wave(t, n) * 2.4) * ZOOM; c.oval(a, b, r, 3.4, '2c6480'); c.oval(a, b, r - 2, 2.2, '58acac'); c.oval(a - 1, b, r - 5, 1, 'c4f4e0'); }
  for (let i = 0; i < 6; i++) { const k = (t * 2 + i * 0.27) % 1, [a, b] = at(100 + Math.sin(i * 2) * 8, 105 - k * 11); c.oval(a, b, 1 + k * 1.6, 1 + k * 1.6, k > 0.7 ? 'e6fff4' : '8fdcc4'); }
}
