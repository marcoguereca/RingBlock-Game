import { SKIN_IDS, type SkinId, type SkinPiece } from '../data/skins';

// Victorias de la semana en curso en este navegador (versión 1.7). Las piezas ya ganadas van en el
// progreso; aquí solo se cuenta lo que falta. Si falta o está dañado, se empieza de cero.

export interface Weekly {
  /** El lunes de la semana contada. */
  week: string;
  wins: Partial<Record<SkinPiece, number>>;
}

export const WEEKLY_KEY = 'ringblock.semana';
const VERSION = 1;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** El lunes en que empezó la primera skin. */
const START = Date.UTC(2026, 11, 21);
const WEEK = 7 * 86_400_000;

/** La semana de ese día: su lunes, la skin que toca y si es la primera o la segunda. */
export function weekOf(day: string): { monday: string; skin: SkinId; half: 0 | 1 } {
  const [y, m, d] = day.split('-').map(Number);
  const time = Date.UTC(y, m - 1, d);
  const monday = time - ((new Date(time).getUTCDay() + 6) % 7) * 86_400_000;
  const cycle = SKIN_IDS.length * 2;
  const n = ((Math.round((monday - START) / WEEK) % cycle) + cycle) % cycle;
  return { monday: new Date(monday).toISOString().slice(0, 10), skin: SKIN_IDS[Math.floor(n / 2)], half: (n % 2) as 0 | 1 };
}

export const newWeekly = (): Weekly => ({ week: '', wins: {} });

export function winsOf(w: Weekly, week: string, piece: SkinPiece): number {
  return w.week === week ? (w.wins[piece] ?? 0) : 0;
}

export function addWin(w: Weekly, week: string, piece: SkinPiece): Weekly {
  return { week, wins: { ...(w.week === week ? w.wins : {}), [piece]: winsOf(w, week, piece) + 1 } };
}

export function loadWeekly(storage: StorageLike | null): Weekly {
  const out = newWeekly();
  try {
    const data = JSON.parse(storage?.getItem(WEEKLY_KEY) ?? '') as { weekly?: Partial<Weekly> };
    const w = data?.weekly ?? {};
    if (typeof w.week === 'string' && w.wins && typeof w.wins === 'object') {
      out.week = w.week;
      for (const [piece, n] of Object.entries(w.wins)) if (Number.isInteger(n) && (n as number) > 0) out.wins[piece as SkinPiece] = n as number;
    }
  } catch {
    // Sin guardado o dañado.
  }
  return out;
}

export function saveWeekly(storage: StorageLike | null, weekly: Weekly): void {
  try {
    storage?.setItem(WEEKLY_KEY, JSON.stringify({ version: VERSION, weekly }));
  } catch {
    // Sin espacio o modo privado: sigue en memoria mientras el juego esté abierto.
  }
}
