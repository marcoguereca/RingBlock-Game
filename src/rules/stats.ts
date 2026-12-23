import type { RobotParts, RobotStats } from './types';

const BASE_MOVE_TICKS = 5;
/** Las cuchillas laterales hacen la carga así de lenta (provisional). */
const BLADE_CHARGE_MULT = 1.35;
/** Rivales "mejorados" del torneo: cuánto más pesan y empujan, y cuánto tardan en cargar (provisional). */
const BOOST_POWER = 1.05;
const BOOST_CHARGE = 0.85;

/** Un robot mejorado: un poco más pesado, empuja un poco más y carga antes. */
export function boostStats(s: RobotStats): RobotStats {
  return {
    ...s,
    weight: s.weight * BOOST_POWER,
    force: s.force * BOOST_POWER,
    chargeMinTicks: Math.round(s.chargeMinTicks * BOOST_CHARGE),
    chargeMaxTicks: Math.round(s.chargeMaxTicks * BOOST_CHARGE),
  };
}

/** Cuánto pesa de más (o de menos) un robot al empujarlo, según su agarre. */
const TRACTION = { alto: 1.15, bajo: 0.85 };

/**
 * Las características del robot salen de sus piezas:
 * - más peso = más lento para rodar y más difícil de empujar;
 * - más motor = rueda más rápido (algunos motores además empujan más o menos);
 * - las ruedas dan velocidad extra y agarre (hielo, viento y empujones);
 * - la cuchilla central da la fuerza de empuje y el tiempo de carga; el peso suma inercia al empujar;
 * - las cuchillas laterales (opcionales) hacen más lenta la carga.
 */
export function deriveStats(parts: RobotParts): RobotStats {
  const { motors, wheels, shovel } = parts;
  const w = parts.chassis.weight;
  const roll = Math.round((BASE_MOVE_TICKS * w) / motors.power) + (wheels.steps ?? 0);
  const slow = (motors.charge ?? 1) * (wheels.charge ?? 1) * (parts.blades ? (parts.bladeCharge ?? BLADE_CHARGE_MULT) : 1);
  const high = wheels.grip === 'alto';
  const wind = high ? 0 : wheels.wind;
  return {
    weight: w,
    force: shovel.force * (motors.force ?? 1) * (0.5 + 0.5 * w),
    moveTicks: Math.min(9, Math.max(3, roll)),
    chargeMinTicks: Math.round(shovel.chargeMinTicks * slow),
    chargeMaxTicks: Math.round(shovel.chargeMaxTicks * slow),
    dashRange: shovel.reach + (wheels.dash ?? 0),
    ...(wheels.grip ? { traction: TRACTION[wheels.grip] } : {}),
    ...(high || wheels.noSlide ? { noSlide: true } : {}),
    ...(wind !== undefined ? { wind } : {}),
    ...(parts.blades ? { blades: true } : {}),
  };
}
