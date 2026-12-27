import { describe, expect, it } from 'vitest';
import { buildParts, PART_SOURCES, stockBuild } from '../../src/data/parts';
import { allChallenges, challengeFor } from '../../src/rules/challenge';
import { decodeInputs, encodeInputs, MAX_STEPS, replay, RULES_VERSION } from '../../src/rules/replay';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT } from '../../src/rules/types';
import { BOTS, play, STOCK } from './replayBot';

const all = allChallenges();
const games = all.map((c, i) => ({ c, robot: i % 3, ...play(c, i % 3, BOTS[i % 3], c.seed + i) }));

function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16);
}

describe('repetir la pelea del reto', () => {
  it('anotar y leer las órdenes no cambia nada', () => {
    for (const g of games) expect(decodeInputs(encodeInputs(g.steps))).toEqual(g.steps);
    expect(encodeInputs([])).toBe('');
    expect(decodeInputs('')).toEqual([]);
  });

  it('la repetición da el mismo resultado y el mismo tiempo en todos los retos', () => {
    for (const g of games) {
      const again = replay(g.c, STOCK[g.robot], decodeInputs(encodeInputs(g.steps))!);
      expect([g.c.kind, g.c.rivals, again]).toEqual([g.c.kind, g.c.rivals, { verdict: g.verdict, ticks: g.ticks }]);
    }
  });

  it('lo apretado durante la cuenta regresiva no cambia el resultado', () => {
    const g = games.find((x) => x.verdict === 'won')!;
    const quiet = g.steps.map((s, i) => (i < 90 ? NO_INTENT : s));
    expect(replay(g.c, STOCK[g.robot], quiet)).toEqual({ verdict: 'won', ticks: g.ticks });
  });

  it('una jugada cortada no gana', () => {
    const g = games.find((x) => x.verdict === 'won')!;
    expect(replay(g.c, STOCK[g.robot], g.steps.slice(0, -1)).verdict).toBeNull();
  });

  it('rechaza texto mal formado o demasiado largo', () => {
    for (const bad of ['z', 'a0', '9a', 'a999999999', `a${MAX_STEPS + 1}`, `a${MAX_STEPS}b`, 'a 2']) expect([bad, decodeInputs(bad)]).toEqual([bad, null]);
    expect(decodeInputs(`a${MAX_STEPS}`)).toHaveLength(MAX_STEPS);
  });

  it('las reglas no cambian sin subir RULES_VERSION', () => {
    // Si esta prueba falla, cambiaron las reglas: sube RULES_VERSION y anota aquí la huella nueva.
    const parts = PART_SOURCES.map((id) => JSON.stringify(deriveStats(buildParts(stockBuild(id, true)))));
    const days = Array.from({ length: 60 }, (_, i) => JSON.stringify(challengeFor(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10))));
    const results = all.flatMap((c, i) => BOTS.map((knobs, b) => {
      const g = play(c, b, knobs, c.seed + i);
      return `${g.verdict} ${g.ticks} ${g.where}`;
    }));
    expect([RULES_VERSION, fnv([...parts, ...days, ...results].join('|'))]).toEqual([1, '31012388']);
  });
});
