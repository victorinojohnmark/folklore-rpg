// Turns the approved pictures in preview/ into sheets for the game: node tools/new-art.mjs [people] ...
import { mkdirSync, statSync, readdirSync } from 'node:fs';
import { CLIPS } from '../preview/monsters/hero6/moves.mjs';
import { PEOPLE } from '../preview/village/folk/people.mjs';
import { KIND } from '../preview/monsters/weapons/places.mjs';
import { MAPS } from '../preview/monsters/weapons/weapons.mjs';
import { cut, open, pack } from './pack.mjs';

const from = (p) => new URL(`../preview/${p}`, import.meta.url).pathname, out = (p) => { const path = new URL(`../public/assets/art/${p}`, import.meta.url).pathname; mkdirSync(path.replace(/[^/]+$/, ''), { recursive: true }); return path; };
const WEAPONS = ['sword', 'bamboo-spear', 'iron-bolo', 'kampilan'];
const JOBS = {
  /** The hero with each weapon. He looks left in a mirror, so only three ways are kept. */
  hero() {
    for (const weapon of WEAPONS) {
      const all = open(from(`monsters/hero6/hero${weapon === 'sword' ? '' : `-${weapon}`}.png`)), pieces = [];
      [['down', 0], ['side', 2], ['up', 3]].forEach(([way, row]) => { let col = 0; for (const [clip, n] of Object.entries(CLIPS)) for (let i = 0; i < n; i++) pieces.push([`${way}-${clip}-${i}`, [cut(all, col++ * 176, row * 176, 176, 176)]]); });
      console.log('hero', weapon, ...pack(out(`people/hero-${weapon}`), pieces));
    }
    const sheet = open(from('monsters/weapons/weapons.png'), { pink: true }), pieces = [];
    for (const [key, [x, y]] of Object.entries(MAPS.weapons.slots)) { const [kind, n] = key.split('|'), [w, u, d] = KIND[kind].box; if (kind === 'trail') pieces.push([`${WEAPONS[n >> 2]}-${n & 3}`, [cut(sheet, x, y, w * 2, u + d)]]); if (kind === 'arms') pieces.push([WEAPONS[+n + 1], [cut(sheet, x, y, w * 2, u + d)]]); }
    console.log('weapons', ...pack(out('people/weapons'), pieces));
  },
  people() {
    for (const id of Object.keys(PEOPLE)) { const all = open(from(`village/folk/${id}.png`)), pieces = []; ['front', 'back'].forEach((way, row) => { for (let i = 0; i < 24; i++) pieces.push([`${way}-${['idle', 'walk', 'act'][i >> 3]}-${i & 7}`, [cut(all, i * 160, row * 160, 160, 160)]]); }); console.log(id, ...pack(out(`people/${id}`), pieces)); }
  },
};
const wanted = process.argv.slice(2); for (const [name, job] of Object.entries(JOBS)) if (!wanted.length || wanted.includes(name)) job();
const size = (dir) => readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(`${dir}/${e.name}`) : statSync(`${dir}/${e.name}`).size), 0); console.log('all new art:', (size(out('')) / 1e6).toFixed(1), 'MB');
