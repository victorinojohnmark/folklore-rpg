// The Nuno sa Punso, an old spirit of the earth. He is drawn like the people of the village, but he only has a face in the talk box: on the map he is his mound.
import { ramp } from '../village/folk/brush.mjs';
import { PEOPLE } from '../village/folk/people.mjs';
const SKIN = ramp('4a3428', '7c5a3c', 'ac8454', 'd8b47c'), BEARD = ramp('6c6458', 'a49c84', 'd4ccb0', 'f8f4dc'), MOSS = ramp('1c3420', '34582c', '5c883c', '9cc058'), BARK = ramp('2c1c18', '54382a', '80583c', 'b08454'), CAP = ramp('581420', '9c2430', 'd84838', 'f89868'), STEM = ramp('807060', 'b8a88c', 'e4d8bc', 'fcf8e4');
const wisp = (b, points, color = BEARD) => b.tube(points, color, { tone: 1.7, line: 1.1 });
PEOPLE.nuno = {
  name: 'Nuno', size: 0.9, head: 0.97, skin: SKIN, hair: BEARD, browColor: [212, 204, 176], browWide: 3.4, brow: 1.5, calm: 1, old: true, iris: [196, 132, 28], act: 'lean',
  legs(b) { b.poly([[78, 132], [116, 132], [120, 180], [74, 180]], BARK, { soft: 1 }); },
  top(b) { b.poly([[74, 100], [120, 100], [122, 124], [116, 143], [80, 143], [72, 122]], BARK, { soft: 1, tone: 1.6, round: 9, mark: (x) => (Math.sin(x * 0.9) > 0.6 ? -0.5 : 0) }); for (const x of [78, 90, 104, 115]) b.oval([x, 101 + (x % 3)], 8, 4.6, MOSS, { tone: 1.8 }); },
  sleeve: [BARK, 8, 0.8], tool() {},
  hairBack(b) { b.poly([[62, 60], [68, 36], [96, 26], [122, 38], [128, 62], [122, 82], [74, 88], [62, 76]], BEARD, { soft: 1, tone: 1.3 }); for (const [x, y] of [[62, 90], [126, 86]]) wisp(b, [[x > 90 ? 121 : 70, 56, 5], [x, 72, 5.4], [x + (x > 90 ? 1 : -1), y, 1.4]]); },
  hairFront(b) {
    // Long ears, a round nose, and a beard like old roots.
    b.poly([[70, 64], [52, 54], [56, 68], [70, 78]], SKIN, { soft: 1, tone: 2 }); b.line([[60, 60], [68, 68]], SKIN[0], 1.4);
    for (const l of [[[84, 84, 5], [80, 100, 7], [84, 118, 1.6]], [[116, 84, 4.6], [119, 98, 6], [116, 114, 1.6]], [[94, 88, 6], [92, 106, 8], [95, 128, 1.6]], [[108, 88, 6], [110, 106, 7.6], [106, 126, 1.6]], [[101, 88, 6], [101, 110, 7.6], [101, 134, 1.6]]]) wisp(b, l);
    wisp(b, [[102, 82, 2.6], [92, 83.4, 4], [82, 90, 1.4]]); wisp(b, [[104, 82, 2.6], [113, 83.4, 3.8], [121, 89, 1.4]]); b.oval([105, 77.4], 5.6, 4.6, SKIN, { tone: 2.3 });
    // His hat is a small hill: moss, grass and two mushrooms.
    b.poly([[54, 58], [66, 40], [78, 20], [92, 8], [104, 8], [116, 22], [126, 42], [138, 56], [118, 53], [96, 50], [74, 54]], MOSS, { soft: 1, tone: 1.6, round: 18, mark: (x, y) => (Math.sin(x * 0.7 + Math.sin(y * 0.5) * 2) > 0.72 ? 0.6 : Math.sin(x * 0.4 - y * 0.6) > 0.8 ? -0.6 : 0) });
    b.tube([[60, 55, 2.6], [78, 48, 3.4], [97, 45, 3.6], [116, 48, 3.4], [132, 54, 2.6]], BARK, { tone: 1.8, mark: (x) => (Math.round(x) % 7 === 0 ? -0.7 : 0) });
    for (const [x, y, s] of [[82, 24, 1], [116, 28, 0.76]]) { b.tube([[x, y, 2.6 * s], [x - 1, y - 9 * s, 2.4 * s]], STEM, { tone: 2 }); b.poly([[x - 10 * s, y - 8 * s], [x - 6 * s, y - 16 * s], [x + 1, y - 19 * s], [x + 7 * s, y - 15 * s], [x + 9 * s, y - 8 * s]], CAP, { soft: 1, tone: 2 }); for (const [u, v] of [[-3, -12], [3, -13], [0, -16]]) b.oval([x + u * s, y + v * s], 1.3 * s, 1.1 * s, STEM, { line: 0, flat: 0, tone: 2.6 }); }
    for (const [x, h] of [[70, 8], [95, 9], [100, 12], [105, 8], [128, 7]]) b.line([[x, x === 70 || x === 128 ? 44 : 12], [x + (x % 2 ? 2 : -2), (x === 70 || x === 128 ? 44 : 12) - h]], MOSS[2], 1.6);
  },
  behind() {},
};
