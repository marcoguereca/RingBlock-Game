import { DROPS, RIVAL_IDS } from '../data/parts';
import { SKIN_IDS, SKIN_PIECES } from '../data/skins';
import { sanitizeDaily, type Daily } from './daily';
import { MAX_COMBOS, sanitizeProgress, type Combo, type Progress } from './progress';
import { sanitizeWeekly, type Weekly } from './weekly';

// La partida que se guarda en la cuenta y cómo se juntan dos (la del aparato y la de internet).
// Lo usan el juego y el servidor. La regla principal: lo ganado nunca baja.

export interface SaveData {
  progress: Progress;
  daily: Daily;
  weekly: Weekly;
  /** Cuándo se cambió por última vez algo de gusto (armados, pinturas, combinaciones). 0 = nunca. */
  changedAt: number;
}

const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;

export function sanitizeSave(raw: unknown): SaveData {
  const r = record(raw);
  const at = r.changedAt;
  return {
    progress: sanitizeProgress(r.progress),
    daily: sanitizeDaily(r.daily),
    weekly: sanitizeWeekly(r.weekly),
    changedAt: typeof at === 'number' && Number.isFinite(at) && at > 0 ? Math.floor(at) : 0,
  };
}

/** `upToDate`: el aparato ya tenía la última copia, así que lo que borró se queda borrado. */
export function mergeSaves(stored: SaveData | null, incoming: SaveData, upToDate: boolean): SaveData {
  if (!stored) return incoming;
  const recent = upToDate || incoming.changedAt >= stored.changedAt ? incoming : stored;
  const other = recent === incoming ? stored : incoming;
  const a = stored.progress;
  const b = incoming.progress;
  return sanitizeSave({
    progress: {
      beaten: Math.max(a.beaten, b.beaten),
      wins: Object.fromEntries(RIVAL_IDS.map((id) => [id, Math.min(DROPS[id].length, Math.max(a.wins[id], b.wins[id]))])),
      skins: Object.fromEntries(SKIN_IDS.map((id) => [id, SKIN_PIECES.filter((p) => a.skins[id].includes(p) || b.skins[id].includes(p))])),
      tutorial: Math.max(a.tutorial, b.tutorial),
      waitBest: { paint: Math.max(a.waitBest.paint, b.waitBest.paint), falling: Math.max(a.waitBest.falling, b.waitBest.falling) },
      paints: recent.progress.paints,
      builds: recent.progress.builds,
      saved: upToDate ? b.saved : joinCombos(recent.progress.saved, other.progress.saved),
    },
    daily: mergeDaily(stored.daily, incoming.daily, upToDate),
    weekly: mergeWeekly(stored.weekly, incoming.weekly),
    changedAt: Math.max(stored.changedAt, incoming.changedAt),
  });
}

/** Las dos listas, primero las recientes; con el mismo nombre gana la reciente. */
function joinCombos(recent: Combo[], other: Combo[]): Combo[] {
  const names = new Set(recent.map((c) => c.name));
  const all = [...recent, ...other.filter((c) => !names.has(c.name))].slice(0, MAX_COMBOS);
  const used = new Set<number>();
  return all.map((c) => {
    let id = c.id;
    while (used.has(id)) id++;
    used.add(id);
    return { ...c, id };
  });
}

const nextDay = (day: string) => new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);

function mergeDaily(stored: Daily, incoming: Daily, upToDate: boolean): Daily {
  const tie = stored.last === incoming.last;
  const takeIncoming = tie ? upToDate || incoming.streak >= stored.streak : incoming.last > stored.last;
  const [newer, older] = takeIncoming ? [incoming, stored] : [stored, incoming];
  // Un aparato siguió la racha del otro: los días que continúan se suman.
  const after = newer.days.filter((d) => d > older.last);
  const continues = !upToDate && older.streak > 0 && after.length > 0 && after.every((d, i) => d === nextDay(i ? after[i - 1] : older.last));
  const time = stored.day === incoming.day && stored.best !== null && incoming.best !== null
    ? (stored.best < incoming.best ? stored : incoming)
    : (stored.day > incoming.day ? stored : incoming);
  return {
    day: time.day,
    best: time.best,
    stock: time.stock,
    streak: continues ? Math.max(newer.streak, older.streak + after.length) : newer.streak,
    last: newer.last,
    days: [...new Set([...stored.days, ...incoming.days])].sort().slice(-14),
    shields: tie && !upToDate ? Math.max(stored.shields, incoming.shields) : newer.shields,
  };
}

function mergeWeekly(a: Weekly, b: Weekly): Weekly {
  if (a.week !== b.week) return a.week > b.week ? a : b;
  return { week: a.week, wins: Object.fromEntries(SKIN_PIECES.map((p) => [p, Math.max(a.wins[p] ?? 0, b.wins[p] ?? 0)])) };
}
