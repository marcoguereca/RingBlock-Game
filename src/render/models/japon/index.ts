import type { RobotModel } from '../kit';
import { assemble, type SideBlades } from '../parts';
import { kitsuneKit } from './kitsune';
import { koiKit } from './koi';
import { ryuKit } from './ryu';
import { saruKit } from './saru';
import type { RivalKit } from './shared';
import { tanukiKit } from './tanuki';

// Los robots nuevos de Japón (diseño 1.3). Por ahora solo se ven en la galería.

export type RivalModelId = 'koi' | 'tanuki' | 'kitsune' | 'saru' | 'ryu';
export const RIVAL_MODEL_IDS: RivalModelId[] = ['koi', 'tanuki', 'kitsune', 'saru', 'ryu'];

const KITS: Record<RivalModelId, RivalKit> = { koi: koiKit, tanuki: tanukiKit, kitsune: kitsuneKit, saru: saruKit, ryu: ryuKit };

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
