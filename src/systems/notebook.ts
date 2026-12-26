import { BATTLES } from '../data/battles';
import { ENEMIES } from '../data/enemies';
import { NOTEBOOK } from '../data/notebook';
import type { GameState } from './GameState';

const beat = (sprite: string) => `beat-${sprite}`;
const spritesIn = (battle: string) => BATTLES[battle].enemies.map((id) => ENEMIES[id].sprite);

/** Remembers who was in a fight that the player won. Returns the names of new pages. */
export function noteWin(state: GameState, battle: string): string[] {
  const before = pagesKnown(state);
  for (const sprite of spritesIn(battle)) state.set(beat(sprite));
  return pagesKnown(state).filter((page) => !before.includes(page)).map((page) => page.name);
}

/** Older saves only remember the fixed fights, so those count too. */
export function pagesKnown(state: GameState) {
  const won = new Set(Object.keys(BATTLES).filter((id) => state.has(`won-${id}`)).flatMap(spritesIn));
  return NOTEBOOK.filter(({ beat: sprite, when }) => (sprite && (won.has(sprite) || state.has(beat(sprite)))) || (when && state.has(when)));
}
