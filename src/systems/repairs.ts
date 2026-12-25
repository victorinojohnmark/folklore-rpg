import { REPAIRS, RIDES, type RepairId } from '../data/repairs';
import type { GameState } from './GameState';

const ALL = Object.keys(REPAIRS) as RepairId[];
export const isFixed = (state: GameState, id: RepairId) => state.has(`fixed-${id}`);

/** Pays for a repair. 'all' means it was the last one, which gives one more heart. */
export function repair(state: GameState, id: RepairId): 'no' | 'done' | 'all' {
  const { price } = REPAIRS[id];
  if (isFixed(state, id) || state.data.coins < price) return 'no';
  state.data.coins -= price;
  state.set(`fixed-${id}`);
  if (!ALL.every((one) => isFixed(state, one))) return 'done';
  state.addHeart();
  return 'all';
}

/** The places the kalesa can go to now. */
export const ridesFor = (state: GameState) => RIDES.filter(({ when }) => state.has(when));
