// Ambientes (versión 1.1, ARQUITECTURA.md §9 "Ambientes por país"). Cada ambiente es un paisaje
// más, opcionalmente, un peligro. Los peligros solo cuentan en Arcade (ver `hazards` en la tabla de
// modos); en Clásico solo cambia el paisaje. Todos los tiempos en pasos (30 = 1 s). Provisionales.

/** Peligro "cosas que caen": un tallo (o caja) cae sobre una fila de casillas y aturde. */
export interface FallingHazard {
  kind: 'falling';
  /** Primer aviso, contado desde que empieza el asalto. */
  startTicks: number;
  /** Cada cuánto cae uno nuevo. */
  everyTicks: number;
  /** Cuánto se ve la sombra antes del golpe. */
  warnTicks: number;
  /** Casillas en línea que cubre cada tallo. */
  length: number;
  /** Cuánto se queda aturdido el robot al que le cae. */
  stunTicks: number;
}

/** Peligro "casillas que desaparecen": unas casillas se vuelven lava (o se hunden) un rato. */
export interface VanishingHazard {
  kind: 'vanishing';
  startTicks: number;
  everyTicks: number;
  /** Cuánto brillan antes de desaparecer. */
  warnTicks: number;
  /** Cuántas casillas desaparecen cada vez. */
  cells: number;
  /** Cuánto tardan en volver. */
  goneTicks: number;
}

/** Peligro "empujón": una ráfaga de viento mueve a todos los robots una casilla hacia un lado. */
export interface WindHazard {
  kind: 'wind';
  startTicks: number;
  everyTicks: number;
  /** Cuánto se ven las flechas del viento antes de la ráfaga. */
  warnTicks: number;
  /** Casillas que empuja la ráfaga. */
  cells: number;
}

/** Peligro "resbalar": aparece una mancha de hielo; quien rueda (o lo empujan) encima se sigue de largo. */
export interface IceHazard {
  kind: 'ice';
  startTicks: number;
  everyTicks: number;
  /** Cuánto se ve la escarcha antes de congelarse. */
  warnTicks: number;
  /** Tamaño de la mancha (ancho × alto, en casillas). */
  width: number;
  height: number;
  /** Cuánto dura el hielo antes de derretirse. */
  iceTicks: number;
}

export type Hazard = FallingHazard | VanishingHazard | WindHazard | IceHazard;
export type HazardKind = Hazard['kind'];

/** Paisajes que sabe dibujar `render/scenery.ts`. */
export type SceneryId = 'mar' | 'bambu' | 'volcan' | 'azotea' | 'nevado';

export interface Environment {
  id: string;
  name: string;
  country: 'japon';
  scenery: SceneryId;
  /** null = sin peligro (ambiente base). */
  hazard: Hazard | null;
  /** Aviso corto al empezar la pelea en Arcade. */
  tip: string | null;
}

export const ENVIRONMENTS = {
  mar: {
    id: 'mar',
    name: 'Mar con torii',
    country: 'japon',
    scenery: 'mar',
    hazard: null,
    tip: null,
  },
  bambu: {
    id: 'bambu',
    name: 'Bosque de bambú',
    country: 'japon',
    scenery: 'bambu',
    hazard: { kind: 'falling', startTicks: 4 * 30, everyTicks: 4 * 30, warnTicks: 45, length: 3, stunTicks: 30 },
    tip: '¡Caen tallos! Quítate de la sombra',
  },
  volcan: {
    id: 'volcan',
    name: 'Volcán',
    country: 'japon',
    scenery: 'volcan',
    hazard: { kind: 'vanishing', startTicks: 5 * 30, everyTicks: 5 * 30, warnTicks: 45, cells: 3, goneTicks: 4 * 30 },
    tip: '¡Lava! Las casillas que brillan desaparecen',
  },
  azotea: {
    id: 'azotea',
    name: 'Azotea de la torre roja',
    country: 'japon',
    scenery: 'azotea',
    hazard: { kind: 'wind', startTicks: 4 * 30, everyTicks: 5 * 30, warnTicks: 50, cells: 1 },
    tip: '¡Viento! Aléjate de la orilla hacia donde sopla',
  },
  nevado: {
    id: 'nevado',
    name: 'Monte nevado',
    country: 'japon',
    scenery: 'nevado',
    hazard: { kind: 'ice', startTicks: 3 * 30, everyTicks: 5 * 30, warnTicks: 45, width: 3, height: 2, iceTicks: 6 * 30 },
    tip: '¡Hielo! Si pisas la escarcha, resbalas de largo',
  },
} satisfies Record<string, Environment>;

export type EnvironmentId = keyof typeof ENVIRONMENTS;

export function environment(id: EnvironmentId): Environment {
  return ENVIRONMENTS[id];
}
