export interface Thing { type: string; name: string; x: number; y: number; w: number; h: number; to?: string; at?: string }
export interface Room { w: number; h: number; solids: number[]; ground: number[][]; solid: number[][]; objects: Thing[] }
export const ROOMS: Record<string, Room>;
