import { describe, expect, it } from 'vitest';
import { buildParts, stockBuild } from '../../src/data/parts';
import { createPaint, PAINT, paintScore, stepPaint, type PaintState } from '../../src/rules/paintFloor';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT, type Dir, type Intent } from '../../src/rules/types';

const stats = (id: 'brick' | 'speedy' | 'titan') => deriveStats(buildParts(stockBuild(id)));
const go = (move: Dir, movePressed = false): Intent => ({ move, movePressed, charge: false });
const game = (seed = 1) => createPaint(stats('brick'), stats('speedy'), seed);
const DIRS: Dir[] = ['up', 'right', 'down', 'left'];
/** Lo que haría una persona que da vueltas. */
const wander = (n: number) => go(DIRS[Math.floor(n / 23) % 4]);
const run = (p: PaintState, steps: number, intent: (n: number) => Intent = () => NO_INTENT) => {
  for (let n = 0; n < steps; n++) stepPaint(p, intent(n));
  return p;
};
const drop = (p: PaintState, id: number) => {
  Object.assign(p.match.robots[id], { x: -1, y: 4, mode: 'falling', timer: 1 });
};

describe('Pinta el piso', () => {
  it('misma semilla y mismas órdenes, mismo resultado', () => {
    const [a, b] = [game(9), game(9)].map((p) => run(p, 700, wander));
    expect(a.owner).toEqual(b.owner);
    expect(a.match).toEqual(b.match);
  });

  it('pisar pinta, y si era del otro se lo quita', () => {
    const p = game();
    const me = p.match.robots[0];
    p.owner[me.y][me.x + 1] = 1;
    p.match.robots[1].x = 4;
    p.match.robots[1].y = 0;
    run(p, 1, () => go('right'));
    expect(p.owner[me.y][me.x]).toBe(0);
    const flat = p.owner.flat();
    expect(paintScore(p)).toEqual([flat.filter((o) => o === 0).length, flat.filter((o) => o === 1).length]);
    expect(paintScore(p)[0]).toBe(2);
  });

  it('caerse no termina: se vuelve a los 2 segundos con lo pintado', () => {
    const p = run(game(), 60, wander);
    const mine = paintScore(p)[0];
    drop(p, 0);
    const events = Array.from({ length: PAINT.backTicks }, () => stepPaint(p, NO_INTENT)).flat();
    expect(events.some((e) => e.type === 'roundOver')).toBe(false);
    expect(events.some((e) => e.type === 'roll' && e.robot === 1)).toBe(true);
    expect(mine).toBeGreaterThan(1);
    run(p, 2);
    const me = p.match.robots[0];
    expect(me.mode).toBe('idle');
    expect(p.match.arena.tiles[me.y][me.x]).toBe(true);
    expect(p.over).toBe(false);
  });

  it('también vuelven si caen los dos, y nunca encimados', () => {
    const p = run(game(), 20);
    // El otro está parado justo en mi salida.
    drop(p, 0);
    run(p, 10);
    drop(p, 1);
    run(p, PAINT.backTicks + 2);
    const [a, b] = p.match.robots;
    for (const r of [a, b]) expect(['falling', 'out']).not.toContain(r.mode);
    expect([a.x, a.y]).not.toEqual([b.x, b.y]);
  });

  it('dura 30 segundos y después ya no cambia', () => {
    const p = run(game(), PAINT.ticks - 1);
    expect(p.over).toBe(false);
    run(p, 1);
    expect([p.over, p.left]).toEqual([true, 0]);
    const before = structuredClone(p.match);
    run(p, 5, () => go('left'));
    expect(p.match).toEqual(before);
  });

  it('la computadora sí pinta, y no se cae sola', () => {
    for (let seed = 0; seed < 20; seed++) {
      const p = game(seed);
      const events = Array.from({ length: PAINT.ticks }, () => stepPaint(p, NO_INTENT)).flat();
      expect(paintScore(p)[1], `semilla ${seed}`).toBeGreaterThan(25);
      expect(events.some((e) => e.type === 'fall' && e.robot === 1)).toBe(false);
    }
  });
});
