import { describe, expect, it } from 'vitest';
import { RING_CLASICO } from '../../src/data/arenas';
import { BETWEEN_ROUNDS_TICKS, MODES, WINS_NEEDED } from '../../src/data/modes';
import { PROTOTIPO } from '../../src/data/robots';
import { parseArena, tileCount } from '../../src/rules/arena';
import { createBout, rematch, stepBout, timeLeftTicks, type BoutEvent, type BoutState } from '../../src/rules/bout';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT, type Dir, type Intent } from '../../src/rules/types';

const stats = deriveStats(PROTOTIPO);
const arena = parseArena(RING_CLASICO);
const N = NO_INTENT;
const press = (move: Dir): Intent => ({ move, movePressed: true, charge: false });

const bout = (mode: 'arcade' | 'pro' = 'arcade', seed?: number) => createBout(arena, MODES[mode], [stats, stats], seed);

function run(b: BoutState, ticks: number, intents: Intent[] = [N, N]): BoutEvent[] {
  const all: BoutEvent[] = [];
  for (let i = 0; i < ticks; i++) all.push(...stepBout(b, intents));
  return all;
}

/** Deja al perdedor en la orilla y el ganador lo empuja fuera. */
function winRound(b: BoutState, winner: 0 | 1): void {
  const [w, l] = winner === 0 ? [b.match.robots[0], b.match.robots[1]] : [b.match.robots[1], b.match.robots[0]];
  Object.assign(l, { x: 8, y: 4, mode: 'idle' });
  Object.assign(w, { x: 7, y: 4, facing: 'right', mode: 'idle' });
  stepBout(b, winner === 0 ? [press('right'), N] : [N, press('right')]);
}

function finishPause(b: BoutState): void {
  run(b, BETWEEN_ROUNDS_TICKS);
}

describe('inicio del asalto', () => {
  it('Arcade empieza de inmediato', () => {
    const b = bout('arcade');
    expect(b.phase).toBe('fighting');
    stepBout(b, [press('right'), N]);
    expect(b.match.robots[0].x).toBe(3);
  });

  it('Clásico tiene cuenta de 5 s y no deja moverse antes', () => {
    const b = bout('pro');
    expect(b.phase).toBe('countdown');
    run(b, MODES.pro.countdownTicks - 1, [press('right'), N]);
    expect(b.match.robots[0].x).toBe(2);
    const ev = stepBout(b, [N, N]);
    expect(ev).toContainEqual({ type: 'go' });
    expect(b.phase).toBe('fighting');
  });
});

describe('mejor de 3', () => {
  it('ganar un asalto suma 1 y, tras la pausa, empieza el siguiente', () => {
    const b = bout();
    winRound(b, 0);
    expect(b.phase).toBe('roundOver');
    expect(b.wins).toEqual([1, 0]);
    expect(b.lastResult).toEqual({ winner: 0, reason: 'out' });
    finishPause(b);
    expect(b.round).toBe(2);
    expect(b.phase).toBe('fighting');
    expect(b.match.robots.every((r) => r.mode === 'idle')).toBe(true);
  });

  it(`el primero en ganar ${WINS_NEEDED} asaltos gana la partida`, () => {
    const b = bout();
    winRound(b, 1);
    finishPause(b);
    winRound(b, 0);
    finishPause(b);
    winRound(b, 1);
    expect(b.wins).toEqual([1, 2]);
    const ev = run(b, BETWEEN_ROUNDS_TICKS);
    expect(ev).toContainEqual({ type: 'matchOver', winner: 1 });
    expect(b.phase).toBe('matchOver');
    expect(b.matchWinner).toBe(1);
    run(b, 30, [press('left'), press('left')]);
    expect(b.phase).toBe('matchOver'); // ya no se juega
  });

  it('la revancha reinicia el marcador', () => {
    const b = bout();
    winRound(b, 0);
    const r = rematch(b);
    expect(r.wins).toEqual([0, 0]);
    expect(r.round).toBe(1);
  });

  it('si los dos caen a la vez, el asalto se repite sin sumar', () => {
    const b = bout('pro');
    run(b, MODES.pro.countdownTicks);
    Object.assign(b.match.robots[0], { x: 0, y: 4 });
    Object.assign(b.match.robots[1], { x: 8, y: 4 });
    stepBout(b, [press('left'), press('right')]);
    expect(b.lastResult).toEqual({ winner: -1, reason: 'draw' });
    expect(b.wins).toEqual([0, 0]);
    finishPause(b);
    expect(b.round).toBe(1);
    expect(b.repeats).toBe(1);
  });
});

describe('Arcade: el ring se encoge', () => {
  it('a los 30 s la orilla parpadea y 1 s después se cae', () => {
    const b = bout('arcade');
    const before = tileCount(b.match.arena);
    run(b, MODES.arcade.shrinkStartTicks - 1);
    expect(b.warning).toHaveLength(0);
    const warn = run(b, 1);
    expect(warn.some((e) => e.type === 'shrinkWarning')).toBe(true);
    const edge = b.warning.length;
    expect(edge).toBeGreaterThan(0);
    run(b, MODES.arcade.shrinkWarnTicks);
    expect(tileCount(b.match.arena)).toBe(before - edge);
    expect(b.warning).toHaveLength(0);
  });

  it('cada 3 s se cae otra capa', () => {
    const b = bout('arcade');
    run(b, MODES.arcade.shrinkStartTicks + MODES.arcade.shrinkWarnTicks);
    const after1 = tileCount(b.match.arena);
    run(b, MODES.arcade.shrinkEveryTicks);
    expect(tileCount(b.match.arena)).toBeLessThan(after1);
  });

  it('un robot sobre una casilla que se cae, se cae con ella', () => {
    const b = bout('arcade');
    Object.assign(b.match.robots[1], { x: 8, y: 4 }); // en la orilla
    run(b, MODES.arcade.shrinkStartTicks + MODES.arcade.shrinkWarnTicks);
    expect(b.lastResult).toEqual({ winner: 0, reason: 'out' });
  });

  it('aunque nadie se mueva, el ring encogido decide el asalto sin repetirlo por tiempo', () => {
    const b = bout('arcade');
    run(b, MODES.arcade.roundTicks + 1);
    expect(b.lastResult).not.toBeNull();
    expect(b.lastResult?.reason).not.toBe('time');
  });

  it('el reloj marca lo que falta y no baja de 0', () => {
    const b = bout('arcade');
    run(b, 30);
    expect(timeLeftTicks(b)).toBe(MODES.arcade.roundTicks - 30);
    b.clock = MODES.arcade.roundTicks + 50;
    expect(timeLeftTicks(b)).toBe(0);
  });
});

describe('Clásico: tiempo', () => {
  it('el ring no se encoge y, si se acaba el tiempo, el asalto se repite', () => {
    const b = bout('pro');
    const tiles = tileCount(b.match.arena);
    run(b, MODES.pro.countdownTicks + MODES.pro.roundTicks);
    expect(tileCount(b.match.arena)).toBe(tiles);
    expect(b.lastResult).toEqual({ winner: -1, reason: 'time' });
    finishPause(b);
    expect(b.repeats).toBe(1);
    expect(b.phase).toBe('countdown');
  });
});

describe('partida pura', () => {
  it('misma semilla e intenciones = mismo resultado', () => {
    const play = () => {
      const b = bout('arcade', 99);
      const dirs: Dir[] = ['up', 'right', 'down', 'left'];
      for (let i = 0; i < 2000; i++) stepBout(b, [i % 7 === 0 ? press(dirs[i % 4]) : N, i % 11 === 0 ? press(dirs[(i + 2) % 4]) : N]);
      return JSON.stringify({ wins: b.wins, round: b.round, phase: b.phase, robots: b.match.robots, tiles: b.match.arena.tiles });
    };
    expect(play()).toBe(play());
  });
});
