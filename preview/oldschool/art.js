// Old-school art test. Every pixel is placed by hand, with few hard colors and no soft light. bake.mjs runs this in pixelcore.
import * as P from './engine/pixelcore.js';
const { createApp, setFrame, setStyle, layerStack, bakeScene, buildPalette, registerPalette, Z, shapeRect, formFlat, paintSurface } = P;
const W = 512, H = 320, PINK = 0xff00ff;
const C = { K: 0x181028, H: 0x30203c, h: 0x5c4470, S: 0xf0b080, s: 0xb86848, W: 0xf0e8d0, w: 0x9c98b0, R: 0xe03838, r: 0x901c38, V: 0x885030, v: 0x502c28, P: 0x3860b0, p: 0x203870, B: 0x684030, Y: 0xf8c840, A: 0xd0c8e0, a: 0x8078a8, E: 0xf8f060, D: 0x7038a0, d: 0x402068, M: 0xb02848, m: 0x601838, G: 0x207050, g: 0x185848, l: 0x38945c, L: 0x70b868, n: 0x103c3c, T: 0xa87858, t: 0x885c50, q: 0xc89870, O: 0x583c48, X: 0x788098, x: 0x505470, Z: 0xb0b8c8, F: 0xd8a850, f: 0xa07038, e: 0x684430, I: 0x1c2848, o: 0xf89838 };
registerPalette('old', buildPalette({ ramps: [], colors: [...Object.values(C), PINK] }));
const px = new Int32Array(W * H).fill(-1);
const cell = (ox, oy, w, h) => {
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h && c !== '.') px[(oy + y) * W + ox + x] = C[c]; }, get = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : px[(oy + y) * W + ox + x]);
  const me = { put, get,
    map(rows, x, y, flip) { rows.forEach((row, j) => [...row].forEach((c, i) => put(x + (flip ? row.length - 1 - i : i), y + j, c))); },
    rect(x, y, a, b, c) { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) put(x + i, y + j, c); },
    oval(x, y, a, b, c) { for (let j = -b; j <= b; j++) for (let i = -a; i <= a; i++) if ((i / (a + 0.3)) ** 2 + (j / (b + 0.3)) ** 2 <= 1) put(x + i, y + j, c); },
    line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) put(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, c); },
    poly(pts, c) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let hit = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [d, e] = pts[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) hit = !hit; } if (hit) put(x, y, c); } },
    outline(c = 'K') { const at = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (get(x, y) < 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => get(x + i, y + j) >= 0)) at.push([x, y]); at.forEach(([x, y]) => put(x, y, c)); } };
  return me;
};
// ---------------------------------------------------------------- The hero, 16 by 24
const HEAD = {
  front: ['.....KK.KKKK....', '...KKhHKHHhHK...', '..KHHhhHHhhHHKK.', '.KHHhhhHHhHHHHHK', '.KHhhHHHhHHHHHK.', 'KHHhHHHHHHHHhHHK', 'KHHHHHHHHHHHHHHK', '.KHHSHHHSHHSHHK.', 'KHHKKKHSSHKKKHHK', '.KKSWKSSSSKWSKK.', '.KsSWKSSSSKWSsK.', '..KsSSSssSSSsK..', '...KsSSSSSSsK...'],
  side: ['....KKKKKK......', '..KKHHhhHHKK....', '.KHHhhhHHHHHK...', 'KHHhhHHHhhHHHK..', '.KHHHHHhhHHHHHK.', 'KHHHHHHHHHHHhHK.', 'KHHHHHHHHHHHHHK.', '.KHHHHHHSHHSHHK.', 'KHHHKsSHSSKKKSK.', '.KHHKSSSSSKWSSK.', 'KHKHKsSSSSKWSSK.', '.K.KHKSSSSSSsK..', '....KKsSSSSsK...'],
  back: ['.....KK.KKKK....', '...KKhHKHHhHK...', '..KHHhhHHhhHHKK.', '.KHHhhhHHhHHHHHK', '.KHhhHHHhhHHHHK.', 'KHHhHHHHHhHHHHHK', 'KHHHHhHHHHHHhHHK', '.KHHHHHhHHHHHHK.', 'KHHhHHHHHHhHHHHK', '.KHHHHhHHHHHHHK.', '.KHKHHHHHHHKHHK.', '..KHHKHHHKHHKK..', '...KK.KKK.KK....'],
};
const BODY = {
  front: ['..KRRRRRRRRRrK..', '.KWWKrRRRRrKWWK.', 'KWWwKVrRRrVKwWWK', 'KWwKVVWrRWVVKwWK', 'KSSKvVWwwWVvKSSK', '.KKKBBYYBBBBKKK.'],
  side: ['...KRRRRRRRK....', '..KRrrRRRRK.....', '.KRRKWWKVVWK....', '.KrKVWWKVVWK....', '..KKvKSSKVK.....', '....KBBBYYK.....'],
  back: ['..KRRRRRRRRRrK..', '.KWWKrRRrrRKWWK.', 'KWWwKVKRRKVKwWWK', 'KWwKVVKRRKVVKwWK', 'KSSKvVKRrKVvKSSK', '.KKKBBKrrKBBKKK.'],
};
const LEGS = {
  front: [['...KPPPppPPPpK..', '...KPPpKKPPpK...', '...KBBBKKBBBK...', '....KKK..KKK....'], ['...KPPPppPPPK...', '...KPPpKKBBBK...', '...KBBBK.KKK....', '....KKK.........'], ['...KPPPppPPPK...', '...KBBBKKPPpK...', '....KKK.KBBBK...', '.........KKK....']],
  side: [['....KPPPPpK.....', '....KPPpPpK.....', '....KBBKBBBK....', '.....KK.KKK.....'], ['...KPPPPPPpK....', '..KPPpKKPPPK....', '..KBBK..KBBBK...', '...KK....KKK....'], ['....KPPPpK......', '....KPPppK......', '....KBBBBK......', '.....KKKK.......']],
};
LEGS.back = LEGS.front;
const BALL = ['....KKKKK.....', '..KKHHHHHKK...', '.KHHhhHHHHHK..', 'KHHhhHHHhHHHK.', 'KHHHHHHKSSSHK.', 'KHHHHKSSKSSKRK', 'KRRKKSSSKSKRRK', 'KVRRRKSSSKPPPK', 'KVVVRRKKKPPPpK', '.KVVVWWSKPPpK.', '.KvVVWWSKBBK..', '..KvvVKKBBBK..', '...KKKKKKKK...', '..............'];
/** The sword points in one of a few fixed directions, as on old machines. */
const sword = (c, x, y, deg) => { const a = (deg * Math.PI) / 180, u = Math.cos(a), v = Math.sin(a); const at = (k, n) => [Math.round(x + u * k - v * n), Math.round(y + v * k + u * n)]; for (let k = 2; k <= 15; k += 0.5) for (const n of k > 14 ? [0] : [-1, 0, 1, 2]) c.put(...at(k, n), 'K'); for (let k = 3; k <= 14; k += 0.5) { if (k < 13) c.put(...at(k, 1), 'Z'); c.put(...at(k, 0), 'W'); } for (const k of [-2, -1, 0, 1, 2]) c.put(x + u * 2 - v * k, y + v * 2 + u * k, 'Y'); };
/** Pictures: 0 standing, 1 and 2 steps, 3 to 5 the swing, 6 to 9 the roll. The point between his feet is at 24, 38. */
['front', 'side', 'back'].forEach((view, row) => {
  for (let i = 0; i < 10; i++) {
    const c = cell(i * 48, row * 48, 48, 48), swing = i - 3;
    if (i > 5) { for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { let [u, v] = [x, y]; for (let k = 6; k < i; k++) [u, v] = [v, 13 - u]; c.put(17 + x, 24 + y - (i === 7 || i === 8 ? 2 : 0), BALL[v][u]); } continue; }
    const step = i < 3 ? i : view === 'side' ? 1 : 0, low = i === 1 || i === 2 ? 1 : 0, lean = i > 3 ? 1 : 0, dx = view === 'side' ? lean * 2 : 0, dy = view === 'front' ? lean : view === 'back' ? -lean : 0;
    const hand = { front: [[10, 27], [15, 36], [32, 34]], side: [[21, 20], [35, 29], [32, 34]], back: [[37, 27], [32, 20], [15, 24]] }[view], deg = { front: [180, 100, 40], side: [-110, -10, 70], back: [0, -80, -140] }[view];
    const arm = () => { const at = swing >= 0 ? hand[swing] : view === 'front' ? [17, 31 + low] : view === 'side' ? [25, 32 + low] : [32, 31 + low]; const blade = cell(480, 0, 1, 1) && c; sword(blade, ...at, swing >= 0 ? deg[swing] : view === 'side' ? -35 : view === 'front' ? 150 : 30); if (swing >= 0) { const from = [24 + dx + (view === 'side' ? 0 : view === 'front' ? -6 : 6), 29 + dy]; for (const [k, r, col] of [[0, 2, 'K'], [0, 1, 'W']]) for (let q = k; q <= 1; q += 0.12) c.rect(Math.round(from[0] + (at[0] - from[0]) * q) - r, Math.round(from[1] + (at[1] - from[1]) * q) - r, r * 2, r * 2, col); } c.rect(Math.round(at[0]) - 2, Math.round(at[1]) - 2, 4, 4, 'K'); c.rect(Math.round(at[0]) - 1, Math.round(at[1]) - 1, 2, 2, 'S'); };
    if (view === 'back') arm(); c.map(LEGS[view][step], 16, 34 ); c.map(BODY[view], 16 + dx, 28 + low + dy); c.map(HEAD[view], 16 + dx, 16 + low + dy); if (view !== 'back') arm();
  }
});
// ---------------------------------------------------------------- The Manananggal, half drawn and mirrored
const HALF = ['HHHK......', 'HhHHK.....', 'HhhHHK....', 'HHhhHHK...', 'AHHhHHK...', 'AAAHHHHK..', 'AKAAKHHK..', 'AAKKKHHK..', 'AEEKaHHK..', 'aAAAaHHK..', 'KTKTKHHK..', 'MMMMKHHK..', 'KTKTKHHK..', 'aAAaKHHK..', 'KaaKKHHhK.', 'AAADDKHHK.', 'ADDDDDAKK.', 'DDDDdKAAK.', 'YDDdK.KAAK', 'DDdK..KAaK', 'DDdK.KAAAK', 'DdK..WKWKW', 'dDK..W.W.W', 'dK........', 'K.........'].map((r) => r.replace(/T/g, 'W'));
[-7, 0, 7].forEach((u, i) => {
  const c = cell(i * 80, 144, 80, 56);
  for (const s of [-1, 1]) { const at = (x, y) => [40 + s * x, y], b = [[5, 25], [14, 14 + u], [30, 8 + u], [36, 22 + u * 1.3], [30, 20 + u], [27, 31 + u * 0.7], [21, 25 + u * 0.5], [17, 34 + u * 0.4], [12, 28], [6, 32]].map((q) => at(...q)); c.poly(b, 'm'); c.poly([b[1], b[2], b[4], b[6], [40 + s * 12, 24]], 'M'); for (const k of [3, 5, 7]) c.line(...b[1], ...b[k], 'm'); c.line(...b[0], ...b[1], 'R'); c.line(...b[1], ...b[2], 'R'); c.line(...b[2], ...b[3], 'R'); }
  c.outline(); HALF.forEach((r, y) => [...r].forEach((q, x) => { c.put(40 + x, 12 + y, q); c.put(39 - x, 12 + y, q); }));
});
// ---------------------------------------------------------------- Ground, 16 by 16
const tile = (n) => cell(n * 16, 208, 16, 16);
const grass = (c, marks) => { c.rect(0, 0, 16, 16, 'g'); for (const [x, y] of marks) { c.put(x, y, 'l'); c.put(x + 2, y, 'l'); c.put(x + 1, y + 1, 'l'); c.put(x, y + 1, 'G'); c.put(x + 2, y + 1, 'G'); } };
grass(tile(0), [[6, 7]]); grass(tile(1), [[2, 2], [10, 5], [5, 11]]); grass(tile(2), [[9, 4]]); grass(tile(3), [[2, 11]]); { const c = tile(3); for (const [x, y] of [[5, 4], [11, 8]]) { c.put(x, y - 1, 'W'); c.put(x - 1, y, 'W'); c.put(x + 1, y, 'W'); c.put(x, y + 1, 'W'); c.put(x, y, 'Y'); } }
// Path: 0 inside, 1 round corners, 2 edges above and below, 3 edges left and right, 4 inside corners.
for (let kind = 0; kind < 5; kind++) { const c = tile(4 + kind); c.rect(0, 0, 16, 16, 't'); for (const [x, y] of [[4, 5], [11, 11]]) { c.rect(x, y, 2, 1, 'T'); c.put(x + 1, y + 1, 'O'); } for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = Math.min(x, 15 - x), b = Math.min(y, 15 - y), d = kind === 1 ? 7 - Math.hypot(7 - a, 7 - b) : kind === 2 ? b - (x % 8 === 3 ? 1 : 0) : kind === 3 ? a - (y % 8 === 4 ? 1 : 0) : kind === 4 ? Math.hypot(a, b) - 1.5 : 9; if (d < 0.8) c.put(x, y, 'g'); else if (d < 1.9) c.put(x, y, 'n'); else if (d < 3 && y < 8) c.put(x, y, 'O'); } }
{ const c = tile(9); grass(c, [[1, 12], [12, 1]]); c.rect(4, 4, 8, 8, 'G'); c.rect(3, 6, 10, 4, 'G'); for (const [x, y] of [[5, 5], [9, 7], [4, 8]]) { c.put(x, y, 'L'); c.put(x + 2, y, 'L'); c.put(x + 1, y + 1, 'l'); c.put(x + 1, y + 2, 'g'); } } // thick grass
{ const c = tile(10); c.rect(0, 0, 16, 16, 't'); for (const [x, y, w] of [[2, 3, 4], [10, 9, 3], [4, 12, 2]]) { c.rect(x, y, w, 2, 'X'); c.rect(x, y, w - 1, 1, 'Z'); c.rect(x, y + 2, w, 1, 'O'); } } // stones on the path
// ---------------------------------------------------------------- Things
{ // a round forest tree
  const c = cell(0, 224, 48, 56); c.rect(19, 38, 10, 14, 'e'); c.rect(20, 38, 3, 13, 'V'); c.rect(16, 50, 16, 2, 'e'); c.rect(26, 38, 3, 14, 'v'); c.put(17, 49, 'e'); c.put(30, 49, 'e');
  const lumps = [[24, 15, 13, 11], [12, 24, 9, 9], [36, 24, 9, 9], [24, 28, 14, 11], [15, 34, 8, 6], [33, 34, 8, 6]]; for (const [x, y, a, b] of lumps) c.oval(x, y, a, b, 'n'); for (const [x, y, a, b] of lumps) c.oval(x - 1, y - 2, a - 2, b - 2, 'g'); for (const [x, y, a, b] of lumps) { c.oval(x - 2, y - 4, a - 5, b - 5, 'G'); for (const [i, j] of [[-5, -4], [0, -6], [4, -4], [-2, -2], [3, 0], [-6, 0]]) if (Math.abs(i) < a - 3) { c.rect(x + i, y + j, 2, 1, 'l'); c.put(x + i - 1, y + j + 1, 'l'); } } c.outline();
}
{ // a coconut palm
  const c = cell(48, 224, 56, 64); for (let y = 24; y < 61; y++) { const x = 28 + Math.round(Math.sin((y - 24) / 14) * 3); c.rect(x - 2, y, 5, 1, y % 4 === 0 ? 'v' : 'V'); c.put(x - 2, y, 'T'); c.put(x + 2, y, 'v'); } c.rect(24, 60, 12, 2, 'v');
  for (const [dx, dy] of [[-22, 14], [22, 14], [-25, 1], [25, 1], [-15, -13], [15, -13], [-9, 21], [10, 21]]) for (let k = 0; k <= 1; k += 0.03) { const x = 28 + dx * k, y = 21 + dy * k - Math.sin(k * 3.14) * 8, long = Math.round(Math.sin(k * 2.7 + 0.35) * 5); for (let j = 0; j <= long; j++) c.put(x + Math.sign(dx) * -j * 0.4, y + j, j === 0 ? 'L' : j < long * 0.6 ? 'l' : Math.round(x) % 2 ? 'G' : 'n'); } c.oval(25, 24, 2, 2, 'V'); c.oval(31, 25, 2, 2, 'v'); c.put(24, 23, 'T'); c.outline();
}
{ // a bahay kubo on posts
  const c = cell(104, 224, 80, 80); for (const x of [14, 34, 44, 62]) { c.rect(x, 60, 4, 14, 'e'); c.rect(x, 60, 1, 14, 'V'); } c.rect(18, 62, 44, 9, 'K');
  c.rect(12, 36, 56, 26, 'f'); for (let x = 12; x < 68; x += 4) { c.rect(x, 36, 1, 26, 'e'); c.rect(x + 1, 36, 1, 26, 'F'); } c.rect(12, 36, 56, 5, 'e'); c.rect(10, 60, 60, 3, 'V'); c.rect(10, 60, 60, 1, 'T');
  c.rect(34, 42, 13, 18, 'K'); c.rect(35, 43, 11, 17, 'v'); c.rect(36, 44, 9, 16, 'I'); c.rect(53, 45, 11, 9, 'e'); c.rect(54, 46, 9, 7, 'o'); c.rect(55, 47, 7, 5, 'Y'); c.rect(58, 46, 1, 7, 'e'); c.rect(17, 45, 11, 9, 'e'); c.rect(18, 46, 9, 7, 'o'); c.rect(19, 47, 7, 5, 'Y'); c.rect(22, 46, 1, 7, 'e');
  for (let i = 0; i < 6; i++) { c.rect(35, 62 + i * 2, 11, 1, 'T'); c.rect(35, 63 + i * 2, 11, 1, 'e'); }
  for (let y = 4; y < 40; y++) { const half = 14 + Math.round((y - 4) * 0.68); for (let x = -half; x <= half; x++) { const row = (y + (Math.abs(x) % 6 < 3 ? 0 : 1)) % 7; c.put(40 + x, y, row === 0 ? 'e' : row === 1 ? 'f' : (x * 3 + y * 5) % 7 === 0 ? 'q' : y % 7 < 4 ? 'F' : 'f'); } } c.rect(24, 3, 33, 3, 'e'); c.rect(25, 3, 31, 1, 'f'); c.outline();
}
{ const c = cell(192, 224, 16, 24); c.rect(0, 8, 16, 2, 'T'); c.rect(0, 10, 16, 1, 'v'); c.rect(0, 14, 16, 2, 'V'); c.rect(0, 16, 16, 1, 'v'); for (const x of [2, 10]) { c.rect(x - 1, 3, 6, 18, 'K'); c.rect(x, 4, 4, 16, 'V'); c.rect(x, 4, 2, 16, 'T'); c.rect(x, 4, 4, 1, 'q'); } } // fence
{ const c = cell(208, 224, 32, 40); c.rect(4, 8, 3, 22, 'V'); c.rect(25, 8, 3, 22, 'v'); c.rect(1, 6, 30, 4, 'V'); c.rect(1, 6, 30, 1, 'T'); c.rect(15, 10, 1, 13, 'q'); c.oval(16, 28, 12, 8, 'x'); c.rect(4, 25, 25, 5, 'x'); c.oval(16, 25, 12, 5, 'X'); c.oval(16, 25, 9, 3, 'I'); for (const [x, y] of [[6, 30], [13, 32], [20, 31], [9, 34], [17, 35]]) { c.rect(x, y, 5, 2, 'X'); c.rect(x, y, 4, 1, 'Z'); } c.outline(); } // well
{ const c = cell(240, 224, 24, 40); c.rect(5, 6, 3, 31, 'V'); c.rect(5, 6, 1, 31, 'T'); c.rect(5, 6, 12, 2, 'V'); c.rect(12, 11, 7, 9, 'o'); c.rect(13, 12, 5, 7, 'Y'); c.rect(15, 13, 1, 5, 'W'); c.rect(12, 10, 7, 1, 'r'); c.rect(12, 20, 7, 1, 'r'); c.put(15, 9, 'e'); c.put(15, 8, 'e'); c.outline(); } // lantern
{ const c = cell(264, 224, 24, 20); for (const [x, y, a] of [[7, 12, 6], [16, 12, 6], [12, 8, 6]]) { c.oval(x, y, a, 5, 'n'); c.oval(x - 1, y - 1, a - 1, 4, 'g'); c.oval(x - 1, y - 2, a - 3, 2, 'G'); c.rect(x - 2, y - 3, 2, 1, 'l'); c.put(x + 1, y - 1, 'l'); } c.outline(); } // bush
{ const c = cell(288, 224, 24, 24); c.rect(5, 5, 14, 16, 'x'); c.rect(6, 4, 12, 16, 'X'); c.rect(6, 4, 11, 1, 'Z'); c.rect(6, 5, 1, 13, 'Z'); c.rect(11, 8, 2, 7, 'x'); c.rect(9, 10, 6, 1, 'x'); c.rect(3, 20, 18, 2, 'n'); c.outline(); } // an old grave stone

const stack = layerStack({ planes: 1, near: 0 }); setFrame(W, H, 1); setStyle({ seed: 1 });
const main = (app) => ({ camera: { x: 0, y: 0 }, update() {}, render() {}, enter() {
  const baked = bakeScene({ seed: 1, view: [W, H], size: [W, H], layers: stack.layers.map((l) => ({ ...l, finish: false })), stages: [{ name: 'art', paint({ layers: { surface: L } }) { paintSurface(L, shapeRect(0, 0, W, H), formFlat(), { ramp: [PINK, PINK], body: 0, light: { unlit: true }, occ: 0 }, { z: Z.WALL }); L.brush({ z: Z.PROP, occ: 0, mat: { unlit: true } }); px.forEach((c, i) => { if (c >= 0) L.put(i % W, Math.floor(i / W), c); }); } }] });
  app.renderer.setEnvironment(stack.apply({ palette: 'old', bloom: { halo: 0 }, lights: { dither: 0 } })); app.renderer.preloadPalette('old'); app.setLayers(baked);
} });
(await createApp({ canvas: document.getElementById('view'), width: W, height: H, seed: 1, rendererOptions: { depth: stack.depth }, scenes: { main }, initial: 'main' })).start();
