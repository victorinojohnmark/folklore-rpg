// New poses and movement for four monsters. Colors and faces follow tools/art-monsters.mjs. All of them face right.
import { body, between, curve, flesh, frame, INK, joint, mix, part, step, talons, WHITE } from './rig.mjs';
import { useSheet } from './rig.mjs';
import { BOSSES } from './bosses.mjs';
import { canvas } from '../../tools/canvas.mjs';

const wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2);
const add = ([a, b], [x, y]) => [a + x, b + y];

// ---------------------------------------------------------------- Aswang
const HIDE = ['3a2a2c', '66503f', '92795a', 'b89d74', 'd8c298'], DIM = ['2a1e24', '4a3a34', '6c5846', '8a7254', 'a68e68'], RIB = '4c3830';
const aswangHead = (c, P, eye) => {
  const p = frame(...P.head, P.tilt), g = P.jaw * 9, e = P.ear;
  const ear = (root, tip, ramp) => {
    part(c, (t) => t.poly([p(root[0] - 3, root[1] + 3), p(...tip), p(root[0] + 5, root[1] - 2)], ramp[2]));
    part(c, (t) => t.poly([p(root[0] - 1, root[1] + 1), p(tip[0] * 0.82 + root[0] * 0.18, tip[1] * 0.82 + root[1] * 0.18), p(root[0] + 3, root[1] - 1)], '7a3c3c'), null);
  };
  ear([4, -7], [7 - e * 0.7, -22 + e * 0.7], DIM);
  body(c, [[p(-1, 5, 5), p(5, 8 + g * 0.5, 4), p(11, 7 + g, 2.6)]], HIDE); // lower jaw
  part(c, (t) => t.poly([p(-1, 4), p(14, 4), p(12, 6 + g), p(3, 6 + g * 0.7)], '16060e'), null);
  if (g > 4) part(c, (t) => t.poly([p(3, 5 + g * 0.6), p(10, 5 + g * 0.9), p(8, 3 + g * 0.6)], '8c2a34'), null);
  for (let i = 0; i < 4; i++) { const x = 2 + i * 2.8, y = 6 + g * (0.55 + i * 0.12); part(c, (t) => t.line(...p(x, y), ...p(x + 0.4, y - 1 - P.jaw * 2), 1, 'cdbf9c'), null); }
  body(c, [[p(-2, -4, 8.6), p(2, -2, 8.4), p(7, 1, 5.8), p(12, 2, 3.8)]], HIDE);
  for (let i = 0; i < 5; i++) { const x = 1.5 + i * 2.8; c.line(...p(x, 5 + (i ? 0 : -1)), ...p(x, 7 + (i % 2 ? 0 : 2) + P.jaw * 2), 1, 'f2e8cc'); }
  part(c, (t) => { // heavy brow over deep eyes
    t.poly([p(1, -5), p(8, -1), p(7, 2), p(2, 0)], '1a0a10'); t.poly([p(9, -1), p(13, -4), p(13, 0), p(10, 1)], '1a0a10');
    t.line(...p(0, -7), ...p(8, -3), 1, HIDE[1]); t.line(...p(-2, -9), ...p(5, -7), 1, HIDE[1]); t.line(...p(0, 2), ...p(3, 4), 1, HIDE[1]);
    t.line(...p(14, 1), ...p(15, 2), 1, '1a0a10');
  }, null);
  if (eye === 'shut') c.line(...p(3, -1), ...p(7, 0), 1, HIDE[3]);
  else { const glow = eye === 'hot' ? 'ff3a24' : 'd82a22'; c.line(...p(3, -3), ...p(7, -0.4), 1, glow); c.line(...p(3, -2), ...p(6.4, 0.6), 1, glow); c.dot(...p(5, -1.4), 'ffd070'); c.line(...p(10.6, -1), ...p(12.4, -2), 1, glow); }
  ear([-5, -4], [-17 - e * 0.3, -15 + e], HIDE);
};
const drawAswang = (c, P, eye) => {
  const leg = (toe, ramp, dx) => {
    const hip = add(P.hip, [dx, 2]), hock = [toe[0] - 6 - P.crouch * 2, toe[1] - 9 + P.crouch * 3], [knee, end] = joint(hip, hock, 14, 14, -1);
    body(c, [[[...hip, 5], [...knee, 3.6], [...end, 2.2]]], ramp);
    body(c, [[[...end, 2.1], [toe[0] - 2, toe[1] - 1, 1.9], [toe[0] + 3, toe[1], 1.7]]], ramp);
    for (const d of [0, 3, 6]) c.line(toe[0] + d - 1, toe[1] + 1, toe[0] + d + 1, toe[1] + 2, 1, '140c14');
  };
  const arm = (hand, angle, ramp, dx) => {
    const s = add(P.chest, dx), [elbow, end] = joint(s, hand, 16, 17, 1);
    body(c, [[[...s, 4.2], [...elbow, 2.3], [...end, 1.8]]], ramp);
    talons(c, ...end, angle, 12, ramp, { spread: P.spread });
  };
  arm(P.farHand, P.farAngle, DIM, [6, -2]);
  leg(P.farToe, DIM, 4);
  const waist = mix(P.hip, P.chest, 0.45), back = curve([[...add(P.hip, [-5, -4]), 1], [...add(waist, [-6, -5]), 1], [...add(P.chest, [-7, -8]), 1], [...add(P.chest, [3, -11]), 1]]);
  back.forEach(([x, y], i) => { // a crest of bone that rises when it is angry
    if (i % 14 !== 7) return;
    const k = i / back.length, long = 7 + Math.sin(k * Math.PI) * 5 + P.crest * 5, a = ((-150 + k * 45 + P.crest * 14) * Math.PI) / 180;
    part(c, (t) => t.poly([[x - 2, y + 3], [x + Math.cos(a) * long, y + Math.sin(a) * long], [x + 3, y + 2]], i % 28 === 7 ? 'd8ccae' : 'c0b18e'));
  });
  body(c, [[[...P.hip, 6.4], [...add(waist, [-1, -1]), 5.6], [...P.chest, 9.4]]], HIDE);
  part(c, (t) => { const n = [P.chest[0] - P.hip[0], P.chest[1] - P.hip[1]]; for (let i = 0; i < 4; i++) { const [x, y] = [P.hip[0] + n[0] * (0.5 + i * 0.15), P.hip[1] + n[1] * (0.5 + i * 0.15)]; t.line(x + 1, y - 1, x + 4 + i * 0.6, y + 5 + i * 0.4, 1, RIB); } }, null);
  part(c, (t) => { // torn cloth, blown by its own speed
    const [x, y] = P.hip, w = P.wind; t.poly([[x - 7, y + 1], [x + 7, y], [x + 7 - w * 0.4, y + 9], [x + 3 - w * 0.6, y + 7], [x + 1 - w, y + 15], [x - 2 - w * 0.8, y + 8], [x - 5 - w, y + 12]], '4a2c20');
    for (const d of [-4, 0, 4]) t.line(x + d, y + 3, x + d - w * 0.4, y + 7, 1, '6e4630'); t.line(x - 7, y + 1, x + 6, y, 1, '8a6238');
  });
  leg(P.nearToe, HIDE, -1);
  body(c, [[[...add(P.chest, [3, -3]), 5.4], [...mix(P.chest, P.head, 0.6), 4.4], [...add(P.head, [-3, 0]), 4]]], HIDE);
  aswangHead(c, P, eye);
  arm(P.nearHand, P.nearAngle, HIDE, [-1, -1]);
};
const A = { hip: [44, 64], chest: [58, 51], head: [71, 42], tilt: 4, jaw: 0.25, ear: 0, crouch: 0, crest: 0, wind: 0, spread: 20, nearToe: [42, 91], farToe: [56, 90], nearHand: [66, 78], farHand: [78, 74], nearAngle: 75, farAngle: 65 };
const A_WARN = { ...A, hip: [40, 68], chest: [47, 53], head: [56, 40], tilt: -12, jaw: 1, ear: 3, crouch: 0.8, crest: 1, spread: 28, nearToe: [36, 91], farToe: [58, 90], nearHand: [27, 34], farHand: [73, 32], nearAngle: -100, farAngle: -60 };
const A_LEAP = { ...A, hip: [43, 63], chest: [61, 54], head: [76, 50], tilt: 10, jaw: 1, ear: 9, crest: 0.6, wind: 7, spread: 24, nearToe: [23, 84], farToe: [32, 80], nearHand: [88, 72], farHand: [97, 44], nearAngle: 15, farAngle: -15 };
const A_HIT = { ...A_LEAP, hip: [48, 66], chest: [66, 58], head: [80, 55], tilt: 18, nearToe: [34, 91], farToe: [62, 90], nearHand: [84, 82], farHand: [97, 68], nearAngle: 100, farAngle: 40, wind: 4, ear: 6 };
const A_TIRED = { ...A, hip: [43, 70], chest: [57, 64], head: [68, 63], tilt: 22, jaw: 0.35, ear: 10, crouch: 1, crest: -0.6, spread: 18, nearToe: [40, 91], farToe: [58, 90], nearHand: [62, 88], farHand: [80, 87], nearAngle: 40, farAngle: 30 };
const aswang = {
  size: 112, before: 80, walkPx: 42, loopMs: 760, again: 0.35,
  move: (t) => { // prowling: long, low steps
    const b = wave(t * 2), near = step(t, 11, 8), far = step(t + 0.5, 11, 8);
    return [{ ...A, hip: [44, 64 + b * 1.4], chest: [58, 51 + wave(t * 2, 0.12) * 1.7], head: [71 + wave(t, 0.1), 42 + wave(t * 2, 0.24) * 1.8], tilt: 4 + wave(t * 2, 0.3) * 3, ear: wave(t * 2, 0.4) * 1.4, wind: wave(t * 2, 0.3) * 1.5 + 1,
      nearToe: add([46, 91], near), farToe: add([54, 90], far), nearHand: [66 + far[0] * 0.8, 77 + wave(t * 2, 0.2)], farHand: [77 + near[0] * 0.8, 73 + wave(t * 2, 0.2)], nearAngle: 75 - far[0] * 2, farAngle: 65 - near[0] * 2 }, 'calm'];
  },
  warn: (t, i) => { const P = between([[0, A], [0.35, { ...A_TIRED, tilt: 6, jaw: 0.2, crest: 0.2 }], [0.8, A_WARN], [1, A_WARN]], t), s = t > 0.7 ? (i % 2 ? 1 : -1) : 0; return [{ ...P, head: add(P.head, [s, 0]), nearHand: add(P.nearHand, [0, s]), farHand: add(P.farHand, [0, -s]) }, t > 0.3 ? 'hot' : 'calm']; },
  attack: (t) => [between([[0, mix(A_WARN, A_LEAP, 0.55)], [0.25, A_LEAP], [0.45, A_LEAP], [0.65, A_HIT], [1, { ...A_HIT, hip: [47, 68], jaw: 0.7, wind: 0 }]], t), 'hot'],
  tired: (t) => [{ ...A_TIRED, chest: [57, 64 + wave(t) * 1.8], head: [68, 63 + wave(t, 0.12) * 2.4], jaw: 0.4 + wave(t, 0.1) * 0.2, hip: [43, 70 + wave(t, 0.9) * 0.6], ear: 10 + wave(t, 0.2) }, 'shut'],
  hurt: (t) => [mix({ ...A, hip: [45, 65], chest: [49, 53], head: [51, 41], tilt: -32, jaw: 0.9, ear: 8, wind: -6, nearHand: [68, 60], farHand: [76, 50], nearAngle: 10, farAngle: -20, nearToe: [48, 91], farToe: [62, 88], spread: 30 }, A, t * 0.6), 'shut'],
  draw: drawAswang,
};

// ---------------------------------------------------------------- Sigbin
const GREEN = ['2a3424', '566444', '8c9a64', 'bcc688', 'e8ecbc'], DARKG = ['1c241e', '344034', '556248', '78865c', '9ca676'], WISP = '1a1420';
const sigbinHead = (c, P, eye) => {
  const p = frame(...P.head, P.tilt), g = P.jaw * 12;
  const flap = (dx, dy, ramp) => part(c, (t) => {
    const [x, y] = [P.ear[0] + dx, P.ear[1] + dy], n = Math.hypot(x, y) || 1, [u, v] = [(-y / n) * 6.2, (x / n) * 6.2];
    t.poly([p(-4 + u, -3 + v), p(x, y), p(-4 - u, -3 - v)], ramp[3]); t.poly([p(-4 + u * 0.4, -3 + v * 0.4), p(x * 0.78, y * 0.78), p(-4 - u * 0.4, -3 - v * 0.4)], ramp === DARKG ? '6a3c42' : 'a05a5c');
  });
  flap(7, -1, DARKG);
  body(c, [[p(0, 5, 3.8), p(8, 7 + g * 0.6, 2.6), p(16, 7 + g, 1.7)]], GREEN);
  part(c, (t) => { t.poly([p(2, 4), p(18, 6), p(16, 7 + g), p(5, 6 + g * 0.55)], '4a1220'); if (g > 4) t.poly([p(5, 5 + g * 0.5), p(14, 5 + g * 0.85), p(12, 3 + g * 0.7)], 'c8404a'); }, null);
  for (let i = 0; i < 5; i++) { const x = 5 + i * 2.5, y = 6 + g * (0.5 + i * 0.1); c.line(...p(x, y), ...p(x, y - (g > 4 ? 2.4 : 1)), 1, 'e6d6b0'); }
  if (P.tongue > 0.3) body(c, [[p(8, 7 + g * 0.5, 1.6), p(11, 10 + g * 0.5 + P.tongue * 3, 1.8), p(10 + P.sway, 13 + g * 0.5 + P.tongue * 5, 1.3)]], ['8a2430', 'b8343c', 'd8505c', 'ec7a7c', 'f8a09a']);
  body(c, [[p(-4, -5, 8.8), p(1, -3, 8), p(9, 1, 5), p(17, 4, 3)]], GREEN);
  for (let i = 0; i < 6; i++) c.line(...p(5 + i * 2.5, 5.5 + i * 0.2), ...p(5 + i * 2.5, 7.5 + (i % 2) + i * 0.2 + P.jaw), 1, WHITE);
  c.line(...p(17, 2), ...p(18, 2.4), 1, INK); for (const d of [0, 3]) c.line(...p(8 + d, -1 + d * 0.4), ...p(9 + d, 1 + d * 0.4), 1, GREEN[1]);
  if (eye === 'shut') c.line(...p(1, -2), ...p(6, -1), 1, INK);
  else { part(c, (t) => t.poly([p(-1, -6), p(8, -2), p(6, 2), p(0, 1)], eye === 'hot' ? 'ff5a34' : 'e0382c')); c.dot(...p(3, -3), 'ffd766'); c.dot(...p(3, -2), 'ffd766'); c.line(...p(4.4, -3.6), ...p(4.4, -0.4), 1, INK); c.line(...p(-2, -8), ...p(9, -3), 2, GREEN[0]); }
  for (const [x, y, d] of [[-9, -10, 0], [-6, -13, 2], [-2, -13, 4]]) { const m = p(x - 5 - P.blow, y - 2 - d * 0.4); part(c, (t) => { t.line(...p(x, y), ...m, 1, '30263a'); t.line(...m, m[0] - 5 - P.blow * 1.4, m[1] + 4 - P.blow * 0.6, 1, '30263a'); }, WISP); }
  flap(0, 0, GREEN);
};
const drawSigbin = (c, P, eye) => {
  const { hip, chest } = P;
  const T = P.tail, tail = curve([[...add(hip, [-9, 1]), 4], [...add(hip, [-18, 3 + T[1] * 0.2]), 3], [...add(hip, [-23 + T[0] * 0.4, -7 + T[1] * 0.5]), 2.3], [...add(hip, [-20 + T[0] * 0.8, -20 + T[1] * 0.9]), 1.7], [...add(hip, [-11 + T[0] * 1.3, -27 + T[1] * 1.3]), 0.8]]);
  body(c, [tail.filter((_, i) => i % 10 === 0)], GREEN); tail.forEach(([x, y, w], i) => { if (i % 9 === 4) c.rect(Math.round(x - w * 0.6), Math.round(y), Math.max(1, Math.round(w * 1.4)), 1, GREEN[1]); });
  const hind = (ankle, dx, ramp, w) => {
    const from = add(hip, [dx, 6]), [knee, end] = joint(from, ankle, 17, 17, -1);
    body(c, [[[...from, w], [...knee, w * 0.48], [...end, 2.7]]], ramp);
    const q = frame(...end, P.foot); body(c, [[q(0, 1, 2.6), q(6, 3, 2.3), q(10, 3, 1.8)]], ramp);
    for (const d of [7, 10, 13]) c.line(...q(d, 4), ...q(d + 1, 5), 1, WISP);
  };
  const front = (hand, angle, dx, ramp, w) => { const from = add(chest, [dx, 4]), [elbow, end] = joint(from, hand, 13, 13, 1); body(c, [[[...from, w], [...elbow, w * 0.64], [...end, 2.2]]], ramp); talons(c, ...end, angle, 10, ramp, { nail: 'efe4c4', spread: 22, curl: 0.35 }); };
  hind(P.farFoot, 5, DARKG, 8); front(P.farHand, P.farAngle, 4, DARKG, 4.6);
  const back = curve([[...add(hip, [-11, -8]), 1], [...add(hip, [0, -15]), 1], [...mix(add(hip, [0, -13]), add(chest, [0, -9]), 0.5), 1], [...add(chest, [3, -8]), 1]]);
  back.forEach(([x, y], i) => { if (i % 13 !== 6) return; const h = 5 + P.crest * 5 + Math.sin((i / back.length) * Math.PI) * 2; part(c, (t) => t.poly([[x - 4, y + 5], [x - 4 - P.crest, y - h], [x + 4, y + 5]], GREEN[4])); });
  body(c, [[[...hip, 13], [...add(mix(hip, chest, 0.55), [0, -2]), 9.4], [...chest, 8.4]]], GREEN);
  for (let i = 0; i < 4; i++) { const [x, y] = mix(hip, chest, 0.6 + i * 0.14); c.line(x + 1, y - 2, x - 1, y + 5, 1, GREEN[1]); }
  hind(P.nearFoot, -2, GREEN, 10.4);
  body(c, [[[...chest, 6.8], [...add(mix(chest, P.head, 0.5), [0, -2]), 5.4], [...add(P.head, [-2, -1]), 5]]], GREEN);
  front(P.nearHand, P.nearAngle, -2, GREEN, 5.2);
  sigbinHead(c, P, eye);
};
const G = { hip: [42, 55], chest: [62, 61], head: [74, 63], tilt: 6, jaw: 0.1, ear: [-20, -2], tongue: 0, sway: 0, blow: 0, tail: [0, 0], crest: 0, foot: 0, nearFoot: [35, 86], farFoot: [47, 85], nearHand: [60, 84], farHand: [74, 83], nearAngle: 50, farAngle: 50 };
const G_WARN = { ...G, hip: [38, 53], chest: [54, 67], head: [68, 67], tilt: -6, jaw: 0.6, ear: [-9, -25], tail: [8, -7], crest: 1, nearFoot: [30, 86], farFoot: [42, 85], nearHand: [58, 86], farHand: [76, 85], nearAngle: 30, farAngle: 30, blow: 1 };
const G_LEAP = { ...G, hip: [40, 54], chest: [62, 48], head: [77, 45], tilt: -4, jaw: 1, ear: [-23, 1], tail: [-12, 16], crest: 0.7, foot: 62, nearFoot: [14, 74], farFoot: [22, 70], nearHand: [84, 60], farHand: [90, 53], nearAngle: 25, farAngle: 10, blow: 6 };
const G_BITE = { ...G, hip: [46, 50], chest: [64, 60], head: [78, 64], tilt: 16, jaw: 0.15, ear: [-22, -4], tail: [-6, -9], crest: 0.5, foot: 20, nearFoot: [44, 80], farFoot: [54, 78], nearHand: [70, 85], farHand: [82, 84], nearAngle: 45, farAngle: 35, blow: 3 };
const G_TIRED = { ...G, hip: [42, 61], chest: [60, 69], head: [73, 72], tilt: 16, jaw: 0.4, ear: [-15, 13], tongue: 1, tail: [-8, 21], crest: -0.5, nearHand: [64, 88], farHand: [78, 87], nearAngle: 20, farAngle: 20 };
const sigbin = {
  size: 112, before: 80, walkPx: 34, loopMs: 620, again: 0.35,
  move: (t) => { // creeping backwards on all fours, so the gait runs the other way
    const g = (late, r = 6) => step(-t + late, r, 7), b = wave(t * 2);
    return [{ ...G, hip: [42, 55 + b * 1.5], chest: [62, 61 - wave(t * 2, 0.15) * 1.5], head: [74 + wave(t, 0.2) * 1.5, 63 + wave(t * 2, 0.35) * 1.6], tilt: 6 + wave(t, 0.1) * 5, jaw: 0.12 + Math.max(0, wave(t)) * 0.12, ear: [-20 + wave(t * 2, 0.4), -2 + wave(t, 0.3) * 4], tail: [wave(t, 0.2) * 7, wave(t, 0.4) * 5], blow: wave(t * 2, 0.2),
      nearFoot: add([36, 86], g(0)), farFoot: add([46, 85], g(0.5)), nearHand: add([62, 85], g(0.55)), farHand: add([74, 84], g(0.05)) }, 'calm'];
  },
  warn: (t, i) => { const P = between([[0, G], [0.3, { ...G, ear: [-9, -25], head: [73, 56], tilt: -14 }], [0.85, G_WARN], [1, G_WARN]], t), s = t > 0.6 ? (i % 2 ? 1 : -1) : 0; return [{ ...P, hip: add(P.hip, [s, 0]), tail: [P.tail[0] + s * 4, P.tail[1]] }, t > 0.15 ? 'hot' : 'calm']; },
  attack: (t) => [between([[0, mix(G_WARN, G_LEAP, 0.5)], [0.22, G_LEAP], [0.5, { ...G_LEAP, head: [80, 48], tilt: 4 }], [0.72, G_BITE], [1, { ...G_BITE, hip: [44, 55], nearFoot: [38, 86], farFoot: [50, 85], foot: 0, tail: [0, -4] }]], t), 'hot'],
  tired: (t) => [{ ...G_TIRED, hip: [42, 61 + wave(t) * 1], chest: [60, 69 + wave(t, 0.1) * 1.5], head: [73, 72 + wave(t, 0.2) * 1.8], sway: wave(t, 0.3) * 1.5, jaw: 0.4 + wave(t) * 0.12, tail: [-8 + wave(t, 0.4) * 3, 21] }, 'shut'],
  hurt: (t) => [mix({ ...G, hip: [38, 57], chest: [55, 57], head: [62, 47], tilt: -38, jaw: 0.9, ear: [-10, 14], tail: [10, 8], blow: -4, nearHand: [68, 70], farHand: [78, 64], nearAngle: 0, farAngle: -15, nearFoot: [40, 86], farFoot: [52, 85] }, G, t * 0.6), 'shut'],
  draw: drawSigbin,
};

// ---------------------------------------------------------------- Manananggal
const ASH = ['3a2850', '5c4576', '84699c', 'a78fba', 'cbb8d6'], DASH = ['2a1c3c', '46345c', '64507c', '806a96', '9a86ae'], INDIGO = ['110d2c', '1f1850', '32297a', '4a3f9c', '6f64c0'], NIGHT = ['08060e', '110d1a', '1c1628', '2c2440', '473a62'];
const WING = ['0c0812', '4a3044', '2a1222', '461a30', '682840', '8c3c54'], FARWING = ['0c0812', '38243a', '200e1c', '341426', '4c1e32', '642c40'];
/** One bat wing. `up` lifts the arm, `lag` turns the fingers around the wrist, both in degrees. */
const wing = (c, at, side, up, lag, span, [bone, boneLight, dark, mid, light, bright]) => {
  const turn = ([x, y], a) => { const r = (a * Math.PI) / 180; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; };
  const wrist = turn([20, -15], -up), place = ([x, y]) => [at[0] + side * x * span, at[1] + y];
  const tips = [[25, 6], [19, 21], [7, 27], [-6, 23]].map((q) => place(add(wrist, turn(q, -up - lag))));
  const W = place(wrist), root = place([-1, 15]), shoulder = at, ends = [...tips, root];
  const pull = (a, b, k) => Array.from({ length: 9 }, (_, i) => { const s = i / 8, m = [0, 1].map((n) => ((a[n] + b[n]) / 2) * (1 - k) + W[n] * k); return [0, 1].map((n) => (1 - s) ** 2 * a[n] + 2 * s * (1 - s) * m[n] + s * s * b[n]); });
  part(c, (t) => {
    ends.slice(1).forEach((b, i) => {
      const a = ends[i], shape = [W, ...pull(a, b, 0.4)]; if (i === ends.length - 2) shape.push(shoulder);
      const probe = canvas(128, 128), g = probe.cell(0, 0, 128, 128); g.poly(shape, 'ffffff');
      const len = Math.hypot(a[0] - W[0], a[1] - W[1]) || 1, n = [-(a[1] - W[1]) / len, (a[0] - W[0]) / len];
      const wide = Math.abs((b[0] - W[0]) * n[0] + (b[1] - W[1]) * n[1]) || 1;
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
        if (!probe.px[(y * 128 + x) * 4 + 3]) continue;
        const s = Math.min(1, Math.abs((x - W[0]) * n[0] + (y - W[1]) * n[1]) / wide), far = Math.hypot(x - W[0], y - W[1]) / 28;
        const v = Math.sin(Math.PI * Math.min(1, s * 0.85 + 0.05)) * 0.7 + far * 0.5 + Math.sin(s * 19) * 0.07;
        t.dot(x, y, v < 0.42 ? dark : v < 0.78 ? mid : v < 1.08 ? light : bright);
      }
    });
    for (const tip of tips) t.line(...W, ...tip, 1, bone);
  });
  body(c, [[[...shoulder, 2.6], [...mix(shoulder, W, 0.5), 2], [...W, 1.6]]], [bone, bone, boneLight, boneLight, bright]);
  c.line(W[0], W[1] - 1, W[0] + side, W[1] - 4, 1, WHITE);
};
const drawManananggal = (c, P, eye) => {
  const { waist, chest, head } = P, [wx, wy] = P.wind;
  const p = frame(...head, P.tilt), shoulders = add(chest, [-3, -3]);
  wing(c, add(shoulders, [4, 0]), 1, P.wing, P.lag, P.farSpan, FARWING);
  wing(c, shoulders, -1, P.wing, P.lag, P.span, WING);
  const lock = (x, y, w, long, n) => { const from = p(x, y), pts = [0, 0.33, 0.66, 1].map((k) => [from[0] + wx * k * (long / 30) + Math.sin(k * 5 + n + P.t * 6.28) * 2 * k, from[1] + long * k * (1 - Math.min(0.85, Math.hypot(wx, wy) / 55)) + wy * k * (long / 30), w * (1 - k * 0.88)]); return pts; };
  body(c, [lock(-6, -4, 6.4, 48, 0), lock(-9, 0, 5.4, 54, 1.3), lock(-3, 2, 5, 44, 2.4)], NIGHT, 0.35);
  // Torn cloth and dark, empty space below the waist. No blood.
  for (const [x, len, n] of [[-6, 10, 0], [-3, 17, 1], [0, 12, 2], [3, 19, 3], [6, 9, 4]]) part(c, (t) => { for (let i = 0; i < len; i++) { const k = i / 18; t.rect(Math.round(waist[0] + x * (1 - k * 0.4) + wx * k * 0.6 + Math.sin(i / 3 + n + P.t * 6.28) * 1.5 * k), Math.round(waist[1] + 2 + i * (1 - Math.min(0.7, Math.abs(wx) / 50)) + wy * k * 0.5), i > len - 5 ? 2 : 3, 1, i < 3 ? '0c0814' : i % 4 === 3 ? INDIGO[1] : INDIGO[2]); } });
  const arm = (hand, angle, ramp, cloth, dx) => {
    const s = add(chest, dx), [elbow, end] = joint(s, hand, 14, 15, 1);
    body(c, [[[...s, 3], [...elbow, 2], [...end, 1.7]]], ramp);
    part(c, (t) => flesh(t, [[[...s, 3.6], [...mix(s, elbow, 0.6), 2.8]]], cloth));
    talons(c, ...end, angle, 12, ramp, { spread: P.spread });
  };
  arm(P.farHand, P.farAngle, DASH, INDIGO.map((_, i) => INDIGO[Math.max(0, i - 1)]), [6, -1]);
  body(c, [[[...chest, 7], [...mix(chest, waist, 0.55), 4.9], [...waist, 5.8]]], INDIGO);
  part(c, (t) => { const m = mix(chest, waist, 0.5); t.line(m[0] - 3, m[1] - 2, m[0] - 1, m[1] + 5, 1, INDIGO[1]); t.line(m[0] + 3, m[1] - 2, m[0] + 2, m[1] + 4, 1, INDIGO[1]); }, null);
  body(c, [[[...add(chest, [2, -5]), 3.4], [...mix(chest, head, 0.6), 3.2]]], ASH);
  // Head: seen a little from the side.
  body(c, [[p(-2, -4, 11.6), p(-3, 2, 10.6)]], NIGHT, 0.3);
  const g = P.jaw * 7;
  body(c, [[p(3, 0, 9.2), p(4, 5, 7.4), p(5, 9 + g * 0.5, 4.2)]], [ASH[1], ASH[2], ASH[3], ASH[4], 'e2d4e8']);
  part(c, (t) => { t.poly([p(-1, 1), p(6, 0), p(5, 5), p(1, 5)], '1e0e2a'); t.poly([p(8, 0), p(12.5, 0), p(12, 4), p(9, 4)], '1e0e2a'); }, null);
  if (eye === 'shut') { c.line(...p(1, 3), ...p(4, 3), 1, ASH[4]); c.line(...p(9, 3), ...p(11, 3), 1, ASH[4]); }
  else { const [light, core] = eye === 'hot' ? ['ff4a34', 'ffd070'] : ['fff6e8', 'ffffff']; for (const [a, b, x, y] of [[1, 1.4, 5, 3], [9, 3, 11.6, 1.4]]) { c.line(...p(a, b), ...p(x, y), 1, light); c.line(...p(a, b + 1), ...p(x, y + 1), 1, light); } c.dot(...p(3, 2.6), core); c.dot(...p(10, 2.8), core); }
  for (let n = -5; n <= 5; n++) { // a smile that is much too wide
    const k = n / 5, x = 6 + n * 1.1, top = 8.4 - k * k * 2.6, low = top + 1.4 + g * (1 - k * k * 0.8);
    part(c, (t) => t.line(...p(x, top), ...p(x, low), 1, '1c0612'), null);
    if (n % 2 === 0 && Math.abs(n) < 5) c.line(...p(x, top), ...p(x, top + (Math.abs(n) === 4 ? 1.4 + P.jaw * 2 : P.jaw * 1.6)), 1, 'fff6e4'); else if (g > 3 && Math.abs(n) < 4) c.dot(...p(x, low - 0.4), 'd8ccc0');
  }
  part(c, (t) => { // the front hair is parted in the middle
    t.poly([p(4, -11), p(-4, -14), p(-12, -9), p(-13, 2), p(-9, 12), p(-6, 6), p(-3, 0), p(1, -6)], NIGHT[2]); t.poly([p(4, -11), p(10, -11), p(14, -4), p(14, 3), p(11, -3), p(7, -7)], NIGHT[2]);
    for (const [a, b, d, e] of [[-1, -11, -7, -3], [-5, -11, -10, 0], [7, -9, 12, -3]]) t.line(...p(a, b), ...p(d, e), 1, NIGHT[4]);
  });
  body(c, [lock(-9, 4, 3, 40, 3)], NIGHT, 0.35);
  arm(P.nearHand, P.nearAngle, ASH, INDIGO, [-3, 0]);
};
const M = { waist: [56, 80], chest: [61, 65], head: [67, 46], tilt: 4, jaw: 0.15, wing: 0, lag: 0, span: 1, farSpan: 0.8, wind: [-7, 0], t: 0, spread: 22, nearHand: [77, 74], farHand: [84, 64], nearAngle: 20, farAngle: -5 };
const M_WARN = { ...M, waist: [60, 80], chest: [58, 63], head: [58, 43], tilt: -14, jaw: 0.9, wing: 32, lag: 24, span: 1.12, farSpan: 1.02, wind: [4, 3], spread: 30, nearHand: [36, 46], farHand: [84, 42], nearAngle: -110, farAngle: -55 };
const M_DIVE = { ...M, waist: [48, 66], chest: [63, 64], head: [80, 61], tilt: 14, jaw: 1, wing: 18, lag: 62, span: 1.12, farSpan: 0.35, wind: [-34, -6], spread: 20, nearHand: [90, 84], farHand: [106, 58], nearAngle: 25, farAngle: -5 };
const M_GRAB = { ...M_DIVE, waist: [54, 74], chest: [67, 66], head: [82, 58], tilt: 6, wing: -28, lag: -10, farSpan: 0.7, wind: [-20, -4], nearHand: [92, 84], farHand: [104, 74], nearAngle: 100, farAngle: 60 };
const M_TIRED = { ...M, waist: [58, 84], chest: [62, 71], head: [70, 57], tilt: 26, jaw: 0.3, wing: -34, lag: -20, wind: [0, 4], spread: 14, nearHand: [64, 98], farHand: [76, 95], nearAngle: 90, farAngle: 90 };
const manananggal = {
  size: 128, before: 96, flying: true, loopMs: 820, again: 0.35,
  move: (t) => { // the body rises when the wings push down
    const f = wave(t), y = wave(t, 0.28) * 3.4;
    return [{ ...M, t, waist: [56 - wave(t, 0.45) * 1.5, 80 + wave(t, 0.36) * 3.4], chest: [61, 65 + y], head: [67, 46 + wave(t, 0.22) * 3], tilt: 4 + wave(t, 0.5) * 4, wing: 6 + f * 40, lag: wave(t, 0.17) * 34, wind: [-7 + wave(t, 0.5) * 3, -wave(t, 0.1) * 6], nearHand: [77 + wave(t, 0.4) * 2, 74 + y * 1.3], farHand: [84 + wave(t, 0.2) * 2, 64 + y * 1.3], spread: 22 + wave(t) * 4 }, 'calm'];
  },
  warn: (t, i) => { const P = between([[0, M], [0.3, { ...M, chest: [63, 68], head: [71, 52], tilt: 14, wing: -30, lag: -20 }], [0.8, M_WARN], [1, M_WARN]], t), s = t > 0.7 ? (i % 2 ? 1 : -1) : 0; return [{ ...P, t, head: add(P.head, [s, 0]), lag: P.lag + s * 5, spread: P.spread + s * 3 }, t > 0.3 ? 'hot' : 'calm']; },
  attack: (t) => [{ ...between([[0, mix(M_WARN, M_DIVE, 0.5)], [0.2, M_DIVE], [0.55, M_DIVE], [0.78, M_GRAB], [1, { ...M_GRAB, wind: [-10, 2], wing: -10 }]], t), t: t * 2 }, 'hot'],
  tired: (t) => [{ ...M_TIRED, t, waist: [58, 84 + wave(t, 0.2) * 2.4], chest: [62, 71 + wave(t, 0.1) * 2.4], head: [70, 57 + wave(t) * 3], wing: -30 + wave(t) * 16, lag: -18 + wave(t, 0.2) * 14, nearHand: [64 + wave(t, 0.3) * 2, 98], farHand: [76 + wave(t, 0.4) * 2, 95] }, 'shut'],
  hurt: (t) => [{ ...mix({ ...M, waist: [62, 80], chest: [56, 66], head: [52, 48], tilt: -34, jaw: 1, wing: -10, lag: 50, wind: [22, -4], nearHand: [76, 58], farHand: [82, 50], nearAngle: -10, farAngle: -30, spread: 34 }, M, t * 0.6), t }, 'shut'],
  draw: drawManananggal,
};

// ---------------------------------------------------------------- Tiyanak
const SHEET = ['6e6a6c', '98928e', 'bdb6aa', 'dad3c2', 'f0ead8'], GREY = ['2e2c38', '4c4a56', '6e6c76', '928f94', 'b8b4b2'], DGREY = ['221f2a', '383642', '53505c', '6c6872', '888490'], BABY = ['a8705c', 'd89a7c', 'f0bd9c', 'f8d2b4', 'ffe6cc'];
/** The bundle. `evil` 0 is a crying baby, 1 shows the real face. */
const drawBundle = (c, P) => {
  const X = 36 + P.x, y = P.y, lean = P.lean, hx = X + lean * 1.4;
  body(c, [[[X - 4 - P.fat, 45, 5.6], [X + 4 + P.fat, 45, 5.6]], [[X + lean * 0.4, 41 + y * 0.4, 7.6 + P.fat]], [[hx, 35 + y, 7.6]]], SHEET);
  part(c, (t) => { t.line(X - 8, 42, X + 6, 49, 1, SHEET[1]); t.line(X + 8, 42, X - 5, 48, 1, SHEET[1]); t.rect(Math.round(X + 5), 46, 2, 1, '8a7a62'); t.rect(Math.round(X - 7), 44, 2, 1, '8a7a62'); }, null);
  const hy = 36 + y; body(c, [[[hx, hy, 5.3]]], P.evil ? GREY : BABY);
  part(c, (t) => t.poly([[hx - 4, hy - 3], [hx - 1, hy - 6], [hx + 3, hy - 5], [hx + 4, hy - 3], [hx + 1, hy - 4], [hx - 1, hy - 2]], '1c1622'), null);
  if (P.evil) { for (const s of [-1, 1]) { c.rect(Math.round(hx + s * 2.5 - 0.5), Math.round(hy - 1), 2, 2, 'ff3a24'); c.dot(hx + s * 2.5, hy - 1, 'ffd0a0'); } for (let n = -4; n <= 4; n++) { const q = Math.round(hy + 3 - (n * n) / 9); c.rect(Math.round(hx + n), q, 1, 2, n % 2 ? '16060e' : 'fff6e4'); } }
  else {
    for (const s of [-1, 1]) { c.line(hx + s * 4, hy, hx + s * 2, hy + 1, 1, '3a2230'); const d = (P.t * 2 + (s > 0 ? 0.5 : 0)) % 1; c.rect(Math.round(hx + s * 3.4), Math.round(hy + 2 + d * 7), 1, 2, d > 0.8 ? 'bfe6fa' : '7cc8ee'); c.dot(hx + s * 3, hy + 2, '7cc8ee'); }
    c.oval(hx, hy + 3.4, 1.2 + P.cry * 0.8, 0.8 + P.cry * 1.6, '7a1c30'); if (P.cry > 0.6) c.dot(hx, hy + 4.4, 'e8707c');
  }
  if (P.claws) for (const s of [-1, 1]) talons(c, X + s * (8 + P.claws * 2), 42 - P.claws * 5, -90 + s * 40, 6, GREY, { spread: 26, palm: 1.7 });
};
const drawTiyanak = (c, P, eye) => {
  if (P.bundle) return drawBundle(c, P);
  const { hip, chest } = P, p = frame(...P.head, P.tilt), [tx, ty] = P.cape;
  part(c, (t) => { // the dirty blanket is still on its back
    const [x, y] = chest; t.poly([[x - 3, y - 2], [x + 5, y - 1], [x + 5 + tx * 0.3, y + 7 + ty * 0.4], [x + 6 + tx * 0.8, y + 14 + ty], [x + 1 + tx * 0.8, y + 11 + ty * 0.9], [x - 4 + tx, y + 14 + ty], [x - 8 + tx, y + 10 + ty * 0.8], [x - 13 + tx, y + 12 + ty], [x - 8 + tx * 0.4, y + 4 + ty * 0.5]], SHEET[3]);
    for (const [a, b] of [[-3, -9], [1, -3], [4, 3]]) t.line(x + a, y + 2, x + b + tx * 0.85, y + 9 + ty * 0.85, 1, SHEET[1]);
  });
  const leg = (toe, dx, ramp) => { const from = add(hip, [dx, 1]), [knee, end] = joint(from, toe, 5.4, 5.4, -1); body(c, [[[...from, 2.8], [...knee, 2.2], [...end, 1.5]]], ramp); for (const d of [0, 2, 4]) c.dot(end[0] + d, end[1] + 1.6, 'e8dcc0'); };
  const arm = (hand, angle, dx, ramp) => { const from = add(chest, [dx, 0]), [elbow, end] = joint(from, hand, 7, 7.5, 1); body(c, [[[...from, 2.1], [...elbow, 1.6], [...end, 1.3]]], ramp); talons(c, ...end, angle, 7, ramp, { spread: P.spread, palm: 1.7 }); };
  arm(P.farHand, P.farAngle, 3, DGREY); leg(P.farToe, 2.5, DGREY);
  body(c, [[[...hip, 4.6], [...mix(hip, chest, 0.5), 4.6], [...chest, 3.8]]], GREY);
  leg(P.nearToe, -1.5, GREY);
  const e = P.ear, g = P.jaw * 5;
  part(c, (t) => t.poly([p(6, -3), p(13 - e * 0.5, -8 + e), p(9, 2)], DGREY[2]));
  body(c, [[p(0, -1, 8.4), p(1.5, 3, 7.4), p(3, 5 + g * 0.6, 5)]], GREY);
  part(c, (t) => t.poly([p(-7, 2), p(-10, -3), p(-7, -5), p(-8, -9), p(-4, -8), p(-2, -12), p(1, -8), p(5, -11), p(6, -7), p(9, -5), p(7, -3), p(4, -5), p(2, -2), p(-1, -5), p(-3, -1)], NIGHT[2]), NIGHT[0]);
  part(c, (t) => { t.poly([p(-5, -1), p(-15 - e * 0.3, -6 + e), p(-6, 4)], GREY[2]); t.poly([p(-6, 0), p(-12 - e * 0.3, -4 + e * 0.8), p(-7, 2)], '6a3c48'); });
  for (const [x, w] of [[-1, 2.7], [6, 2.1]]) {
    if (eye === 'shut') { c.line(...p(x - 1.5, 1.4), ...p(x + 1.5, 1), 1, '140c14'); continue; }
    c.oval(...p(x, 1), w, 2.4, '1c0810'); c.oval(...p(x, 1), w - 0.7, 1.7, 'e8241c'); c.dot(...p(x + 0.5, 1), 'ffd0a0');
  }
  if (eye !== 'shut') { c.line(...p(-4, -2), ...p(1.5, -0.4), 1, '1c1622'); c.line(...p(8.6, -2), ...p(4.6, -0.4), 1, '1c1622'); }
  for (let n = -6; n <= 6; n++) {
    const x = 2.4 + n * 0.95, top = 6 - (n * n) / 14, low = top + 1 + g * (1 - (n * n) / 46);
    part(c, (t) => t.line(...p(x, top), ...p(x, low), 1, '16060e'), null);
    if (n % 2 === 0) c.line(...p(x, top), ...p(x, top + Math.min(1.6, P.jaw * 2)), 1, 'fff6e4'); else if (g > 2 && Math.abs(n) < 5) c.dot(...p(x, low), 'd8ccb0');
  }
  arm(P.nearHand, P.nearAngle, -2, GREY);
};
const B = { bundle: true, x: 0, y: 0, lean: 0, fat: 0, evil: false, claws: 0, cry: 0, t: 0 };
const T = { hip: [33, 45], chest: [36, 39], head: [39, 28], tilt: 0, jaw: 0.5, ear: 0, cape: [-3, 0], spread: 26, nearToe: [30, 50], farToe: [40, 50], nearHand: [40, 48], farHand: [48, 46], nearAngle: 60, farAngle: 50 };
const T_WARN = { ...T, chest: [34, 38], head: [34, 26], tilt: -10, jaw: 1, ear: -2, cape: [-2, 1], spread: 30, nearHand: [21, 26], farHand: [48, 25], nearAngle: -110, farAngle: -60 };
const T_LEAP = { ...T, hip: [30, 38], chest: [37, 34], head: [46, 30], tilt: 10, jaw: 1, ear: 5, cape: [-13, -12], nearToe: [21, 42], farToe: [24, 38], nearHand: [49, 43], farHand: [55, 31], nearAngle: 25, farAngle: -10 };
const T_LAND = { ...T, hip: [33, 44], chest: [40, 41], head: [48, 35], tilt: 16, jaw: 0.7, ear: 3, cape: [-7, -8], nearToe: [30, 50], farToe: [38, 50], nearHand: [50, 49], farHand: [56, 47], nearAngle: 40, farAngle: 30 };
const T_TIRED = { ...T, hip: [33, 46], chest: [37, 43], head: [42, 36], tilt: 18, jaw: 0.25, ear: 6, cape: [-2, -4], nearHand: [41, 49], farHand: [49, 49], nearAngle: 25, farAngle: 25 };
const tiyanak = {
  size: 72, before: 40, loopMs: 1100, again: 0.45,
  move: (t) => { const sob = Math.abs(wave(t)); return [{ ...B, t, y: -sob * 1.4, lean: wave(t * 0.5 + 0.25) * 0 + wave(t) * 1.5, cry: sob }, 'calm']; },
  warn: (t, i) => {
    const s = i % 2 ? 1 : -1;
    if (t < 0.18) return [{ ...B, evil: true, x: s }, 'hot'];
    if (t < 0.38) return [{ ...B, evil: true, x: s, y: -2, fat: 1.6, claws: 1 }, 'hot'];
    const P = between([[0.3, { ...T_TIRED, jaw: 1, cape: [2, -4] }], [0.75, T_WARN], [1, T_WARN]], t); return [{ ...P, head: add(P.head, [t > 0.7 ? s * 0.6 : 0, 0]) }, 'hot'];
  },
  attack: (t) => [between([[0, mix(T_WARN, T_LEAP, 0.6)], [0.25, T_LEAP], [0.55, T_LEAP], [0.85, T_LAND], [1, T_LAND]], t), 'hot'],
  tired: (t) => [{ ...T_TIRED, chest: [37, 43 + wave(t) * 0.8], head: [42, 36 + wave(t, 0.1) * 1.5], jaw: 0.3 + wave(t) * 0.2, ear: 6 + wave(t, 0.2) }, 'shut'],
  hurt: (t) => [mix({ ...T, chest: [32, 39], head: [28, 29], tilt: -34, jaw: 1, ear: 5, cape: [6, -5], nearHand: [43, 34], farHand: [47, 30], nearAngle: -10, farAngle: -30 }, T, t * 0.6), 'shut'],
  draw: drawTiyanak,
};

export const MONSTERS = { aswang, sigbin, manananggal, tiyanak, ...BOSSES };
/** How many pictures each movement has. `settle` links the attack to resting, `rise` links resting to walking. */
export const CLIPS = { move: 16, warn: 12, attack: 14, settle: 5, tired: 12, rise: 7, hurt: 5 };
/** A monster that also throws things has one more movement. */
export const clipsOf = (m) => ({ ...CLIPS, ...(m.mixed ? { cast: 12 } : {}), ...m.extra });
export const LOOPS = ['move', 'tired'];
export const COLUMNS = 12;

/** Cloth, ears and tails keep moving while a pose is held in the air. */
const flutter = (P, i) => {
  const s = Math.sin(i * 1.9), Q = { ...P };
  if (P.wind !== undefined) Q.wind = Array.isArray(P.wind) ? [P.wind[0], P.wind[1] + s * 2.5] : P.wind + s * 1.5;
  if (P.cape) Q.cape = [P.cape[0], P.cape[1] + s * 1.6];
  if (Array.isArray(P.tail)) Q.tail = [P.tail[0], P.tail[1] + s * 2.5];
  if (typeof P.ear === 'number') Q.ear = P.ear + s;
  return Q;
};
const poseOf = (m, clip, i, n) => {
  if (clip === 'settle') return [mix(m.attack(1)[0], m.tired(0)[0], (i + 1) / (n + 1)), i < 2 ? 'hot' : 'shut'];
  if (clip === 'rise') {
    const k = (i + 1) / (n + 1), [from] = m.tired(0), [to] = m.move(0);
    if (!to.bundle) return [mix(from, to, k * k * (3 - 2 * k)), k < 0.4 ? 'shut' : 'calm'];
    // The Tiyanak curls up, hides in the blanket, and is a baby again.
    if (k < 0.4) return [mix(from, { ...from, head: [36, 40], hip: [35, 47], chest: [36, 45], cape: [2, -6], nearHand: [41, 47], farHand: [44, 47] }, k / 0.4), 'shut'];
    return [{ ...to, evil: k < 0.8, fat: (1 - k) * 2.6, y: 4 * (1 - k) }, 'hot'];
  }
  const [pose, eye] = m[clip](LOOPS.includes(clip) || (clip === 'attack' && m.charge) ? i / n : i / (n - 1), i);
  return [clip === 'attack' ? flutter(pose, i) : pose, eye];
};
/** Draws every picture of one monster, clip after clip, in rows of COLUMNS. */
export function drawSheet(monster) {
  const { size } = monster, clips = clipsOf(monster), total = Object.values(clips).reduce((a, b) => a + b, 0), img = canvas(size * COLUMNS, size * Math.ceil(total / COLUMNS));
  useSheet(size);
  let at = 0;
  for (const [clip, n] of Object.entries(clips)) for (let i = 0; i < n; i++, at++) {
    const [pose, eye] = poseOf(monster, clip, i, n), c = img.cell((at % COLUMNS) * size, Math.floor(at / COLUMNS) * size, size, size);
    monster.draw(c, pose, eye);
  }
  return img;
}
/** What the page needs to know about each monster. */
export const facts = () => Object.fromEntries(Object.entries(MONSTERS).map(([name, m]) => [name, { size: m.size, before: m.before, flying: !!m.flying, water: !!m.water, walkPx: m.walkPx ?? 0, loopMs: m.loopMs, again: m.again, charge: m.charge ?? 0, slam: m.slam ?? null, clips: clipsOf(m) }]));
