import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AREAS } from '../src/data/areas';
import { BURROWS } from '../src/data/burrows';
import { FORGE } from '../src/data/charms';
import { CHESTS } from '../src/data/text';
import { WEAPONS } from '../src/data/weapons';
import { makeWorld, type TiledMap } from '../src/systems/worldgen';

const file = (area: string) => JSON.parse(readFileSync(`public/assets/maps/${area}.tmj`, 'utf8')) as TiledMap;
const things = (map: TiledMap) => map.layers.find((l) => l.name === 'things')!.objects!;

describe('burrows', () => {
  it('are all in every forest, with a way in and out', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const all = things(makeWorld(seed, file('swamp')));
      for (const { area } of BURROWS) {
        expect(all.filter((o) => o.name === `to-${area}`).length, `seed ${seed} ${area}`).toBe(1);
        expect(all.some((o) => o.type === 'point' && o.name === `from-${area}`)).toBe(true);
      }
    }
  });
  it('each hide one star iron, and there is enough for every weapon', () => {
    expect(BURROWS.map((b) => b.area).sort()).toEqual(Object.keys(AREAS).filter((a) => a.startsWith('lungga-')).sort());
    const chests = BURROWS.map(({ area }) => things(file(area)).filter((o) => o.type === 'chest').map((o) => o.name));
    for (const [name, ...more] of chests) { expect(more).toEqual([]); expect(CHESTS[name].item).toBe('star-iron'); }
    const each = FORGE.reduce((sum, step) => sum + (step.needs['star-iron'] ?? 0), 0);
    expect(BURROWS.length).toBe(each * Object.keys(WEAPONS).length);
  });
});
