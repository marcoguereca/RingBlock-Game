// Qué enseña la tabla de récords según lo que haya llegado. El dibujo está en recordsPanel.ts.
import type { RecordRow, RecordTable } from '../save/replay';

export type RecordsNote = 'records.offline' | 'records.empty' | 'records.update' | 'records.pending' | 'records.play' | null;

export interface RecordsView {
  /** Segundo, primero y tercero, como se ve el podio; null = lugar libre. */
  podium: (RecordRow | null)[];
  /** El cuarto y el quinto. */
  list: RecordRow[];
  /** Tu fila, cuando no estás entre los cinco. */
  mine: RecordRow | null;
  /** Ofrecer crear la cuenta. */
  join: boolean;
  note: RecordsNote;
}

export function recordsView(table: RecordTable | 'offline', status: 'none' | 'pending' | 'sent' | 'old', signedIn: boolean): RecordsView {
  if (table === 'offline') return { podium: [null, null, null], list: [], mine: null, join: false, note: 'records.offline' };
  const { filas, yo } = table;
  const waiting = signedIn && !yo;
  const note: RecordsNote =
    status === 'old' ? 'records.update' : waiting && status === 'pending' ? 'records.pending' : !filas.length ? 'records.empty' : waiting ? 'records.play' : null;
  return {
    podium: [filas[1] ?? null, filas[0] ?? null, filas[2] ?? null],
    list: filas.slice(3),
    mine: yo && yo.lugar > 5 ? yo : null,
    join: !signedIn,
    note,
  };
}
