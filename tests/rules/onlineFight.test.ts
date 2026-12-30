import { describe, expect, it } from 'vitest';
import { createBrain, think } from '../../src/ai/brain';
import { AI_LEVELS } from '../../src/data/ai';
import { ENVIRONMENTS, type EnvironmentId } from '../../src/data/environments';
import { stockBuild } from '../../src/data/parts';
import { boutHash, createOnlineBout, OnlineFight } from '../../src/net/fight';
import { MAX_ONLINE_STEPS, parseClient, type Start } from '../../src/net/protocol';
import { stepBout } from '../../src/rules/bout';
import { decodeInputs, encodeInputs, encodeIntent } from '../../src/rules/replay';
import type { Dir, Intent } from '../../src/rules/types';

const start = (extra: Partial<Start> = {}): Start => ({
  t: 'inicio', lado: 0, pase: 'x', semilla: 7, lugar: 'mar', enMs: 0, ordenes: ['', ''],
  jugadores: [
    { robot: stockBuild('brick'), pintura: 'original', apodo: [0, 0, 1] },
    { robot: stockBuild('speedy'), pintura: 'original', apodo: [1, 1, 2] },
  ],
  ...extra,
});
const go = (move: Dir): Intent => ({ move, movePressed: false, charge: false });

/** Una pelea del servidor con dos cerebros como personas. */
function play(s: Start, steps: number) {
  const bout = createOnlineBout(s);
  const brains = [0, 1].map((i) => createBrain(i, AI_LEVELS.normal.knobs, 50 + i));
  const sent: [Intent[], Intent[]] = [[], []];
  for (let n = 0; n < steps; n++) {
    const both = brains.map((b) => think(b, bout.match));
    both.forEach((i, k) => sent[k].push({ ...i }));
    stepBout(bout, both);
  }
  return { bout, sent };
}

describe('pelea en línea', () => {
  it.each(Object.keys(ENVIRONMENTS) as EnvironmentId[])('las órdenes dan la misma pelea: %s', (lugar) => {
    const { bout, sent } = play(start({ lugar }), 1500);
    for (const lado of [0, 1] as const) {
      const fight = new OnlineFight(start({ lugar, lado }));
      sent[0].forEach((_, i) => expect(fight.apply(i + 1, encodeIntent(sent[0][i]) + encodeIntent(sent[1][i]))).not.toBe('falta'));
      expect(fight.matches(1500, boutHash(bout))).toBe(true);
    }
  });

  it('reconectarse a los 9,000 pasos', () => {
    const { bout, sent } = play(start(), MAX_ONLINE_STEPS);
    const fight = new OnlineFight(start({ ordenes: [encodeInputs(sent[0]), encodeInputs(sent[1])] }));
    expect(fight.matches(MAX_ONLINE_STEPS, boutHash(bout))).toBe(true);
    expect(decodeInputs('a5401')).toBeNull();
    expect(decodeInputs('a9001', MAX_ONLINE_STEPS)).toBeNull();
  });

  /** Ya pasó la cuenta regresiva. */
  const fighting = (lado: 0 | 1 = 0) => {
    const f = new OnlineFight(start({ lado }));
    while (f.bout.phase !== 'fighting') f.apply(f.steps + 1, 'aa');
    return f;
  };

  it.each([0, 1] as const)('predict mueve mi robot, deja quieto lo demás y no toca lo confirmado: lado %i', (lado) => {
    const f = fighting(lado);
    const before = boutHash(f.bout);
    const me = f.bout.match.robots[lado];
    const dir: Dir = me.x < 4 ? 'right' : 'left';
    const view = f.predict(new Map([1, 2, 3, 4].map((n) => [f.steps + n, go(dir)])), f.steps + 4);
    expect(view.robots[lado].x).not.toBe(me.x);
    expect(view.robots[1 - lado].x).toBe(f.bout.match.robots[1 - lado].x);
    expect(view.arena.tiles).toEqual(f.bout.match.arena.tiles);
    expect(view.danger).toEqual(f.bout.match.danger);
    expect(boutHash(f.bout)).toBe(before);
  });

  it('predict nunca me tira', () => {
    const f = fighting();
    const own = new Map(Array.from({ length: 400 }, (_, i) => [f.steps + i + 1, { ...go('up'), movePressed: true }]));
    expect(f.predict(own, f.steps + 400).robots[0].mode).not.toMatch(/falling|out/);
  });

  it('paso repetido o salteado', () => {
    const f = new OnlineFight(start());
    f.apply(1, 'aa');
    for (const n of [1, 3]) expect(f.apply(n, 'aa')).toBe('falta');
    expect(f.apply(2, 'az')).toBe('falta');
    expect(f.steps).toBe(1);
  });
});

describe('parseClient', () => {
  const enter = { t: 'entrar', version: 1, reglas: 1, robot: stockBuild('brick'), pintura: 'original', apodo: [0, 0, 1] };
  it('acepta lo que manda el juego', () => {
    expect(parseClient(JSON.stringify(enter))).toEqual(enter);
    expect(parseClient('{"t":"orden","o":"b","n":3}')).toEqual({ t: 'orden', o: 'b', n: 3 });
  });
  it.each([
    ['pieza', JSON.stringify({ ...enter, robot: { ...enter.robot, motores: 'toString' } })],
    ['apodo', JSON.stringify({ ...enter, apodo: [999, 0, 1] })],
    ['pintura', JSON.stringify({ ...enter, pintura: 'constructor' })],
    ['letra', '{"t":"orden","o":"z","n":3}'],
    ['paso', '{"t":"orden","o":"a","n":-1}'],
    ['largo', JSON.stringify({ t: 'repetir', x: 'a'.repeat(600) })],
    ['roto', '{"t":'],
    ['nada', 'null'],
  ])('rechaza %s', (_, text) => expect(parseClient(text)).toBeNull());
});
