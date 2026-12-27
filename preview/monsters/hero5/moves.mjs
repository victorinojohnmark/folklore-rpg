// How he moves. Places are pixels in the reference picture. Everything starts from the pose in the picture.
import { between, step } from '../rig.mjs';
import { CLIPS } from '../hero3/moves.mjs';
import { REST } from './puppet.mjs';
export { CLIPS };
const wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2), rad = (d) => (d * Math.PI) / 180, BLADE = Math.atan2(87 - 129, 15 - 74);
const blend = (keys, t) => between(keys, t);
/** The way the blade points, in degrees on the screen: 0 is right, 90 is down. */
const point = (deg) => rad(deg) - BLADE;
export function pose(view, clip, t) {
  const side = view === 'right';
  if (clip === 'ready') { const b = wave(t), late = wave(t, 0.14); return { ...REST, y: 0.9 - b * 0.9, headY: -late * 0.7, hand: [74, 129 + late * 0.8], off: [119, 134 + late * 0.6], tool: late * 0.045, wind: 0.42 + late * 0.06, flap: t, hair: wave(t, 0.25) * 1.1, shut: t > 0.8 && t < 0.9 ? 1 : 0 }; }
  if (clip === 'run') {
    const up = Math.abs(wave(t)), a = step(t, 22, 15), f = step(t + 0.5, 22, 15), k = side ? 1 : 0.35, lift = (q) => (side ? q[1] : q[1] * 1.25);
    return { ...REST, x: side ? 3 : 0, y: 3 - up * 5, lean: side ? 0.13 : 0.03, headX: side ? 2 : 0, headY: Math.abs(wave(t, 0.07)) * 1.6 - 1, foot: [(side ? 86 : 78) + a[0] * k, 162 + lift(a)], farFoot: [(side ? 98 : 108) + f[0] * k, 158 + lift(f)], footTurn: side ? (a[1] < -3 ? 0.5 : 0) : 0, farTurn: side ? (f[1] < -3 ? 0.5 : 0) : 0,
      hand: [70 - f[0] * 0.18, 127 + wave(t) * 2], tool: -0.28 + wave(t, 0.1) * 0.07, off: [116 + a[0] * 0.45, 126 - Math.abs(a[0]) * 0.2], wind: 0.92 + wave(t * 2) * 0.05, flap: t * 2, hair: -3 + wave(t * 2) * 1.2 };
  }
  const face = side ? 0 : view === 'back' ? -90 : 90;
  if (clip === 'swing' || clip === 'back') {
    const dir = (clip === 'swing' ? 1 : -1) * (view === 'back' ? -1 : 1), turn = dir * blend([[0, -112], [0.16, -138], [0.46, 40], [0.66, 104], [1, 90]], t), push = blend([[0, -2], [0.16, -6], [0.46, 13], [1, 7]], t), a = rad(face + turn * 0.8), reach = blend([[0, 22], [0.46, 32], [1, 25]], t), fx = side ? 1 : 0, fy = side ? 0 : face > 0 ? 1 : -1;
    const wide = blend([[0, 0], [0.35, 1], [1, 0.8]], t);
    return { ...REST, x: fx * push, y: 3 + fy * push * 0.45, lean: side ? push * 0.011 : 0, headX: fx * push * 0.25, headY: 1, hand: [94 + Math.cos(a) * reach, 114 + Math.sin(a) * reach * 0.8], tool: point(face + turn), off: [120 - wide * 2, 130 - wide * 8], foot: [64 - (side ? wide * 8 : 0), 161], farFoot: [117 + (side ? wide * 10 : 0), 156 + (side ? 0 : wide * 3)], wind: blend([[0, 0.4], [0.4, 1], [1, 0.6]], t), flap: t * 1.5, hair: blend([[0, 0], [0.16, 2], [0.46, -4], [1, 1]], t), shout: t > 0.2 && t < 0.75 ? 1 : 0, over: 1, behind: view === 'back' && Math.sin(rad(face + turn)) < -0.2 ? 1 : 0 };
  }
  if (clip === 'hurt') return { ...REST, ...blend([[0, { x: -9, y: 2, lean: -0.2, headX: -3, headY: 1, hand: [62, 118], tool: 0.5, off: [128, 118], farFoot: [119, 152], hair: 5, wind: 0.2 }], [0.3, { x: -7, y: 3, lean: -0.15, headX: -2, headY: 1, hand: [66, 121], tool: 0.35, off: [126, 122], farFoot: [118, 156], hair: 2, wind: 0.3 }], [1, { x: 0, y: 0.9, lean: 0, headX: 0, headY: 0, hand: REST.hand, tool: 0, off: REST.off, farFoot: REST.farFoot, hair: 0, wind: 0.4 }]], t), flap: t, shut: t < 0.65 ? 1 : 0 };
  // Roll: crouch, go around once as a ball, come up.
  const ball = { x: 6, y: 20, lean: 0.55, headX: -8, headY: 17, headTurn: 0.4, hand: [102, 140], tool: 0.15, off: [112, 142], foot: [92, 163], farFoot: [108, 162], hair: 0, wind: 0.5 }, low = { x: 2, y: 9, lean: 0.24, headX: 0, headY: 2, headTurn: 0, hand: [78, 132], tool: 0, off: [120, 134], foot: [64, 161], farFoot: [117, 156], hair: -2, wind: 0.8 };
  const p = { ...REST, ...blend([[0, low], [0.14, ball], [0.84, ball], [1, low]], t), flap: t * 2, shut: t > 0.14 && t < 0.84 ? 1 : 0 };
  if (t > 0.1 && t < 0.88) p.turn = ((t - 0.1) / 0.78) * Math.PI * 2; return p;
}
