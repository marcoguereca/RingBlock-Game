import type { RobotParts } from '../rules/types';
import { ROBOTS, ROBOT_ORDER, type RobotId } from './robots';
import { SKIN_IDS, type SkinId } from './skins';

// Catálogo de piezas (diseño 1.3). Un robot armado dice de quién sale cada casilla; las
// características las calcula rules/stats.ts. Toda pieza de rival tiene algo bueno y algo malo.
// Números provisionales: se ajustan con partidas simuladas.

export type RivalId = 'koi' | 'tanuki' | 'kitsune' | 'saru' | 'ryu' | 'axolotl' | 'colibri' | 'coyote' | 'quetzal' | 'jaguar';
/** De qué robot sale una pieza. */
export type PartSource = RobotId | RivalId | SkinId;
/** Las cuchillas laterales que regala el tutorial (1.15). Solo existen en esa casilla. */
export const STARTER = 'estreno';
/** De dónde salen unas cuchillas laterales. */
export type SideSource = PartSource | typeof STARTER;

export const RIVAL_IDS: RivalId[] = ['koi', 'tanuki', 'kitsune', 'saru', 'ryu', 'axolotl', 'colibri', 'coyote', 'quetzal', 'jaguar'];
export const PART_SOURCES: PartSource[] = [...ROBOT_ORDER, ...RIVAL_IDS, ...SKIN_IDS];

export const SLOTS = ['carcasa', 'motores', 'llantas', 'cuchilla', 'laterales'] as const;
export type Slot = (typeof SLOTS)[number];

export interface Build {
  carcasa: PartSource;
  motores: PartSource;
  llantas: PartSource;
  cuchilla: PartSource;
  /** null = sin cuchillas laterales. */
  laterales: SideSource | null;
}

interface Kit {
  chassis: RobotParts['chassis'];
  motors: RobotParts['motors'];
  wheels: RobotParts['wheels'];
  shovel: RobotParts['shovel'];
  /** Cuchillas laterales propias: cuánto hacen más lenta la carga. */
  side?: number;
}

/** Las laterales de Brick, Speedy y Titan. */
const STOCK_SIDE = 1.35;

function original(id: RobotId): Kit {
  const { chassis, motors, wheels, shovel } = ROBOTS[id].parts;
  return { chassis, motors, wheels, shovel, side: STOCK_SIDE };
}

type Wheel = Omit<RobotParts['wheels'], 'id'>;
type Motor = Omit<RobotParts['motors'], 'id'>;

/** Pieza de rival: [peso], motores, llantas, [empuje, carga mínima, carga máxima, alcance]. */
function rival(id: RivalId | SkinId, weight: number, motors: Motor, wheels: Wheel, [force, chargeMinTicks, chargeMaxTicks, reach]: number[], side?: number): Kit {
  return {
    chassis: { id: `chasis-${id}`, weight },
    motors: { id: `motor-${id}`, ...motors },
    wheels: { id: `ruedas-${id}`, ...wheels },
    shovel: { id: `pala-${id}`, force, chargeMinTicks, chargeMaxTicks, reach },
    side,
  };
}

export const CATALOG: Record<PartSource, Kit> = {
  brick: original('brick'),
  speedy: original('speedy'),
  titan: original('titan'),
  // Japón
  koi: rival('koi', 0.7, { power: 1.4, force: 0.85 }, { steps: -1, grip: 'bajo' }, [0.85, 6, 18, 4]),
  tanuki: rival('tanuki', 1.6, { power: 0.85, force: 1.2 }, { steps: 1, grip: 'alto' }, [1.2, 12, 30, 4]),
  kitsune: rival('kitsune', 0.9, { power: 1.7, force: 0.75 }, { steps: -1, charge: 1.1 }, [0.9, 8, 24, 5]),
  saru: rival('saru', 1.15, { power: 1.15, force: 1.05, charge: 1.1 }, { grip: 'alto', dash: -1 }, [1.3, 10, 28, 3]),
  ryu: rival('ryu', 1.35, { power: 1.3, force: 1.1, charge: 1.15 }, { noSlide: true, wind: 2 }, [1.4, 14, 36, 4], 1.25),
  // México
  axolotl: rival('axolotl', 1.25, { power: 1.1, charge: 0.9 }, { noSlide: true, wind: 1.5 }, [1.1, 10, 28, 4]),
  colibri: rival('colibri', 0.65, { power: 1.8, force: 0.75 }, { steps: -1, wind: 2 }, [0.8, 5, 16, 5], 1.2),
  coyote: rival('coyote', 0.85, { power: 1.35, force: 0.95 }, { grip: 'alto', charge: 1.15 }, [1.05, 8, 22, 4]),
  quetzal: rival('quetzal', 1.05, { power: 1.45, force: 1.05, charge: 1.15 }, { charge: 0.85, wind: 2 }, [1.3, 10, 30, 4], 1.2),
  jaguar: rival('jaguar', 1.5, { power: 1.25, force: 1.1, charge: 1.1 }, { grip: 'alto', charge: 1.1 }, [1.45, 14, 34, 4]),
  // Skins del reto semanal: algo mejor y algo peor en cada pieza.
  luchador: rival('luchador', 1.4, { power: 1.1, force: 1.2, charge: 1.1 }, { grip: 'alto', dash: -1 }, [1.3, 10, 28, 3], 1.3),
  taquero: rival('taquero', 1.25, { power: 1.5, force: 0.9 }, { steps: 1, grip: 'alto' }, [1.1, 8, 24, 3], 1.2),
  tiburon: rival('tiburon', 0.8, { power: 1.6, charge: 1.1 }, { wind: 2, dash: 1 }, [1.15, 10, 30, 5], 1.25),
  dino: rival('dino', 1.6, { power: 0.9, force: 1.2 }, { grip: 'alto', charge: 1.1 }, [1.45, 14, 34, 3], 1.3),
  samurai: rival('samurai', 0.9, { power: 1.2, force: 0.9, charge: 0.9 }, { charge: 0.85, wind: 2 }, [0.95, 5, 18, 5], 1.15),
  abeja: rival('abeja', 0.7, { power: 1.8, force: 0.75 }, { steps: -1, grip: 'bajo' }, [0.9, 6, 16, 5], 1.2),
};

/** Cuánto hacen más lenta la carga esas laterales. Las de estreno son como las de Brick, sin ventaja. */
export const sideCharge = (id: SideSource): number | undefined => (id === STARTER ? STOCK_SIDE : CATALOG[id].side);

export const SIDE_SOURCES: SideSource[] = [STARTER, ...PART_SOURCES.filter((id) => CATALOG[id].side !== undefined)];

/** En qué orden suelta sus piezas cada rival, victoria tras victoria. */
export const DROPS: Record<RivalId, Slot[]> = {
  koi: ['llantas', 'motores', 'carcasa', 'cuchilla'],
  tanuki: ['carcasa', 'cuchilla', 'llantas', 'motores'],
  kitsune: ['motores', 'carcasa', 'cuchilla', 'llantas'],
  saru: ['cuchilla', 'llantas', 'motores', 'carcasa'],
  ryu: ['laterales', 'cuchilla', 'carcasa', 'motores', 'llantas'],
  axolotl: ['carcasa', 'llantas', 'cuchilla', 'motores'],
  colibri: ['motores', 'cuchilla', 'carcasa', 'llantas', 'laterales'],
  coyote: ['llantas', 'carcasa', 'motores', 'cuchilla'],
  quetzal: ['laterales', 'motores', 'llantas', 'cuchilla', 'carcasa'],
  jaguar: ['cuchilla', 'motores', 'llantas', 'carcasa'],
};

export const isOriginal = (id: SideSource): id is RobotId => (ROBOT_ORDER as SideSource[]).includes(id);

/** El robot completo, tal como viene. */
export function stockBuild(id: PartSource, blades = false): Build {
  return { carcasa: id, motores: id, llantas: id, cuchilla: id, laterales: blades && CATALOG[id].side !== undefined ? id : null };
}

/** Pone o quita las laterales (null = dejar como está). Sin propias, usa las de Brick. */
export function withSides(b: Build, on: boolean | null): Build {
  if (on === null) return b;
  if (!on) return { ...b, laterales: null };
  return { ...b, laterales: b.laterales ?? (CATALOG[b.carcasa].side !== undefined ? b.carcasa : 'brick') };
}

/** Las piezas de un robot armado, listas para las reglas. */
export function buildParts(b: Build): RobotParts {
  const parts: RobotParts = {
    chassis: CATALOG[b.carcasa].chassis,
    motors: CATALOG[b.motores].motors,
    wheels: CATALOG[b.llantas].wheels,
    shovel: CATALOG[b.cuchilla].shovel,
  };
  if (b.laterales !== null) {
    parts.blades = true;
    parts.bladeCharge = sideCharge(b.laterales);
  }
  return parts;
}
