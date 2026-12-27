import * as Phaser from 'phaser';
import { cornerOf, pin } from './screen';

const DARK = { w: 1040, h: 620 };

/** Makes the soft light, shadow and dust pictures once, at the start. */
export function addLightTextures(scene: Phaser.Scene) {
  const draw = (key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => {
    const texture = scene.textures.createCanvas(key, w, h);
    if (!texture) return;
    paint(texture.getContext());
    texture.refresh();
  };
  // Rings instead of a smooth fade, so light also looks like pixel art.
  draw('glow', 128, 128, (c) => {
    for (const [radius, alpha] of [[62, 0.05], [54, 0.05], [46, 0.06], [38, 0.07], [30, 0.08], [22, 0.09], [14, 0.1]]) {
      c.fillStyle = `rgba(255,170,80,${alpha})`;
      c.beginPath();
      c.arc(64, 64, radius, 0, Math.PI * 2);
      c.fill();
    }
  });
  draw('darkness', DARK.w, DARK.h, (c) => {
    c.fillStyle = 'rgba(10,6,24,0.62)';
    c.fillRect(0, 0, DARK.w, DARK.h);
    c.globalCompositeOperation = 'destination-out';
    for (const radius of [150, 125, 100, 75]) {
      c.fillStyle = 'rgba(0,0,0,0.34)';
      c.beginPath();
      c.arc(DARK.w / 2, DARK.h / 2, radius, 0, Math.PI * 2);
      c.fill();
    }
  });
  draw('shadow', 16, 6, (c) => {
    c.fillStyle = 'rgba(20,10,30,0.32)';
    c.beginPath();
    c.ellipse(8, 3, 8, 3, 0, 0, Math.PI * 2);
    c.fill();
  });
  draw('soft-shadow', 42, 14, (c) => {
    c.fillStyle = '#10142c';
    for (const [k, a] of [[1.3, 0.16], [1, 0.24]]) { c.globalAlpha = a; c.beginPath(); c.ellipse(21, 7, 16 * k, 16 * k * 0.3, 0, 0, Math.PI * 2); c.fill(); }
  });
  draw('dust', 2, 2, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 2, 2);
  });
}

const FOG = { w: 512, h: 256 };
/** From thin to thick. Few steps, so the mist looks drawn and not blurred. */
const FOG_STEPS = [0, 0.07, 0.14, 0.21, 0.28, 0.34];
/** A small pattern of dots that mixes two steps at their edge, as in old games. */
const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Mist with curls and holes. It repeats on every side without a line. */
function drawFog(scene: Phaser.Scene, key: string, seed: number) {
  if (scene.textures.exists(key)) return;
  const { w, h } = FOG, texture = scene.textures.createCanvas(key, w, h)!;
  const spot = (x: number, y: number, n: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7 + seed * 19.19) * 43758.5453; return v - Math.floor(v); };
  /** Soft noise, `across` x `down` spots over the picture. */
  const noise = (x: number, y: number, across: number, down: number) => {
    const u = (x / w) * across, v = (y / h) * down, [a, b] = [Math.floor(u), Math.floor(v)];
    const ease = (t: number) => t * t * (3 - 2 * t), [s, t] = [ease(u - a), ease(v - b)];
    const at = (i: number, j: number) => spot((((a + i) % across) + across) % across, (((b + j) % down) + down) % down, across);
    return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
  };
  const c = texture.getContext(), image = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // Bending the noise with other noise makes curls.
    const bx = x + (noise(x, y, 6, 5) - 0.5) * 70, by = y + (noise(x + 200, y + 90, 6, 5) - 0.5) * 50;
    const thick = noise(bx, by, 4, 4) * 0.5 + noise(bx, by, 9, 8) * 0.27 + noise(bx, by, 20, 16) * 0.15 + noise(bx, by, 42, 32) * 0.08;
    const level = Math.max(0, Math.min(FOG_STEPS.length - 1.001, (thick - 0.36) * 15));
    const step = Math.floor(level) + (level % 1 > 0.62 + (DOTS[(y % 4) * 4 + (x % 4)] / 16) * 0.38 ? 1 : 0);
    const k = (y * w + x) * 4;
    image.data[k] = image.data[k + 1] = image.data[k + 2] = 205 + step * 10; // thick parts catch more light
    image.data[k + 3] = Math.round(FOG_STEPS[step] * 255);
  }
  c.putImageData(image, 0, 0);
  texture.refresh();
}

/** Slow drifting mist. `amount` goes from 0 to 1. Gives back a function that changes it slowly. */
export function addFog(scene: Phaser.Scene, amount: number, color = 0xb4ece0) {
  const layers = [[0, 22, 9, 1], [1, 23, -6, 1.25]].map(([seed, depth, speed, near]) => {
    drawFog(scene, `fog${seed}`, seed + 1);
    const fog = pin(scene.add.tileSprite(-4, -4, 490, 282, `fog${seed}`).setOrigin(0).setDepth(depth).setAlpha(amount).setTint(color));
    return { fog, speed, near };
  });
  // It hangs in the world and does not follow the player. The upper layer passes a little faster, as if closer.
  const move = () => {
    const { x, y } = cornerOf(scene.cameras.main), time = scene.time.now / 1000;
    for (const { fog, speed, near } of layers) fog.setTilePosition(Math.round(x * near + time * speed), Math.round(y * near + Math.sin(time * 0.2) * 5));
  };
  move();
  scene.events.on('prerender', move);
  scene.events.once('shutdown', () => scene.events.off('prerender', move));
  return (next: number) => void scene.tweens.add({ targets: layers.map(({ fog }) => fog), alpha: next, duration: 1200 });
}

const SMOKE = { size: 44, shapes: 4 };
/** From the dark underside to the light top. */
const SMOKE_COLORS = [[96, 88, 116], [130, 122, 150], [168, 160, 184], [204, 198, 214], [232, 228, 236]];

/** Torn, curling puffs of smoke, each one different. */
function drawSmoke(scene: Phaser.Scene) {
  if (scene.textures.exists('smoke')) return;
  const { size, shapes } = SMOKE, texture = scene.textures.createCanvas('smoke', size * shapes, size)!, c = texture.getContext(), image = c.createImageData(size * shapes, size);
  const spot = (x: number, y: number, n: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x: number, y: number, n: number) => {
    const [a, b] = [Math.floor(x), Math.floor(y)], ease = (t: number) => t * t * (3 - 2 * t), [s, t] = [ease(x - a), ease(y - b)];
    return (spot(a, b, n) * (1 - s) + spot(a + 1, b, n) * s) * (1 - t) + (spot(a, b + 1, n) * (1 - s) + spot(a + 1, b + 1, n) * s) * t;
  };
  for (let n = 0; n < shapes; n++) {
    const thick = (x: number, y: number) => {
      const bx = x + (noise(x / 9, y / 9, n + 9) - 0.5) * 13, by = y + (noise(x / 9 + 40, y / 9, n + 9) - 0.5) * 13;
      const far = Math.hypot((bx - size / 2) / (size * 0.44), (by - size / 2) / (size * 0.4));
      return 1 - far + (noise(bx / 8, by / 8, n) - 0.5) * 0.75 + (noise(bx / 3.5, by / 3.5, n + 5) - 0.5) * 0.3;
    };
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const here = thick(x, y) + (DOTS[(y % 4) * 4 + (x % 4)] / 16 - 0.5) * 0.06;
      if (here < 0.08) continue;
      const lit = (thick(x + 2, y + 3) - thick(x - 2, y - 3)) * 2.6 + 2.3 - (y / size - 0.5) * 1.4;
      const [r, g, b] = SMOKE_COLORS[Math.max(0, Math.min(4, Math.round(lit)))];
      image.data.set([r, g, b, here < 0.18 ? 70 : here < 0.3 ? 140 : 215], (y * size * shapes + n * size + x) * 4);
    }
  }
  c.putImageData(image, 0, 0);
  texture.refresh();
  for (let n = 0; n < shapes; n++) texture.add(n, 0, n * size, 0, size, size);
}

/** Thick smoke over one tile, always moving. Call the result to blow it away. */
export function addSmoke(scene: Phaser.Scene, x: number, y: number, depth: number) {
  drawSmoke(scene);
  const puffs = [[-4, 3, 0], [5, 1, 1], [-3, -8, 2], [4, -13, 3]].map(([dx, dy, shape], i) => {
    const puff = scene.add.image(x + dx, y + dy, 'smoke', (shape + ((x + y) >> 4)) % SMOKE.shapes).setDepth(depth + i * 0.0001).setAlpha(0.95).setFlipX((x >> 4) % 2 === 0);
    scene.tweens.add({ targets: puff, x: puff.x + (i % 2 ? 4 : -4), y: puff.y - 5, alpha: 0.7, duration: 1700 + i * 320, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return puff;
  });
  return () => puffs.forEach((puff, i) => {
    if (!puff.scene) return;
    scene.tweens.killTweensOf(puff);
    scene.tweens.add({ targets: puff, x: puff.x + (i % 2 ? 22 : -22), y: puff.y - 34, scale: 1.5, alpha: 0, duration: 700 + i * 90, onComplete: () => puff.destroy() });
  });
}

export function addGlow(scene: Phaser.Scene, x: number, y: number, strength = 1, scale = 1) {
  const glow = scene.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(27).setScale(scale).setAlpha(strength);
  scene.tweens.add({ targets: glow, scale: scale * 1.08, alpha: strength * 0.8, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

export function addFire(scene: Phaser.Scene, x: number, y: number, depth: number, strength = 1) {
  scene.add.sprite(x, y, 'fire').setDepth(depth).play('fire');
  addGlow(scene, x, y, strength);
}

/** Darkness with a bright circle in the middle. Keep it centered on the player. */
export function addDarkness(scene: Phaser.Scene) {
  return scene.add.image(0, 0, 'darkness').setDepth(25);
}

// The screen is multiplied by these colors, so dark things stay dark and light things turn blue.
const DAY = 0xffffff;
const DUSK = 0xf0a080;
const NIGHT = 0x5566cc;

/** A color over the whole screen for evening and night. */
export function addSky(scene: Phaser.Scene) {
  const sky = pin(scene.add.rectangle(-4, -4, 490, 282, DAY).setOrigin(0).setDepth(24).setBlendMode(Phaser.BlendModes.MULTIPLY));
  return {
    /** `dark` goes from 0 (day) to 1 (night). */
    set(dark: number, strength = 1) {
      const mix = (from: number, to: number, part: number) => {
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(from), Phaser.Display.Color.ValueToColor(to), 100, part * 100);
        return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
      };
      const color = dark < 0.4 ? mix(DAY, DUSK, dark / 0.4) : mix(DUSK, NIGHT, (dark - 0.4) / 0.6);
      sky.setFillStyle(mix(DAY, color, strength));
    },
  };
}
export type Sky = ReturnType<typeof addSky>;

/** Light that is only seen in the dark, such as windows. */
export function addNightLight(scene: Phaser.Scene, x: number, y: number, scale: number) {
  return scene.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(26).setScale(scale).setAlpha(0);
}

export type Mood = 'village' | 'forest' | 'cave' | 'swamp' | 'hidden' | 'mountain' | 'cloud' | 'tree' | 'sea' | 'coast' | 'coral' | 'roots' | 'temple';

/** Small things floating in the air: petals, leaves and fireflies, or cave dust. */
export function addAir(scene: Phaser.Scene, mood: Mood) {
  const drift = (tint: number[], extra: object) =>
    pin(scene.add.particles(0, 0, 'dust', {
      x: { min: -20, max: 500 }, y: { min: -10, max: 270 }, tint, lifespan: 6000, frequency: 420,
      alpha: { start: 0.9, end: 0 }, ...extra,
    }).setDepth(28));
  if (mood === 'village') drift([0xffd9e0, 0xfff6e0], { speedX: { min: -16, max: -6 }, speedY: { min: 5, max: 12 }, frequency: 700 });
  if (mood === 'forest') {
    drift([0xa3d86a, 0xd9c25a], { speedX: { min: -20, max: -8 }, speedY: { min: 10, max: 20 }, frequency: 650 });
    drift([0xf6ff9a], { speedX: { min: -8, max: 8 }, speedY: { min: -8, max: 4 }, lifespan: 3200, frequency: 380 });
  }
  if (mood === 'swamp') drift([0x7fffd4, 0xb8ffe0], { speedX: { min: -5, max: 5 }, speedY: { min: -10, max: -3 }, lifespan: 4000, frequency: 260 });
  if (mood === 'hidden') drift([0xffe9a0, 0xe2c8ff, 0xffffff], { speedX: { min: -5, max: 5 }, speedY: { min: -12, max: -4 }, lifespan: 4500, frequency: 150 });
  if (mood === 'mountain') drift([0xd8d4e0, 0xb8b0c4], { speedX: { min: -12, max: -4 }, speedY: { min: -8, max: 2 }, frequency: 300 });
  if (mood === 'cloud') drift([0xffffff, 0xe4eefa], { speedX: { min: 6, max: 18 }, speedY: { min: -3, max: 3 }, frequency: 260 });
  if (mood === 'tree') {
    drift([0xffb43c, 0xff7a3c], { speedX: { min: -6, max: 6 }, speedY: { min: -14, max: -4 }, lifespan: 4200, frequency: 260 });
    drift([0xe6ff9a], { speedX: { min: -8, max: 8 }, speedY: { min: -5, max: 5 }, frequency: 700 });
  }
  if (mood === 'sea' || mood === 'coast') drift([0xffffff, 0xd2f2fc], { speedX: { min: -26, max: -12 }, speedY: { min: -3, max: 4 }, scale: 0.7, frequency: 420 });
  if (mood === 'coral') drift([0x9cdce4, 0xd2f2fc], { speedX: { min: -3, max: 3 }, speedY: { min: -20, max: -8 }, frequency: 220 });
  if (mood === 'temple') drift([0xdce8ff, 0xfff2c0], { speedX: { min: -4, max: 4 }, speedY: { min: -9, max: -3 }, lifespan: 5000, frequency: 260 });
  if (mood === 'roots') drift([0x8fdcc4, 0xc8ff9a], { speedX: { min: -5, max: 5 }, speedY: { min: -9, max: -2 }, lifespan: 4500, frequency: 300 });
  if (mood === 'cave') drift([0xb9a8e6], { speedX: { min: -4, max: 4 }, speedY: { min: -7, max: -2 }, scale: 0.5, frequency: 500 });
}
