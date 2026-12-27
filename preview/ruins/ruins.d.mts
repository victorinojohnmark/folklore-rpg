import type { Thing } from 'place';
export const LIGHTROAD: number[][], PLAZA: number[];
export const PASSES: number, WORLD: { w: number; h: number }, SET: Record<string, Set<number>>, MAPS: Record<'day' | 'night', { things: Thing[]; slots: Record<string, [number, number]> }>;
export function inside(set: Set<number>, x: number, y: number): number;
