import * as Phaser from 'phaser';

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
  draw('dust', 2, 2, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 2, 2);
  });
}

/** Slow drifting fog. `amount` goes from 0 to 1. Gives back a function that changes it slowly. */
export function addFog(scene: Phaser.Scene, amount: number) {
  const layers: Phaser.GameObjects.TileSprite[] = [];
  const set = (next: number) => void scene.tweens.add({ targets: layers, alpha: next, duration: 1200 });
  if (!scene.textures.exists('fog')) {
    const size = 256;
    const texture = scene.textures.createCanvas('fog', size, size);
    if (!texture) return set;
    const c = texture.getContext();
    c.fillStyle = 'rgba(170,225,215,0.13)';
    for (let i = 0; i < 26; i++) {
      const [x, y, rx, ry] = [(i * 97) % size, (i * 61) % size, 34 + ((i * 13) % 34), 8 + ((i * 7) % 12)];
      // Draw past each edge too, so the picture repeats without a line.
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        c.beginPath();
        c.ellipse(x + ox, y + oy, rx, ry, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    texture.refresh();
  }
  for (const [speed, depth] of [[9000, 22], [14000, 23]]) {
    const fog = scene.add.tileSprite(-4, -4, 490, 282, 'fog').setOrigin(0).setScrollFactor(0).setDepth(depth).setAlpha(amount);
    layers.push(fog);
    scene.tweens.add({ targets: fog, tilePositionX: depth === 22 ? 256 : -256, duration: speed * 2, repeat: -1 });
  }
  return set;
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
  const sky = scene.add.rectangle(-4, -4, 490, 282, DAY).setOrigin(0).setScrollFactor(0).setDepth(24).setBlendMode(Phaser.BlendModes.MULTIPLY);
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

export type Mood = 'village' | 'forest' | 'cave' | 'swamp' | 'hidden' | 'mountain' | 'tree' | 'sea' | 'coast' | 'coral' | 'roots' | 'temple';

/** Small things floating in the air: petals, leaves and fireflies, or cave dust. */
export function addAir(scene: Phaser.Scene, mood: Mood) {
  const drift = (tint: number[], extra: object) =>
    scene.add.particles(0, 0, 'dust', {
      x: { min: -20, max: 500 }, y: { min: -10, max: 270 }, tint, lifespan: 6000, frequency: 420,
      alpha: { start: 0.9, end: 0 }, ...extra,
    }).setScrollFactor(0).setDepth(28);
  if (mood === 'village') drift([0xffd9e0, 0xfff6e0], { speedX: { min: -16, max: -6 }, speedY: { min: 5, max: 12 }, frequency: 700 });
  if (mood === 'forest') {
    drift([0xa3d86a, 0xd9c25a], { speedX: { min: -20, max: -8 }, speedY: { min: 10, max: 20 }, frequency: 650 });
    drift([0xf6ff9a], { speedX: { min: -8, max: 8 }, speedY: { min: -8, max: 4 }, lifespan: 3200, frequency: 380 });
  }
  if (mood === 'swamp') drift([0x7fffd4, 0xb8ffe0], { speedX: { min: -5, max: 5 }, speedY: { min: -10, max: -3 }, lifespan: 4000, frequency: 260 });
  if (mood === 'hidden') drift([0xffe9a0, 0xe2c8ff, 0xffffff], { speedX: { min: -5, max: 5 }, speedY: { min: -12, max: -4 }, lifespan: 4500, frequency: 150 });
  if (mood === 'mountain') drift([0xd8d4e0, 0xb8b0c4], { speedX: { min: -12, max: -4 }, speedY: { min: -8, max: 2 }, frequency: 300 });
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
