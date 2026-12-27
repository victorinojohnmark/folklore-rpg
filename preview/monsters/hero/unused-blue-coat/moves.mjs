// How the hero moves. Places are [x, y] from the point on the floor between his feet: x to the right, y up is minus. Angles are in degrees: 0 is right, 90 is down.
import { between, step } from '../rig.mjs';
/** One picture is SIZE wide and high. His feet are at FOOT. */
export const SIZE = 128, FOOT = [64, 98], PER = 7, CLIPS = { ready: 12, run: 12, swing: 11, back: 11, roll: 14, hurt: 6 };
const loops = { ready: true, run: true };
export const FRAMES = Object.entries(CLIPS).flatMap(([clip, n]) => Array.from({ length: n }, (_, i) => ({ clip, t: loops[clip] ? i / n : i / (n - 1) })));
export const STRIPS = Math.ceil(FRAMES.length / PER);
const wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2), rad = (d) => (d * Math.PI) / 180;
const REST = {
  side: { hip: [-1, -25], chest: [1, -42], head: [3.5, -56], hand: [12, -31], off: [8, -33], feet: [[-8, 0], [7, 0.5]], angle: -58, wind: 0.35, eyes: 'open', mouth: 'calm', behind: false },
  front: { hip: [0, -25], chest: [0, -42], head: [0, -56], hand: [-13, -28], off: [12, -27], feet: [[-6, 0], [6, 1]], angle: -108, wind: 0.35, eyes: 'open', mouth: 'calm', behind: false },
  back: { hip: [0, -25], chest: [0, -42], head: [0, -56], hand: [13, -28], off: [-12, -27], feet: [[-6, 1], [6, 0]], angle: -72, wind: 0.35, eyes: 'open', mouth: 'calm', behind: false },
};
function plain(view, clip, t) {
  const p = structuredClone(REST[view]), side = view === 'side', to = side ? [1, 0] : view === 'front' ? [0, 0.55] : [0, -0.55], sword = view === 'front' ? -1 : 1, move = (dx, dy) => { for (const k of ['chest', 'head', 'hand', 'off']) { p[k][0] += dx; p[k][1] += dy; } };
  if (clip === 'ready') { const b = (wave(t) + 1) / 2, late = (wave(t, 0.12) + 1) / 2; p.hip[1] += b * 0.8; p.chest[1] += b * 1.2; p.head[1] += late * 1.6; p.hand[1] += late * 1.8; p.off[1] += b * 1.4; p.angle += wave(t, 0.2) * 3; p.wind += late * 0.12; if (t > 0.6 && t < 0.72) p.eyes = 'shut'; }
  if (clip === 'run') {
    const up = Math.abs(wave(t)) * 2.6; p.eyes = 'fierce'; p.wind = 1;
    if (side) { const a = step(t, 13, 9), f = step(t + 0.5, 13, 9); p.hip = [0, -24 - up]; p.chest = [6, -40 - up]; p.head = [11, -53 - up * 0.8]; p.feet = [[-1 + f[0], f[1]], [a[0], a[1] + 0.5]]; p.hand = [-7 - a[0] * 0.3, -30 - up]; p.angle = 164 + wave(t) * 7; p.off = [12 + a[0] * 0.65, -31 - up - Math.abs(a[0]) * 0.25]; }
    else { const lift = (k) => Math.max(0, wave(t, k)) * 8; p.hip[1] -= up; move(wave(t) * 1, 1 - up); p.feet = [[-4.5, 0.5 - lift(0)], [4.5, 0.5 - lift(0.5)]]; p.hand[1] += wave(t) * 3; p.off[1] -= wave(t) * 3.4; }
  }
  if (clip === 'swing' || clip === 'back') { // pull back, whip through, go a little too far, and settle
    const dir = clip === 'swing' ? 1 : -1, face = side ? 0 : view === 'front' ? 90 : 270, turn = dir * between([[0, -108], [0.16, -134], [0.5, 62], [0.68, 106], [1, 90]], t), push = between([[0, -2], [0.16, -4.5], [0.45, 7], [1, 4]], t), low = between([[0, 1], [0.16, 2], [0.45, 4], [1, 3]], t);
    p.eyes = 'fierce'; p.mouth = t > 0.16 && t < 0.75 ? 'shout' : 'calm'; p.wind = between([[0, 0.3], [0.4, 1], [1, 0.6]], t); p.hip = [to[0] * push * 0.4, -25 + low]; move(to[0] * push, to[1] * push + low); p.head[0] += to[0] * push * 0.3;
    const a = rad(face + turn * 0.8), o = rad(face + 180 + turn * 0.4), reach = between([[0, 13], [0.4, 18], [1, 14]], t); p.angle = face + turn; p.hand = [p.chest[0] + Math.cos(a) * reach, p.chest[1] + 6 + Math.sin(a) * reach * (side ? 0.8 : 0.72)]; p.off = [p.chest[0] + Math.cos(o) * 11, p.chest[1] + 9 + Math.sin(o) * 6];
    const wide = side ? [[-13, 0], [13, 0.5]] : view === 'front' ? [[-8, -3], [8, 3]] : [[-8, 3], [8, -3]]; p.feet = between([[0, REST[view].feet], [0.35, wide], [1, wide]], t); p.behind = view === 'back' ? t > 0.24 && t < 0.62 : !side && t < 0.24;
  }
  if (clip === 'hurt') { const k = 1 - Math.max(0, (t - 0.3) / 0.7) * 0.85; p.eyes = t < 0.75 ? 'pain' : 'open'; p.mouth = t < 0.75 ? 'shout' : 'calm'; p.wind = 0.6 * k + 0.2; p.hip[0] -= to[0] * 3 * k; move(-to[0] * 6 * k, -to[1] * 5 * k + 2 * k); p.head[0] -= to[0] * 3 * k; p.head[1] += 2 * k; p.off[1] -= 8 * k; p.off[0] += (side ? 4 : -sword * 4) * k; p.hand[1] -= 6 * k; p.hand[0] += (side ? 4 : sword * 4) * k; p.angle -= (side ? 40 : sword * -40) * k; p.feet[0][0] -= 3 * k; }
  if (clip === 'roll') { const start = t < 0.13, k = Math.max(0, start ? t / 0.13 : 1 - (t - 0.84) / 0.16); p.hip[1] += 8 * k; p.hip[0] += to[0] * 2 * k; move(to[0] * (start ? 10 : 4) * k, 12 * k); p.head[0] += to[0] * 4 * k; p.head[1] += 3 * k; p.wind = 0.8; p.angle += side ? 60 * k : 0; p.eyes = 'fierce'; if (side) p.feet[0][0] -= 5 * k; }
  return p;
}
export function smooth(view, clip, t) {
  if (clip === 'roll' && t >= 0.13 && t <= 0.84) { const k = (t - 0.13) / 0.71; return { ball: true, turn: rad(view === 'side' ? 40 + k * 320 : 30 + k * 330), hop: Math.sin(k * Math.PI) * 4, wind: 1, phase: t, sway: [0, 0], eyes: 'shut' }; }
  const p = plain(view, clip, t), before = plain(view, clip, loops[clip] ? (t + 0.88) % 1 : Math.max(0, t - 0.12)); p.phase = clip === 'run' ? t * 2 : t;
  // Hair, scarf and coat come a little later than the body.
  p.sway = [Math.max(-6, Math.min(6, (before.head[0] - p.head[0]) * 0.7)), Math.max(-4, Math.min(2.4, (before.head[1] - p.head[1]) * 0.8))];
  if (clip === 'ready') { p.sway[0] += wave(t, 0.1) * 0.9 - 0.4; } if (clip === 'run') { if (view === 'side') p.sway[0] -= 4 + wave(t * 2) * 0.8; p.sway[1] += (view === 'front' ? -1.6 : 0.4) + wave(t * 2, 0.2) * 1.2; }
  return p;
}
