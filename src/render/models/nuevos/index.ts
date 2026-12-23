import type { RobotModel } from '../kit';
import { assemble, type SideBlades } from '../parts';
import { kitsune, koi, ryu, saru, tanuki } from './japon/index';
import { axolotl, colibri, coyote, jaguar, quetzal } from './mexico';
import type { NewKit } from './shared';

// Los robots nuevos (diseño 1.3): los rivales del torneo, y las piezas que sueltan.

export type RivalModelId = 'koi' | 'tanuki' | 'kitsune' | 'saru' | 'ryu' | 'axolotl' | 'colibri' | 'coyote' | 'quetzal' | 'jaguar';
export const JAPAN_MODEL_IDS: RivalModelId[] = ['koi', 'tanuki', 'kitsune', 'saru', 'ryu'];
export const MEXICO_MODEL_IDS: RivalModelId[] = ['axolotl', 'colibri', 'coyote', 'quetzal', 'jaguar'];
export const RIVAL_MODEL_IDS: RivalModelId[] = [...JAPAN_MODEL_IDS, ...MEXICO_MODEL_IDS];

export const KITS: Record<RivalModelId, NewKit> = { koi, tanuki, kitsune, saru, ryu, axolotl, colibri, coyote, quetzal, jaguar };

export interface BuiltRival extends RobotModel {
  /** Solo si ese robot trae cuchillas laterales. */
  addSideBlades?: () => SideBlades;
}

export function buildRivalModel(id: RivalModelId): BuiltRival {
  const kit = KITS[id];
  const model = assemble(id, kit);
  const { sideBlades } = kit;
  if (!sideBlades) return model;
  return {
    ...model,
    addSideBlades() {
      const side = sideBlades();
      model.root.add(side.root);
      return side;
    },
  };
}
