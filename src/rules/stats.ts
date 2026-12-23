import type { RobotParts, RobotStats } from './types';

const BASE_MOVE_TICKS = 5;

/**
 * Las características del robot salen de sus piezas:
 * - más peso = más lento para rodar y más difícil de empujar;
 * - más motor = rueda más rápido;
 * - la pala da la fuerza de empuje y el tiempo de carga; el peso suma un poco de inercia al empujar.
 */
export function deriveStats(parts: RobotParts): RobotStats {
  const w = parts.chassis.weight;
  const roll = Math.round((BASE_MOVE_TICKS * w) / parts.motors.power);
  return {
    weight: w,
    force: parts.shovel.force * (0.5 + 0.5 * w),
    moveTicks: Math.min(9, Math.max(3, roll)),
    chargeMinTicks: parts.shovel.chargeMinTicks,
    chargeMaxTicks: parts.shovel.chargeMaxTicks,
    dashRange: parts.shovel.reach,
  };
}
