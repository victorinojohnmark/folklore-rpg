// Faces of the creatures for the talk box: 116 x 116 dots, eyes open and eyes closed. node preview/ui/bake-creatures.mjs <folder with the monster sheets from preview/monsters/draw.mjs>
import { cut, open, save } from '../../tools/pack.mjs';
import { draw } from '../village/folk/people.mjs';
import './nuno.mjs';
export const CREATURES = ['nuno', 'kapre', 'tikbalang', 'siyokoy', 'buwaya', 'bakunawa'], FACE = 116;
const sheets = process.argv[2], N = CREATURES.length, px = Buffer.alloc(FACE * 2 * FACE * N * 4), set = (row, col, x, y, c) => px.set(c, ((row * FACE + y) * FACE * 2 + col * FACE + x) * 4);
// The Nuno is drawn like the people: the same steps as in bake-scene.mjs.
[0, 0.85].forEach((t, col) => { const from = draw('nuno', 'idle', t, 'front'), WORK = 320, zoom = 1.02, y0 = 218 - 176 * 0.9 - 17, x0 = 160 - FACE / zoom / 2 + 1; for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) { let r = 0, g = 0, b = 0, a = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const U = Math.floor(x0 + (x + (i + 0.5) / 3) / zoom), V = Math.floor(y0 + (y + (j + 0.5) / 3) / zoom), k = (V * WORK + U) * 4; if (V < 0 || V >= WORK) continue; const q = from[k + 3]; r += from[k] * q; g += from[k + 1] * q; b += from[k + 2] * q; a += q; } if (a < 4.5) continue; const even = (v) => Math.max(0, Math.min(255, Math.round((v / a) / 6) * 6)); set(0, col, x, y, [even(r), even(g), even(b), 255]); } });
/** Where the head is: size of one picture, which picture, and the corner of the face. */
const HEADS = { kapre: [272, 0, 98, 18], tikbalang: [224, 0, 76, 0], siyokoy: [224, 0, 74, 22], buwaya: [224, 37, 88, 66], bakunawa: [176, 0, 52, 0] };
for (const [name, [size, n, x, y]] of Object.entries(HEADS)) { const all = open(`${sheets}/${name}.png`), columns = all.w / size, face = cut(all, (n % columns) * size + x, Math.floor(n / columns) * size + y, FACE, FACE); for (const col of [0, 1]) for (let v = 0; v < FACE; v++) for (let u = 0; u < FACE; u++) set(CREATURES.indexOf(name), col, u, v, face.px.subarray((v * FACE + u) * 4, (v * FACE + u) * 4 + 4)); }
save(new URL('art/creatures.png', import.meta.url).pathname, { w: FACE * 2, h: FACE * N, px }); console.log('faces:', CREATURES.join(' '));
