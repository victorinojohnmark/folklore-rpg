import * as Phaser from 'phaser';

/** Makes the soft light and shadow pictures once, at the start. */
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
  draw('soft-shadow', 42, 14, (c) => {
    c.fillStyle = '#10142c';
    for (const [k, a] of [[1.3, 0.16], [1, 0.24]]) { c.globalAlpha = a; c.beginPath(); c.ellipse(21, 7, 16 * k, 16 * k * 0.3, 0, 0, Math.PI * 2); c.fill(); }
  });
}

/** A small pattern of dots that mixes two steps at their edge, as in old games. */
const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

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
