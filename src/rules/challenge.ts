import { ENVIRONMENTS, type EnvironmentId } from '../data/environments';
import { MODES } from '../data/modes';
import { buildParts, stockBuild, type RivalId } from '../data/parts';
import { RIVALS, type Rival } from '../data/tournament';
import { createBout, type BoutEvent, type BoutState } from './bout';
import { boostStats, deriveStats } from './stats';
import type { Arena, Intent, RobotStats } from './types';

// El reto del día (versión 1.6): sale de la fecha, igual para todos, sin servidor. La pelea es la
// misma para quien juegue ese día: tipo, rival, lugar y semilla del azar.

export const KINDS = ['rush', 'nocharge', 'three', 'hazard', 'royale'] as const;
export type ChallengeKind = (typeof KINDS)[number];

export interface Challenge {
  /** 'AAAA-MM-DD'; vacío en la lista de combinaciones posibles. */
  day: string;
  kind: ChallengeKind;
  /** Uno, o dos en Battle Royale. */
  rivals: RivalId[];
  env: EnvironmentId;
  seed: number;
}

/** Embestidas que hay en «tres embestidas». */
export const DASHES = 3;
/** Cuenta regresiva antes de que corra el reloj. */
const COUNTDOWN_TICKS = 3 * 30;

/** FNV-1a: un número a partir de un texto, igual en cualquier aparato. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

const make = (kind: ChallengeKind, rivals: RivalId[], env: EnvironmentId): Challenge => ({ day: '', kind, rivals, env, seed: hash(`${kind} ${rivals.join('+')} ${env}`) });

/** Casi nadie los gana (medido con la computadora jugando): romperían la racha del reto diario. */
const tooHard = (c: Challenge) => c.rivals.includes('jaguar') || (c.kind === 'nocharge' && (c.rivals[0] === 'ryu' || c.rivals[0] === 'quetzal'));

/** Todas las combinaciones que pueden tocar. La prueba comprueba que cada una se puede ganar. */
export function allChallenges(): Challenge[] {
  const out: Challenge[] = [];
  for (const country of ['japon', 'mexico'] as const) {
    const rivals = RIVALS.filter((r) => r.country === country);
    const dangerous = (Object.keys(ENVIRONMENTS) as EnvironmentId[]).filter((id) => ENVIRONMENTS[id].country === country && ENVIRONMENTS[id].hazard !== null);
    for (const r of rivals) {
      for (const kind of ['rush', 'nocharge', 'three'] as const) out.push(make(kind, [r.id], r.environment));
      for (const env of dangerous) out.push(make('hazard', [r.id], env));
    }
    rivals.forEach((a, i) => rivals.slice(i + 1).forEach((b) => out.push(make('royale', [a.id, b.id], a.environment))));
  }
  return out.filter((c) => !tooHard(c));
}

const rivalOf = (id: RivalId): Rival => RIVALS.find((r) => r.id === id)!;

/** El reto de ese día. El tipo va rotando; sábado y domingo salen rivales de México. */
export function challengeFor(day: string): Challenge {
  const [y, m, d] = day.split('-').map(Number);
  const number = Date.UTC(y, m - 1, d) / 86_400_000; // días desde 1970
  const kind = KINDS[number % KINDS.length];
  const weekDay = (number + 4) % 7; // 0 = domingo (el día 0 fue jueves)
  const country = weekDay === 0 || weekDay === 6 ? 'mexico' : 'japon';
  const pool = allChallenges().filter((c) => c.kind === kind && rivalOf(c.rivals[0]).country === country);
  const seed = hash(day);
  return { ...pool[seed % pool.length], day, seed };
}

function rivalStats(id: RivalId): RobotStats {
  const rival = rivalOf(id);
  const stats = deriveStats(buildParts(stockBuild(id, !!rival.blades)));
  return rival.boost ? boostStats(stats) : stats;
}

/** La pelea del reto: un asalto, reglas Arcade, con peligro solo si el reto es de peligros. */
export function challengeBout(c: Challenge, arena: Arena, player: RobotStats): BoutState {
  const mode = { ...MODES.arcade, countdownTicks: COUNTDOWN_TICKS };
  const hazard = c.kind === 'hazard' ? ENVIRONMENTS[c.env].hazard : null;
  return createBout(arena, mode, [player, ...c.rivals.map(rivalStats)], c.seed, hazard, 1);
}

/** La orden de la persona, con la regla del reto aplicada. `dashes`: embestidas que ya hizo. */
export function ruleIntent(c: Challenge, dashes: number, intent: Intent): Intent {
  return c.kind === 'three' && dashes >= DASHES && intent.charge ? { ...intent, charge: false } : intent;
}

export type Verdict = 'won' | 'out' | 'draw' | 'charge';

/** ¿Con lo que pasó en este paso ya terminó el reto? */
export function judge(c: Challenge, events: readonly BoutEvent[]): Verdict | null {
  for (const e of events) {
    if (c.kind === 'nocharge' && e.type === 'dash' && e.robot === 0) return 'charge';
    if (c.kind === 'royale' && e.type === 'fall' && e.robot === 0) return 'out';
    if (e.type === 'roundResult') return e.result.winner === 0 ? 'won' : e.result.winner > 0 ? 'out' : 'draw';
  }
  return null;
}
