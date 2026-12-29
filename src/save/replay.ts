// La jugada del reto que se manda a los récords y la tabla que vuelve.
import type { PaintId } from '../data/paints';
import type { Build } from '../data/parts';
import type { Nickname } from '../i18n/nicknames';

export interface RecordRow {
  lugar: number;
  apodo: Nickname;
  ticks: number;
  robot: Build;
  pintura: PaintId;
  /** Es la fila de quien pregunta. */
  yo: boolean;
}

export interface RecordTable {
  dia: string;
  /** Los primeros cinco. */
  filas: RecordRow[];
  /** La fila de quien pregunta, esté o no entre los cinco. */
  yo: RecordRow | null;
}

/** La mejor pelea ganada del día, guardada en el aparato hasta que entra a la tabla. */
export interface KeptReplay {
  dia: string;
  ticks: number;
  reglas: number;
  robot: Build;
  pintura: PaintId;
  jugadas: string;
  /** De qué cuenta es; sin dueño si se jugó sin cuenta. */
  dueno?: string;
  /** 'vieja': el servidor ya tiene reglas nuevas y hay que actualizar el juego. */
  estado: 'pendiente' | 'enviada' | 'rechazada' | 'vieja';
}

export const REPLAY_KEY = 'ringblock.record';

export function loadReplay(storage: Pick<Storage, 'getItem'>): KeptReplay | null {
  try {
    const r = JSON.parse(storage.getItem(REPLAY_KEY) ?? '') as KeptReplay;
    return r && typeof r.dia === 'string' && typeof r.jugadas === 'string' && typeof r.ticks === 'number' ? r : null;
  } catch {
    return null;
  }
}

export function saveReplay(storage: Pick<Storage, 'setItem'>, replay: KeptReplay): void {
  try {
    storage.setItem(REPLAY_KEY, JSON.stringify(replay));
  } catch {
    // Sin espacio: esa jugada no llega a la tabla.
  }
}

/** Guarda la jugada si es de otro día, de otra cuenta, más rápida o la anterior ya no sirve. */
export function keepReplay(storage: Pick<Storage, 'getItem' | 'setItem'>, replay: KeptReplay): void {
  const old = loadReplay(storage);
  const better =
    !old ||
    old.dia !== replay.dia ||
    old.reglas !== replay.reglas ||
    old.estado === 'rechazada' ||
    (old.dueno !== undefined && old.dueno !== replay.dueno) ||
    replay.ticks < old.ticks;
  if (better) saveReplay(storage, replay);
}
