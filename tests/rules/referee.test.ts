import { describe, expect, it } from 'vitest';
import { en, es } from '../../src/i18n/texts';
import { STATIONS } from '../../src/data/street';
import { KINDS } from '../../src/rules/challenge';
import { stageOf } from '../../src/ui/challengeStage';

// El puesto del referee: un edificio aparte para el reto del día y su pantalla sencilla.

describe('puesto del referee', () => {
  it('es una estación propia, lejos de la tienda', () => {
    const referee = STATIONS.find((s) => s.id === 'referee')!;
    const shop = STATIONS.find((s) => s.id === 'retos')!;
    expect(referee).toBeTruthy();
    expect(Math.hypot(referee.at[0] - shop.at[0], referee.at[1] - shop.at[1])).toBeGreaterThan(4);
  });

  it('cada tipo de reto se dice en una sola frase corta, en los dos idiomas', () => {
    for (const texts of [es, en] as Record<string, string>[]) {
      for (const kind of KINDS) {
        const goal = texts[`challenge.goal.${kind}`];
        expect(goal, kind).toContain('{rivals}');
        expect(goal.length, goal).toBeLessThanOrEqual(45);
      }
    }
  });
});

describe('momento de la pantalla del reto', () => {
  const won = { won: true, fresh: true };

  it('sin jugar: listo para jugar', () => expect(stageOf(false, null)).toBe('ready'));
  it('al perder: otra vez', () => expect(stageOf(false, { won: false, fresh: false })).toBe('retry'));
  it('la primera victoria del día se festeja', () => expect(stageOf(true, won)).toBe('celebrate'));
  it('ya cumplido: se puede compartir', () => {
    expect(stageOf(true, null)).toBe('done');
    expect(stageOf(true, { won: true, fresh: false })).toBe('done');
    expect(stageOf(true, { won: false, fresh: false })).toBe('done');
  });
});
