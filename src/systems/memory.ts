import type { Speaker } from '../data/text';
import type { GameState } from './GameState';

/** Flags of what villagers know in this morning. They are gone when the moon turns back. */
const KNOWS = 'knows-';

/** The moon turns everything back to the same morning: people forget. The player keeps all they have. */
export function turnBack(state: GameState) {
  state.data.loops++;
  state.data.flags = state.data.flags.filter((flag) => !flag.startsWith(KNOWS));
}

/**
 * What a villager says before their usual talk. They may have forgotten the player since the last morning,
 * or a Moon Stone may have just given their memories back. The usual talk always follows, so the story never stops.
 */
export function greeting(state: GameState, id: string, { forgets, remembers, recalls }: Speaker): string[] {
  if (!state.has(`met-before-${id}`)) return [];
  if (remembers && state.has(remembers)) return recalls && state.has(`forgot-${id}`) && !state.has(`recalls-${id}`) ? recalls : [];
  if (!forgets || state.has(KNOWS + id)) return [];
  return forgets[(state.data.loops - 1 + forgets.length) % forgets.length];
}

/** Older saves do not say who the player met, but the story does. */
export function guessMet(flags: string[]) {
  const met = { 'quest-started': 'aling-rosa', 'mountain-started': 'apo-ines', 'boat-ready': 'mang-tomas', 'coast-started': 'lolo-isko' };
  return Object.entries(met).filter(([flag]) => flags.includes(flag)).flatMap(([, id]) => [`met-before-${id}`, KNOWS + id]);
}

/** Call after talking to a villager. */
export function nowKnows(state: GameState, id: string, { forgets, remembers }: Speaker) {
  const back = !!remembers && state.has(remembers);
  if (forgets && !back && state.has(`met-before-${id}`) && !state.has(KNOWS + id)) state.set(`forgot-${id}`); // the player saw it happen
  state.set(`met-before-${id}`);
  state.set(KNOWS + id);
  if (back) state.set(`recalls-${id}`);
}
