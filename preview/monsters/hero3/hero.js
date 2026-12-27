// The chibi hero: a big head and a short, sturdy body. A barrio folk hero with a salakot, an open camisa de chino, a red sash, rolled-up pants, bare feet and a bolo. Our own design.
// Painted with pixelcore's own body on two legs (MIT, github.com/xikhar/pixelcore). No black line around him: light and shade end him, as in the arenas.
import * as P from './engine/pixelcore.js';
import { createBody } from './engine/body.js';
import { onTwo } from './engine/body/onTwo.js';
import { FOOT, FRAMES, PER, pose, ROWS, SIZE } from './moves.mjs';
const { createApp, setFrame, buildPalette, registerPalette, rampFrom, sheetEnv, makeStyle, Z } = P;
const strip = +(new URLSearchParams(globalThis.location?.search ?? '').get('pass') ?? 0), W = SIZE * PER, H = SIZE * ROWS.length, PINK = 0xff00ff;
/** His build: px he stands tall without the hat, the share of his head, how broad he is, and how wide the hat is against the head. */
const [TALL, HEAD, BROAD, BRIM] = [48, 0.46, 1.6, 1.5];
/** The poses were made for the tall hero of hero2. S makes them fit these arms and legs. */
const S = (TALL * (1 - HEAD)) / 47.7, K = S * 1.3;
setFrame(W, H, 1); const ramp = (...c) => rampFrom(c, 6);
const SKIN = ramp(0x2c1620, 0x74402f, 0xb4723f, 0xdca066, 0xf8d29a), LINEN = ramp(0x383248, 0x827a86, 0xc6baa6, 0xf0e4c6, 0xfffaec), NAVY = ramp(0x0c1022, 0x1c2844, 0x34486c, 0x5a7698, 0x94b0c0), HAIR = ramp(0x08080e, 0x17141f, 0x2c2836, 0x4c4856, 0x7c7884);
const FACE = ramp(0x74402f, 0xb4723f, 0xdca066, 0xecb87c, 0xf8d29a); // his skin, one step lighter, so the face shows under the hat
const STRAW = ramp(0x342018, 0x74502c, 0xb88a42, 0xe6bc64, 0xffe8a4), RED = ramp(0x2a0a18, 0x6a1420, 0xb82a28, 0xe85038, 0xffa068), STEEL = ramp(0x3a4866, 0x7890ac, 0xb4c8d8, 0xe8f2f6, 0xffffff), WOOD = ramp(0x1a0e10, 0x44281e, 0x7a4c2c, 0xb07c44), GOLD = ramp(0x6a4418, 0xe0b040, 0xfff0a0), RIM = 0xa8c8e0;
registerPalette('hero2', buildPalette({ ramps: [SKIN, FACE, LINEN, NAVY, HAIR, STRAW, RED, STEEL, WOOD, GOLD], colors: [RIM, PINK, 0x1a1018, 0xf0eadc] }));
let now = pose('ready', 0); // the pose that is being painted
const body = createBody({
  built: onTwo({ eyes: false, legsOn: 0x3a4038 }), slant: 0.35, size: TALL, light: [-0.6, -0.8], shadow: false, edge: RIM,
  row: { head: HEAD, build: BROAD, hem: 0.3, sleeve: 0.6, roll: true, folds: 3, pants: 0.66, muscle: 0.45, open: 0.2, hairLen: 0, face: { jaw: 0.7, nose: 0.5, brow: 0.7, iris: 0x2a1a18, white: 0xf0eadc, lips: 0xb4723f }, hairCut: { line: [0.31, 0.24, 0.6], grow: [0.05, 0.055, 0.03], sides: 0.3, fringe: 0.4 } },
  colors: { skin: SKIN, top: LINEN, legs: NAVY, shoes: SKIN, hair: HAIR, under: SKIN },
  parts: { mane: { ramp: HAIR, layer: 'head', pattern: (u, v) => (Math.sin(u * 1.3 + v * 0.35) > 0.72 ? 1 : 0) }, chin: { ramp: FACE, layer: 'head', seam: false }, lips: { ramp: [0x74402f, 0x74402f, 0x74402f], layer: 'head', flat: true }, eye: { ramp: [0x1a1018, 0x1a1018, 0x1a1018], layer: 'head', flat: true }, white: { ramp: [0xf0eadc, 0xf0eadc, 0xf0eadc], layer: 'head', flat: true }, hatUnder: { ramp: STRAW, dim: 2, layer: 'head' }, hat: { ramp: STRAW, layer: 'head', pattern: (_u, v) => (Math.round(v) % 4 === 0 ? -1 : 0) }, tuft: { ramp: RED, layer: 'head' }, sash: { ramp: RED, layer: 'body' }, charm: { ramp: GOLD, layer: 'body', flat: true }, blade: { ramp: STEEL, layer: 'front', outline: false }, haft: { ramp: WOOD, layer: 'front' } },
  add(fig, J, layer) {
    const Q = fig.part, { wind, phase = 0, tool: [a, b, c] } = now;
    if (layer === 'body') {
      const u = J.hipU, v = J.hipV; fig.solid(1.5); fig.ellipse(u, v + 2.4 * K, 5.6 * K, 2 * K, Q.sash); fig.solid(0);
      // Two loose ends of the sash. They hang when he stands and fly behind him when he moves.
      for (const [i, z] of [[0, -5], [1, -3]]) { fig.z(z * K); let x = u - 2 * K, y = v + 3 * K; for (let q = 0; q < 4; q++) { const long = 3.6 * K, side = Math.sin(phase * Math.PI * 2 - q * 1.2 - i) * (0.6 + wind), nx = x - long * (0.1 + wind * 0.95), ny = y - long * (1 - wind * 0.72) + side * (0.3 + wind * 0.5) - i * 0.7; fig.capsule(x, y, nx, ny, (1.7 - q * 0.12) * K, (1.6 - q * 0.15) * K, Q.sash); x = nx; y = ny; } fig.z(0); }
      if (fig.front > 0) { fig.ellipse(J.neckU + 3.4 * K, J.neckV - 7 * K, 1, 1, Q.charm); } // his anting-anting
    }
    if (layer === 'head') {
      // The hat is a real cone: lines from its point to its rim. It leans with his head, so it is right from every side, also in the roll.
      const r = J.headR, lean = now.bow + now.nod, co = Math.cos(lean), si = Math.sin(lean), at = (up, out, a) => [J.headU + up * si + Math.cos(a) * out * co, J.headV + up * co - Math.cos(a) * out * si, Math.sin(a) * out], low = r * 0.55, wide = r * BRIM, top = at(low + r * 0.95, 0, 0), mid = at(low, 0, 0), away = si * fig.front + co * 0.35 < -0.1 && now.bow < 1;
      // The chibi head: a ball of hair, a clear face in front of it, big sharp eyes. The hat covers the top.
      const back = fig.front < -0.5, line = (a, b, w0, part, w1 = w0) => fig.capsuleZ(...a, ...b, w0, w1, part), near = (p) => fig.depth(p[0], p[2]) - fig.depth(J.headU, 0), spot = (up, out, a) => at(up * r, Math.sqrt(Math.max(0, out * out - a * a)) * r, 0).map((v, k) => (k === 2 ? a * r : v));
      const ball = (up, out, rx, ry, part) => { const q = at(up * r, out * r, 0); fig.solid(1); fig.ellipse(q[0], q[1], rx * r, ry * r, part); fig.solid(0); };
      if (!back) ball(0.02, -0.06, 1.06, 1, Q.mane);
      if (!back) {
        for (let k = 0; k < 7; k++) { const a = Math.PI * (0.62 + k * 0.127), p = [Math.cos(a), Math.sin(a)], sway = Math.sin(phase * Math.PI * 2 - 1) * 0.05 + wind * 0.14, f = at(-0.35 * r, p[0] * r * 0.95, 0), g = at((-0.86 - (k % 2) * 0.16 + wind * 0.2) * r, (p[0] * 1.02 - sway) * r, 0); f[2] = p[1] * r * 0.95; g[2] = p[1] * r; line(f, g, 2.4, Q.mane, 0.7); }
        ball(-0.16, 0.2, 0.86, 0.82, Q.chin); }
      else {
        ball(0, 0, 1.06, 1, Q.mane);
        for (let k = 0; k < 7; k++) { const a = Math.PI * (0.62 + k * 0.127), p = [Math.cos(a), Math.sin(a)], sway = Math.sin(phase * Math.PI * 2 - 1) * 0.05 + wind * 0.14, f = at(-0.35 * r, p[0] * r * 0.95, 0), g = at((-0.86 - (k % 2) * 0.16 + wind * 0.2) * r, (p[0] * 1.02 - sway) * r, 0); f[2] = p[1] * r * 0.95; g[2] = p[1] * r; line(f, g, 2.4, Q.mane, 0.7); }
      }
      // from the side: the hair ends in front of the ear, not behind the cheek
      if (!back) for (const k of [-1, 1]) { const g = (up, out, w0) => { const q = at(up * r, out * r, 0); q[2] = k * w0 * r; return q; }; if (near(g(0, 0, 0.95)) < -r * 0.4) continue; line(g(0.4, -0.5, 0.8), g(-0.3, -0.5, 0.8), 3.4, Q.mane, 2.4); line(g(0.45, -0.06, 0.92), g(-0.06, -0.04, 0.95), 2.4, Q.mane, 1); line(g(-0.2, -0.2, 0.97), g(-0.34, -0.17, 0.97), 1.6, Q.chin); }
      // locks of hair: they fall over the forehead, and beside the ears
      for (const [a, long, w] of [[-0.75, 0.5, 2.2], [-0.4, 0.3, 2], [-0.05, 0.42, 2.1], [0.32, 0.26, 2], [0.7, 0.52, 2.2]]) { const p = spot(0.5, 1.04, a), q = spot(0.42 - long, 1.06, a * 1.06 + 0.06); if (!back && near(q) > r * 0.2) line(p, q, w, Q.mane, 0.6); }
      if (!back) {
        const fierce = now.open > 0.5 || now.wind > 0.9;
        for (const k of [-1, 1]) {
          const e = (up, a) => spot(up, 1.04, k * a); if (near(e(-0.2, 0.4)) < r * 0.34) continue;
          if (now.blink > 0.5) line(e(-0.3, 0.26), e(-0.3, 0.56), 0.6, Q.eye);
          else { line(e(-0.1, 0.42), e(-0.36, 0.42), 1.25, Q.eye); line(e(-0.12, 0.48), e(-0.14, 0.48), 0.5, Q.white); }
          line(e(fierce ? -0.04 : 0.06, 0.2), e(fierce ? 0.14 : 0.12, 0.66), 0.8, Q.mane); // the brow
        }
        const m = [-0.13, 0.13].map((a) => spot(-0.66, 1, a)); if (near(m[0]) > r * 0.2 || near(m[1]) > r * 0.2) { line(...m, 0.5, Q.lips); if (now.open > 0.5) line(spot(-0.6, 0.98, -0.08), spot(-0.64, 0.98, 0.08), 1, Q.eye); }
      }
      const rays = (from, drop, part) => { for (let k = 0; k < 64; k++) { const q = at(low - drop, wide, (k / 64) * Math.PI * 2); fig.capsuleZ(...from, ...q, 1, 1.1, part); } };
      if (away) rays(top, 0, Q.hat); rays(mid, r * 0.14, Q.hatUnder); if (!away) { rays(top, 0, Q.hat); const p = at(low + r * 1.1, 0, 0); fig.capsuleZ(...top, ...p, 1.3, 1, Q.tuft); }
    }
    if (layer === 'front' && !now.turn) {
      const n = Math.hypot(a, b, c) || 1, u = J.handU[0], v = J.handV[0], z = J.handZ[0], bar = (from, to, r0, r1, part) => fig.capsuleZ(u + (a / n) * from * K, v + (c / n) * from * K, z + (b / n) * from * K, u + (a / n) * to * K, v + (c / n) * to * K, z + (b / n) * to * K, r0 * K, r1 * K, part);
      bar(-3, 3, 1.1, 1.1, Q.haft); bar(4, 12, 1.6, 2.6, Q.blade); bar(12, 19, 2.6, 3.3, Q.blade); bar(19, 23, 3.2, 1, Q.blade); // the bolo is widest near its end
    }
  },
});
const YAW = { front: Math.PI / 2 - 0.3, right: 0.32, left: Math.PI - 0.32, back: -Math.PI / 2 + 0.3 }, FLAT = makeStyle({ z: Z.WALL, occ: 0, emis: 0, outline: null, shade: 'flat' });
const main = () => ({ camera: { x: 0, y: 0 }, enter() {}, update() {}, render(r) {
  r.batch.style(FLAT); r.batch.rect(0, 0, W, H, PINK);
  FRAMES.slice(strip * PER, (strip + 1) * PER).forEach(({ clip, t }, i) => ROWS.forEach((view, row) => {
    const q = (now = pose(clip, t)), p = body.pose, over = q.turn && (view === 'front' || view === 'back') && Math.cos(q.turn) < 0; // upside down we see his other side; bake.mjs turns the picture over
    body.set('free'); body.heading = over ? -YAW[view] : YAW[view];
    p.feet.set(q.feet.map((v) => v * S)); p.hands.set([q.hand[0] * S, q.hand[1] * S, q.off[0] * S, q.off[1] * S]); p.handsZ[0] = q.hand[2] * S * 1.15; p.handsZ[1] = q.off[2] * S * 1.15; p.tool[0] = q.tool[0]; p.tool[1] = q.tool[1]; p.tool[2] = q.tool[2]; p.grip = ['hold', 'fist'];
    p.bow = q.bow; p.crouch = q.crouch * S; p.twist = q.twist; p.nod = q.nod; p.breath = q.breath ?? 0; p.blink = q.blink > 0.5 ? 1 : 0;
    body.build(); body.draw(r, i * SIZE + FOOT[0], row * SIZE + FOOT[1]);
  }));
} });
const app = await createApp({ canvas: document.getElementById('view'), width: W, height: H, seed: 3, scenes: { main }, initial: 'main' });
app.renderer.setEnvironment({ palette: 'hero2', ...sheetEnv({ key: [-0.6, -0.8], ambient: 0.7, intensity: 0.3, warm: 0 }) });
app.start();
