/** Real time for one hour in the game. A full day is 8 minutes. */
export const HOUR_MS = 20_000;
export const MORNING = 6;
const NIGHT_START = 19;
const NIGHT_END = 5;
/** Fully dark. The Song of the Moon brings the player here. */
export const NIGHTFALL = 19.5;

export const isNight = (hour: number) => hour >= NIGHT_START || hour < NIGHT_END;

export const addTime = (hour: number, ms: number) => (hour + ms / HOUR_MS) % 24;

/** How dark it is: 0 in the day, 1 at night, changing slowly in between. */
export function darknessAt(hour: number): number {
  const ramp = (from: number, to: number) => Math.max(0, Math.min(1, (hour - from) / (to - from)));
  return hour < 12 ? 1 - ramp(4, 6) : ramp(17.5, 19.5);
}

/** For the sun and moon picture: how many eighths of this day or night are left, from 8 down to 1. */
export function timeLeft(hour: number): { night: boolean; eighths: number } {
  const night = isNight(hour);
  const [start, end] = night ? [NIGHT_START, NIGHT_END + 24] : [NIGHT_END, NIGHT_START];
  const now = night && hour < NIGHT_END ? hour + 24 : hour;
  return { night, eighths: Math.max(1, Math.ceil(((end - now) / (end - start)) * 8)) };
}
