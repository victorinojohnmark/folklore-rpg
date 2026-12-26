import { PROMISES, type PromiseQuest, type Step } from '../data/promises';
import { songFlag } from '../data/songs';
import { takeOne } from './bag';
import type { GameState } from './GameState';

const flag = (id: string, step: number) => `promise-${id}-${step}`;
/** How many steps are finished. */
export const stepsDone = (state: GameState, { id, steps }: PromiseQuest) => steps.filter((_, i) => state.has(flag(id, i + 1))).length;

export interface Turn { quest: PromiseQuest; step: Step; number: number }
/** What this villager can do for a promise right now, if anything. */
export function turnFor(state: GameState, who: string): Turn | null {
  const { time, bag } = state.data;
  for (const quest of PROMISES) {
    if (!state.has(quest.when) || (quest.also && !state.has(quest.also))) continue;
    const number = stepsDone(state, quest), step = quest.steps[number];
    if (!step || step.who !== who) continue;
    if (step.hours && (time < step.hours[0] || time >= step.hours[1])) continue;
    if (step.needs && !bag[step.needs]) continue;
    return { quest, step, number };
  }
  return null;
}

/** Finishes a step: takes what it needs and gives the reward. Safe to call twice. */
export function finish(state: GameState, { quest, step, number }: Turn): boolean {
  if (state.has(flag(quest.id, number + 1))) return false;
  if (step.needs) takeOne(state.data.bag, step.needs);
  state.set(flag(quest.id, number + 1));
  state.data.coins += step.coins ?? 0;
  if (step.heart) state.addHeart();
  if (step.teaches) state.set(songFlag(step.teaches));
  return true;
}

/** Promises the player has made, for the journal. */
export const promisesMade = (state: GameState) => PROMISES.flatMap((quest) => {
  const done = stepsDone(state, quest);
  return done ? [{ name: quest.name, kept: done === quest.steps.length, hint: quest.steps[done - 1].hint ?? 'You kept this promise.' }] : [];
});
