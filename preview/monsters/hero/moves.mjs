// How the hero moves. Every picture is a clip and a time from 0 to 1.
import { smooth as base } from '../hero.mjs';
export const SIZE = 80, PER = 11, CLIPS = { ready: 12, run: 12, swing: 11, back: 11, roll: 14, hurt: 6 };
export const FRAMES = Object.entries(CLIPS).flatMap(([clip, n]) => Array.from({ length: n }, (_, i) => ({ clip, t: clip === 'ready' || clip === 'run' ? i / n : i / (n - 1) })));
export const STRIPS = Math.ceil(FRAMES.length / PER);
const wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2), loops = { ready: true, run: true };
function plain(view, clip, t) {
  if (clip !== 'roll') return base(view, clip, t);
  const side = view === 'side', s = view === 'front' ? -1 : 1, start = t < 0.13, k = start ? t / 0.13 : 1 - (t - 0.84) / 0.16, p = base(view, 'ready', 0); // dive in, or come up on the feet
  p.ty = 1 + k * 6; p.hy = 1 + k * (start ? 10 : 7); p.wind = start ? 2.6 : 2; p.tx = side ? k * (start ? 5 : 1) : 0; p.hx = side ? k * (start ? 9 : 3) : 0; p.feet = side ? (start ? [[33 - k * 4, 59 - k * 2], [44, 59]] : [[36, 59], [46, 59]]) : [[34, 59], [46, 59]];
  if (side) { p.hand = [46 + k * 3, 48 + k * 6]; p.off = [40 + k * 9, 49 + k * 7]; p.angle = -52 + k * (start ? 70 : 20); } else { p.hand = [40 + s * 10, 48 + k * 5]; p.off = [40 - s * 10, 48 + k * 5]; }
  return p;
}
export function smooth(view, clip, t) {
  if (clip === 'roll' && t >= 0.13 && t <= 0.84) { const k = (t - 0.13) / 0.71; return { ball: true, turn: ((view === 'side' ? 38 + k * 322 : 30 + k * 330) * Math.PI) / 180, hop: Math.sin(k * Math.PI) * 3, wind: 3, phase: t, sway: [0, 0] }; }
  const p = plain(view, clip, t), before = plain(view, clip, loops[clip] ? (t + 0.88) % 1 : Math.max(0, t - 0.12)); p.phase = clip === 'run' ? t * 2 : t;
  // Hair and scarf come a little later than the head.
  p.sway = [Math.max(-6, Math.min(6, (before.hx - p.hx) * 0.9)), Math.max(-5, Math.min(2.2, (before.hy - p.hy) * 1.1))];
  if (clip === 'ready') { p.sway[0] += wave(t, 0.1) * 1.3; p.sway[1] += wave(t, 0.3) * 0.5; if (t > 0.6 && t < 0.74) p.eyes = 'shut'; }
  if (clip === 'run') { if (view === 'side') p.sway[0] -= 3.4 + wave(t * 2) * 0.8; p.sway[1] += (view === 'front' ? -1 : 1) * (view === 'side' ? 0.4 : 1.2) + wave(t * 2, 0.2) * 1.4; p.eyes = 'fierce'; }
  if (clip === 'swing' || clip === 'back') { p.eyes = 'fierce'; p.mouth = t > 0.18 && t < 0.72 ? 'shout' : 'calm'; }
  if (clip === 'hurt') { p.eyes = t < 0.72 ? 'pain' : 'open'; p.mouth = t < 0.72 ? 'shout' : 'calm'; }
  return p;
}
