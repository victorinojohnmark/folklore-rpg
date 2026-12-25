/** Notes are "name:length" in eighth notes, "-" is silence. Each voice repeats on its own. */
export interface Voice {
  wave: OscillatorType;
  volume: number;
  /** pluck fades fast like a string; hold stays like a flute. */
  shape: 'pluck' | 'hold';
  notes: string;
}
export interface Track {
  bpm: number;
  voices: Voice[];
}

// The village melody opens with a small motif: G A C E. Other tracks reuse it in their own mood.
export const MUSIC: Record<string, Track> = {
  village: {
    bpm: 96,
    voices: [
      { wave: 'triangle', volume: 0.16, shape: 'hold', notes: 'G4:1 A4:1 C5:2 E5:3 -:1 D5:1 C5:1 A4:2 G4:3 -:1 A4:1 C5:1 D5:2 E5:1 D5:1 C5:2 D5:4 -:4 G4:1 A4:1 C5:2 E5:2 G5:2 A5:2 G5:1 E5:1 D5:3 -:1 C5:1 D5:1 E5:1 D5:1 C5:2 A4:2 C5:4 -:4' },
      { wave: 'triangle', volume: 0.1, shape: 'pluck', notes: 'C3 G3 C4 G3 E3 G3 C4 G3 A2 E3 A3 E3 C3 E3 A3 E3 F2 C3 F3 C3 A2 C3 F3 C3 G2 D3 G3 D3 B2 D3 G3 D3' },
    ],
  },
  forest: {
    bpm: 80,
    voices: [
      { wave: 'sine', volume: 0.17, shape: 'hold', notes: 'E4:1 G4:1 A4:2 C5:4 -:4 B4:1 A4:1 G4:2 E4:4 -:4 D4:1 E4:1 G4:2 A4:4 -:4 G4:2 E4:2 D4:2 E4:6 -:4' },
      { wave: 'triangle', volume: 0.09, shape: 'pluck', notes: 'A2:2 E3:1 A3:1 C4:2 -:2 G2:2 D3:1 G3:1 B3:2 -:2 F2:2 C3:1 F3:1 A3:2 -:2 E2:2 B2:1 E3:1 G3:2 -:2' },
    ],
  },
  night: {
    bpm: 66,
    voices: [
      { wave: 'sine', volume: 0.15, shape: 'hold', notes: 'G4:2 A4:2 C5:4 E5:6 -:2 D5:2 B4:2 G#4:4 A4:6 -:10 E4:2 G4:2 A4:4 C5:6 -:2 B4:2 A4:2 E4:8 -:8' },
      { wave: 'triangle', volume: 0.08, shape: 'pluck', notes: 'A2:2 E3:2 A3:2 C4:2 -:2 E3:2 -:4 F2:2 C3:2 F3:2 A3:2 -:2 C3:2 -:4 E2:2 B2:2 E3:2 G#3:2 -:2 B2:2 -:4' },
    ],
  },
  hidden: {
    bpm: 72,
    voices: [
      { wave: 'sine', volume: 0.14, shape: 'hold', notes: 'G5:2 E5:1 D5:1 C5:4 -:2 A4:1 C5:1 D5:4 -:2 E5:2 G5:1 A5:1 G5:4 -:2 E5:1 D5:1 F#5:4 -:4' },
      { wave: 'triangle', volume: 0.09, shape: 'pluck', notes: 'C4 G4 C5 E5 D5 C5 G4 E4 A3 E4 A4 C5 B4 A4 E4 C4 F3 C4 F4 A4 G4 F4 C4 A3 D4 A4 D5 F#5 E5 D5 A4 F#4' },
    ],
  },
  swamp: {
    bpm: 70,
    voices: [
      { wave: 'sine', volume: 0.14, shape: 'hold', notes: 'D4:3 F4:1 G4:4 -:4 A4:3 G4:1 F4:4 -:4 D4:3 C4:1 D4:2 F4:2 G#4:4 G4:4 -:8' },
      { wave: 'triangle', volume: 0.1, shape: 'pluck', notes: 'D2:2 A2:1 D3:1 F3:2 A2:2 D2:2 A2:1 D3:1 G3:2 F3:2 A#1:2 F2:1 A#2:1 D3:2 F2:2 C2:2 G2:1 C3:1 E3:2 G2:2' },
      { wave: 'sine', volume: 0.05, shape: 'pluck', notes: '-:6 A5:1 G5:1 -:10 D6:1 -:9' },
    ],
  },
  mountain: {
    bpm: 88,
    voices: [
      { wave: 'triangle', volume: 0.15, shape: 'hold', notes: 'D5:2 E5:1 G5:3 E5:2 D5:4 -:2 A4:1 B4:1 D5:3 B4:1 A4:4 -:4 G4:1 A4:1 B4:2 D5:4 E5:2 D5:2 B4:4 A4:6 -:4' },
      { wave: 'triangle', volume: 0.09, shape: 'pluck', notes: 'G2:2 D3:1 G3:1 B3:2 D3:2 E2:2 B2:1 E3:1 G3:2 B2:2 C3:2 G3:1 C4:1 E4:2 G3:2 D3:2 A3:1 D4:1 F#4:2 A3:2' },
    ],
  },
  coast: {
    bpm: 84,
    voices: [
      { wave: 'triangle', volume: 0.15, shape: 'hold', notes: 'E5:3 D5:1 C5:2 A4:2 C5:4 -:2 G4:1 A4:1 C5:3 D5:1 E5:2 G5:2 E5:6 -:2 A5:3 G5:1 E5:2 D5:2 C5:4 -:2 A4:1 C5:1 D5:2 E5:2 D5:2 A4:2 C5:6 -:2' },
      { wave: 'triangle', volume: 0.1, shape: 'pluck', notes: 'C3:1 G3:1 E4:1 G3:1 C3:1 G3:1 E4:1 G3:1 A2:1 E3:1 C4:1 E3:1 A2:1 E3:1 C4:1 E3:1 F2:1 C3:1 A3:1 C3:1 F2:1 C3:1 A3:1 C3:1 G2:1 D3:1 B3:1 D3:1 G2:1 D3:1 B3:1 D3:1' },
    ],
  },
  coral: {
    bpm: 66,
    voices: [
      { wave: 'sine', volume: 0.14, shape: 'hold', notes: 'D4:4 F4:2 A4:2 G4:6 -:2 D4:4 C4:2 D4:2 A3:6 -:2 F4:4 E4:2 C4:2 D4:6 -:2' },
      { wave: 'sine', volume: 0.12, shape: 'hold', notes: 'D2:8 A#1:8 F2:8 A1:8 A#1:8 D2:8' },
      { wave: 'triangle', volume: 0.045, shape: 'pluck', notes: '-:3 D6:1 A5:1 -:6 F5:1 -:1 C6:1 -:9' },
    ],
  },
  roots: {
    bpm: 58,
    voices: [
      { wave: 'sine', volume: 0.13, shape: 'hold', notes: 'C4:4 D#4:2 G4:2 F4:6 -:2 D#4:4 D4:2 C4:2 A#3:6 -:2 G#3:4 C4:2 D#4:2 D4:6 -:2' },
      { wave: 'triangle', volume: 0.13, shape: 'pluck', notes: 'C2:2 -:1 C2:1 G2:2 -:2 A#1:2 -:1 A#1:1 F2:2 -:2 G#1:2 -:1 G#1:1 D#2:2 -:2 G1:2 -:1 G1:1 D2:2 -:2' },
      { wave: 'triangle', volume: 0.05, shape: 'pluck', notes: '-:5 G5:1 -:2 D#5:1 -:7 C6:1 -:7' },
    ],
  },
  temple: {
    bpm: 62,
    voices: [
      { wave: 'triangle', volume: 0.13, shape: 'hold', notes: 'E4:3 B4:3 A4:2 F#4:6 -:2 D4:3 A4:3 G4:2 E4:6 -:2 C4:3 G4:3 F#4:2 B4:8 A4:2 G4:2 F#4:2 E4:8 -:2' },
      { wave: 'sine', volume: 0.12, shape: 'hold', notes: 'E2:8 E2:8 D2:8 D2:8 C2:8 B1:8 A1:6 B1:2 E2:8' },
      { wave: 'triangle', volume: 0.05, shape: 'pluck', notes: '-:2 E6:1 B5:1 G5:1 -:5 D6:1 A5:1 F#5:1 -:3' },
    ],
  },
  finale: {
    bpm: 172,
    voices: [
      { wave: 'square', volume: 0.05, shape: 'pluck', notes: 'E4 G4 B4 E5:2 D5 B4 G4 A4 B4 C5 B4:2 A4 G4 F#4 E4 G4 B4 G5:2 F#5 E5 D5 C5 B4 A4 F#4:2 B4 D#5 F#5 E5:3 -:1' },
      { wave: 'sawtooth', volume: 0.05, shape: 'pluck', notes: 'E2 E2 E3 E2 E2 E3 E2 E3 C2 C2 C3 C2 D2 D2 D3 D2 E2 E2 E3 E2 E2 E3 E2 E3 A1 A1 A2 A1 B1 B1 B2 B1' },
      { wave: 'triangle', volume: 0.17, shape: 'pluck', notes: 'E2:2 E2:1 E2:1 B1:2 E2:2' },
    ],
  },
  ending: {
    bpm: 76,
    voices: [
      { wave: 'triangle', volume: 0.15, shape: 'hold', notes: 'G4:2 A4:1 C5:3 D5:2 E5:4 D5:2 C5:2 A4:3 C5:1 G4:4 -:4 G4:2 A4:1 C5:3 E5:2 G5:4 E5:2 D5:2 C5:6 -:6' },
      { wave: 'triangle', volume: 0.1, shape: 'pluck', notes: 'C3:1 G3:1 C4:1 E4:1 C3:1 G3:1 C4:1 E4:1 A2:1 E3:1 A3:1 C4:1 A2:1 E3:1 A3:1 C4:1 F2:1 C3:1 F3:1 A3:1 G2:1 D3:1 G3:1 B3:1 C3:1 G3:1 C4:1 E4:1 C3:1 G3:1 C4:1 E4:1' },
    ],
  },
  tree: {
    bpm: 76,
    voices: [
      { wave: 'sine', volume: 0.14, shape: 'hold', notes: 'E4:3 G4:1 A4:2 B4:2 G4:4 -:4 E4:3 D4:1 E4:2 G4:2 A4:4 -:4 B4:2 A4:2 G4:2 E4:2 D4:6 -:6' },
      { wave: 'triangle', volume: 0.12, shape: 'pluck', notes: 'E2:2 -:1 B2:1 E3:2 -:2 E2:2 -:1 G2:1 B2:2 -:2 A1:2 -:1 E2:1 A2:2 -:2 B1:2 -:1 F#2:1 B2:2 -:2' },
      { wave: 'triangle', volume: 0.04, shape: 'pluck', notes: '-:7 E6:1 -:9 B5:1 D6:1 -:11' },
    ],
  },
  cave: {
    bpm: 60,
    voices: [
      { wave: 'sine', volume: 0.13, shape: 'hold', notes: 'D4:2 F4:2 A4:5 -:7 G#4:2 F4:2 D4:5 -:7' },
      { wave: 'triangle', volume: 0.13, shape: 'hold', notes: 'D2:8 -:4 C2:4 A#1:8 -:4 A1:4' },
      { wave: 'triangle', volume: 0.05, shape: 'pluck', notes: '-:5 A5:1 -:6 F5:1 -:8 D6:1 -:4' },
    ],
  },
  battle: {
    bpm: 150,
    voices: [
      { wave: 'square', volume: 0.045, shape: 'pluck', notes: 'E4 G4 A4 C5:2 A4 G4 A4 E4 G4 A4 D5:2 C5 A4 G4 E4 G4 A4 C5:2 D5 E5 D5 C5 A4 G4 A4:2 -:3' },
      { wave: 'triangle', volume: 0.15, shape: 'pluck', notes: 'A2 A2 E3 A2 A2 E3 A2 G2 F2 F2 C3 F2 G2 G2 D3 G2' },
    ],
  },
  boss: {
    bpm: 164,
    voices: [
      { wave: 'square', volume: 0.05, shape: 'pluck', notes: 'D4 F4 G4 A#4:2 A4 F4 D4 D4 F4 G4 C5:2 A#4 A4 F4 D5:2 C5 A#4 A4 F4 G4 A4 G#4:2 F4 D4:3 -:2' },
      { wave: 'sawtooth', volume: 0.05, shape: 'pluck', notes: 'D2 D2 D3 D2 D2 D3 D2 C2 A#1 A#1 A#2 A#1 C2 C2 C3 C2' },
      { wave: 'triangle', volume: 0.16, shape: 'pluck', notes: 'D2:2 -:1 D2:1 D2:2 -:2' },
    ],
  },
};
