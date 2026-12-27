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
