import type * as THREE from 'three';
import { bodyColor, PAINTS, type PaintId } from '../../data/paints';
import { isOriginal, STARTER, stockBuild, type Build, type PartSource } from '../../data/parts';
import type { RobotId } from '../../data/robots';
import { applyPaint } from '../paint';
import { buildBrick } from './brick';
import { brickKit } from './brickKit';
import { buildBrickC } from './brickVariants';
import type { RobotModel } from './kit';
import { KITS as RIVAL_KITS } from './nuevos';
import type { NewKit } from './nuevos/shared';
import { banner, SKIN_KITS } from './nuevos/skins';
import { assemble, type SideBlades } from './parts';
import { speedyKit } from './speedyKit';
import { buildQro } from './qro';
import { buildSpeedyC } from './speedyVariants';
import { starterBlades } from './starterBlades';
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

/** De dónde sale el dibujo de cada pieza. */
const KIT_OF: Record<PartSource, NewKit> = { brick: brickKit, speedy: speedyKit, titan: titanKit, ...RIVAL_KITS, ...SKIN_KITS };

/** Un robot armado con piezas. La pintura solo cambia las de Brick, Speedy y Titan. */
export function buildLook(build: Build, paint: PaintId = 'original'): BuiltRobot {
  const whole = build.carcasa;
  const stock = stockBuild(whole);
  // ?modelos=a o c: solo se nota en Brick, Speedy y Titan tal como vienen.
  const untouched = build.laterales !== STARTER && build.motores === stock.motores && build.llantas === stock.llantas && build.cuchilla === stock.cuchilla;
  if (typeof window !== 'undefined' && untouched && isOriginal(whole) && activeVariant() !== DEFAULT_VARIANT) return buildRobotModel(whole, activeVariant(), paint);

  const wheels = KIT_OF[build.llantas];
  const model = assemble(whole, {
    body: KIT_OF[build.carcasa].body,
    motors: KIT_OF[build.motores].motors,
    wheels: wheels.wheels,
    wheelFrame: wheels.wheelFrame,
    centerBlade: KIT_OF[build.cuchilla].centerBlade,
  });
  const dress = (part: THREE.Object3D, source: PartSource) => {
    if (isOriginal(source)) applyPaint(part, source, paint);
  };
  const part = (name: string) => model.root.getObjectByName(name)!;
  dress(part('cuerpo'), build.carcasa);
  dress(part('motores'), build.motores);
  dress(part('ruedas'), build.llantas);
  dress(part('cuchilla-central'), build.cuchilla);
  const flag = PAINTS[paint].flag;
  if (flag !== undefined) model.root.add(banner(flag));
  return {
    ...model,
    addSideBlades() {
      const source = build.laterales ?? build.carcasa;
      const side = source === STARTER ? starterBlades(bodyColor(whole, paint)) : (KIT_OF[source].sideBlades ?? brickKit.sideBlades)();
      if (source !== STARTER) dress(side.root, source);
      model.root.add(side.root);
      return side;
    },
  };
}
