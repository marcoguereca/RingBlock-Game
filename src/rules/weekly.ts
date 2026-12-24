import type { EnvironmentId } from '../data/environments';
import type { RivalId } from '../data/parts';
import { SKIN_IDS, weekPieces, type SkinId, type SkinPiece } from '../data/skins';
import { challengeBout, type Challenge } from './challenge';
import type { BoutState } from './bout';
import type { Arena, RobotStats } from './types';

// El reto semanal (versión 1.7): tres peleas fijas por semana, una por cada pieza de la skin.

export interface WeeklyChallenge {
  piece: SkinPiece;
  kind: 'duel' | 'royale';
  /** Victorias que pide. */
  wins: number;
  /** true = con cuchillas laterales, false = sin ellas, null = como tengas el robot. */
  sides: boolean | null;
  /** La pelea, con la misma forma que el reto del día. */
  fight: Challenge;
}

type Spec = [rivals: RivalId[], env: EnvironmentId, wins: number, sides: boolean | null];

const SPECS: Record<SkinId, [Spec[], Spec[]]> = {
  luchador: [
    [[['axolotl'], 'trajinera', 2, null], [['coyote'], 'desierto', 1, null], [['axolotl', 'coyote'], 'desierto', 1, false]],
    [[['colibri'], 'desierto', 2, true], [['quetzal'], 'lluvia', 1, null], [['coyote', 'quetzal'], 'desierto', 1, null]],
  ],
  taquero: [
    [[['koi'], 'mar', 2, null], [['axolotl'], 'trajinera', 1, null], [['koi', 'axolotl'], 'mar', 1, false]],
    [[['tanuki'], 'mar', 2, true], [['quetzal'], 'lluvia', 1, null], [['axolotl', 'quetzal'], 'mar', 1, null]],
  ],
  tiburon: [
    [[['koi'], 'mar', 2, null], [['tanuki'], 'mar', 1, null], [['koi', 'tanuki'], 'mar', 1, false]],
    [[['axolotl'], 'trajinera', 2, true], [['ryu'], 'volcan', 1, null], [['axolotl', 'koi'], 'mar', 1, null]],
  ],
  dino: [
    [[['tanuki'], 'nevado', 2, null], [['saru'], 'nevado', 1, null], [['koi', 'tanuki'], 'nevado', 1, false]],
    [[['kitsune'], 'azotea', 2, true], [['coyote', 'quetzal'], 'desierto', 1, null], [['jaguar'], 'piramide', 1, null]],
  ],
  samurai: [
    [[['kitsune'], 'nevado', 2, null], [['saru'], 'nevado', 1, null], [['kitsune', 'saru'], 'nevado', 1, false]],
    [[['koi'], 'mar', 2, true], [['ryu'], 'volcan', 1, null], [['kitsune', 'tanuki'], 'nevado', 1, null]],
  ],
  abeja: [
    [[['colibri'], 'desierto', 2, null], [['coyote'], 'desierto', 1, null], [['colibri', 'coyote'], 'desierto', 1, false]],
    [[['kitsune'], 'azotea', 2, true], [['quetzal'], 'lluvia', 1, null], [['colibri', 'quetzal'], 'desierto', 1, null]],
  ],
};

export function challengesOf(skin: SkinId, half: 0 | 1): WeeklyChallenge[] {
  return SPECS[skin][half].map(([rivals, env, wins, sides], i) => {
    const piece = weekPieces(half)[i];
    const kind = rivals.length > 1 ? 'royale' : 'duel';
    const seed = 1000 + SKIN_IDS.indexOf(skin) * 100 + half * 10 + i;
    return { piece, kind, wins, sides, fight: { day: '', kind: kind === 'royale' ? 'royale' : 'rush', rivals, env, seed } };
  });
}

/** La pelea de un reto. `attempt` cambia el azar para que dos victorias no sean la misma pelea. */
export function weeklyBout(c: WeeklyChallenge, arena: Arena, player: RobotStats, attempt: number): BoutState {
  return challengeBout({ ...c.fight, seed: c.fight.seed + attempt * 31 }, arena, player);
}
