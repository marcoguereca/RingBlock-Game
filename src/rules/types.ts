// Tipos de las reglas. Esta carpeta NO puede importar Three.js, la página (window/document),
// el reloj ni azar sin semilla: así corre igual en el navegador, en las pruebas y en un servidor.

export type Dir = 'up' | 'down' | 'left' | 'right';

export const DIR_VECTORS: Record<Dir, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

export const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

/** Lo que un jugador QUIERE hacer en este paso. Llega del teclado, la cruceta, la computadora o la red. */
export interface Intent {
  /** Dirección que mantiene apretada (o recién apretada), o null. */
  move: Dir | null;
  /** true solo en el paso en que se apretó una dirección nueva. Sirve para el tambaleo. */
  movePressed: boolean;
  /** Botón de embestida mantenido. */
  charge: boolean;
}

export const NO_INTENT: Intent = { move: null, movePressed: false, charge: false };

export interface Arena {
  id: string;
  width: number;
  height: number;
  /** tiles[y][x] = true si hay casilla. */
  tiles: boolean[][];
  starts: { x: number; y: number; facing: Dir }[];
}

/** Piezas de las que sale un robot. Las características se calculan, no se escriben a mano. */
export interface RobotParts {
  chassis: { id: string; weight: number };
  /** `force` y `charge` multiplican el empuje y el tiempo de carga. */
  motors: { id: string; power: number; force?: number; charge?: number };
  wheels: {
    id: string;
    /** Pasos de más (lentas) o de menos (rápidas) por casilla. */
    steps?: number;
    /** Alto: no resbalan, el viento no las mueve y cuesta empujarlas. Bajo: cuesta menos empujarlas. */
    grip?: 'alto' | 'bajo';
    /** No resbalan en hielo ni lluvia. */
    noSlide?: boolean;
    /** Cuánto las mueve el viento (1 = normal). */
    wind?: number;
    charge?: number;
    /** Casillas de más o de menos en la embestida. */
    dash?: number;
  };
  /** La cuchilla central. */
  shovel: { id: string; force: number; chargeMinTicks: number; chargeMaxTicks: number; reach: number };
  /** Cuchillas laterales instaladas (pieza opcional). */
  blades?: boolean;
  /** Cuánto hacen más lenta la carga esas cuchillas. */
  bladeCharge?: number;
}

export interface RobotStats {
  /** Multiplica el peso al ser empujado (agarre). Sin valor = 1. */
  traction?: number;
  /** No resbala en el hielo. */
  noSlide?: boolean;
  /** Cuánto lo mueve el viento. Sin valor = 1; 0 = nada. */
  wind?: number;
  weight: number;
  force: number;
  moveTicks: number;
  chargeMinTicks: number;
  chargeMaxTicks: number;
  dashRange: number;
  /** Con cuchillas laterales: al cargar y embestir ocupa 3 casillas de ancho. */
  blades?: boolean;
}

export interface ModeConfig {
  id: 'arcade' | 'pro';
  /** Arcade: moverte hacia afuera te deja tambaleando en la orilla en vez de caer. */
  teeter: boolean;
  teeterTicks: number;
  /** Multiplica el tiempo de carga de la embestida. */
  chargeTimeMult: number;
  /** Casillas extra que recorre una embestida (pasarse de largo al fallar). */
  dashRangeExtra: number;
  /** Cuenta regresiva antes de cada asalto, en pasos (0 = empieza de inmediato). */
  countdownTicks: number;
  /** Duración del asalto, en pasos. */
  roundTicks: number;
  /** Arcade: la orilla se cae por capas desde `shrinkStartTicks`. Clásico: no; si se acaba el tiempo, se repite. */
  shrink: boolean;
  shrinkStartTicks: number;
  shrinkEveryTicks: number;
  /** Cuánto parpadea la orilla antes de caerse. */
  shrinkWarnTicks: number;
  /** Arcade: el ambiente trae su peligro (tallos, lava...). Clásico: solo cambia el paisaje. */
  hazards: boolean;
  /** Embestir calienta y, caliente, te empujan más lejos. */
  heat: boolean;
}

export type RobotMode =
  | 'idle'
  | 'rolling'
  | 'bumping' // rodó hacia el rival (o rebotó) y se quedó en su casilla
  | 'charging'
  | 'dashing'
  | 'recovering' // tras una embestida
  | 'pushed'
  | 'stunned' // le cayó algo encima (peligro del ambiente)
  | 'teetering'
  | 'falling'
  | 'out';

/** Movimiento actual, para que el dibujo lo pueda suavizar. No afecta las reglas. */
export interface Motion {
  kind: 'roll' | 'bump' | 'push' | 'dash' | 'fall' | 'launch' | 'none';
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** Pasos que dura el movimiento. */
  total: number;
  /** Pasos transcurridos. */
  elapsed: number;
  dir: Dir;
}

export interface RobotState {
  id: number;
  x: number;
  y: number;
  facing: Dir;
  mode: RobotMode;
  /** Pasos restantes del estado actual (rodar, tambaleo, aturdido, etc.). */
  timer: number;
  /** Pasos que lleva cargando la embestida. */
  charge: number;
  /** Embestida en curso. */
  dashLeft: number;
  dashPush: number;
  dashHit: boolean;
  /** Hacia dónde se tambalea. */
  teeterDir: Dir;
  /** El botón de carga estaba apretado en el paso anterior (para detectar el "soltar"). */
  chargeHeld: boolean;
  stats: RobotStats;
  /** Sobrecalentamiento, de 0 (frío) a 1. */
  heat: number;
  motion: Motion;
}

export type MatchPhase = 'fighting' | 'over';

export interface MatchState {
  tick: number;
  phase: MatchPhase;
  /** Índice del ganador, -1 = empate, null = sin decidir. */
  winner: number | null;
  arena: Arena;
  mode: ModeConfig;
  robots: RobotState[];
  /** Casillas avisadas por el peligro del ambiente (la computadora las evita). Vacío sin peligro. */
  danger: Cell[];
  /** Casillas con hielo (peligro "resbalar"): quien llega rodando o empujado se sigue de largo. */
  ice: Cell[];
  /** Casillas con cajas apiladas (mercado): sólidas, nadie pasa por encima. */
  blocks: Cell[];
}

export interface Cell {
  x: number;
  y: number;
}

export type GameEvent =
  | { type: 'roll'; robot: number }
  | { type: 'bump'; robot: number; target: number | null }
  | { type: 'push'; attacker: number; target: number; cells: number; dir: Dir }
  | { type: 'chargeStart'; robot: number }
  | { type: 'dash'; robot: number; dir: Dir }
  | { type: 'clash'; robots: [number, number] }
  | { type: 'teeter'; robot: number }
  | { type: 'saved'; robot: number }
  | { type: 'fall'; robot: number }
  | { type: 'roundOver'; winner: number }
  | { type: 'collapse'; cells: { x: number; y: number }[] }
  | { type: 'stunned'; robot: number }
  /** Las cajas le cayeron encima y lo lanzaron a una esquina. */
  | { type: 'launched'; robot: number }
  /** Las cajas apiladas desaparecen. */
  | { type: 'blocksGone'; cells: Cell[] }
  /** Peligro del ambiente: aviso (sombra o brillo), golpe y casillas que vuelven. */
  | { type: 'hazardWarn'; kind: HazardKind; cells: Cell[]; dir?: Dir }
  | { type: 'hazardStrike'; kind: HazardKind; cells: Cell[]; dir?: Dir }
  | { type: 'hazardRestore'; cells: Cell[] }
  /** Resbaló en el hielo: siguió una casilla más sin querer. */
  | { type: 'slide'; robot: number };

/** Tipos de peligro (se repite aquí para que rules/ no dependa de data/). */
export type HazardKind = 'falling' | 'vanishing' | 'wind' | 'ice';
