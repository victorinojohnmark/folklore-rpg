// Instruments made with math, so there are no audio files. Plucked and struck sounds are made once for each pitch
// and then replayed, which costs a phone almost nothing.

export type Instrument = 'guitar' | 'kulintang' | 'agung' | 'bamboo' | 'flute' | 'pad' | 'bass' | 'lead' | 'drum' | 'tap' | 'shaker';

type Struck = 'guitar' | 'kulintang' | 'agung' | 'bamboo';
/** Parts of a struck sound: pitch compared to the note, loudness, and seconds until it is almost silent. */
type Partials = [ratio: number, loud: number, seconds: number][];
/** `attack` is how many seconds the sound takes to rise. Longer is softer. */
const STRUCK: Record<Struck, { seconds: number; attack: number; partials: Partials }> = {
  // A soft string, played with the thumb and not with a nail.
  guitar: { seconds: 1.8, attack: 0.014, partials: [[1, 0.36, 1.7], [2, 0.3, 1.1], [3, 0.14, 0.7], [4, 0.06, 0.45], [5, 0.025, 0.3]] },
  // Bronze gongs ring with parts that do not fit together neatly. That is their color.
  kulintang: { seconds: 1.7, attack: 0.002, partials: [[1, 0.6, 1.5], [2.02, 0.28, 0.9], [2.74, 0.2, 0.6], [4.15, 0.1, 0.35], [5.43, 0.06, 0.2]] },
  agung: { seconds: 3, attack: 0.002, partials: [[1, 0.7, 2.8], [1.51, 0.2, 1.8], [2.03, 0.25, 1.4], [2.9, 0.1, 0.7]] },
  bamboo: { seconds: 0.45, attack: 0, partials: [[1, 0.8, 0.4], [3.93, 0.18, 0.12], [9.2, 0.05, 0.05]] },
};

const cache = new Map<string, AudioBuffer>();
/** Makes a sound once and keeps it. `size` is the part of the full sample rate it needs: less is faster and smaller. */
function made(ctx: BaseAudioContext, key: string, seconds: number, fill: (data: Float32Array, rate: number) => void, size = 1) {
  const rate = Math.min(ctx.sampleRate, Math.max(20000, ctx.sampleRate * size)), id = `${key}@${rate}`;
  let buffer = cache.get(id);
  if (!buffer) {
    buffer = ctx.createBuffer(1, Math.ceil(seconds * rate), rate);
    fill(buffer.getChannelData(0), rate);
    cache.set(id, buffer);
  }
  return buffer;
}
/** Lets the end of a sound go to zero, so there is no click. */
function fadeEnd(data: Float32Array, rate: number) {
  const fade = Math.min(Math.ceil(0.03 * rate), data.length);
  for (let i = 0; i < fade; i++) data[data.length - 1 - i] *= i / fade;
}

export const noise = (ctx: BaseAudioContext) => made(ctx, 'noise', 3, (data) => { for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1; });

/** Adds ringing sines. Each one is made from the two samples before it, which is much faster than Math.sin. */
function struck(data: Float32Array, rate: number, hz: number, { partials, attack }: typeof STRUCK[Struck]) {
  for (const [ratio, loud, seconds] of partials) {
    const step = (2 * Math.PI * hz * ratio) / rate;
    if (step > 2.8) continue;
    const fade = Math.exp(-6 / (seconds * rate)), a = 2 * Math.cos(step) * fade, b = fade * fade;
    const end = Math.min(data.length, Math.ceil(seconds * 1.4 * rate)); // nothing to hear after this
    let before = 0, now = Math.sin(step) * loud;
    for (let i = 0; i < end; i++) {
      data[i] += now;
      const next = a * now - b * before;
      before = now;
      now = next;
    }
  }
  const rise = Math.ceil(attack * rate);
  for (let i = 0; i < rise; i++) data[i] *= i / rise;
  fadeEnd(data, rate);
}
function drum(data: Float32Array, rate: number, from: number, to: number, seconds: number, skin: number) {
  const slower = (speed: number) => Math.exp(-speed / rate), drop = slower(28), ring = slower(5 / seconds), touch = slower(90);
  let phase = 0, bend = from - to, body = 1, slap = skin;
  for (let i = 0; i < data.length; i++) {
    phase += (2 * Math.PI * (to + bend)) / rate;
    data[i] = Math.sin(phase) * body + (Math.random() * 2 - 1) * slap;
    bend *= drop;
    body *= ring;
    slap *= touch;
  }
  fadeEnd(data, rate);
}

function replay(ctx: BaseAudioContext, buffer: AudioBuffer, at: number, volume: number, out: AudioNode) {
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain).connect(out);
  source.start(at);
}

/** The ready-made sound of a plucked or struck note, or null for sounds that last as long as the note. */
function recorded(ctx: BaseAudioContext, instrument: Instrument, hz: number): AudioBuffer | null {
  if (instrument in STRUCK) {
    const sound = STRUCK[instrument as Struck];
    return made(ctx, `${instrument}-${Math.round(hz)}`, sound.seconds, (d, r) => struck(d, r, hz, sound), sound.seconds > 1 ? 0.5 : 1);
  }
  if (instrument === 'drum') return made(ctx, 'drum', 0.5, (d, r) => drum(d, r, 130, 52, 0.4, 0.3));
  if (instrument === 'tap') return made(ctx, 'tap', 0.2, (d, r) => drum(d, r, 420, 260, 0.13, 0.5));
  if (instrument === 'shaker') {
    return made(ctx, 'shaker', 0.12, (d, r) => {
      let last = 0;
      for (let i = 0; i < d.length; i++) { const n = Math.random() * 2 - 1, t = i / r; d[i] = (n - last) * 0.5 * Math.min(1, t * 120) * Math.exp(-t * 45); last = n; }
      fadeEnd(d, r);
    });
  }
  return null;
}
/** Makes a sound before it is needed, so the game does not wait for it later. */
export const prepare = (ctx: BaseAudioContext, instrument: Instrument, hz: number) => void recorded(ctx, instrument, hz);

/** Plays one note. */
export function play(ctx: BaseAudioContext, instrument: Instrument, hz: number, at: number, seconds: number, volume: number, out: AudioNode) {
  const sound = recorded(ctx, instrument, hz);
  if (sound) return replay(ctx, sound, at, volume, out);

  // Sounds that last as long as the note.
  const gain = ctx.createGain(), end = at + seconds;
  const wave = (type: OscillatorType, ratio: number, loud: number, to: AudioNode, detune = 0) => {
    const osc = ctx.createOscillator(), level = ctx.createGain();
    osc.type = type;
    osc.frequency.value = hz * ratio;
    osc.detune.value = detune;
    level.gain.value = loud;
    osc.connect(level).connect(to);
    osc.start(at);
    osc.stop(end + 0.35);
    return osc;
  };
  const shape = (attack: number, release: number) => {
    const rise = Math.min(attack, seconds * 0.4);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + rise);
    gain.gain.setValueAtTime(volume, Math.max(at + rise, end - release));
    gain.gain.linearRampToValueAtTime(0, end + release * 0.5);
  };
  const filter = (type: BiquadFilterType, frequency: number, q = 0.7) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(gain);
    return f;
  };
  gain.connect(out);
  if (instrument === 'flute') {
    shape(0.06, 0.12);
    const body = [wave('triangle', 1, 0.8, gain), wave('sine', 2, 0.14, gain)];
    const sway = ctx.createOscillator(), depth = ctx.createGain(); // the tone starts straight, then sways
    sway.frequency.value = 5;
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(seconds > 0.6 ? 14 : 4, at + Math.min(0.7, seconds));
    sway.connect(depth);
    for (const osc of body) depth.connect(osc.detune);
    sway.start(at);
    sway.stop(end + 0.35);
    const breath = ctx.createBufferSource(), soft = ctx.createGain();
    soft.gain.value = 0.09;
    breath.buffer = noise(ctx);
    const quiet = Math.min(end + 0.1, at + 1.4);
    soft.gain.setValueAtTime(0.09, Math.max(at, quiet - 0.5));
    soft.gain.linearRampToValueAtTime(0, quiet); // the breath runs out slowly
    breath.connect(soft).connect(filter('bandpass', hz * 2, 1.2));
    breath.start(at, (at * 7) % 1.5);
    breath.stop(quiet);
  } else if (instrument === 'pad') {
    shape(0.7, 0.5);
    const soft = filter('lowpass', 900);
    wave('sawtooth', 1, 0.3, soft, -7);
    wave('sawtooth', 1, 0.3, soft, 7);
    wave('sine', 0.5, 0.3, soft);
  } else if (instrument === 'bass') {
    shape(0.015, 0.08);
    wave('triangle', 1, 1, gain);
  } else {
    shape(0.012, 0.05); // lead: a retro square wave with its edges rounded
    const soft = filter('lowpass', 2600);
    wave('square', 1, 0.7, soft, -4);
    wave('square', 1, 0.4, soft, 5);
  }
}

/** The bass, drums, gongs and low strings share the same deep range and pile up there. This turns that range down a little, and leaves the melody alone. */
export function lessBass(ctx: BaseAudioContext) {
  const low = ctx.createBiquadFilter();
  low.type = 'lowshelf';
  low.frequency.value = 210;
  low.gain.value = -6;
  return low;
}

/** An echo of a room that never existed. */
export function room(ctx: BaseAudioContext, seconds = 1.8) {
  const buffer = ctx.createBuffer(2, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
  for (const side of [0, 1]) {
    const data = buffer.getChannelData(side);
    let last = 0;
    for (let i = 0; i < data.length; i++) data[i] = last = last * 0.5 + (Math.random() * 2 - 1) * 0.5 * (1 - i / data.length) ** 3;
  }
  const echo = ctx.createConvolver();
  echo.buffer = buffer;
  return echo;
}
