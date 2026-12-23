import { describe, expect, it } from 'vitest';
import { createBrain, think } from '../../src/ai/brain';
import { AI_LEVELS } from '../../src/data/ai';
import { RING_CLASICO, RING_GRANDE } from '../../src/data/arenas';
import { HEAT, MODES } from '../../src/data/modes';
import { PROTOTIPO } from '../../src/data/robots';
import { parseArena, tileCount } from '../../src/rules/arena';
import { createBout, stepBout } from '../../src/rules/bout';
import { createMatch, pushCells, step } from '../../src/rules/match';
import { isEdge } from '../../src/rules/spawn';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT, type Dir, type Intent, type MatchState } from '../../src/rules/types';

const stats = deriveStats(PROTOTIPO);
const N = NO_INTENT;
const charge: Intent = { move: null, movePressed: false, charge: true };
const big = parseArena(RING_GRANDE);
const four = [stats, stats, stats, stats];

const match = (mode: 'arcade' | 'pro' = 'arcade'): MatchState => createMatch(parseArena(RING_CLASICO), MODES[mode], [stats, stats]);

/** Embestida de carga mínima del robot 0 desde la orilla izquierda, y espera a que termine. */
function dash(m: MatchState, facing: Dir = 'right'): void {
  Object.assign(m.robots[0], { x: 1, y: 2, facing, mode: 'idle' });
  Object.assign(m.robots[1], { x: 4, y: 7, mode: 'idle' });
  for (let i = 0; i <= Math.round(stats.chargeMinTicks * m.mode.chargeTimeMult); i++) step(m, [charge, N]);
  step(m, [N, N]);
  for (let i = 0; i < 25; i++) step(m, [N, N]);
}

describe('sobrecalentamiento', () => {
  it('los asaltos empiezan en frío', () => {
    expect(match().robots.map((r) => r.heat)).toEqual([0, 0]);
  });

  it('en Arcade cada embestida calienta y tres seguidas llegan al máximo', () => {
    const m = match();
    dash(m);
    expect(m.robots[0].heat).toBeGreaterThan(0.2);
    expect(m.robots[0].heat).toBeLessThan(HEAT.perDash);
    dash(m);
    dash(m);
    expect(m.robots[0].heat).toBeGreaterThan(0.85);
    expect(m.robots[0].heat).toBeLessThanOrEqual(1);
  });

  it('se enfría solo', () => {
    const m = match();
    dash(m);
    for (let i = 0; i < 300; i++) step(m, [N, N]);
    expect(m.robots[0].heat).toBe(0);
  });

  it('en Clásico no hay calor', () => {
    const m = match('pro');
    dash(m);
    expect(m.robots[0].heat).toBe(0);
  });

  it('caliente te empujan más lejos (hasta 60 % más)', () => {
    expect(pushCells(3, stats, stats)).toBe(3);
    expect(pushCells(3, stats, stats, 1)).toBe(5);
    expect(pushCells(1, stats, stats, 1)).toBe(2);
    expect(pushCells(1, stats, stats, 0)).toBe(1);
  });

  it('el empujón de rodar usa el calor del que lo recibe', () => {
    const m = match();
    Object.assign(m.robots[0], { x: 2, y: 4, mode: 'idle' });
    Object.assign(m.robots[1], { x: 3, y: 4, mode: 'idle', heat: 1 });
    step(m, [{ move: 'right', movePressed: true, charge: false }, N]);
    expect(m.robots[1].x).toBe(5);
  });
});

describe('ring grande', () => {
  it('es de 11×11 con cuatro salidas dentro, sin compartir fila ni columna', () => {
    expect([big.width, big.height]).toEqual([11, 11]);
    expect(tileCount(big)).toBeGreaterThan(100);
    expect(big.starts).toHaveLength(4);
    expect(big.starts.every((s) => !isEdge(big, s.x, s.y))).toBe(true);
    expect(new Set(big.starts.map((s) => s.x)).size).toBe(4);
    expect(new Set(big.starts.map((s) => s.y)).size).toBe(4);
  });

  it('sortea quién sale en cada esquina', () => {
    const cells = (seed: number) => createMatch(big, MODES.arcade, four, seed).robots.map((r) => `${r.x},${r.y}`);
    for (let seed = 0; seed < 50; seed++) expect(new Set(cells(seed)).size).toBe(4);
    expect(new Set(Array.from({ length: 50 }, (_, s) => cells(s)[0])).size).toBe(4);
    expect(cells(7)).toEqual(cells(7));
  });

  it('el asalto sigue hasta que queda uno', () => {
    const m = createMatch(big, MODES.arcade, four);
    for (const id of [1, 2]) Object.assign(m.robots[id], { x: 0, y: 0, mode: 'out' });
    step(m, [N, N, N, N]);
    expect(m.phase).toBe('fighting');
    m.robots[3].mode = 'out';
    step(m, [N, N, N, N]);
    expect([m.phase, m.winner]).toEqual(['over', 0]);
  });
});

describe('computadora contra varios', () => {
  const knobs = { ...AI_LEVELS.dificil.knobs, mistakeRate: 0, aggression: 1 };

  it('ataca a quien tiene más cerca, no siempre al jugador 1', () => {
    const m = createMatch(big, MODES.arcade, four);
    Object.assign(m.robots[0], { x: 2, y: 5 });
    Object.assign(m.robots[1], { x: 5, y: 5 });
    Object.assign(m.robots[2], { x: 5, y: 9 });
    Object.assign(m.robots[3], { x: 6, y: 5 });
    expect(think(createBrain(1, knobs, 1), m).move).toBe('right');
  });

  it('esquiva a cualquiera que le esté cargando de frente', () => {
    const m = createMatch(big, MODES.arcade, four);
    Object.assign(m.robots[0], { x: 9, y: 9 });
    Object.assign(m.robots[1], { x: 5, y: 5 });
    Object.assign(m.robots[2], { x: 2, y: 5, facing: 'right', mode: 'charging', chargeHeld: true });
    Object.assign(m.robots[3], { x: 5, y: 6 });
    expect(think(createBrain(1, { ...knobs, dodge: 1 }, 1), m).move).toBe('up'); // abajo hay otro robot
  });

  it('cuatro computadoras terminan una partida completa', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const bout = createBout(big, MODES.arcade, four, seed);
      const brains = four.map((_, i) => createBrain(i, AI_LEVELS.normal.knobs, seed * 10 + i));
      const winners = new Set<number>();
      for (let t = 0; t < 30 * 60 * 10 && bout.phase !== 'matchOver'; t++) {
        for (const e of stepBout(bout, brains.map((b) => think(b, bout.match)))) if (e.type === 'matchOver') winners.add(e.winner);
      }
      expect(bout.phase).toBe('matchOver');
      expect(winners.size).toBe(1);
      expect(bout.wins).toHaveLength(4);
    }
  });
});
