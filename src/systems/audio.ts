import { MUSIC, type Voice } from '../data/music';

interface Note {
  hz: number | null;
  beats: number;
}
interface Playing {
  voice: Voice;
  notes: Note[];
  index: number;
  /** When the next note starts, in audio time. */
  next: number;
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const LOOK_AHEAD = 0.25;
const MUTE_KEY = 'folklore-rpg-muted';

export function parseNotes(text: string): Note[] {
  return text.split(/\s+/).map((token) => {
    const [name, length = '1'] = token.split(':');
    const beats = Number(length);
    if (name === '-') return { hz: null, beats };
    const match = /^([A-G]#?)(\d)$/.exec(name);
    if (!match || !(beats > 0)) throw new Error(`Bad note: ${token}`);
    const semitone = NAMES.indexOf(match[1]) + (Number(match[2]) - 4) * 12 - 9; // from A4
    return { hz: 440 * 2 ** (semitone / 12), beats };
  });
}

/** Placeholder music and sounds, made in the browser. There are no audio files. */
class AudioManager {
  private context: AudioContext | null = null;
  private master!: GainNode;
  private track = '';
  private playing: Playing[] = [];
  private musicBus: GainNode | null = null;
  private muted = false;

  /** Browsers only allow sound after a key press, so call this from one. */
  unlock() {
    if (this.context) return void this.context.resume();
    try {
      this.context = new AudioContext();
    } catch {
      return; // no audio device: the game still works
    }
    this.muted = readMuted();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(this.context.destination);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.context?.suspend();
      else this.context?.resume();
    });
    setInterval(() => this.schedule(), 80);
    const wanted = this.track;
    this.track = '';
    this.music(wanted);
  }

  toggleMute() {
    if (!this.context) return;
    this.muted = !this.muted;
    this.master.gain.value = this.muted ? 0 : 1;
    try {
      localStorage.setItem(MUTE_KEY, String(this.muted));
    } catch { /* the choice is just not remembered */ }
  }

  /** Starts a track. Does nothing if it is already playing. An empty name stops the music. */
  music(name: string) {
    if (name === this.track) return;
    this.track = name;
    if (!this.context) return;
    const now = this.context.currentTime;
    const old = this.musicBus;
    if (old) {
      old.gain.setTargetAtTime(0, now, 0.08);
      setTimeout(() => old.disconnect(), 600);
    }
    this.musicBus = this.context.createGain();
    this.musicBus.connect(this.master);
    this.playing = (MUSIC[name]?.voices ?? []).map((voice) => ({
      voice, notes: parseNotes(voice.notes), index: 0, next: now + 0.15,
    }));
  }

  private schedule() {
    if (!this.context || !this.musicBus || this.context.state !== 'running') return;
    const beat = 30 / (MUSIC[this.track]?.bpm ?? 100); // an eighth note
    for (const p of this.playing) {
      while (p.next < this.context.currentTime + LOOK_AHEAD) {
        const { hz, beats } = p.notes[p.index];
        const seconds = beats * beat;
        if (hz) {
          const length = p.voice.shape === 'pluck' ? Math.min(seconds, 0.35) : seconds * 0.95;
          this.tone({ from: hz, seconds: length, wave: p.voice.wave, volume: p.voice.volume, at: p.next, hold: p.voice.shape === 'hold', bus: this.musicBus });
        }
        p.next += seconds;
        p.index = (p.index + 1) % p.notes.length;
      }
    }
  }

  private tone(o: { from: number; to?: number; seconds: number; wave?: OscillatorType; volume?: number; at?: number; hold?: boolean; bus?: GainNode }) {
    if (!this.context) return;
    const { from, to = from, seconds, wave = 'square', volume = 0.06, hold = false } = o;
    const at = Math.max(o.at ?? 0, this.context.currentTime);
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + seconds);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.012);
    if (hold) gain.gain.setValueAtTime(volume, at + seconds * 0.7);
    gain.gain.linearRampToValueAtTime(0, at + seconds);
    osc.connect(gain).connect(o.bus ?? this.master);
    osc.start(at);
    osc.stop(at + seconds + 0.02);
  }

  private melody(notes: string, step: number, wave: OscillatorType = 'square', volume = 0.06) {
    let at = this.context?.currentTime ?? 0;
    for (const { hz, beats } of parseNotes(notes)) {
      if (hz) this.tone({ from: hz, seconds: beats * step * 1.3, wave, volume, at });
      at += beats * step;
    }
  }

  readonly sfx = {
    blip: () => this.tone({ from: 620, seconds: 0.04, volume: 0.03 }),
    swing: () => this.tone({ from: 900, to: 260, seconds: 0.1, wave: 'triangle', volume: 0.16 }),
    hit: () => this.tone({ from: 320, to: 90, seconds: 0.13, volume: 0.09 }),
    block: () => this.tone({ from: 1100, to: 1000, seconds: 0.06, volume: 0.04 }),
    hurt: () => this.tone({ from: 240, to: 60, seconds: 0.28, wave: 'sawtooth', volume: 0.1 }),
    dodge: () => this.tone({ from: 260, to: 700, seconds: 0.14, wave: 'sine', volume: 0.14 }),
    warn: () => this.tone({ from: 480, to: 720, seconds: 0.16, wave: 'triangle', volume: 0.12 }),
    crash: () => this.tone({ from: 110, to: 35, seconds: 0.35, wave: 'sawtooth', volume: 0.16 }),
    flame: () => this.tone({ from: 300, to: 640, seconds: 0.25, wave: 'triangle', volume: 0.12 }),
    wrong: () => this.melody('E4 D#4 D4:3', 0.1, 'triangle', 0.14),
    gate: () => this.tone({ from: 70, to: 130, seconds: 0.7, wave: 'sawtooth', volume: 0.09 }),
    pick: () => this.tone({ from: 420, to: 840, seconds: 0.1, wave: 'triangle', volume: 0.14 }),
    find: () => this.melody('G4 A4 C5 E5:4', 0.11, 'square', 0.06),
    horn: () => this.melody('D3 G3:5', 0.16, 'sawtooth', 0.09),
    gong: () => { this.tone({ from: 196, to: 184, seconds: 1.3, wave: 'triangle', volume: 0.26 }); this.tone({ from: 311, to: 300, seconds: 0.7, wave: 'sine', volume: 0.1 }); },
    rest: () => this.melody('C5 E5 G5:3', 0.12, 'sine', 0.16),
    encounter: () => this.melody('A4 A#4 A4 A#4 E5 D#5:3', 0.07, 'square', 0.07),
    win: () => this.melody('G4 A4 C5 E5:2 D5 E5 G5:4', 0.1, 'square', 0.06),
    faint: () => this.melody('E4:2 D4:2 C4:2 A3:5', 0.13, 'triangle', 0.16),
  };
}

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export const audio = new AudioManager();
