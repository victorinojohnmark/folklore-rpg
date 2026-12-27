// Draws one monster, or the hero: node draw.mjs <name> <folder>
import { drawHeroSheet } from './hero.mjs';
import { drawSheet, MONSTERS } from './monsters.mjs';
const [, , name, folder] = process.argv, file = `${folder}/${name}.png`;
if (name === 'hero') drawHeroSheet(new URL('../../preview/old-game/sprites/player.png', import.meta.url)).save(file);
else drawSheet(MONSTERS[name]).save(file, MONSTERS[name].colors ?? 48);
