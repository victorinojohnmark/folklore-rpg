// The floor of the forest, made from the painter's colors. A new forest comes with every trip, so the floor is put together here, one small square at a time.
import { TILE as T } from '../../src/data/tiles';
import { CHIP, CHIPS } from './forest.mjs';
export interface World { w: number; h: number; ground: number[]; solid: number[]; swamp: { x: number; y: number } }
export type Pic = [HTMLCanvasElement, HTMLCanvasElement];
export const SIZE = 128, SWAMP = { w: 768, h: 576 };
const hash = (x: number, y: number, n: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(n, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x: number, y: number, size: number, n: number) => { const u = x / size, v = y / size, a = Math.floor(u), b = Math.floor(v), s = (t: number) => t * t * (3 - 2 * t), p = s(u - a), q = s(v - b); return (hash(a, b, n) * (1 - p) + hash(a + 1, b, n) * p) * (1 - q) + (hash(a, b + 1, n) * (1 - p) + hash(a + 1, b + 1, n) * p) * q; };
const kinds = (...t: number[]) => new Set(t), SETS = { meadow: kinds(T.grass, T.grass2, T.flowers, T.rice), road: kinds(T.path, T.path2, T.bridge, T.caveDoor), water: kinds(T.water, T.bridge), sand: kinds(T.sand), rice: kinds(T.rice), tall: kinds(T.tallGrass), bog: kinds(T.bog, T.bog2, T.bog3) };
type Name = keyof typeof SETS; const NAMES = Object.keys(SETS) as Name[], [GRASS, LEAF, DEEP, DIRT, SAND, WATER, BOG] = CHIPS.map((_, i) => i * 8);
/** How strong each tile near a dot counts, for all 16 x 16 dots of a tile. */
const WEIGHT = Array.from({ length: 256 }, (_, i) => { const out: number[] = []; let all = 0; for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) { const w = Math.max(0, 1 - Math.hypot((i % 16) + 0.5 - k * 16 - 8, (i >> 4) + 0.5 - j * 16 - 8) / 21) ** 1.5; out.push(w); all += w; } return out.map((w) => w / all); });
/** Every small thing the floor can have, by name. */
export type Decals = Record<string, Pic[]>;

export function floorOf(world: World, chips: [ImageData, ImageData], decals: Decals, swamp: [ImageData, ImageData], shadows: (x: number, y: number) => [number, number, number][], lamps: [number, number, number][]) {
  const { w, h, ground } = world, bits = new Uint8Array(w * h); ground.forEach((t, i) => NAMES.forEach((n, k) => { if (SETS[n].has(t)) bits[i] |= 1 << k; }));
  const color = chips.map((c) => Array.from({ length: CHIPS.length * 8 }, (_, i) => { const k = ((Math.floor(i / 8) * CHIP + CHIP / 2) * c.width + (i % 8) * CHIP + CHIP / 2) * 4; return [c.data[k], c.data[k + 1], c.data[k + 2]]; }));
  /** Above 0 is inside, for all kinds of ground at once. */
  const inside = (x: number, y: number, out: Float32Array | number[]) => { const X = Math.max(0, Math.min(w * 16 - 1, Math.round(x))), Y = Math.max(0, Math.min(h * 16 - 1, Math.round(y))), tx = X >> 4, ty = Y >> 4, weight = WEIGHT[(Y & 15) * 16 + (X & 15)]; for (let k = 0; k < NAMES.length; k++) out[k] = -13; let i = 0; for (let j = ty - 2; j <= ty + 2; j++) for (let q = tx - 2; q <= tx + 2; q++, i++) { const v = weight[i]; if (!v) continue; const b = bits[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, q))]; if (b) for (let k = 0; k < NAMES.length; k++) if (b & (1 << k)) out[k] += v * 26; } };
  const bend = (x: number, y: number, s: number) => (noise(x, y, 60, s) - 0.5) * 11 + (noise(x, y, 24, s + 5) - 0.5) * 8, fine = (x: number, y: number) => (noise(x, y, 11, 23) - 0.5) * 7 + (noise(x, y, 4, 24) - 0.5) * 3.5;
  const at: Record<string, number> = {}, one = new Float32Array(NAMES.length); /** The ground under one dot. */
  const read = (x: number, y: number) => { inside(x + bend(x, y, 1), y + bend(x, y, 2), one); const f = fine(x, y); NAMES.forEach((n, k) => { at[n] = one[k] + f; }); return at; };
  const inSwamp = (x: number, y: number) => { const a = x - world.swamp.x, b = y - world.swamp.y; if (a < 0 || b < 0 || a >= SWAMP.w || b >= SWAMP.h) return false; if (a > 356 && a < 412 && b < 40) return true; return Math.min(a, b, SWAMP.w - a, SWAMP.h - b) > 2 + noise(x, y, 26, 91) * 26 + noise(x, y, 7, 92) * 6; };

  /** Paints one square, a few rows at a time, so walking stays smooth. */
  function* square(cx: number, cy: number): Generator<void, Pic> {
    const made = [0, 1].map(() => { const s = document.createElement('canvas'); s.width = s.height = SIZE; return s; }) as Pic, pens = made.map((s) => s.getContext('2d')!), data = pens.map((p) => p.createImageData(SIZE, SIZE)), X0 = cx * SIZE, Y0 = cy * SIZE;
    const step = 4, n = SIZE / step + 1, F = NAMES.length, grid = new Float32Array(n * n * F), wide = new Float32Array(n * n * 3);
    for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const x = X0 + i * step, y = Y0 + j * step, k = j * n + i; inside(x + bend(x, y, 1), y + bend(x, y, 2), grid.subarray(k * F, k * F + F)); wide[k * 3] = noise(x, y * 1.5, 64, 10) * 0.62; wide[k * 3 + 1] = noise(x, y * 1.4, 19, 11) * 0.26; wide[k * 3 + 2] = noise(x + bend(x, y, 31) * 2.4, y + bend(x, y, 41) * 2.4, 48, 15); } if (j % 8 === 7) yield; }
    const near = lamps.filter(([x, y, r]) => x > X0 - r && x < X0 + SIZE + r && y > Y0 - r && y < Y0 + SIZE + r), v = new Float32Array(F);
    for (let y = 0; y < SIZE; y++) {
      if (y % 12 === 11) yield; const gy = (y / step) | 0, q = y / step - gy;
      for (let x = 0; x < SIZE; x++) {
        const X = X0 + x, Y = Y0 + y, gx = (x / step) | 0, p = x / step - gx, a = gy * n + gx, w00 = (1 - p) * (1 - q), w10 = p * (1 - q), w01 = (1 - p) * q, w11 = p * q, mix = (from: Float32Array, size: number, k: number) => from[a * size + k] * w00 + from[(a + 1) * size + k] * w10 + from[(a + n) * size + k] * w01 + from[(a + n + 1) * size + k] * w11, k4 = (y * SIZE + x) * 4;
        if (inSwamp(X, Y)) { const s = ((Y - world.swamp.y) * SWAMP.w + X - world.swamp.x) * 4; for (const i of [0, 1]) for (let c = 0; c < 4; c++) data[i].data[k4 + c] = swamp[i].data[s + c]; continue; }
        const f = fine(X, Y), grain = noise(X, Y, 3, 12) * 0.12, big = mix(wide, 3, 0), mid = mix(wide, 3, 1), spots = mix(wide, 3, 2) + f * 0.012, soft = big + mid + grain, small = soft - big * 0.6 + (noise(X, Y * 1.5, 26, 20) - 0.12) * 0.37, tone = (s: number, e: number) => (s > 0.5 + e ? 1 : s < 0.5 - e ? -1 : 0);
        for (let k = 0; k < F; k++) v[k] = mix(grid, F, k) + f; const [meadow, road, water, sand, rice, tall, bog] = v; let c = GRASS + 2 + tone(soft, 0.1);
        if (meadow > 0) c = GRASS + 3 + tone(soft, 0.12); else if (spots > 0.6) c = (spots > 0.74 ? DEEP + 3 : LEAF + 2) + tone(small, 0.14); else if (tall > 1) c = GRASS + 3 - (small < 0.44 ? 1 : 0);
        if (road > 0) c = DIRT + (road > 7 ? 4 : road > 2.4 ? 3 : 2) + (road > 2.4 ? tone(small, 0.15) : 0); if (sand > -1) c = sand > 1.6 ? SAND + 4 + tone(small, 0.14) : DIRT + 2;
        if (rice > -5) { const rowWall = rice < 1.5; c = rice < -3 ? DIRT + 1 : rowWall ? DIRT + 3 + tone(small, 0.13) : rice < 3 ? DIRT + 1 : WATER + 3 + tone(small, 0.12); }
        if (water > -5) c = water < -1.8 ? DIRT + 1 + (small > 0.6 ? 1 : 0) : water < 0 ? DIRT : water < 2 ? WATER + 5 : (water < 5 ? WATER + 4 : water < 9 ? WATER + 3 : WATER + 2) + tone(small, 0.13); if (water > 5 && Math.abs(noise(X * 0.42, Y * 1.7, 13, 81) - 0.5) < 0.016) c = WATER + 5;
        if (bog > -5) c = bog < -1.8 ? DIRT + 1 : bog < 0 ? DIRT : bog < 2 ? BOG + 5 : bog < 6 ? BOG + 3 + tone(small, 0.13) : BOG + 2 + tone(soft, 0.12);
        for (const i of [0, 1]) { const [r, g, b] = color[i][c]; data[i].data[k4] = r; data[i].data[k4 + 1] = g; data[i].data[k4 + 2] = b; data[i].data[k4 + 3] = 255; }
        for (const [lx, ly, r] of near) { const d = Math.hypot(X - lx, (Y - ly) * 1.6) / r; if (d < 1) { const e = 1 + (Math.ceil((1 - d) * 7) / 7) ** 1.4 * 1.1; data[1].data[k4] *= e * 1.12; data[1].data[k4 + 1] *= e; data[1].data[k4 + 2] *= 1 + (e - 1) * 0.35; } }
      }
    }
    yield; pens.forEach((p, i) => p.putImageData(data[i], 0, 0));
    const stamp = (kind: string, i: number, x: number, y: number) => { const all = decals[kind], pic = all[i % all.length]; pens.forEach((p, k) => p.drawImage(pic[k], Math.round(x) - X0 - (pic[k].width >> 1), Math.round(y) - Y0 - UP[kind])); };
    // Bridges first, then what grows and lies on the ground.
    const tile = (tx: number, ty: number) => (tx < 0 || ty < 0 || tx >= w || ty >= h ? 0 : ground[ty * w + tx]), wet = (tx: number, ty: number) => tile(tx, ty) === T.water, run = (tx: number, ty: number, dx: number, dy: number) => { let k = 0; for (const s of [1, -1]) for (let i = 1; i < 12 && (tile(tx + dx * i * s, ty + dy * i * s) === T.bridge); i++) k++; return k; };
    for (let ty = (Y0 >> 4) - 1; ty <= (Y0 + SIZE) >> 4; ty++) for (let tx = (X0 >> 4) - 1; tx <= (X0 + SIZE) >> 4; tx++) { if (tile(tx, ty) !== T.bridge) continue; const across = run(tx, ty, 1, 0) >= run(tx, ty, 0, 1), px = tx * 16 - X0, py = ty * 16 - Y0; for (const p of pens) { p.fillStyle = 'rgba(4,8,20,.5)'; if (wet(tx, ty + 1)) p.fillRect(px, py + 16, 16, 5); } stamp('plank', (across ? 0 : 2) + (hash(tx, ty, 6) > 0.5 ? 1 : 0), tx * 16 + 8, ty * 16 + 8); }
    for (let ty = (Y0 >> 4) - 1; ty <= (Y0 + SIZE) >> 4; ty++) for (let tx = (X0 >> 4) - 1; tx <= (X0 + SIZE) >> 4; tx++) { if (tile(tx, ty) !== T.bridge) continue; const px = tx * 16 - X0, py = ty * 16 - Y0, dirt = color.map((c) => c[DIRT + 1]), wood = color.map((c) => c[DIRT + 5]); pens.forEach((p, i) => { const line = (x: number, y: number, a: number, b: number) => { p.fillStyle = `rgb(${dirt[i]})`; p.fillRect(x, y + 1, a, b); p.fillStyle = `rgb(${wood[i]})`; p.fillRect(x, y, a, b - 1); }; if (wet(tx, ty - 1)) line(px, py - 1, 16, 3); if (wet(tx, ty + 1)) line(px, py + 14, 16, 3); if (wet(tx - 1, ty)) line(px - 1, py, 3, 16); if (wet(tx + 1, ty)) line(px + 14, py, 3, 16); }); }
    const cell = 11; for (let j = Math.floor(Y0 / cell) - 1; j <= (Y0 + SIZE) / cell + 1; j++) { if (j % 4 === 0) yield; for (let i = Math.floor(X0 / cell) - 1; i <= (X0 + SIZE) / cell + 1; i++) {
      const x = (i + hash(i, j, 1)) * cell, y = (j + hash(i, j, 2) * 0.9) * cell, luck = hash(i, j, 3), pick = Math.floor(hash(i, j, 4) * 97); if (inSwamp(x, y)) continue; const { meadow, road, water, sand, rice, tall, bog } = read(x, y), land = road < -0.5 && water < -5 && sand < -2 && rice < -6 && bog < -5;
      if (rice > 5.5) { stamp('paddy', pick, x, y); if (luck > 0.4) stamp('paddy', pick + 1, x + 5, y + 3); } else if (land) { const edge = road > -7; if (luck < (edge ? 0.62 : noise(x, y, 50, 40) > 0.5 ? 0.5 : 0.14)) stamp('tuft', meadow > 0 && pick % 3 ? 11 + (pick % 3) : pick % 7 === 0 ? 8 + (pick % 3) : pick % 8, x, y); else if (luck > 0.975) stamp('specks', pick, x, y); else if (luck > 0.93) stamp('litter', pick, x, y); else if (luck > 0.915) stamp('twig', pick, x, y); }
      else if (road > -3 && road < 5 && water < -2 && luck < 0.34) stamp('pebble', pick, x, y); else if (road > 5 && water < -3 && luck > 0.955) stamp(pick % 3 ? 'litter' : 'pebble', pick, x, y); else if (water > -6 && water < -1 && luck < 0.4 && road < -4) stamp('pebble', pick, x, y); else if (water > 7 && road < -6 && luck > 0.968 && noise(x, y, 70, 44) > 0.5) stamp('lily', pick, x, y); else if (sand > 2 && luck > 0.96) stamp('pebble', pick * 2, x, y); else if (bog > 5 && luck > 0.96) stamp('lily', pick, x, y);
    } }
    const shade = document.createElement('canvas'); shade.width = shade.height = SIZE; const sc = shade.getContext('2d')!; sc.fillStyle = '#060a1c'; for (const [x, y, r] of shadows(X0 + SIZE / 2, Y0 + SIZE / 2)) { sc.beginPath(); sc.ellipse(x + r * 0.16 - X0, y + r * 0.05 - Y0, r, r * 0.32, 0.06, 0, 7); sc.fill(); } pens.forEach((p, i) => { p.globalAlpha = i ? 0.42 : 0.36; p.drawImage(shade, 0, 0); p.globalAlpha = 1; });
    return made;
  }
  return { square, read, inSwamp };
}
const UP: Record<string, number> = { tuft: 14, pebble: 6, litter: 6, specks: 8, twig: 6, paddy: 14, lily: 9, plank: 10 };
