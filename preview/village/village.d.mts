export interface Thing { kind: string; x: number; y: number; seed: number; pass: number }
export const PASSES: number, WORLD: { w: number; h: number }, TILE: number, SET: Record<string, Set<number>>, MAPS: Record<'day' | 'night', { things: Thing[]; slots: Record<string, [number, number]> }>;
export function inside(set: Set<number>, x: number, y: number): number;
