import { describe, expect, it } from 'vitest';
import { createBrain, think } from '../../src/ai/brain';
import { RING_CLASICO } from '../../src/data/arenas';
import { buildParts, stockBuild } from '../../src/data/parts';
import { parseArena } from '../../src/rules/arena';
import { bladesDown } from '../../src/rules/match';
import { deriveStats } from '../../src/rules/stats';
import { AFTER_TICKS, createLesson, isOver, stepLesson, type Lesson, type LessonId } from '../../src/rules/tutorial';
import { NO_INTENT, type Dir, type Intent } from '../../src/rules/types';

const arena = parseArena(RING_CLASICO);
const brick = deriveStats(buildParts(stockBuild('brick')));
const bladed = deriveStats(buildParts({ ...stockBuild('brick'), laterales: 'estreno' }));
const speedy = deriveStats(buildParts(stockBuild('speedy')));
const lesson = (id: LessonId, me = brick, seed = 1): Lesson => {
  const l = createLesson(id, arena, me, speedy, seed);
  stepLesson(l, NO_INTENT);
  return l;
};
const go = (dir: Dir, movePressed = false): Intent => ({ move: dir, movePressed, charge: false });
const HOLD: Intent = { move: null, movePressed: false, charge: true };
const run = (l: Lesson, intent: Intent, ticks: number) => Array.from({ length: ticks }, () => stepLesson(l, intent)).flat();
/** Mantiene `ticks` y suelta. */
const ram = (l: Lesson, ticks = 40) => {
  run(l, HOLD, ticks);
  run(l, NO_INTENT, 30);
};

describe('lecciones del tutorial', () => {
  it('está congelada hasta que se usa el control pedido', () => {
    const l = lesson('move');
    run(l, HOLD, 20);
    expect([l.frozen, l.bout.clock]).toEqual([true, 0]);
    run(l, go('right'), 1);
    expect(l.frozen).toBe(false);
  });

  it('un botón que venía apretado no cuenta', () => {
    const l = createLesson('dash', arena, brick, speedy, 1);
    run(l, HOLD, 60);
    expect(l.frozen).toBe(true);
  });

  it('rodar: se cumple a las 3 casillas y espera un momento', () => {
    const l = lesson('move');
    for (let i = 0; i < 200 && !l.done; i++) stepLesson(l, go('right'));
    expect(l.count).toBe(3);
    expect(isOver(l)).toBe(false);
    run(l, NO_INTENT, AFTER_TICKS);
    expect(isOver(l)).toBe(true);
  });

  it('rodar: si se cae, reaparece y conserva lo que llevaba', () => {
    const l = lesson('move');
    // Hacia la orilla de la izquierda: rueda dos casillas y luego se tira.
    for (let i = 0; i < 300 && l.after === null; i++) stepLesson(l, go('left', i % 2 === 0));
    expect(l.done).toBe(false);
    expect(l.count).toBe(2);
    run(l, NO_INTENT, AFTER_TICKS + 1);
    const me = l.bout.match.robots[0];
    expect([me.x, me.y, me.mode, l.count, l.after]).toEqual([2, 4, 'idle', 2, null]);
  });

  it('embestir: soltar pronto avisa y no cumple; cargando bien, sí', () => {
    const l = lesson('dash');
    run(l, HOLD, 3);
    run(l, NO_INTENT, 5);
    expect([l.early, l.done]).toEqual([true, false]);
    ram(l);
    expect([l.early, l.done]).toEqual([false, true]);
  });

  it('empujar y sacar se cumplen con una embestida cargada', () => {
    for (const id of ['push', 'out'] as const) {
      const l = lesson(id);
      ram(l);
      expect(l.done, id).toBe(true);
    }
  });

  it('sacar: si se cae quien juega, no cuenta', () => {
    const l = lesson('out');
    for (let i = 0; i < 400 && l.after === null; i++) stepLesson(l, go('up', i % 2 === 0));
    expect([l.done, l.after]).toEqual([false, 0]);
  });

  it('las cuchillas: bajan al mantener y el golpe ancho le pega al de la fila de al lado', () => {
    const hold = lesson('sideHold', bladed);
    run(hold, HOLD, 40);
    expect([hold.done, bladesDown(hold.bout.match.robots[0])]).toEqual([true, true]);
    const wide = lesson('sidePush', bladed);
    ram(wide, 60);
    expect(wide.done).toBe(true);
    const narrow = lesson('sidePush', brick);
    ram(narrow, 60);
    expect(narrow.done).toBe(false);
  });

  it('lo que solo se lee no se mueve y enseña el peligro', () => {
    for (const id of ['goal', 'heat', 'edge', 'sideEdge'] as const) {
      const l = lesson(id, bladed);
      run(l, HOLD, 60);
      expect([l.bout.clock, l.done], id).toEqual([0, false]);
    }
    expect(lesson('heat').bout.match.robots[0].heat).toBe(1);
    expect(lesson('edge').bout.warning.length).toBe(24);
    expect(bladesDown(lesson('sideEdge', bladed).bout.match.robots[0])).toBe(true);
  });

  it('el asalto final lo gana hasta alguien torpe', () => {
    // Lento, distraído y descuidado en la orilla: peor que la computadora en Fácil.
    const clumsy = { reactionTicks: 20, aggression: 0.4, mistakeRate: 0.2, edgeCaution: 0.4, dodge: 0, chargeFill: 0.2 };
    let first = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const l = lesson('round', brick, seed);
      const me = createBrain(0, clumsy, seed * 77);
      for (let i = 0; i < 30 * 90 && l.after === null; i++) stepLesson(l, think(me, l.bout.match));
      if (l.done) first++;
    }
    expect(first).toBeGreaterThanOrEqual(45); // y si pierde, se repite
  });
});
