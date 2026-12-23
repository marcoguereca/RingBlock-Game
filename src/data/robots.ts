import type { RobotParts } from '../rules/types';

// Piezas de los robots (ARQUITECTURA.md §2.9). Las características NO se escriben a mano:
// se calculan a partir de las piezas en rules/stats.ts. Números provisionales.

export const CHASSIS = {
  ligero: { id: 'chasis-ligero', weight: 0.75 },
  normal: { id: 'chasis-normal', weight: 1 },
  pesado: { id: 'chasis-pesado', weight: 1.5 },
} as const;

export const MOTORS = {
  normal: { id: 'motor-normal', power: 1 },
  potente: { id: 'motor-potente', power: 1.6 },
} as const;

export const WHEELS = {
  normales: { id: 'ruedas-normales' },
} as const;

/** Cuchillas centrales. */
export const SHOVELS = {
  normal: { id: 'pala-normal', force: 1, chargeMinTicks: 8, chargeMaxTicks: 24, reach: 4 },
  grande: { id: 'pala-grande', force: 1.4, chargeMinTicks: 12, chargeMaxTicks: 34, reach: 4 },
} as const;

export type RobotId = 'brick' | 'speedy' | 'titan';

export interface RobotDef {
  id: RobotId;
  name: string;
  /** Lo que hace especial al robot, en una línea. */
  tagline: string;
  parts: RobotParts;
}

export const ROBOTS: Record<RobotId, RobotDef> = {
  brick: {
    id: 'brick',
    name: 'Brick',
    tagline: 'Chasis pesado: lento, pero casi no lo mueven.',
    parts: { chassis: CHASSIS.pesado, motors: MOTORS.normal, wheels: WHEELS.normales, shovel: SHOVELS.normal },
  },
  speedy: {
    id: 'speedy',
    name: 'Speedy',
    tagline: 'Motores potentes: rapidísimo, pero sale volando fácil.',
    parts: { chassis: CHASSIS.ligero, motors: MOTORS.potente, wheels: WHEELS.normales, shovel: SHOVELS.normal },
  },
  titan: {
    id: 'titan',
    name: 'Titan',
    tagline: 'Cuchilla grande: su embestida empuja más lejos, pero carga lento.',
    parts: { chassis: CHASSIS.normal, motors: MOTORS.normal, wheels: WHEELS.normales, shovel: SHOVELS.grande },
  },
};

export const ROBOT_ORDER: RobotId[] = ['brick', 'speedy', 'titan'];

/** Las mismas piezas, con o sin las cuchillas laterales del garaje. */
export function withBlades(parts: RobotParts, on: boolean): RobotParts {
  return { ...parts, blades: on };
}

/** Robot "normal" que usan las pruebas de reglas. */
export const PROTOTIPO: RobotParts = {
  chassis: CHASSIS.normal,
  motors: MOTORS.normal,
  wheels: WHEELS.normales,
  shovel: SHOVELS.normal,
};
