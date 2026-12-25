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
  /** Los últimos días cumplidos, para dibujar la semana. */
  days: string[];
  /** Protectores de racha guardados: cada uno perdona un día sin jugar. */
  shields: number;
}

export const DAILY_KEY = 'ringblock.retos';
const VERSION = 1;
/** Rachas que se festejan más. */
const MILESTONES = [7, 30, 100];
const KEPT_DAYS = 14;
export const MAX_SHIELDS = 2;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export const newDaily = (): Daily => ({ day: '', best: null, stock: false, streak: 0, last: '', days: [], shields: 0 });

export const grantShield = (d: Daily): Daily => ({ ...d, shields: Math.min(MAX_SHIELDS, d.shields + 1) });

const two = (n: number) => String(n).padStart(2, '0');

/** El día según el reloj del aparato. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Días sin jugar entre el último cumplido y `today` (sin contar hoy). */
function missed(d: Daily, today: string): number {
  return Math.max(0, Math.round((Date.parse(today) - Date.parse(d.last)) / 86_400_000) - 1);
}

/** La racha que sigue viva hoy (0 si se saltaron más días que protectores). */
export function streakAt(d: Daily, today: string): number {
  return d.last && missed(d, today) <= d.shields ? d.streak : 0;
}

/** Cómo está el fuego: encendido (hoy ya), apagado (todavía no) o triste (se perdió la racha). */
export type Mood = 'on' | 'off' | 'sad';

export function moodAt(d: Daily, today: string): Mood {
  if (!d.last) return 'off';
  if (d.last >= today) return 'on';
  return missed(d, today) <= d.shields ? 'off' : 'sad';
}

/** La semana de hoy, de lunes a domingo. */
export function weekAt(d: Daily, today: string): { day: string; done: boolean; today: boolean }[] {
  const [y, m, date] = today.split('-').map(Number);
  const monday = addDays(today, -((new Date(Date.UTC(y, m - 1, date)).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i);
    return { day, done: d.days.includes(day), today: day === today };
  });
}

export function bestFor(d: Daily, day: string): number | null {
  return d.day === day ? d.best : null;
}

/** Se cumplió el reto de `day` en `ticks`. `fresh`: es la primera vez del día (se festeja). */
export function recordChallenge(d: Daily, day: string, ticks: number, stock = false): { daily: Daily; improved: boolean; fresh: boolean; milestone: number | null } {
  const before = bestFor(d, day);
  const improved = before === null || ticks < before;
  // Ya contado, o el reloj del aparato se atrasó: la racha no se mueve.
  const fresh = day > d.last;
  const alive = streakAt(d, day);
  const streak = fresh ? alive + 1 : d.streak;
  const used = fresh && alive ? missed(d, day) : 0;
  return {
    daily: {
      day,
      best: improved ? ticks : before,
      stock: improved ? stock : d.stock,
      streak,
      last: fresh ? day : d.last,
      days: fresh ? [...d.days, day].slice(-KEPT_DAYS) : d.days,
      shields: d.shields - used,
    },
    improved,
    fresh,
    milestone: fresh && MILESTONES.includes(streak) ? streak : null,
  };
}

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const count = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null);

/** Limpia cualquier objeto y devuelve un guardado válido. */
export function sanitizeDaily(raw: unknown): Daily {
  const out = newDaily();
  const d = (raw && typeof raw === 'object' ? raw : {}) as Partial<Daily>;
  if (isDay(d.day) && count(d.best)) Object.assign(out, { day: d.day, best: d.best, stock: d.stock === true });
  if (isDay(d.last) && count(d.streak)) Object.assign(out, { last: d.last, streak: d.streak });
  if (Array.isArray(d.days)) out.days = d.days.filter(isDay).slice(-KEPT_DAYS);
  out.shields = Math.min(MAX_SHIELDS, count(d.shields) ?? 0);
  return out;
}

export function loadDaily(storage: StorageLike | null): Daily {
  try {
    return sanitizeDaily((JSON.parse(storage?.getItem(DAILY_KEY) ?? '') as { daily?: unknown })?.daily);
  } catch {
    // Sin guardado o dañado.
    return newDaily();
  }
}

export function saveDaily(storage: StorageLike | null, daily: Daily): void {
  try {
    storage?.setItem(DAILY_KEY, JSON.stringify({ version: VERSION, daily }));
  } catch {
    // Sin espacio o modo privado: sigue en memoria mientras el juego esté abierto.
  }
}
