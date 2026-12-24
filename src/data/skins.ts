import type { Slot } from './parts';

// Las skins del reto semanal (versión 1.7). Cada una dura dos semanas: la primera da carcasa, motores y
// llantas; la segunda, cuchilla, laterales y un estandarte (pintura de lujo con bandera).

export const SKIN_IDS = ['luchador', 'taquero', 'tiburon', 'dino', 'samurai', 'abeja'] as const;
export type SkinId = (typeof SKIN_IDS)[number];

/** Lo que se gana de una skin. La pintura es el regalo de bienvenida. */
export type SkinPiece = 'pintura' | 'estandarte' | Slot;
export const SKIN_PIECES: SkinPiece[] = ['pintura', 'carcasa', 'motores', 'llantas', 'cuchilla', 'laterales', 'estandarte'];

const HALVES: [SkinPiece[], SkinPiece[]] = [['carcasa', 'motores', 'llantas'], ['cuchilla', 'laterales', 'estandarte']];

/** Las tres piezas de la primera (0) o la segunda (1) semana. */
export const weekPieces = (half: 0 | 1): SkinPiece[] => HALVES[half];

export const isSkin = (id: string): id is SkinId => (SKIN_IDS as readonly string[]).includes(id);
