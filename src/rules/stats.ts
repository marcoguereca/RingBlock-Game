import type { RobotParts, RobotStats } from './types';

const BASE_MOVE_TICKS = 5;
/** Las cuchillas laterales hacen la carga así de lenta (provisional). */
const BLADE_CHARGE_MULT = 1.35;

/**
 * Las características del robot salen de sus piezas:
 * - más peso = más lento para rodar y más difícil de empujar;
 * - más motor = rueda más rápido;
 * - la pala da la fuerza de empuje y el tiempo de carga; el peso suma un poco de inercia al empujar;
 * - las cuchillas laterales (opcionales) hacen más lenta la carga.
 */
export function deriveStats(parts: RobotParts): RobotStats {
  const w = parts.chassis.weight;
  const roll = Math.round((BASE_MOVE_TICKS * w) / parts.motors.power);
  const slow = parts.blades ? BLADE_CHARGE_MULT : 1;
  return {
    weight: w,
    force: parts.shovel.force * (0.5 + 0.5 * w),
    moveTicks: Math.min(9, Math.max(3, roll)),
    chargeMinTicks: Math.round(parts.shovel.chargeMinTicks * slow),
    chargeMaxTicks: Math.round(parts.shovel.chargeMaxTicks * slow),
    dashRange: parts.shovel.reach,
    ...(parts.blades ? { blades: true } : {}),
  };
}
