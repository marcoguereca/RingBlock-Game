// Arenas descritas como mapas de casillas. Agregar una arena = agregar un mapa aquí.
//   '#' casilla   '.' vacío   '1' a '4' casilla de salida de cada robot
// Los números de este archivo son provisionales (ver ARQUITECTURA.md §2).

export interface ArenaMap {
  id: string;
  name: string;
  rows: string[];
}

export const RING_CLASICO: ArenaMap = {
  id: 'ring-clasico',
  name: 'Ring clásico',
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

/** Battle Royale: 3 o 4 robots. Las salidas van en molinete para que nadie empiece en línea con otro. */
export const RING_GRANDE: ArenaMap = {
  id: 'ring-grande',
  name: 'Ring grande',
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
