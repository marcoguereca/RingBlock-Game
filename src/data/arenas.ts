// Arenas descritas como mapas de casillas. Agregar una arena = agregar un mapa aquí.
//   '#' casilla   '.' vacío   '1' a '4' casilla de salida de cada robot
// Los números de este archivo son provisionales (ver ARQUITECTURA.md §2).

export interface ArenaMap {
  id: string;
  rows: string[];
}

export const RING_CLASICO: ArenaMap = {
  id: 'ring-clasico',
  rows: [
    '..#####..',
    '.#######.',
    '#########',
    '#########',
    '##1###2##',
    '#########',
    '#########',
    '.#######.',
    '..#####..',
  ],
};

/** El mismo ring para una sola persona, que sale al centro («El piso se cae»). */
export const RING_SOLO: ArenaMap = {
  id: 'ring-solo',
  rows: RING_CLASICO.rows.map((row, y) => (y === 4 ? '####1####' : row)),
};

/** Battle Royale: 3 o 4 robots. Las salidas van en molinete para que nadie empiece en línea con otro. */
export const RING_GRANDE: ArenaMap = {
  id: 'ring-grande',
  rows: [
    '...#####...',
    '.#########.',
    '.##1######.',
    '########3##',
    '###########',
    '###########',
    '###########',
    '##4########',
    '.######2##.',
    '.#########.',
    '...#####...',
  ],
};
