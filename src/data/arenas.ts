// Arenas descritas como mapas de casillas. Agregar una arena = agregar un mapa aquí.
//   '#' casilla   '.' vacío   '1' / '2' casilla de salida de cada jugador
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
