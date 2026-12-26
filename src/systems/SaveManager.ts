import { AREAS } from '../data/areas';
import { BAGS, CHARMS, FORGE } from '../data/charms';
import { CLOTHS } from '../data/cloths';
import { ITEMS } from '../data/items';
import { WEAPONS } from '../data/weapons';
import { isWorld } from './exploration';
import { guessMet } from './memory';
import { GameState, newGame, type SaveData } from './GameState';

const KEY = 'folklore-rpg-save';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

function isValid(d: Partial<SaveData> | null): d is SaveData {
  const isNumber = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
  return (
    !!d && d.version === 1 && !!d.area && Object.hasOwn(AREAS, d.area) &&
    isNumber(d.hp) && isNumber(d.maxHp) && d.hp! > 0 && d.hp! <= d.maxHp! &&
    Array.isArray(d.flags) && Array.isArray(d.picked) && isItems(d.bag) && isItems(d.storage) &&
    isNumber(d.time) && d.time! >= 0 && d.time! < 24 &&
    Number.isInteger(d.loops) && d.loops! >= 0 && Number.isInteger(d.chapter) &&
    Number.isInteger(d.coins) && d.coins! >= 0 && !!d.weapon && Object.hasOwn(WEAPONS, d.weapon) &&
    !!d.weapons && Object.entries(d.weapons).every(([id, n]) => Object.hasOwn(WEAPONS, id) && isNumber(n)) &&
    !!d.forged && Object.entries(d.forged).every(([id, n]) => Object.hasOwn(WEAPONS, id) && Number.isInteger(n) && n! >= 0 && n! <= FORGE.length) &&
    Array.isArray(d.charms) && d.charms.every((id) => Object.hasOwn(CHARMS, id)) && (d.charm === null || d.charms.includes(d.charm!)) &&
    Array.isArray(d.cloths) && d.cloths.every((id) => Object.hasOwn(CLOTHS, id)) && (d.cloth === null || d.cloths.includes(d.cloth!)) &&
    Number.isInteger(d.bagSize) && !!BAGS[d.bagSize!] &&
    [d.world, d.mountain, d.sea, d.coast].every((land) => land === null || isWorld(land)) &&
    (d.position === null || (isNumber(d.position?.x) && isNumber(d.position?.y)))
  );
}

const isItems = (items: unknown) =>
  !!items && typeof items === 'object' &&
  Object.entries(items).every(([id, n]) => Object.hasOwn(ITEMS, id) && Number.isInteger(n) && n > 0);

/** Returns the saved game, or null if there is none or it is damaged. */
export function load(store: Store): SaveData | null {
  try {
    const saved = JSON.parse(store.getItem(KEY) ?? 'null');
    if (!saved) return null;
    const data = { ...newGame(), ...saved }; // older saves have no bag yet
    if (!isValid(data)) return null;
    if (saved.loops === undefined) data.flags = [...data.flags, ...guessMet(data.flags)];
    // Saves from before the large forest. The swamp was its own map then.
    if (data.area === 'swamp') Object.assign(data, { area: 'forest', world: null });
    if (data.area === 'forest' && !data.world) data.position = null;
    return data;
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
