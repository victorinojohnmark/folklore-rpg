// New poses and movement for the Santelmo, the Alimango and the bosses. Colors follow tools/art-monsters.mjs and tools/art-creatures.mjs.
import { body, between, curve, flesh, frame, INK, joint, mix, part, step, talons, WHITE } from './rig.mjs';
import { canvas } from '../../tools/canvas.mjs';

const wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2);
const add = ([a, b], [x, y]) => [a + x, b + y];
/** A small square mark that turns with its frame. */
const mark = (c, [x, y], w, h, color) => c.rect(Math.round(x), Math.round(y), w, h, color);
/** Warnings end in a tremble. */
const tremble = (t, i, from = 0.65) => (t > from ? (i % 2 ? 1 : -1) : 0);

// ---------------------------------------------------------------- Santelmo
const santelmo = {
  size: 80, before: 48, flying: true, loopMs: 900, again: 0.4, colors: 40, // drawn in creatures.mjs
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
const alimango = {
  size: 96, before: 64, walkPx: 26, loopMs: 420, again: 0.4, // drawn in creatures.mjs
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
const kapre = {
  size: 128, before: 96, walkPx: 36, loopMs: 1200, again: 0.4,
  // Two attacks: `warn` + `attack` is the jump slam, `raise` + `cast` is the ground slam. `slam` says when the fists land.
  extra: { attack: 18, raise: 12, cast: 14 }, slam: { jump: 0.7, ground: 0.3 }, // drawn in titans.mjs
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
const tikbalang = {
  extra: { area: 14 },
  size: 128, before: 80, walkPx: 44, loopMs: 1100, again: 0.4, charge: 400, // drawn in titans.mjs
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
const FIN = ['5a1f3e', '943052', 'd0505e', 'f08a72', 'ffc09a'];
const fan = (c, at, tips) => part(c, (t) => { // a fin: skin between thin bones
  for (let i = 0; i < tips.length - 1; i++) { const m = [0, 1].map((k) => ((tips[i][k] + tips[i + 1][k]) / 2) * 0.82 + at[k] * 0.18); t.poly([at, tips[i], m, tips[i + 1]], FIN[i % 2 ? 2 : 1]); }
  for (const tip of tips) t.line(...at, ...tip, 1, FIN[3]);
});
const rays = (at, angle, spread, n, long) => Array.from({ length: n }, (_, i) => { const a = ((angle + (i / (n - 1) - 0.5) * spread) * Math.PI) / 180, l = long * (1 - Math.abs(i / (n - 1) - 0.45) * 0.35); return [at[0] + Math.cos(a) * l, at[1] + Math.sin(a) * l]; });
const siyokoy = {
  extra: { area: 14 },
  size: 128, before: 96, walkPx: 40, loopMs: 1100, again: 0.4, mixed: true, // drawn in titans.mjs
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
  size: 128, before: 96, walkPx: 30, loopMs: 1200, again: 0.4, // drawn in titans.mjs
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
const buwaya = {
  extra: { area: 14 },
  size: 128, before: 96, loopMs: 1300, again: 0.45, water: true, // drawn in titans.mjs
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
