import { AMBIENCE, MUSIC, type Ambience, type Voice } from '../data/music';
import { lessBass, noise, play, prepare, room, type Instrument } from './instruments';

interface Note {
  /** Empty for silence. */
  hz: number[];
  beats: number;
}
interface Playing {
  voice: Voice;
  notes: Note[];
  index: number;
  /** When the next note starts, in audio time. */
  next: number;
  out: AudioNode;
}
interface Call { sound: Sound; every: number; volume: number; next: number }
type Sound = NonNullable<Ambience['calls']>[number]['sound'];

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** Seconds of music planned ahead, so a slow frame does not make a gap. */
const LOOK_AHEAD = 0.4;
/** Milliseconds for making new sounds each time the clock ticks, so the game stays smooth. */
const MAKING = 2;
const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/**
 * Browsers prepare only a few thousandths of a second of sound. A phone that is busy drawing misses that, and the music crackles.
 * So phones prepare more, and work with half the detail. The music has almost nothing above 12000 Hz, so it sounds the same.
 */
const PHONE_SOUND: AudioContextOptions = { latencyHint: 0.06, sampleRate: 24000 };
/** The limiter makes everything a little louder. This takes it back. */
const FULL = 0.85;
const MUTE_KEY = 'folklore-rpg-muted';
const VOLUME_KEY = 'folklore-rpg-volume';
/** From 0 to 10. The tracks are balanced for these. */
const LEVELS = { music: 7, sounds: 8 };
type Levels = typeof LEVELS;
/** Loudness of a level: 1 at the default, and even steps to the ear. */
const gainOf = (kind: keyof Levels, level: number) => (level / LEVELS[kind]) ** 2;

export function parseNotes(text: string): Note[] {
  return text.split(/[\s|]+/).map((token) => {
    const [names, length = '1'] = token.split(':');
    const beats = Number(length);
    if (!(beats > 0)) throw new Error(`Bad note: ${token}`);
    if (names === '-') return { hz: [], beats };
    return { beats, hz: names.split('+').map((name) => {
      const match = /^([A-G]#?)(\d)$/.exec(name);
      if (!match) throw new Error(`Bad note: ${token}`);
      return 440 * 2 ** ((NAMES.indexOf(match[1]) + (Number(match[2]) - 4) * 12 - 9) / 12); // from A4
    }) };
  });
}
/** All notes of a voice. Drums only have one pitch. */
export const notesOf = ({ notes, hits }: Voice): Note[] => (notes ? parseNotes(notes) : [...hits!].map((sign) => ({ hz: sign === 'x' ? [100] : [], beats: 1 })));

function newContext() {
  try {
    return new AudioContext(PHONE ? PHONE_SOUND : undefined);
  } catch {
    return new AudioContext(); // an older phone that cannot choose
  }
}

/** Music and sounds, made in the browser. There are no audio files. */
class AudioManager {
  private context: AudioContext | null = null;
  private master!: GainNode;
  /** Music with its echo, and all other sounds. Each has its own volume. */
  private buses: Record<keyof Levels, GainNode> | null = null;
  readonly levels: Levels = readLevels();
  private track = '';
  private playing: Playing[] = [];
  private musicBus: GainNode | null = null;
  private echo: ConvolverNode | null = null;
  private place = '';
  private airBus: GainNode | null = null;
  private stopAir: (() => void) | null = null;
  /** Sounds of the new track that are still to be made, in the order they are heard. */
  private toMake: { instrument: Instrument; hz: number }[] = [];
  private calls: Call[] = [];
  private heard: (flag: string) => boolean = () => false;
  private muted = false;

  /** Browsers only allow sound after a key press, so call this from one. */
  unlock() {
    if (this.context) return this.wake();
    try {
      this.context = newContext();
    } catch {
      return; // no audio device: the game still works
    }
    this.muted = readMuted();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : FULL;
    const limit = this.context.createDynamicsCompressor(); // keeps loud moments from crackling
    limit.threshold.value = -4;
    limit.knee.value = 4;
    limit.ratio.value = 20;
    limit.release.value = 0.2;
    this.master.connect(lessBass(this.context)).connect(limit).connect(this.context.destination);
    const edge = this.context.createBiquadFilter(); // taps, clicks and calls lose their sharp edge here
    edge.type = 'lowpass';
    edge.frequency.value = 2200;
    edge.connect(this.master);
    this.buses = { music: this.context.createGain(), sounds: this.context.createGain() };
    this.buses.music.connect(this.master);
    this.buses.sounds.connect(edge);
    for (const kind of ['music', 'sounds'] as const) this.buses[kind].gain.value = gainOf(kind, this.levels[kind]);
    noise(this.context); // made now, so it does not slow down the game later
    this.echo = room(this.context, PHONE ? 1.2 : 1.8);
    this.echo.connect(this.buses.music);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.context?.suspend();
      else this.wake();
    });
    this.wake();
    setInterval(() => this.schedule(), 80);
    const wanted = this.track;
    this.track = '';
    this.music(wanted, this.heard);
    const place = this.place;
    this.place = '';
    this.ambience(...place.split('/') as [string]);
  }

  /** Phones may refuse this until the next tap. That is fine, the next tap tries again. */
  private wake() {
    if (this.context?.state !== 'running') this.context?.resume().catch(() => {});
  }

  toggleMute() {
    if (!this.context) return;
    this.muted = !this.muted;
    glide(this.context, this.master.gain, this.muted ? 0 : FULL);
    try {
      localStorage.setItem(MUTE_KEY, String(this.muted));
    } catch { /* the choice is just not remembered */ }
  }

  /** Sets a volume from 0 (silent) to 10, and remembers it. */
  setLevel(kind: keyof Levels, level: number) {
    this.levels[kind] = whole(level, this.levels[kind]);
    if (this.context && this.buses) glide(this.context, this.buses[kind].gain, gainOf(kind, this.levels[kind]));
    try {
      localStorage.setItem(VOLUME_KEY, JSON.stringify(this.levels));
    } catch { /* the choice is just not remembered */ }
  }

  /** Starts a track, unless it is already playing. An empty name stops the music. `has` tells which story flags are set. */
  music(name: string, has: (flag: string) => boolean = () => false) {
    this.heard = has;
    if (name === this.track) return;
    this.track = name;
    const { context: ctx } = this;
    if (!ctx) return;
    const now = ctx.currentTime, old = this.musicBus, track = MUSIC[name];
    if (old) this.fadeOut(old, name ? 0.45 : 0.08);
    this.musicBus = null;
    this.playing = [];
    this.toMake = [];
    if (!track) return;
    const bus = this.musicBus = ctx.createGain();
    fadeIn(bus, now, old ? 0.3 : 0.1);
    bus.connect(this.buses!.music);
    const far = ctx.createGain();
    far.gain.value = track.space;
    bus.connect(far).connect(this.echo!);
    this.playing = track.voices.map((voice) => {
      const out = ctx.createStereoPanner();
      out.pan.value = voice.pan ?? 0;
      out.connect(bus);
      return { voice, notes: notesOf(voice), index: 0, next: now + 0.3, out };
    });
    this.toMake = this.playing.flatMap(({ voice, notes }) => {
      let at = 0;
      return notes.flatMap(({ hz, beats }) => { const start = at; at += beats; return hz.map((one) => ({ instrument: voice.play, hz: one, start })); });
    }).sort((a, b) => a.start - b.start);
  }

  private fadeOut(bus: GainNode, seconds: number, then?: (() => void) | null) {
    bus.gain.setTargetAtTime(0, this.context!.currentTime, seconds); // starts from the loudness it has now
    setTimeout(() => { bus.disconnect(); then?.(); }, seconds * 5000 + 300);
  }

  /** Nature sounds for a kind of place. An empty name stops them. */
  ambience(name: string, time: 'day' | 'night' | string = 'day') {
    const key = name && `${name}/${time}`;
    if (key === this.place) return;
    this.place = key;
    const { context: ctx } = this;
    if (!ctx) return;
    if (this.airBus) this.fadeOut(this.airBus, 0.5, this.stopAir);
    this.airBus = this.stopAir = null;
    const kinds = AMBIENCE[name], sounds = (time === 'night' && kinds?.night) || kinds?.day;
    this.calls = (sounds?.calls ?? []).map((call) => ({ ...call, next: ctx.currentTime + 1 + Math.random() * call.every }));
    if (!sounds) return;
    const bus = this.airBus = ctx.createGain();
    fadeIn(bus, ctx.currentTime, 0.7);
    bus.connect(this.buses!.sounds);
    if (!sounds.air) return;
    const { hz, volume, swell } = sounds.air;
    const air = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), level = ctx.createGain(), wave = ctx.createOscillator(), depth = ctx.createGain();
    air.buffer = noise(ctx);
    air.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = hz;
    level.gain.value = volume;
    wave.frequency.value = 1 / swell;
    depth.gain.value = volume * 0.6;
    wave.connect(depth).connect(level.gain);
    air.connect(filter).connect(level).connect(bus);
    air.start();
    wave.start();
    this.stopAir = () => { air.stop(); wave.stop(); };
  }

  private call({ sound, volume }: Call, at: number) {
    const bus = this.airBus!, tone = (from: number, to: number, start: number, seconds: number, wave: OscillatorType = 'sine', loud = 1) => this.tone({ from, to, seconds, wave, volume: volume * loud, at: at + start, bus });
    const luck = Math.random();
    if (sound === 'bird') { const top = 1500 + luck * 700; for (let i = 0; i < 2 + luck * 4; i++) tone(top + (i % 2) * 260, top * 1.18, i * 0.13, 0.09); }
    if (sound === 'gull') for (let i = 0; i < 2 + luck * 2; i++) tone(1250, 820, i * 0.34, 0.28, 'triangle');
    if (sound === 'cricket') for (let i = 0; i < 5; i++) tone(1850 + luck * 120, 1850, i * 0.055, 0.035);
    if (sound === 'frog') for (let i = 0; i < 1 + luck * 3; i++) tone(170 + luck * 60, 110, i * 0.24, 0.14, 'sawtooth', 0.8);
    if (sound === 'drip') { tone(900 + luck * 700, 1500 + luck * 900, 0, 0.07); tone(1100 + luck * 700, 1700, 0.16, 0.05, 'sine', 0.35); }
    if (sound === 'creak') tone(85 + luck * 30, 62, 0, 0.7, 'sawtooth', 0.6);
  }

  private schedule() {
    const { context: ctx } = this;
    if (!ctx || ctx.state !== 'running') return;
    const enough = performance.now() + MAKING;
    while (this.toMake.length && performance.now() < enough) {
      const { instrument, hz } = this.toMake.shift()!;
      prepare(ctx, instrument, hz);
    }
    const until = ctx.currentTime + LOOK_AHEAD, beat = 30 / (MUSIC[this.track]?.bpm ?? 100); // an eighth note
    for (const p of this.playing) {
      const { play: instrument, volume, when } = p.voice;
      while (p.next < until) {
        const { hz, beats } = p.notes[p.index], seconds = beats * beat;
        // After a slow moment, old notes are skipped instead of played all at once.
        if (p.next > ctx.currentTime - 0.05 && (!when || this.heard(when))) for (const one of hz) play(ctx, instrument, one, Math.max(p.next, ctx.currentTime), seconds * 0.96, volume, p.out);
        p.next += seconds;
        p.index = (p.index + 1) % p.notes.length;
      }
    }
    for (const call of this.calls) {
      if (call.next > until) continue;
      this.call(call, ctx.currentTime);
      call.next = ctx.currentTime + call.every * (0.5 + Math.random());
    }
  }

  /** A short rush of noise: the body of a hit or a crash. */
  private puff(hz: number, seconds: number, volume: number, type: BiquadFilterType = 'lowpass') {
    const { context: ctx } = this;
    if (!ctx) return;
    const now = ctx.currentTime, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noise(ctx);
    filter.type = type;
    filter.frequency.setValueAtTime(hz, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, hz * 0.25), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(gain).connect(this.buses!.sounds);
    source.start(now, Math.random() * 1.5, seconds + 0.05);
  }
  /** One long note, for the flute and for the stones that answer it. */
  note(instrument: Instrument, hz: number) {
    if (this.context) play(this.context, instrument, hz, this.context.currentTime, 0.5, 0.32, this.buses!.sounds);
  }
  private strike(instrument: Instrument, hz: number, volume: number) {
    if (this.context) play(this.context, instrument, hz, this.context.currentTime, 0.2, volume, this.buses!.sounds);
  }

  private tone(o: { from: number; to?: number; seconds: number; wave?: OscillatorType; volume?: number; at?: number; bus?: GainNode }) {
    if (!this.context) return;
    const { from, to = from, seconds, wave = 'square', volume = 0.06 } = o;
    const at = Math.max(o.at ?? 0, this.context.currentTime);
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + seconds);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.012);
    gain.gain.linearRampToValueAtTime(0, at + seconds);
    osc.connect(gain).connect(o.bus ?? this.buses!.sounds);
    osc.start(at);
    osc.stop(at + seconds + 0.02);
  }

  private melody(notes: string, step: number, wave: OscillatorType = 'square', volume = 0.06) {
    let at = this.context?.currentTime ?? 0;
    for (const { hz: [hz], beats } of parseNotes(notes)) {
      if (hz) this.tone({ from: hz, seconds: beats * step * 1.3, wave, volume, at });
      at += beats * step;
    }
  }

  readonly sfx = {
    blip: () => this.tone({ from: 620, seconds: 0.04, volume: 0.03 }),
    swing: () => { this.puff(2600, 0.13, 0.16, 'bandpass'); this.tone({ from: 700, to: 260, seconds: 0.09, wave: 'triangle', volume: 0.07 }); },
    hit: () => { this.strike('drum', 100, 0.5); this.puff(1800, 0.12, 0.3); this.tone({ from: 320, to: 90, seconds: 0.12, volume: 0.05 }); },
    block: () => { this.strike('bamboo', 900, 0.25); },
    hurt: () => { this.strike('drum', 100, 0.6); this.puff(900, 0.25, 0.35); this.tone({ from: 240, to: 60, seconds: 0.28, wave: 'sawtooth', volume: 0.08 }); },
    dodge: () => this.tone({ from: 260, to: 700, seconds: 0.14, wave: 'sine', volume: 0.14 }),
    warn: () => this.tone({ from: 480, to: 720, seconds: 0.16, wave: 'triangle', volume: 0.12 }),
    crash: () => { this.strike('drum', 100, 0.8); this.puff(700, 0.6, 0.5); this.tone({ from: 90, to: 32, seconds: 0.4, wave: 'sawtooth', volume: 0.1 }); },
    flame: () => { this.puff(1500, 0.35, 0.22); this.tone({ from: 300, to: 640, seconds: 0.2, wave: 'triangle', volume: 0.07 }); },
    wrong: () => this.melody('E4 D#4 D4:3', 0.1, 'triangle', 0.14),
    gate: () => this.tone({ from: 70, to: 130, seconds: 0.7, wave: 'sawtooth', volume: 0.09 }),
    pick: () => this.tone({ from: 420, to: 840, seconds: 0.1, wave: 'triangle', volume: 0.14 }),
    find: () => this.melody('G4 A4 C5 E5:4', 0.11, 'square', 0.06),
    horn: () => this.melody('D3 G3:5', 0.16, 'sawtooth', 0.09),
    gong: () => { this.strike('agung', 147, 0.7); this.strike('kulintang', 294, 0.2); },
    rest: () => this.melody('C5 E5 G5:3', 0.12, 'sine', 0.16),
    encounter: () => this.melody('A4 A#4 A4 A#4 E5 D#5:3', 0.07, 'square', 0.07),
    win: () => this.melody('G4 A4 C5 E5:2 D5 E5 G5:4', 0.1, 'square', 0.06),
    faint: () => this.melody('E4:2 D4:2 C4:2 A3:5', 0.13, 'triangle', 0.16),
  };
}

/** Changes a loudness quickly but without a click, and ends exactly on the target. */
function glide(ctx: AudioContext, gain: AudioParam, to: number) {
  gain.cancelScheduledValues(ctx.currentTime);
  gain.setTargetAtTime(to, ctx.currentTime, 0.025);
  gain.setValueAtTime(to, ctx.currentTime + 0.3);
}
/** No fixed end, so a fade out can take over at any moment without a jump. */
function fadeIn(bus: GainNode, now: number, seconds: number) {
  bus.gain.value = 0;
  bus.gain.setTargetAtTime(1, now, seconds);
}
const whole = (level: unknown, instead: number) => (typeof level === 'number' && Number.isFinite(level) ? Math.min(10, Math.max(0, Math.round(level))) : instead);

function readLevels(): Levels {
  try {
    const saved = JSON.parse(localStorage.getItem(VOLUME_KEY) ?? '{}');
    return { music: whole(saved.music, LEVELS.music), sounds: whole(saved.sounds, LEVELS.sounds) };
  } catch {
    return { ...LEVELS };
  }
}
function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export const audio = new AudioManager();
