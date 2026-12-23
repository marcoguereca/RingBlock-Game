import type { PaintId } from '../../data/paints';
import type { RobotId } from '../../data/robots';
import { applyPaint } from '../paint';
import { buildBrick } from './brick';
import { brickKit } from './brickKit';
import { buildBrickC } from './brickVariants';
import type { RobotModel } from './kit';
import { assemble, type SideBlades } from './parts';
import { speedyKit } from './speedyKit';
import { buildQro } from './qro';
import { buildSpeedyC } from './speedyVariants';
import { buildTitan } from './titan';
import { titanKit } from './titanKit';
import { buildTitanC } from './titanVariants';

export type { RobotModel } from './kit';
export type { SideBlades } from './parts';

export interface BuiltRobot extends RobotModel {
  /** Monta las cuchillas laterales (ya pintadas) y las devuelve para moverlas. */
  addSideBlades(): SideBlades;
}

/** Versiones de modelo: A = la primera (guardada), B = la elegida, C = alternativa en rampa. */
export type ModelVariant = 'a' | 'b' | 'c';
export const MODEL_VARIANTS: ModelVariant[] = ['a', 'b', 'c'];

const BUILDERS: Record<RobotId, Record<ModelVariant, () => RobotModel>> = {
  brick: { a: buildBrick, b: () => assemble('brick', brickKit), c: buildBrickC },
  speedy: { a: buildQro, b: () => assemble('speedy', speedyKit), c: buildSpeedyC },
  titan: { a: buildTitan, b: () => assemble('titan', titanKit), c: buildTitanC },
};

/** Cuchillas laterales propias de cada robot. */
const SIDE_BLADES: Record<RobotId, () => SideBlades> = {
  brick: brickKit.sideBlades,
  speedy: speedyKit.sideBlades,
  titan: titanKit.sideBlades,
};

/** Versión elegida por Marco para el juego (2026-12-22): B en los tres robots. */
export const DEFAULT_VARIANT: ModelVariant = 'b';

/** Versión que usa el juego. Se puede ver otra con ?modelos=a o ?modelos=c en la dirección. */
export function activeVariant(): ModelVariant {
  const v = new URLSearchParams(window.location.search).get('modelos');
  return v === 'a' || v === 'b' || v === 'c' ? v : DEFAULT_VARIANT;
}

/** Modelo de bloques de cada robot. */
export function buildRobotModel(id: RobotId, variant: ModelVariant = activeVariant(), paint: PaintId = 'original'): BuiltRobot {
  const model = (BUILDERS[id] ?? BUILDERS.speedy)[variant]();
  applyPaint(model.root, id, paint);
  return {
    ...model,
    addSideBlades() {
      const side = SIDE_BLADES[id]();
      applyPaint(side.root, id, paint);
      model.root.add(side.root);
      return side;
    },
  };
}
