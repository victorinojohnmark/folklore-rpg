// The Aswang, colored and shaded like the Manananggal: clear color areas, plum shadows, and a bright face framed by black hair. He faces right.
import { between, body, curve, flesh, frame, joint, mix, part, step, talons } from './rig.mjs';

const wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2), add = ([a, b], [x, y]) => [a + x, b + y];
// Dark to light. Shadows go to plum, never to brown or gray.
const SKIN = ['3c2546', '74506a', 'ad8488', 'd6b6a2', 'f2e2c6'], FAR = ['2a1a38', '4a3250', '70526a', '8f7080', 'ab8e92'];
const FACE = [SKIN[1], SKIN[2], SKIN[3], SKIN[4], 'fff4dc'];
const HAIR = ['0e0a18', '1a1426', '2a2338', '40375a', '5c5480'], DUSK = ['150e20', '2a1c38', '45304f', '664a68', '8c6c84'], FARDUSK = ['100a1a', '1e142a', '32223c', '4a3450', '644c66'];
const CLOTH = ['2a0c1e', '4c1428', '7a2034', 'a63440', 'd05a50'], EAR = ['3a1026', '6a1c34', '943044'], BONE = ['8a6c7c', 'c8b09c', 'f4e8cc'], PIT = '1a0a20', INKY = '160c1e';

const head = (c, P, eye) => {
  const p = frame(...P.head, P.tilt), g = P.jaw * 8, e = P.ear;
  const ear = (root, tip, ramp, skin) => {
    const at = (k, side) => { const x = root[0] + (tip[0] - root[0]) * k, y = root[1] + (tip[1] - root[1]) * k, n = Math.hypot(tip[0] - root[0], tip[1] - root[1]), w = 5 * (1 - k) ** 0.7 * side; return p(x + (-(tip[1] - root[1]) / n) * w, y + ((tip[0] - root[0]) / n) * w); };
    part(c, (t) => t.poly([at(0, 1), at(0.45, 1.15), p(...tip), at(0.62, -1), at(0.52, -0.5), at(0.4, -1.1), at(0, -1)], skin[2])); // there is a bite out of the edge
    part(c, (t) => { t.poly([at(0.05, 0.62), at(0.45, 0.7), at(0.86, 0), at(0.4, -0.45), at(0.05, -0.5)], ramp[1]); t.poly([at(0.05, 0.05), at(0.62, 0.1), at(0.1, -0.45)], ramp[0]); t.line(...at(0.1, 0.62), ...at(0.72, 0.4), 1, ramp[2]); t.line(...at(0.05, 1), ...at(0.6, 0.9), 1, skin[4]); }, null);
  };
  ear([3, -8], [10 - e * 0.8, -25 + e * 0.9], [EAR[0], EAR[0], EAR[1]], FAR);
  body(c, [[p(-4, -5, 10.4), p(-7, 1, 8)]], HAIR, 0.3); // hair behind the face
  body(c, [[p(0, 5, 4.6), p(5, 8.6 + g * 0.7, 3.8), p(8, 8 + g * 0.8, 2.6)]], SKIN); // lower jaw
  body(c, [[p(0, -4, 8.8), p(3, -2, 8.4), p(6, 1.4, 6), p(9.4, 2.8, 3.4)]], FACE);
  part(c, (t) => { // deep sockets, a flat nose and thin cheeks
    t.poly([p(-1.5, -4), p(4, -3), p(6.4, 0), p(4.6, 2.4), p(0, 1.6)], PIT); t.poly([p(8, 0), p(12.6, -4), p(13, -0.4), p(9.6, 1.6)], PIT);
    t.poly([p(-2, 3), p(2.6, 3.6), p(1, 5.4), p(-2.6, 5)], SKIN[2]); t.line(...p(-2, 3), ...p(2.6, 3.8), 1, SKIN[1]); t.line(...p(11.6, 2.4), ...p(12.4, 3.4), 1, PIT); t.dot(...p(9.4, 3), SKIN[1]);
    t.line(...p(1, -7.4), ...p(6, -4.6), 1, SKIN[4]); t.line(...p(8.6, -3.6), ...p(11, -5.4), 1, SKIN[4]); t.line(...p(6.8, -4), ...p(7.4, -1), 1, SKIN[1]);
  }, null);
  if (eye === 'shut') { c.line(...p(0.6, 0), ...p(4.4, 0.6), 1, SKIN[3]); c.line(...p(9.8, 0), ...p(12, -1), 1, SKIN[3]); }
  else {
    const [rim, glow, core] = eye === 'hot' ? ['c01c24', 'ff4a2c', 'ffe08a'] : ['9c1830', 'f0382c', 'ffc070'];
    c.line(...p(0.4, -2.4), ...p(5, 0.4), 1, rim); c.line(...p(0.6, -1.4), ...p(4.6, 1), 1, glow); c.line(...p(1.2, -0.4), ...p(3.8, 1), 1, glow); c.dot(...p(2.8, -0.4), core); c.dot(...p(3.4, 0.2), core);
    c.line(...p(9.4, 0), ...p(12.2, -2.2), 1, glow); c.dot(...p(10.8, -0.6), core); c.dot(...p(11.6, -0.4), glow);
  }
  for (let n = -6; n <= 6; n++) { // the mouth goes from ear to nose
    const k = n / 6, x = 5.2 + n * 1.15, top = 7 - k * k * 2.8 - n * 0.06, low = top + 1.8 + g * (1 - k * k * 0.75);
    part(c, (t) => t.line(...p(x, top), ...p(x, low), 1, '220614'), null);
    if (g > 4 && Math.abs(n) < 4) c.dot(...p(x, low - 1.6), 'a8303c');
    if (n % 2 === 0) c.line(...p(x, top), ...p(x, top + (Math.abs(n) === 4 ? 2 + P.jaw * 2.6 : 1 + P.jaw * 1.4)), 1, BONE[2]); else if (Math.abs(n) < 6) c.line(...p(x, low), ...p(x, low - (g > 3 ? 1.6 : 0)), 1, BONE[1]);
  }
  part(c, (t) => { // wild hair falls over his forehead
    t.poly([p(4, -13), p(-4, -15), p(-11, -11), p(-15, -3), p(-16, 7), p(-12, 13), p(-11.4, 7), p(-8.6, 15), p(-7, 6), p(-5, 10), p(-4.6, 2), p(-3, 5), p(-2.6, -5), p(1, -8), p(0.6, -3.6), p(4, -8.6), p(5.6, -5), p(7, -9), p(9.6, -7), p(8.4, -11)], HAIR[2]);
    for (const [a, b, d, f] of [[-1, -12, -8, -5], [-5, -12, -11, -2], [2, -11, -2, -7], [5, -11, 4, -8], [-7, -5, -9, 5], [-11, -3, -13, 7], [-5, -4, -6, 5]]) t.line(...p(a, b), ...p(d, f), 1, HAIR[4]); t.line(...p(-3, -13), ...p(3, -12), 1, HAIR[3]);
  });
  ear([-7, -5], [-20 - e * 0.3, -18 + e * 1.1], EAR, SKIN);
};
const draw = (c, P, eye) => {
  const w = P.wind, waist = mix(P.hip, P.chest, 0.45);
  /** A limb that goes from pale skin to dark, burnt-looking hands and feet. */
  const limb = (points, pale, dark) => { const [a, m, z] = points, half = mix(m, z, 0.4); body(c, [[m, z]], dark); body(c, [[a, m, half]], pale); part(c, (t) => { const d = [z[0] - m[0], z[1] - m[1]], n = Math.hypot(...d) || 1; for (const s of [-1.4, 0.4]) t.line(half[0] - (d[1] / n) * s, half[1] + (d[0] / n) * s, half[0] - (d[1] / n) * s + (d[0] / n) * (s < 0 ? 4 : 3), half[1] + (d[0] / n) * s + (d[1] / n) * (s < 0 ? 4 : 3), 1, pale[2]); }, null); };
  const leg = (toe, near, dx) => {
    const pale = near ? SKIN : FAR, dark = near ? DUSK : FARDUSK, hip = add(P.hip, [dx, 2]), hock = [toe[0] - 6 - P.crouch * 2, toe[1] - 9 + P.crouch * 3], [knee, end] = joint(hip, hock, 14, 14, -1);
    limb([[...hip, 5.4], [...knee, 3.3], [...end, 2.1]], pale, dark);
    body(c, [[[...end, 2.1], [toe[0] - 2, toe[1] - 1, 2], [toe[0] + 3, toe[1], 1.7]]], dark);
    for (const d of [0, 3, 6]) part(c, (t) => t.line(toe[0] + d - 1, toe[1] + 1, toe[0] + d + 1, toe[1] + 2, 1, BONE[near ? 2 : 1]), null);
  };
  const arm = (hand, angle, near, dx) => {
    const pale = near ? SKIN : FAR, dark = near ? DUSK : FARDUSK, s = add(P.chest, dx), [elbow, end] = joint(s, hand, 16, 17, 1);
    limb([[...s, 4.4], [...elbow, 2.6], [...end, 1.9]], pale, dark); talons(c, ...end, angle, 13, dark, { spread: P.spread, nail: near ? BONE[2] : BONE[1] });
  };
  /** A lock of the mane. It hangs down when he is still and streams behind him when he leaps. */
  const lock = ([x, y], width, long, n) => [0, 0.33, 0.66, 1].map((k) => [x - long * k * (0.5 + Math.min(0.5, Math.abs(w) / 12)) * (w < -2 ? -0.6 : 1) + Math.sin(k * 4 + n + P.t * 6.28) * 1.8 * k, y + long * k * (0.72 - Math.min(0.75, Math.abs(w) / 9)) + Math.sin(k * 3 + n * 2 + P.t * 6.28) * 1.4 * k, width * (1 - k * 0.86)]);
  arm(P.farHand, P.farAngle, false, [6, -2]);
  leg(P.farToe, false, 4);
  const back = curve([[...add(P.hip, [-5, -4]), 1], [...add(waist, [-6, -5]), 1], [...add(P.chest, [-7, -8]), 1], [...add(P.chest, [2, -11]), 1]]);
  back.forEach(([x, y], i) => { // bones that stand up through his back when he is angry
    if (i % 17 !== 8) return;
    const k = i / back.length, long = 7 + Math.sin(k * Math.PI) * 6 + P.crest * 5, a = ((-152 + k * 42 + P.crest * 14) * Math.PI) / 180, tip = [x + Math.cos(a) * long, y + Math.sin(a) * long];
    part(c, (t) => { t.poly([[x - 2.4, y + 3], tip, [x + 3, y + 2]], BONE[1]); t.line(x - 2, y + 2, ...tip, 1, BONE[2]); t.line(x + 2, y + 1, x + 1 + Math.cos(a) * long * 0.4, y + 1 + Math.sin(a) * long * 0.4, 1, BONE[0]); });
  });
  body(c, [[[...P.hip, 6], [...add(waist, [-1, -1]), 4.8], [...P.chest, 9.2]]], SKIN);
  part(c, (t) => { // ribs: a dark line and a light one under it
    const n = [P.chest[0] - P.hip[0], P.chest[1] - P.hip[1]]; for (let i = 0; i < 4; i++) { const x = P.hip[0] + n[0] * (0.46 + i * 0.16), y = P.hip[1] + n[1] * (0.46 + i * 0.16), r = 3.4 + i * 0.8; t.line(x, y - 1, x + r, y + r + 0.6, 1, SKIN[1]); t.line(x + 1, y - 1.4, x + r + 0.6, y + r - 1, 1, SKIN[4]); }
    t.line(P.hip[0] + n[0] * 0.2 + 1, P.hip[1] + n[1] * 0.2, P.hip[0] + n[0] * 0.36 + 3, P.hip[1] + n[1] * 0.36 + 3, 1, SKIN[1]);
  }, null);
  const [hx, hy] = P.hip;
  part(c, (t) => { // the torn end of the cloth at the back
    t.poly([[hx - 7, hy], [hx - 1, hy + 1], [hx - 3 - w, hy + 13], [hx - 5 - w * 0.9, hy + 9], [hx - 8 - w * 1.2, hy + 15], [hx - 9 - w * 0.7, hy + 8]], CLOTH[1]); t.line(hx - 5, hy + 3, hx - 6 - w, hy + 11, 1, CLOTH[2]);
  });
  leg(P.nearToe, true, -1);
  part(c, (t) => { // the cloth in front, over the leg
    t.poly([[hx - 7, hy - 2], [hx + 6, hy - 3], [hx + 8, hy + 2], [hx + 7 - w * 0.4, hy + 13], [hx + 4 - w * 0.5, hy + 9], [hx + 2 - w * 0.7, hy + 16], [hx - 1 - w * 0.5, hy + 8], [hx - 6, hy + 4]], CLOTH[2]);
    t.poly([[hx + 4, hy + 1], [hx + 8, hy + 1], [hx + 7 - w * 0.4, hy + 12], [hx + 4 - w * 0.5, hy + 8]], CLOTH[1]); t.line(hx - 1, hy + 3, hx + 1 - w * 0.6, hy + 12, 1, CLOTH[3]); t.line(hx + 3, hy + 3, hx + 3 - w * 0.4, hy + 8, 1, CLOTH[0]);
    t.line(hx - 7, hy - 1, hx + 6, hy - 2, 2, CLOTH[3]); t.line(hx - 6, hy - 2, hx + 3, hy - 3, 1, CLOTH[4]); t.line(hx - 3, hy + 1, hx - 5, hy + 3, 1, CLOTH[1]);
  });
  body(c, [[[...add(P.chest, [3, -3]), 5.2], [...mix(P.chest, P.head, 0.6), 4.2], [...add(P.head, [-3, 0]), 4]]], SKIN);
  body(c, [lock(add(P.head, [-8, -2]), 5.4, 24, 0), lock(add(P.head, [-9, -7]), 4.6, 20, 1.7), lock(add(P.chest, [-4, -8]), 4.6, 17, 3.1)], HAIR, 0.35);
  head(c, P, eye);
  arm(P.nearHand, P.nearAngle, true, [-1, -1]);
};

const A = { t: 0, hip: [44, 64], chest: [57, 51], head: [71, 41], tilt: 4, jaw: 0.2, ear: 0, crouch: 0, crest: 0, wind: 0, spread: 22, nearToe: [42, 91], farToe: [56, 90], nearHand: [67, 77], farHand: [81, 71], nearAngle: 60, farAngle: 45 };
const WARN = { ...A, hip: [40, 68], chest: [47, 53], head: [57, 41], tilt: -12, jaw: 1, ear: 3, crouch: 0.8, crest: 1, spread: 28, nearToe: [36, 91], farToe: [58, 90], nearHand: [25, 36], farHand: [76, 32], nearAngle: -110, farAngle: -60 };
const LEAP = { ...A, hip: [43, 63], chest: [61, 54], head: [76, 49], tilt: 10, jaw: 1, ear: 9, crest: 0.6, wind: 7, spread: 24, nearToe: [23, 84], farToe: [32, 80], nearHand: [87, 73], farHand: [93, 45], nearAngle: 15, farAngle: -15 };
const HIT = { ...LEAP, hip: [48, 66], chest: [66, 58], head: [80, 54], tilt: 18, nearToe: [34, 91], farToe: [62, 90], nearHand: [84, 81], farHand: [92, 68], nearAngle: 85, farAngle: 40, wind: 4, ear: 6 };
const TIRED = { ...A, hip: [43, 70], chest: [57, 64], head: [69, 62], tilt: 22, jaw: 0.35, ear: 9, crouch: 1, crest: -0.6, spread: 18, nearToe: [40, 91], farToe: [58, 90], nearHand: [62, 87], farHand: [82, 86], nearAngle: 40, farAngle: 30 };
const timed = (make) => (t, i) => { const [P, eye] = make(t, i); return [{ ...P, t }, eye]; };
export const aswang = {
  size: 112, before: 80, walkPx: 42, loopMs: 760, again: 0.35,
  move: timed((t) => { // prowling: long, low steps
    const b = wave(t * 2), near = step(t, 11, 8), far = step(t + 0.5, 11, 8);
    return [{ ...A, hip: [44, 64 + b * 1.4], chest: [57, 51 + wave(t * 2, 0.12) * 1.7], head: [71 + wave(t, 0.1), 41 + wave(t * 2, 0.24) * 1.8], tilt: 4 + wave(t * 2, 0.3) * 3, ear: wave(t * 2, 0.4) * 1.4, wind: wave(t * 2, 0.3) * 1.5 + 1.5, spread: 22 + wave(t) * 4,
      nearToe: add([46, 91], near), farToe: add([54, 90], far), nearHand: [67 + far[0] * 0.8, 76 + wave(t * 2, 0.2)], farHand: [80 + near[0] * 0.6, 70 + wave(t * 2, 0.2)], nearAngle: 60 - far[0] * 2, farAngle: 45 - near[0] * 2 }, 'calm'];
  }),
  warn: timed((t, i) => { const P = between([[0, A], [0.35, { ...TIRED, tilt: 6, jaw: 0.2, crest: 0.2, ear: 4 }], [0.8, WARN], [1, WARN]], t), s = t > 0.7 ? (i % 2 ? 1 : -1) : 0; return [{ ...P, head: add(P.head, [s, 0]), nearHand: add(P.nearHand, [0, s]), farHand: add(P.farHand, [0, -s]) }, t > 0.3 ? 'hot' : 'calm']; }),
  attack: timed((t) => [between([[0, mix(WARN, LEAP, 0.55)], [0.25, LEAP], [0.45, LEAP], [0.65, HIT], [1, { ...HIT, hip: [47, 68], jaw: 0.7, wind: 0 }]], t), 'hot']),
  tired: timed((t) => [{ ...TIRED, chest: [57, 64 + wave(t) * 1.8], head: [69, 62 + wave(t, 0.12) * 2.4], jaw: 0.4 + wave(t, 0.1) * 0.2, hip: [43, 70 + wave(t, 0.9) * 0.6], ear: 9 + wave(t, 0.2) }, 'shut']),
  hurt: timed((t) => [mix({ ...A, hip: [45, 65], chest: [49, 53], head: [52, 41], tilt: -30, jaw: 0.9, ear: 8, wind: -6, nearHand: [68, 60], farHand: [76, 50], nearAngle: 10, farAngle: -20, nearToe: [48, 91], farToe: [62, 88], spread: 30 }, A, t * 0.6), 'shut']),
  draw,
};
