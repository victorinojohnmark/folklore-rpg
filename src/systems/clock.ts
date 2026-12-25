/** Real time for one hour in the game. A full day is 8 minutes. */
export const HOUR_MS = 20_000;
export const MORNING = 6;
const NIGHT_START = 19;
const NIGHT_END = 5;

export const isNight = (hour: number) => hour >= NIGHT_START || hour < NIGHT_END;

export const addTime = (hour: number, ms: number) => (hour + ms / HOUR_MS) % 24;

/** How dark it is: 0 in the day, 1 at night, changing slowly in between. */
export function darknessAt(hour: number): number {
  const ramp = (from: number, to: number) => Math.max(0, Math.min(1, (hour - from) / (to - from)));
  return hour < 12 ? 1 - ramp(4, 6) : ramp(17.5, 19.5);
}

export function clockText(hour: number): string {
  const h = Math.floor(hour);
  return `${isNight(hour) ? 'Night' : 'Day'} ${h % 12 || 12}${h < 12 ? 'AM' : 'PM'}`;
}
