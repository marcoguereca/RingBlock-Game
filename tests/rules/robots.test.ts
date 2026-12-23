import { describe, expect, it } from 'vitest';
import { RING_CLASICO } from '../../src/data/arenas';
import { MODES } from '../../src/data/modes';
import { PROTOTIPO, ROBOTS } from '../../src/data/robots';
import { parseArena } from '../../src/rules/arena';
import { createMatch, pushCells, step } from '../../src/rules/match';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT, type Intent, type RobotStats } from '../../src/rules/types';

const brick = deriveStats(ROBOTS.brick.parts);
const speedy = deriveStats(ROBOTS.speedy.parts);
const titan = deriveStats(ROBOTS.titan.parts);
const normal = deriveStats(PROTOTIPO);

describe('las características salen de las piezas', () => {
  it('Brick (pesado) rueda más lento que Speedy (motores potentes)', () => {
    expect(brick.moveTicks).toBeGreaterThan(titan.moveTicks);
    expect(titan.moveTicks).toBeGreaterThan(speedy.moveTicks);
  });

  it('Brick es el más difícil de mover y Speedy el más fácil', () => {
    expect(pushCells(1, titan, brick)).toBeLessThanOrEqual(pushCells(1, titan, normal));
    expect(pushCells(3, normal, brick)).toBeLessThan(pushCells(3, normal, speedy));
  });

  it('la embestida de Titan empuja más lejos que la de los otros', () => {
    for (const target of [brick, speedy, titan]) {
      expect(pushCells(3, titan, target)).toBeGreaterThanOrEqual(pushCells(3, speedy, target));
    }
    expect(pushCells(3, titan, titan)).toBeGreaterThan(pushCells(3, normal, titan));
  });

  it('Titan carga más lento', () => {
    expect(titan.chargeMinTicks).toBeGreaterThan(brick.chargeMinTicks);
    expect(titan.chargeMaxTicks).toBeGreaterThan(speedy.chargeMaxTicks);
  });

  it('nadie empuja 0 casillas', () => {
    const all = [brick, speedy, titan];
    for (const a of all) for (const d of all) expect(pushCells(1, a, d)).toBeGreaterThanOrEqual(1);
  });
});

describe('en una pelea', () => {
  const arena = parseArena(RING_CLASICO);
  const hold = (dir: 'right'): Intent => ({ move: dir, movePressed: true, charge: false });

  function rollFor(stats: RobotStats, ticks: number): number {
    const s = createMatch(arena, MODES.arcade, [stats, normal]);
    s.robots[1].x = 8; // fuera del camino
    s.robots[1].y = 0;
    s.robots[0].y = 4;
    s.robots[0].x = 1;
    for (let i = 0; i < ticks; i++) step(s, [hold('right'), NO_INTENT]);
    return s.robots[0].x;
  }

  it('en el mismo tiempo, Speedy avanza más casillas que Brick', () => {
    expect(rollFor(speedy, 20)).toBeGreaterThan(rollFor(brick, 20));
  });
});
