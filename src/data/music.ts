import type { Instrument } from '../systems/instruments';

/**
 * Notes are "name:length" in eighth notes, "-" is silence, "C4+E4" plays together, and "|" ends a bar of 8.
 * `hits` is for drums: one sign for each eighth note, "x" is a hit. Voices repeat on their own.
 */
export interface Voice {
  play: Instrument;
  volume: number;
  notes?: string;
  hits?: string;
  /** From -1 (left) to 1 (right). */
  pan?: number;
  /** Only heard once this story flag is set. */
  when?: string;
}
export interface Track {
  bpm: number;
  /** How much echo, from 0 to 1. */
  space: number;
  voices: Voice[];
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** Notes of a chord such as "Am": root, third, fifth. */
const chord = (name: string) => {
  const [, root, minor] = /^([A-G]#?)(m?)$/.exec(name)!;
  const at = NAMES.indexOf(root);
  return [at, at + (minor ? 3 : 4), at + 7];
};
const note = (semitone: number, octave: number) => `${NAMES[semitone % 12]}${octave + Math.floor(semitone / 12)}`;
const bars = (chords: string, bar: (tones: number[]) => string) => chords.split(' ').map((name) => bar(chord(name))).join(' | ');

/** Long soft chords, one for each bar. */
const pad = (chords: string) => bars(chords, (tones) => `${tones.map((t) => note(t, 3)).join('+')}:8`);
/** One bar pattern for every chord. 0 root, 1 fifth, 2 high root, 3 third, 4 high fifth, 5 top root, 6 top third. */
const pick = (chords: string, pattern: string, octave = 2) => bars(chords, ([root, third, fifth]) => {
  const tones = [note(root, octave), note(fifth, octave), note(root, octave + 1), note(third, octave + 1), note(fifth, octave + 1), note(root, octave + 2), note(third, octave + 2)];
  return pattern.replace(/(^|\s)(\d)/g, (_, gap: string, n: string) => gap + tones[Number(n)]);
});

const WALK = '0 1 2 3 4 3 2 1', SLOW = '0:2 1:2 3:4';

// The village melody opens with a small motif: G A C E. Other tracks reuse it in their own mood.
const VILLAGE = 'C Am F G C Am F C', FOREST = 'Am G F Em', NIGHT = 'Am F Dm E Am F E Am', SWAMP = 'Dm Dm A# C Dm F A# C';
const ULAP = 'Em G Am D G Em Am G', MOUNTAIN = 'G Em C D', COAST = 'C Am F G', SEA = 'D Bm G A D Bm G D', CORAL = 'Dm A# F Am Dm A# C Dm', ROOTS = 'Cm A# G# G Cm D# G# G';
const TREE = 'Em G Am Em C G D Em', CAVE = 'Dm Dm A# A Dm Gm A# A', TEMPLE = 'Em D C Bm Em G D Em', HIDDEN = 'C Am F D';

export const MUSIC: Record<string, Track> = {
  // Warm and easy. Each Moon Stone brings back memories, and one more instrument.
  village: {
    bpm: 96, space: 0.2,
    voices: [
      { play: 'flute', volume: 0.15, notes: 'G4:1 A4:1 C5:2 E5:3 -:1 | D5:1 C5:1 A4:2 G4:3 -:1 | A4:1 C5:1 D5:2 E5:1 D5:1 C5:2 | D5:5 -:3 | G4:1 A4:1 C5:2 E5:2 G5:2 | A5:2 G5:1 E5:1 D5:3 -:1 | C5:1 D5:1 E5:1 D5:1 C5:2 A4:2 | C5:5 -:3 | E5:2 G5:2 A5:3 G5:1 | E5:2 D5:2 C5:3 -:1 | A4:2 C5:2 F5:3 E5:1 | D5:6 -:2 | E5:2 G5:2 C6:3 B5:1 | A5:2 G5:2 E5:3 -:1 | F5:1 E5:1 D5:2 A4:2 B4:2 | C5:6 -:2' },
      { play: 'guitar', volume: 0.15, pan: -0.25, notes: pick(VILLAGE, WALK) },
      { play: 'bass', volume: 0.104, notes: pick(VILLAGE, '0:3 0:1 1:2 0:2') },
      { play: 'shaker', volume: 0.1, pan: 0.3, hits: 'x.xxx.xx' },
      { play: 'kulintang', volume: 0.09, pan: 0.35, when: 'won-kapre', notes: pick(VILLAGE, '4 -:1 5 4 -:1 3 4 -:1', 3) },
      { play: 'pad', volume: 0.07, when: 'won-siyokoy', notes: pad(VILLAGE) },
      { play: 'drum', volume: 0.3, when: 'won-buwaya', hits: 'x..x..x.' },
      { play: 'tap', volume: 0.12, pan: -0.3, when: 'won-buwaya', hits: '..x..x.x' },
    ],
  },
  forest: {
    bpm: 84, space: 0.35,
    voices: [
      { play: 'flute', volume: 0.14, notes: 'E4:1 G4:1 A4:2 C5:4 | -:2 B4:1 A4:1 G4:4 | A4:1 G4:1 F4:2 C5:4 | B4:2 G4:2 E4:4 | A4:1 C5:1 E5:2 D5:4 | -:2 D5:1 B4:1 G4:4 | F4:1 A4:1 C5:2 A4:4 | G4:2 B4:2 E4:4 | -:8 | -:4 D5:2 E5:2 | F5:2 E5:1 C5:1 A4:4 | B4:6 -:2 | C5:2 E5:2 A5:3 G5:1 | E5:2 D5:2 B4:4 | C5:1 A4:1 F4:2 A4:4 | E4:6 -:2' },
      { play: 'guitar', volume: 0.13, pan: -0.3, notes: pick(FOREST, WALK) },
      { play: 'pad', volume: 0.05, notes: pad(FOREST) },
      { play: 'bamboo', volume: 0.13, pan: 0.4, notes: '-:4 A4 -:1 E5 -:1 | -:8 | -:2 C5 -:2 A4 -:2 | -:6 B4 E4' },
      { play: 'shaker', volume: 0.05, pan: 0.2, hits: '..x...x.' },
    ],
  },
  night: {
    bpm: 66, space: 0.5,
    voices: [
      { play: 'flute', volume: 0.12, notes: 'E4:2 A4:2 C5:4 | C5:2 A4:2 F4:4 | D4:2 F4:2 A4:4 | G#4:6 -:2 | A4:2 C5:2 E5:4 | D5:2 C5:2 A4:4 | B4:2 G#4:2 E4:4 | A4:6 -:2 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8 | -:8' },
      { play: 'guitar', volume: 0.12, pan: -0.2, notes: pick(NIGHT, SLOW) },
      { play: 'pad', volume: 0.06, notes: pad(NIGHT) },
      { play: 'kulintang', volume: 0.05, pan: 0.4, notes: '-:5 E5 -:2 | -:8 | -:3 A5 -:4 | -:8' },
    ],
  },
  // The world of the engkanto: golden, pretty, and a little wrong.
  hidden: {
    bpm: 72, space: 0.6,
    voices: [
      { play: 'kulintang', volume: 0.13, pan: 0.2, notes: pick(HIDDEN, WALK, 3) },
      { play: 'flute', volume: 0.1, notes: 'G5:2 E5:1 D5:1 C5:4 | -:2 A4:1 C5:1 E5:4 | A5:2 G5:1 F5:1 C5:4 | D5:2 E5:1 F#5:1 A5:4 | G5:2 C6:2 B5:2 G5:2 | E5:6 -:2 | F5:1 E5:1 C5:2 A4:4 | D5:6 -:2' },
      { play: 'pad', volume: 0.07, notes: pad(HIDDEN) },
    ],
  },
  swamp: {
    bpm: 70, space: 0.45,
    voices: [
      { play: 'flute', volume: 0.11, notes: 'D4:3 F4:1 G4:4 | A4:3 G4:1 F4:4 | D4:3 C4:1 A#3:4 | C4:2 E4:2 G4:4 | A4:3 C5:1 D5:4 | C5:2 A4:2 F4:4 | F4:2 D4:2 A#3:4 | C4:6 -:2' },
      { play: 'bamboo', volume: 0.2, pan: -0.3, notes: pick(SWAMP, '2 -:2 4 -:1 3 -:2') },
      { play: 'bass', volume: 0.13, notes: pick(SWAMP, '0:3 -:1 0:1 1:3') },
      { play: 'pad', volume: 0.06, notes: pad(SWAMP) },
      { play: 'tap', volume: 0.06, pan: 0.4, hits: '......x...x.....' },
    ],
  },
  mountain: {
    bpm: 88, space: 0.4,
    voices: [
      { play: 'flute', volume: 0.14, notes: 'D5:2 E5:1 G5:3 E5:2 | B4:2 G4:2 E4:3 -:1 | E5:2 G5:2 E5:1 D5:1 C5:2 | D5:2 A4:6 | G4:1 A4:1 B4:2 D5:4 | E5:2 D5:2 B4:4 | C5:2 B4:1 A4:1 G4:4 | A4:6 -:2' },
      { play: 'guitar', volume: 0.12, pan: 0.25, notes: pick(MOUNTAIN, '0 2 3 4 5 4 3 2') },
      // Flat gongs, as in the northern mountains.
      { play: 'agung', volume: 0.14, pan: -0.3, notes: 'G3:3 G3:1 D3:2 G3:2 | E3:3 E3:1 B3:2 E3:2 | G3:3 G3:1 E3:2 G3:2 | D3:3 D3:1 A3:2 D3:2' },
      { play: 'drum', volume: 0.2, hits: 'x..x..x.' },
    ],
  },
  // High, calm and wide, like threads on a loom.
  ulap: {
    bpm: 76, space: 0.45,
    voices: [
      { play: 'flute', volume: 0.13, notes: 'E5:3 D5:1 B4:4 | D5:2 B4:1 A4:1 G4:4 | A4:2 C5:2 E5:4 | D5:6 -:2 | B4:2 D5:2 G5:4 | E5:2 D5:1 B4:1 G4:4 | A4:2 B4:2 C5:2 A4:2 | G4:6 -:2' },
      { play: 'guitar', volume: 0.13, pan: 0.2, notes: pick(ULAP, '0 1 2 4 3 4 2 1') },
      { play: 'agung', volume: 0.09, pan: -0.3, notes: pick(ULAP, '0:6 1:2') },
      { play: 'pad', volume: 0.05, notes: pad(ULAP) },
      { play: 'tap', volume: 0.07, pan: 0.35, hits: 'x..xx...' }, // the loom
    ],
  },
  coast: {
    bpm: 84, space: 0.3,
    voices: [
      { play: 'guitar', volume: 0.15, pan: -0.2, notes: pick(COAST, '0 2 4 2 3 2 4 2') },
      { play: 'flute', volume: 0.12, notes: 'E5:3 D5:1 C5:2 G4:2 | A4:2 C5:4 -:2 | F5:3 E5:1 C5:2 A4:2 | D5:6 -:2 | G5:3 E5:1 C5:2 E5:2 | A5:3 G5:1 E5:4 | F5:2 E5:2 C5:2 A4:2 | C5:2 B4:2 D5:4' },
      { play: 'bass', volume: 0.096, notes: pick(COAST, '0:4 1:2 0:2') },
      { play: 'bamboo', volume: 0.1, pan: 0.35, notes: pick(COAST, '-:1 4 -:1 5 -:1 4 -:2', 3) },
      { play: 'shaker', volume: 0.09, hits: 'x.x.x.xx' },
    ],
  },
  // On the boat: wide and brave.
  sea: {
    bpm: 104, space: 0.35,
    voices: [
      { play: 'flute', volume: 0.14, notes: 'D5:3 E5:1 F#5:2 A5:2 | B5:3 A5:1 F#5:4 | G5:3 F#5:1 E5:2 D5:2 | E5:6 -:2 | F#5:3 A5:1 D6:4 | B5:2 A5:2 F#5:4 | G5:2 E5:2 F#5:2 E5:2 | D5:6 -:2' },
      { play: 'guitar', volume: 0.14, pan: -0.25, notes: pick(SEA, '0 2 4 3 2 4 3 2') },
      { play: 'bass', volume: 0.104, notes: pick(SEA, '0:3 1:3 0:2') },
      { play: 'drum', volume: 0.26, hits: 'x..x..x.' },
      { play: 'shaker', volume: 0.08, pan: 0.3, hits: 'xxxxxxxx' },
      { play: 'pad', volume: 0.05, notes: pad(SEA) },
    ],
  },
  coral: {
    bpm: 66, space: 0.75,
    voices: [
      { play: 'pad', volume: 0.09, notes: pad(CORAL) },
      { play: 'kulintang', volume: 0.1, pan: 0.3, notes: '-:3 D5 A4 -:3 | F5 -:4 D5 -:2 | -:2 C5 -:1 A4 -:3 | E5 -:7' },
      { play: 'flute', volume: 0.09, notes: 'D4:4 F4:2 A4:2 | A#4:4 A4:4 | -:8 | A4:2 G4:2 E4:4 | F4:4 A4:2 D5:2 | D5:4 A#4:4 | G4:2 E4:2 C4:4 | D4:6 -:2' },
      { play: 'bass', volume: 0.1, notes: pick(CORAL, '0:8') },
    ],
  },
  roots: {
    bpm: 58, space: 0.6,
    voices: [
      { play: 'bass', volume: 0.15, notes: pick(ROOTS, '0:2 -:1 0:1 1:2 -:2') },
      { play: 'pad', volume: 0.08, notes: pad(ROOTS) },
      { play: 'agung', volume: 0.12, notes: 'C3:8 | -:8 | G#2:8 | -:8' },
      { play: 'bamboo', volume: 0.12, pan: 0.4, notes: '-:5 G4 -:2 | D#4 -:7 | -:3 C5 -:1 G#4 -:2 | -:6 D4 -:1' },
      { play: 'flute', volume: 0.08, notes: 'C4:4 D#4:2 G4:2 | F4:6 -:2 | D#4:4 C4:4 | D4:6 -:2 | G4:4 D#4:4 | A#4:2 G4:6 | G#4:2 G4:2 D#4:4 | D4:6 -:2' },
    ],
  },
  tree: {
    bpm: 78, space: 0.5,
    voices: [
      { play: 'bass', volume: 0.15, notes: pick(TREE, '0:2 -:1 1:1 0:2 -:2') },
      { play: 'bamboo', volume: 0.16, pan: -0.35, notes: pick(TREE, '2 -:1 4 3 -:1 4 2 -:1') },
      { play: 'flute', volume: 0.11, notes: 'E4:3 G4:1 A4:2 B4:2 | G4:4 D4:4 | C5:3 B4:1 A4:4 | B4:2 G4:2 E4:4 | E5:3 D5:1 C5:2 G4:2 | B4:4 D5:4 | A4:2 F#4:2 D4:4 | E4:6 -:2' },
      { play: 'drum', volume: 0.22, hits: 'x.....x.x.......' },
      { play: 'kulintang', volume: 0.05, pan: 0.4, notes: '-:7 E5 | -:8 | -:1 B4 D5 -:5 | -:8' },
    ],
  },
  cave: {
    bpm: 60, space: 0.8,
    voices: [
      { play: 'pad', volume: 0.09, notes: pad(CAVE) },
      { play: 'bass', volume: 0.1, notes: pick(CAVE, '0:7 -:1') },
      { play: 'kulintang', volume: 0.09, pan: 0.3, notes: '-:5 A4 -:2 | D5 -:7 | -:3 F4 -:4 | -:6 E4 -:1' },
      { play: 'flute', volume: 0.08, notes: 'D4:2 F4:2 A4:4 | -:8 | A#4:2 A4:2 F4:4 | E4:6 -:2 | -:8 | G4:2 A#4:2 D5:4 | A#4:2 F4:2 D4:4 | C#4:6 -:2' },
      { play: 'drum', volume: 0.12, hits: 'xx..............' },
    ],
  },
  temple: {
    bpm: 62, space: 0.8,
    voices: [
      { play: 'kulintang', volume: 0.144, pan: 0.15, notes: 'E4:3 B4:3 A4:2 | F#4:6 -:2 | G4:3 E5:3 D5:2 | B4:6 -:2 | E4:3 B4:3 G4:2 | D5:4 B4:4 | A4:2 F#4:2 D4:4 | E4:6 -:2' },
      { play: 'pad', volume: 0.12, notes: pad(TEMPLE) },
      { play: 'agung', volume: 0.156, notes: 'E2:8 | -:8 | C3:8 | -:8' },
      { play: 'flute', volume: 0.084, pan: -0.3, notes: '-:8 | -:8 | -:8 | -:4 D5:2 F#5:2 | G5:6 -:2 | -:8 | F#5:2 E5:2 D5:4 | B4:6 -:2' },
    ],
  },
  // The village motif, far away and alone.
  ruins: {
    bpm: 54, space: 0.7,
    voices: [
      { play: 'flute', volume: 0.12, notes: 'G4:1 A4:1 B4:2 E5:4 | D5:2 B4:2 A4:4 | G4:1 A4:1 C5:2 E5:4 | F#5:6 -:2 | -:8 | -:8 | -:8 | -:8' },
      { play: 'guitar', volume: 0.1, pan: -0.2, notes: pick('Em D C Bm', SLOW) },
      { play: 'pad', volume: 0.07, notes: pad('Em D C Bm') },
    ],
  },
  battle: {
    bpm: 150, space: 0.12,
    voices: [
      { play: 'lead', volume: 0.05, notes: 'E4 G4 A4 C5:2 A4 G4 A4 | E4 G4 A4 D5:2 C5 A4 G4 | F4 A4 C5 F5:2 E5 C5 A4 | G4 B4 D5 G5:2 D5 B4 G4 | E5:2 C5 A4 E5:2 C5 A4 | G5 E5 C5 E5 G5:2 E5:2 | F5 E5 C5 A4 C5:2 F5:2 | E5 D5 B4 G#4 E4:2 -:2' },
      { play: 'guitar', volume: 0.12, pan: -0.3, notes: pick('Am Am F G Am C F E', '2 4 3 4 2 4 3 4') },
      { play: 'bass', volume: 0.109, notes: pick('Am Am F G Am C F E', '0 0 2 0 0 2 0 1') },
      { play: 'drum', volume: 0.315, hits: 'x..x..x.x..x.xx.' },
      { play: 'tap', volume: 0.22, pan: 0.25, hits: '..x...x...x...xx' },
      { play: 'shaker', volume: 0.1, pan: 0.3, hits: 'xxxxxxxx' },
    ],
  },
  boss: {
    bpm: 160, space: 0.15,
    voices: [
      { play: 'lead', volume: 0.055, notes: 'D4 F4 G4 A4:2 G4 F4 D4 | D4 F4 G4 C5:2 A#4 A4 F4 | D5:2 C5 A#4 F4 A#4 D5:2 | E5 D5 C5 A4 C#5:2 A4:2 | D5 A4 F5 D5 A5:2 F5 D5 | G5 F5 D5 A#4 G4:2 A#4 D5 | F5 D5 A#4 F4 D4 F4 A#4 D5 | C#5:2 E5:2 A4:4' },
      { play: 'bass', volume: 0.143, notes: pick(CAVE, '0 0 2 0 0 2 0 2') },
      { play: 'pad', volume: 0.06, notes: pad(CAVE) },
      { play: 'drum', volume: 0.375, hits: 'x.xx..x.x.xx.xxx' },
      { play: 'tap', volume: 0.22, pan: 0.3, hits: '....x.......x.x.' },
      { play: 'agung', volume: 0.16, notes: 'D3:8 | -:8 | -:8 | A2:8' },
    ],
  },
  // Heavy steps and hollow wood.
  'boss-tree': {
    bpm: 132, space: 0.2,
    voices: [
      { play: 'lead', volume: 0.055, notes: 'E4:2 E4 G4 A4 G4 E4:2 | B4:2 A4 G4 D4:4 | A4:2 C5 B4 A4 G4 A4:2 | B4 G4 E4:6 | E5:2 D5 C5 G4 C5 E5:2 | D5:2 B4 G4 B4:4 | A4 B4 C5 A4 F#4:2 D4:2 | E4:6 -:2' },
      { play: 'bass', volume: 0.15, notes: pick(TREE, '0:2 0 1 0:2 1:2') },
      { play: 'bamboo', volume: 0.22, pan: -0.3, notes: pick(TREE, '2 4 -:1 3 4 -:1 2 4') },
      { play: 'drum', volume: 0.413, hits: 'x...x.x.x...x.xx' },
      { play: 'tap', volume: 0.2, pan: 0.3, hits: '..x..x....x..x.x' },
    ],
  },
  // Rolling like waves.
  'boss-sea': {
    bpm: 156, space: 0.3,
    voices: [
      { play: 'lead', volume: 0.05, notes: 'D5 A4 F4 A4 D5 F5 E5 D5 | F5 D5 A#4 D5 F5:2 D5:2 | C5 A4 F4 A4 C5 F5 A5:2 | G5 E5 C5 E5 A4:4 | D5 F5 A5 F5 D5 F5 A5:2 | A#5 F5 D5 F5 A#4:4 | E5 G5 C6 G5 E5:2 C5:2 | D5:6 -:2' },
      { play: 'kulintang', volume: 0.13, pan: 0.3, notes: pick(CORAL, '2 3 4 5 4 3 2 4', 3) },
      { play: 'bass', volume: 0.143, notes: pick(CORAL, '0 0 1 0 0 1 0 2') },
      { play: 'drum', volume: 0.338, hits: 'x..x..x.x..x..xx' },
      { play: 'shaker', volume: 0.12, hits: 'xxxxxxxx' },
    ],
  },
  // Old, slow and very big.
  'boss-roots': {
    bpm: 118, space: 0.3,
    voices: [
      { play: 'lead', volume: 0.055, notes: 'C4:3 D#4 G4:2 D#4:2 | F4:3 D4 A#3:4 | C5:3 A#4 G#4:2 D#4:2 | D4:2 F4:2 G4:4 | G4 D#4 C4 D#4 G4 C5 D#5:2 | D#5:2 A#4:2 G4:4 | C5 A#4 G#4 G4 D#4:4 | D4:2 B3:2 G3:4' },
      { play: 'agung', volume: 0.2, notes: 'C3:4 G2:4 | A#2:4 F2:4 | G#2:4 D#3:4 | G2:4 D3:4' },
      { play: 'bass', volume: 0.15, notes: pick(ROOTS, '0 0 -:1 0 1 -:1 0 0') },
      { play: 'pad', volume: 0.07, notes: pad(ROOTS) },
      { play: 'drum', volume: 0.413, hits: 'xx..x...xx..x.x.' },
    ],
  },
  // The Bakunawa. In the second half the village melody fights back.
  finale: {
    bpm: 172, space: 0.2,
    voices: [
      { play: 'lead', volume: 0.05, notes: 'E4 G4 B4 E5:2 D5 B4 G4 | C5 B4 G4 E4 G4 C5 E5:2 | D5 A4 F#4 A4 D5 F#5 A5:2 | G5 F#5 E5 D5 B4:4 | E5 B4 G5 E5 B5:2 G5 E5 | C5 E5 G5 C6:2 G5 E5 C5 | A5 F#5 D5 F#5 A4:2 D5:2 | D#5 F#5 B5:2 B4:4 | G4 A4 B4:2 E5:4 | D5 C5 G4:2 E4:4 | A4 B4 D5:2 F#5:4 | E5 D5 B4:6 | G5 A5 B5:2 E5:2 G5:2 | C6:2 B5 G5 E5:4 | F#5 G5 A5:2 D5:4 | B4 D#5 F#5:2 B5:4' },
      { play: 'guitar', volume: 0.108, pan: -0.3, notes: pick('Em C D Bm Em C D B', '2 4 3 4 5 4 3 4') },
      { play: 'bass', volume: 0.115, notes: pick('Em C D Bm Em C D B', '0 0 2 0 0 2 0 2') },
      { play: 'pad', volume: 0.063, notes: pad('Em C D Bm Em C D B') },
      { play: 'drum', volume: 0.351, hits: 'x.x.x.xxx.x.xxxx' },
      { play: 'tap', volume: 0.216, pan: 0.3, hits: '..x...x...x.x.x.' },
      { play: 'agung', volume: 0.18, notes: 'E3:8 | -:8 | D3:8 | B2:8' },
    ],
  },
  // The title: a cracked moon over a sleeping village. The flute is alone, and something breathes in the dark.
  title: {
    bpm: 72, space: 0.7,
    voices: [
      { play: 'flute', volume: 0.15, notes: 'E4:2 G4:1 A4:1 B4:4 | C5:2 B4:2 G4:4 | A4:2 C5:2 E5:4 | D#5:2 B4:4 -:2 | E5:3 D5:1 B4:4 | D5:2 B4:2 G4:4 | A4:1 B4:1 C5:2 E5:4 | D#5:3 -:1 B4:4 | -:8 | -:8 | -:8 | -:8 | G4:1 A4:1 B4:2 E5:4 | D5:2 B4:2 D5:4 | C5:2 B4:2 A4:4 | B4:6 -:2' },
      { play: 'kulintang', volume: 0.09, pan: 0.3, notes: pick('Em C Am B Em G C B', '-:2 4 -:1 5 -:3', 3) },
      { play: 'pad', volume: 0.085, notes: pad('Em C Am B Em G C B') },
      { play: 'bass', volume: 0.055, notes: pick('Em C Am B Em G C B', '0:6 1:2') },
      { play: 'agung', volume: 0.1, notes: 'E3:8 | -:8 | -:8 | B2:8' },
      { play: 'drum', volume: 0.1, hits: 'x.x.............' }, // a slow heart
    ],
  },
  opening: {
    bpm: 58, space: 0.8,
    voices: [
      { play: 'pad', volume: 0.12, notes: pad('Em C D Bm') },
      { play: 'kulintang', volume: 0.132, notes: 'E5:2 B4:2 G4:4 | E5:2 C5:2 G4:4 | F#5:2 D5:2 A4:4 | D5:2 B4:2 F#4:4' },
      { play: 'flute', volume: 0.12, notes: '-:8 | -:8 | -:8 | -:8 | G4:1 A4:1 B4:2 E5:4 | D5:2 C5:2 G4:4 | A4:2 D5:2 F#5:4 | E5:2 D5:2 B4:4' },
      { play: 'agung', volume: 0.144, notes: 'E2:8 | -:8 | -:8 | -:8' },
    ],
  },
  ending: {
    bpm: 80, space: 0.4,
    voices: [
      { play: 'flute', volume: 0.14, notes: 'G4:1 A4:1 C5:2 E5:4 | D5:2 C5:2 A4:4 | A4:1 C5:1 D5:2 F5:4 | E5:2 D5:6 | G4:1 A4:1 C5:2 G5:4 | A5:2 G5:2 E5:4 | F5:2 E5:2 D5:2 B4:2 | C5:6 -:2' },
      { play: 'guitar', volume: 0.15, pan: -0.25, notes: pick(VILLAGE, WALK) },
      { play: 'pad', volume: 0.08, notes: pad(VILLAGE) },
      { play: 'kulintang', volume: 0.08, pan: 0.35, notes: pick(VILLAGE, '4 -:1 5 4 -:1 3 4 -:1', 3) },
      { play: 'bass', volume: 0.096, notes: pick(VILLAGE, '0:4 1:4') },
      { play: 'shaker', volume: 0.07, hits: 'x.x.x.x.' },
    ],
  },
};

/** Sounds of nature under the music. */
export interface Ambience {
  /** Soft noise: wind, waves or running water. `swell` is how many seconds one wave takes. */
  air?: { hz: number; volume: number; swell: number };
  /** Small sounds now and then, with the seconds between them. */
  calls?: { sound: 'bird' | 'cricket' | 'frog' | 'drip' | 'gull' | 'creak'; every: number; volume: number }[];
}
const CRICKETS = { sound: 'cricket', every: 1.6, volume: 0.015 } as const;
export const AMBIENCE: Record<string, { day: Ambience; night?: Ambience }> = {
  village: { day: { air: { hz: 420, volume: 0.02, swell: 9 }, calls: [{ sound: 'bird', every: 7, volume: 0.035 }] }, night: { air: { hz: 300, volume: 0.018, swell: 11 }, calls: [CRICKETS] } },
  forest: { day: { air: { hz: 600, volume: 0.028, swell: 8 }, calls: [{ sound: 'bird', every: 4, volume: 0.04 }] }, night: { air: { hz: 400, volume: 0.028, swell: 10 }, calls: [CRICKETS, { sound: 'creak', every: 15, volume: 0.04 }] } },
  swamp: { day: { air: { hz: 350, volume: 0.022, swell: 12 }, calls: [{ sound: 'frog', every: 4, volume: 0.05 }, { sound: 'drip', every: 5, volume: 0.03 }] }, night: { air: { hz: 300, volume: 0.022, swell: 12 }, calls: [CRICKETS, { sound: 'frog', every: 2.6, volume: 0.05 }] } },
  mountain: { day: { air: { hz: 750, volume: 0.045, swell: 6 }, calls: [{ sound: 'bird', every: 10, volume: 0.025 }] }, night: { air: { hz: 500, volume: 0.045, swell: 8 }, calls: [CRICKETS] } },
  cloud: { day: { air: { hz: 820, volume: 0.05, swell: 9 }, calls: [{ sound: 'bird', every: 8, volume: 0.03 }] }, night: { air: { hz: 520, volume: 0.05, swell: 11 }, calls: [CRICKETS] } },
  coast: { day: { air: { hz: 900, volume: 0.075, swell: 6 }, calls: [{ sound: 'gull', every: 9, volume: 0.03 }] }, night: { air: { hz: 700, volume: 0.075, swell: 7 }, calls: [CRICKETS] } },
  sea: { day: { air: { hz: 800, volume: 0.085, swell: 5 }, calls: [{ sound: 'gull', every: 8, volume: 0.03 }] }, night: { air: { hz: 600, volume: 0.08, swell: 7 } } },
  cave: { day: { air: { hz: 200, volume: 0.04, swell: 14 }, calls: [{ sound: 'drip', every: 3, volume: 0.05 }] } },
  coral: { day: { air: { hz: 450, volume: 0.05, swell: 8 }, calls: [{ sound: 'drip', every: 2, volume: 0.05 }] } },
  roots: { day: { air: { hz: 260, volume: 0.045, swell: 10 }, calls: [{ sound: 'drip', every: 3, volume: 0.04 }, { sound: 'creak', every: 9, volume: 0.05 }] } },
  tree: { day: { air: { hz: 380, volume: 0.035, swell: 9 }, calls: [{ sound: 'creak', every: 7, volume: 0.05 }] } },
  temple: { day: { air: { hz: 320, volume: 0.035, swell: 13 } } },
  hidden: { day: { calls: [CRICKETS, { sound: 'bird', every: 6, volume: 0.02 }] } },
};
