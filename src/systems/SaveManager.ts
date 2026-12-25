import { AREAS } from '../data/areas';
import { GameState, type SaveData } from './GameState';

const KEY = 'folklore-rpg-save';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

function isValid(d: Partial<SaveData> | null): d is SaveData {
  const isNumber = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
  return (
    !!d && d.version === 1 && !!d.area && Object.hasOwn(AREAS, d.area) &&
    isNumber(d.hp) && isNumber(d.maxHp) && d.hp! > 0 && d.hp! <= d.maxHp! &&
    Array.isArray(d.flags) &&
    (d.position === null || (isNumber(d.position?.x) && isNumber(d.position?.y)))
  );
}

/** Returns the saved game, or null if there is none or it is damaged. */
export function load(store: Store): SaveData | null {
  try {
    const data = JSON.parse(store.getItem(KEY) ?? 'null');
    return isValid(data) ? data : null;
  } catch {
    return null;
  }
}

/** Returns false if the browser blocks saving (for example, in private mode). */
export function save(store: Store, data: SaveData): boolean {
  try {
    store.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** The game being played now, shared by all scenes. */
export const session = {
  state: new GameState(),
  save() {
    return save(localStorage, session.state.data);
  },
};
