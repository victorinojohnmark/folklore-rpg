// How the new hero moves. Places are [forward, up, across] in pixels from the floor between his feet, so one pose works from every side.
import { between, step } from '../rig.mjs';
/** One picture is SIZE wide and high. His feet are at FOOT. */
export const SIZE = 128, FOOT = [64, 98], PER = 7, CLIPS = { ready: 12, run: 12, swing: 11, back: 11, roll: 14, hurt: 6 };
const loops = { ready: true, run: true }, wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2);
export const FRAMES = Object.entries(CLIPS).flatMap(([clip, n]) => Array.from({ length: n }, (_, i) => ({ clip, t: loops[clip] ? i / n : i / (n - 1) })));
export const STRIPS = Math.ceil(FRAMES.length / PER), ROWS = ['front', 'left', 'right', 'back'];
/** hand: the one with the bolo. off: the other. tool: where the bolo points. feet: [forward, up] twice. */
const REST = { hand: [11, 26, 14], off: [5, 23, -13], tool: [0.6, 0.5, 0.62], feet: [-5, 0, 6, 0], bow: 0.1, crouch: 2, twist: 0, nod: 0, air: 0, wind: 0.1, blink: 0, open: 0 };
// A slash: wind up, whip through, go a little too far, settle.
const HIGH = { ...REST, hand: [-5, 50, 15], off: [11, 30, -10], tool: [-0.55, 0.3, 0.78], feet: [-8, 0, 7, 0], bow: -0.06, crouch: 1, twist: -0.4, wind: 0.2 };
const HIT = { ...REST, hand: [20, 31, 1], off: [-7, 26, -13], tool: [0.98, -0.2, -0.1], feet: [-13, 0, 12, 0], bow: 0.36, crouch: 5, twist: 0.35, wind: 1, open: 1 };
const LOW = { ...HIT, hand: [11, 19, -10], tool: [0.3, -0.75, -0.6], bow: 0.42, crouch: 6, twist: 0.5, wind: 0.7 };
const SIDE = { ...LOW, hand: [2, 24, -13], tool: [-0.5, -0.8, 0.1], bow: 0.2, twist: 0.6, wind: 0.2, open: 0 };
const OUT = { ...HIT, hand: [8, 33, 17], off: [4, 25, -13], tool: [0.35, 0.93, 0.15], bow: 0.22, twist: -0.4, wind: 0.8 };
const TUCK = { ...REST, hand: [9, 9, 6], off: [9, 9, -6], tool: [-0.9, 0.2, 0.2], feet: [6, 2, 10, 2], bow: 1.35, crouch: 17, nod: 0.5, wind: 0.6, blink: 1 };
export function pose(clip, t) {
  if (clip === 'ready') { const b = wave(t), late = wave(t, 0.14); return { ...REST, hand: [11, 26 + late * 0.9, 14], off: [5, 23 + late * 0.6, -13], tool: [0.6 + late * 0.04, 0.5, 0.62 - late * 0.05], crouch: 2 - b * 0.7, breath: b, wind: 0.12 + (late + 1) * 0.07, phase: t, blink: t > 0.6 && t < 0.72 ? 1 : 0 }; }
  if (clip === 'run') { const a = step(t, 13, 10), f = step(t + 0.5, 13, 10), up = Math.abs(wave(t)) * 2; return { ...REST, feet: [a[0], -a[1], f[0], -f[1]], hand: [-3 - a[0] * 0.55, 27, 12], off: [5 + a[0] * 0.75, 30, -11], tool: [-0.88, 0.12, -0.25 + wave(t) * 0.08], bow: 0.3, crouch: 3 - up, twist: wave(t) * 0.16, wind: 1, phase: t * 2 }; }
  if (clip === 'swing') return { ...between([[0, REST], [0.16, HIGH], [0.46, HIT], [0.64, LOW], [1, SIDE]], t), phase: t };
  if (clip === 'back') return { ...between([[0, SIDE], [0.16, { ...SIDE, twist: 0.8, crouch: 7 }], [0.46, HIT], [0.66, OUT], [1, REST]], t), phase: t };
  if (clip === 'hurt') return { ...between([[0, { ...REST, hand: [6, 34, 15], off: [8, 36, -13], tool: [0.3, 0.5, 0.8], feet: [-9, 0, 4, 1], bow: -0.32, crouch: 3, nod: 0.3, wind: 0.8, blink: 1, open: 1 }], [0.3, { ...REST, hand: [4, 32, 14], off: [8, 33, -13], tool: [0.4, 0.4, 0.8], feet: [-10, 0, 3, 0], bow: -0.24, crouch: 4, nod: 0.25, wind: 0.5, blink: 1, open: 1 }], [1, REST]], t), phase: t };
  // Roll: dive, turn over once as a ball, come up. `turn` is how far the ball has gone around.
  if (t < 0.14) return { ...between([[0, { ...REST, bow: 0.5, crouch: 6, wind: 0.8 }], [0.14, TUCK]], t), phase: t }; if (t > 0.86) return { ...between([[0.86, TUCK], [1, { ...REST, bow: 0.3, crouch: 5, wind: 0.6 }]], t), phase: t };
  return { ...TUCK, turn: ((t - 0.14) / 0.72) * Math.PI * 2, phase: t };
}
