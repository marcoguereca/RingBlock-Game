import { describe, expect, it } from 'vitest';
import { createBrain, think, type AiKnobs } from '../../src/ai/brain';
import { RING_CLASICO, RING_GRANDE } from '../../src/data/arenas';
import { ENVIRONMENTS } from '../../src/data/environments';
import { buildParts, stockBuild } from '../../src/data/parts';
import { ROBOT_ORDER } from '../../src/data/robots';
import { RIVALS } from '../../src/data/tournament';
import { parseArena } from '../../src/rules/arena';
import { stepBout, type BoutState } from '../../src/rules/bout';
import { allChallenges, challengeBout, challengeFor, judge, KINDS, ruleIntent, type Challenge } from '../../src/rules/challenge';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT } from '../../src/rules/types';

const small = parseArena(RING_CLASICO);
const big = parseArena(RING_GRANDE);
const stock = ROBOT_ORDER.map((id) => deriveStats(buildParts(stockBuild(id))));
const countryOf = (id: string) => RIVALS.find((r) => r.id === id)!.country;

/** Juega el reto con un bot en el lugar de la persona; devuelve cómo terminó. */
function play(c: Challenge, robot: number, knobs: AiKnobs, botSeed: number) {
  const bout: BoutState = challengeBout(c, c.kind === 'royale' ? big : small, stock[robot]);
  const me = createBrain(0, knobs, botSeed);
  const foes = c.rivals.map((id, i) => createBrain(i + 1, RIVALS.find((r) => r.id === id)!.knobs, c.seed + i + 1));
  let dashes = 0;
  for (let i = 0; i < 30 * 120; i++) {
    const intents = bout.phase === 'fighting' ? [ruleIntent(c, dashes, think(me, bout.match)), ...foes.map((f) => think(f, bout.match))] : bout.stats.map(() => NO_INTENT);
    const events = stepBout(bout, intents);
    dashes += events.filter((e) => e.type === 'dash' && e.robot === 0).length;
    const verdict = judge(c, events);
    if (verdict) return { verdict, ticks: bout.clock, dashes };
  }
  return { verdict: 'none' as const, ticks: bout.clock, dashes };
}

/** Jugadores de prueba: uno fuerte, uno paciente que contraataca y uno muy agresivo. */
const BOTS: AiKnobs[] = [
  { reactionTicks: 2, aggression: 0.75, mistakeRate: 0, edgeCaution: 1, dodge: 0.95, chargeFill: 0.7, counter: 0.6 },
  { reactionTicks: 3, aggression: 0.3, mistakeRate: 0.02, edgeCaution: 1, dodge: 0.9, chargeFill: 0.3, counter: 1 },
  { reactionTicks: 2, aggression: 1, mistakeRate: 0.02, edgeCaution: 0.9, dodge: 0.6, chargeFill: 0.1 },
];

describe('reto del día', () => {
  it('la misma fecha da siempre el mismo reto', () => {
    expect(challengeFor('2027-01-06')).toEqual(challengeFor('2027-01-06'));
    expect(challengeFor('2027-01-06')).not.toEqual(challengeFor('2027-01-11'));
  });

  it('en cinco días seguidos salen los cinco tipos', () => {
    const kinds = [4, 5, 6, 7, 8].map((d) => challengeFor(`2027-01-0${d}`).kind);
    expect(new Set(kinds).size).toBe(KINDS.length);
  });

  it('entre semana salen rivales de Japón y en fin de semana de México', () => {
    // 2027-01-08 es viernes; 09 y 10, sábado y domingo.
    for (const [day, country] of [['2027-01-08', 'japon'], ['2027-01-09', 'mexico'], ['2027-01-10', 'mexico'], ['2027-01-11', 'japon']] as const) {
      for (const id of challengeFor(day).rivals) expect(countryOf(id)).toBe(country);
    }
  });

  it('el Battle Royale trae dos rivales distintos y el resto uno; solo «entre peligros» tiene peligro', () => {
    for (const c of allChallenges()) {
      expect(new Set(c.rivals).size).toBe(c.kind === 'royale' ? 2 : 1);
      const bout = challengeBout(c, c.kind === 'royale' ? big : small, stock[0]);
      expect(bout.hazardDef !== null).toBe(c.kind === 'hazard');
      if (c.kind === 'hazard') expect(ENVIRONMENTS[c.env].hazard).not.toBeNull();
    }
  });

  it('empieza con una cuenta de 3 segundos y es de un solo asalto', () => {
    const c = challengeFor('2027-01-06');
    const bout = challengeBout(c, c.kind === 'royale' ? big : small, stock[0]);
    expect(bout.phase).toBe('countdown');
    expect(bout.phaseTicks).toBe(90);
    expect(bout.winsNeeded).toBe(1);
  });

  it('«sin embestir» se pierde al embestir', () => {
    const c = allChallenges().find((x) => x.kind === 'nocharge')!;
    expect(judge(c, [{ type: 'dash', robot: 0, dir: 'right' }])).toBe('charge');
    expect(judge(c, [{ type: 'dash', robot: 1, dir: 'right' }])).toBeNull();
  });

  it('con «tres embestidas» la cuarta ya no carga', () => {
    const c = allChallenges().find((x) => x.kind === 'three')!;
    const charge = { move: null, movePressed: false, charge: true };
    expect(ruleIntent(c, 2, charge).charge).toBe(true);
    expect(ruleIntent(c, 3, charge).charge).toBe(false);
  });

  it('ganar, perder y empatar el asalto', () => {
    const c = challengeFor('2027-01-06');
    const result = (winner: number, reason: 'out' | 'draw' | 'time') => judge(c, [{ type: 'roundResult', result: { winner, reason } }]);
    expect(result(0, 'out')).toBe('won');
    expect(result(1, 'out')).toBe('out');
    expect(result(-1, 'draw')).toBe('draw');
    expect(result(-1, 'time')).toBe('draw');
  });

  it('en Battle Royale, si te sacan se acaba aunque sigan los demás', () => {
    const c = allChallenges().find((x) => x.kind === 'royale')!;
    expect(judge(c, [{ type: 'fall', robot: 0 }])).toBe('out');
    expect(judge(c, [{ type: 'fall', robot: 2 }])).toBeNull();
  });

  it('todas las combinaciones se pueden ganar con el robot inicial', () => {
    const impossible: string[] = [];
    for (const c of allChallenges()) {
      let won = false;
      for (let n = 0; n < 60 && !won; n++) won = play(c, n % 3, BOTS[Math.floor(n / 3) % 3], c.seed + n * 31).verdict === 'won';
      if (!won) impossible.push(`${c.kind} ${c.rivals.join('+')} ${c.env}`);
    }
    expect(impossible).toEqual([]);
  }, 600_000);
});
