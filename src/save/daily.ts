// El reto del día en este navegador: mejor tiempo de hoy y racha de días seguidos (versión 1.6).
// Si falta o está dañado, se empieza de cero sin romper el juego.

export interface Daily {
  /** Día del mejor tiempo, 'AAAA-MM-DD'. */
  day: string;
  /** Mejor tiempo de ese día, en pasos del juego (30 = 1 s). */
  best: number | null;
  /** El mejor tiempo fue con un robot inicial (sin piezas cambiadas). */
  stock: boolean;
  /** Días seguidos cumplidos hasta `last`. */
  streak: number;
  /** Último día en que se cumplió el reto. */
  last: string;
}

export const DAILY_KEY = 'ringblock.retos';
const VERSION = 1;
/** Cada cuántos días de racha toca una pieza. */
export const GIFT_EVERY = 3;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export const newDaily = (): Daily => ({ day: '', best: null, stock: false, streak: 0, last: '' });

const two = (n: number) => String(n).padStart(2, '0');

/** El día según el reloj del aparato. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

function previousDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

/** La racha que sigue viva hoy (0 si ya se saltó un día). */
export function streakAt(d: Daily, today: string): number {
  return d.last >= previousDay(today) ? d.streak : 0;
}

export function bestFor(d: Daily, day: string): number | null {
  return d.day === day ? d.best : null;
}

/** Se cumplió el reto de `day` en `ticks`. `gift`: con esta victoria toca pieza. */
export function recordChallenge(d: Daily, day: string, ticks: number, stock = false): { daily: Daily; improved: boolean; gift: boolean } {
  const before = bestFor(d, day);
  const improved = before === null || ticks < before;
  // Ya contado, o el reloj del aparato se atrasó: la racha no se mueve.
  const fresh = day > d.last;
  const streak = fresh ? streakAt(d, day) + 1 : d.streak;
  return {
    daily: { day, best: improved ? ticks : before, stock: improved ? stock : d.stock, streak, last: fresh ? day : d.last },
    improved,
    gift: fresh && streak % GIFT_EVERY === 0,
  };
}

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const count = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null);

export function loadDaily(storage: StorageLike | null): Daily {
  const out = newDaily();
  try {
    const data = JSON.parse(storage?.getItem(DAILY_KEY) ?? '') as { daily?: Partial<Daily> };
    const d = data?.daily ?? {};
    if (isDay(d.day) && count(d.best)) Object.assign(out, { day: d.day, best: d.best, stock: d.stock === true });
    if (isDay(d.last) && count(d.streak)) Object.assign(out, { last: d.last, streak: d.streak });
  } catch {
    // Sin guardado o dañado.
  }
  return out;
}

export function saveDaily(storage: StorageLike | null, daily: Daily): void {
  try {
    storage?.setItem(DAILY_KEY, JSON.stringify({ version: VERSION, daily }));
  } catch {
    // Sin espacio o modo privado: sigue en memoria mientras el juego esté abierto.
  }
}
