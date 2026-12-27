// Where everything stands in the Aswang's arena. The painter (aswang.js) and the preview page both read this.
export const WORLD = { w: 960, h: 576 }, BOUNDS = { left: 62, top: 128, right: 898, bottom: 512 };
/** `solid` is the part that blocks the way: half width and half height, on the floor. */
const thing = (kind, x, y, seed = 1, solid = null) => ({ kind, x, y, seed, solid });
const list = [thing('kubo', 268, 196, 1, [64, 20]), thing('balete', 700, 280, 1, [38, 14]), thing('well', 500, 372, 1, [26, 11]), thing('lamp', 372, 236, 1, [4, 3]), thing('lamp', 612, 470, 2, [4, 3]),
  ...[[142, 392, 3], [196, 372, 4], [178, 440, 7], [238, 424, 9], [122, 470, 6]].map(([x, y, s]) => thing('grave', x, y, s, [11, 5])),
  thing('fence', 142, 330, 1, [34, 3]), thing('fence', 214, 322, 4, [34, 3]), thing('fence', 392, 168, 3, [34, 3]), thing('fence', 806, 418, 2, [34, 3]), thing('jars', 178, 214, 1, [18, 7]), thing('jars', 838, 170, 2, [18, 7]),
  thing('banana', 104, 226, 1, [7, 4]), thing('banana', 136, 176, 2, [7, 4]), thing('banana', 850, 300, 3, [7, 4]), thing('banana', 440, 156, 5, [7, 4]), thing('banana', 868, 350, 6, [7, 4]), thing('bamboo', 840, 484, 1, [22, 7]), thing('bamboo', 560, 158, 2, [22, 7]), thing('bamboo', 330, 500, 4, [22, 7]), thing('rock', 420, 470, 2, [15, 6]), thing('rock', 610, 330, 5, [15, 6]), thing('rock', 770, 210, 3, [15, 6]), thing('bush', 90, 296, 2), thing('bush', 890, 420, 4), thing('bush', 660, 140, 6), thing('bush', 80, 500, 8)];
// The forest all around. The row at the bottom stands in front of the fight.
for (let i = 0; i < 17; i++) { list.push(thing('tree', i * 61 - 6, 84 + ((i * 37) % 24), i + 2)); if (i % 2) list.push(thing('tree', i * 61 + 24, 116 + ((i * 11) % 8), i + 30)); }
for (let i = 0; i < 7; i++) { list.push(thing('tree', 14 + ((i * 29) % 22), 176 + i * 62, i + 50)); list.push(thing('tree', 946 - ((i * 23) % 22), 160 + i * 62, i + 60)); }
for (let i = 0; i < 12; i++) list.push(thing(i % 3 === 1 ? 'bush' : 'tree', i * 88 + 4, 612 + ((i * 17) % 14), i + 70));
/** How much room each picture needs: left and right of the foot, above it, below it. */
export const SIZE = { tree: [66, 142, 6], bush: [28, 30, 6], banana: [46, 78, 4], balete: [112, 202, 14], kubo: [82, 142, 10], well: [30, 64, 6], grave: [22, 40, 8], fence: [42, 36, 6], jars: [26, 26, 10], lamp: [22, 58, 4], bamboo: [70, 136, 8], rock: [24, 26, 8] };
const box = (t) => { const [w, up, down] = SIZE[t.kind]; return [t.x - w, t.y - up, t.x + w, t.y + down]; }, touch = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
// Things whose pictures would touch go into different passes.
for (const t of list) { let n = 0; while (list.some((o) => o !== t && o.pass === n && touch(box(o), box(t)))) n++; t.pass = n; }
export const THINGS = list, PASSES = 1 + Math.max(...list.map((t) => t.pass));
export const PATHS = [[[480, 580], [470, 500], [440, 420], [380, 330], [300, 250], [268, 206]], [[440, 420], [540, 410], [640, 350], [700, 300]], [[380, 330], [260, 370], [180, 410]], [[640, 350], [760, 370], [900, 380]]];
export const LAMPS = [{ x: 386, y: 226, r: 120, color: 0xffb45a, power: 0.4 }, { x: 626, y: 462, r: 120, color: 0xffb45a, power: 0.4 }, { x: 266, y: 206, r: 120, color: 0xff9a40, power: 0.34 }, { x: 180, y: 414, r: 100, color: 0xffa850, power: 0.26 }];
/** Bare earth: in front of the house, around the well and between the graves. */
export const YARDS = [[290, 236, 108, 46], [500, 384, 66, 34], [180, 424, 92, 58], [700, 312, 120, 46], [612, 470, 40, 22]];
