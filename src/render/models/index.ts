import type { PaintId } from '../../data/paints';
import type { RobotId } from '../../data/robots';
import { applyPaint } from '../paint';
import { buildBrick } from './brick';
import { buildBrickB, buildBrickC } from './brickVariants';
import type { RobotModel } from './kit';
import { buildQro } from './qro';
import { buildSpeedyB, buildSpeedyC } from './speedyVariants';
import { buildTitan } from './titan';
import { buildTitanB, buildTitanC } from './titanVariants';

export type { RobotModel } from './kit';

/** Versiones de modelo: A = la primera (guardada), B = la elegida, C = alternativa en rampa. */
export type ModelVariant = 'a' | 'b' | 'c';
export const MODEL_VARIANTS: ModelVariant[] = ['a', 'b', 'c'];

const BUILDERS: Record<RobotId, Record<ModelVariant, () => RobotModel>> = {
  brick: { a: buildBrick, b: buildBrickB, c: buildBrickC },
  speedy: { a: buildQro, b: buildSpeedyB, c: buildSpeedyC },
  titan: { a: buildTitan, b: buildTitanB, c: buildTitanC },
};

/** Versión elegida por Marco para el juego (2026-12-22): B en los tres robots. */
export const DEFAULT_VARIANT: ModelVariant = 'b';

/** Versión que usa el juego. Se puede ver otra con ?modelos=a o ?modelos=c en la dirección. */
export function activeVariant(): ModelVariant {
  const v = new URLSearchParams(window.location.search).get('modelos');
  return v === 'a' || v === 'b' || v === 'c' ? v : DEFAULT_VARIANT;
}

/** Modelo de bloques de cada robot. */
export function buildRobotModel(id: RobotId, variant: ModelVariant = activeVariant(), paint: PaintId = 'original'): RobotModel {
  const model = (BUILDERS[id] ?? BUILDERS.speedy)[variant]();
  applyPaint(model.root, id, paint);
  return model;
}
