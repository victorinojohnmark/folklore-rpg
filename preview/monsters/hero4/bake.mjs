// Draws the hero with the salakot: node hero4/bake.mjs [file]
import { drawHeroSheet } from './hero.mjs';
const file = process.argv[2] ?? new URL('./hero.png', import.meta.url).pathname;
drawHeroSheet(new URL('../../../preview/old-game/sprites/player.png', import.meta.url)).save(file);
