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
  /**
   * Si viene (bambú y mercado): al que le cae sale volando a una esquina y lo que cayó se queda como
   * bloques sólidos este tiempo.
   */
  blockTicks?: number;
  /** Solo dibujo: tallo de bambú o torre de cajas de fruta. */
  look?: 'bambu' | 'cajas';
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
  /** Solo dibujo: se vuelven lava o la losa se hunde en un hueco. */
  look?: 'lava' | 'hundido';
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
  /** Solo dibujo: viento con pétalos o remolino de arena. */
  look?: 'viento' | 'remolino';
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
  /** Solo dibujo: hielo o lámina mojada. */
  look?: 'hielo' | 'lamina';
}

export type Hazard = FallingHazard | VanishingHazard | WindHazard | IceHazard;
export type HazardKind = Hazard['kind'];

/** Paisajes que sabe dibujar `render/scenery.ts`. */
export type SceneryId = 'mar' | 'bambu' | 'volcan' | 'azotea' | 'nevado' | 'canal' | 'mercado' | 'desierto' | 'lluvia' | 'piramide';
export type Country = 'japon' | 'mexico';

export interface Environment {
  id: string;
  name: string;
  country: Country;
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
    hazard: { kind: 'falling', startTicks: 4 * 30, everyTicks: 4 * 30, warnTicks: 45, length: 3, stunTicks: 30, blockTicks: 5 * 30 },
    tip: '¡Caen tallos! Si te pegan, sales volando a una esquina',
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
  // --- México (etapa 11) ---
  trajinera: {
    id: 'trajinera',
    name: 'Trajinera en los canales',
    country: 'mexico',
    scenery: 'canal',
    hazard: null,
    tip: null,
  },
  mercado: {
    id: 'mercado',
    name: 'Mercado',
    country: 'mexico',
    scenery: 'mercado',
    hazard: { kind: 'falling', startTicks: 4 * 30, everyTicks: 4 * 30, warnTicks: 42, length: 3, stunTicks: 30, blockTicks: 5 * 30, look: 'cajas' },
    tip: '¡Cajas! Si te caen, sales volando a una esquina',
  },
  desierto: {
    id: 'desierto',
    name: 'Desierto con nopales',
    country: 'mexico',
    scenery: 'desierto',
    hazard: { kind: 'wind', startTicks: 4 * 30, everyTicks: 9 * 15, warnTicks: 45, cells: 1, look: 'remolino' },
    tip: '¡Remolino! Aléjate de la orilla hacia donde sopla',
  },
  lluvia: {
    id: 'lluvia',
    name: 'Azotea con lluvia',
    country: 'mexico',
    scenery: 'lluvia',
    hazard: { kind: 'ice', startTicks: 3 * 30, everyTicks: 9 * 15, warnTicks: 40, width: 3, height: 2, iceTicks: 6 * 30, look: 'lamina' },
    tip: '¡Llueve! La lámina mojada te hace resbalar',
  },
  piramide: {
    id: 'piramide',
    name: 'Pirámide en la selva',
    country: 'mexico',
    scenery: 'piramide',
    hazard: { kind: 'vanishing', startTicks: 4 * 30, everyTicks: 4 * 30, warnTicks: 40, cells: 4, goneTicks: 4 * 30, look: 'hundido' },
    tip: '¡Las losas que tiemblan se hunden!',
  },
} satisfies Record<string, Environment>;

export type EnvironmentId = keyof typeof ENVIRONMENTS;

export function environment(id: EnvironmentId): Environment {
  return ENVIRONMENTS[id];
}
