import { describe, expect, it } from 'vitest';
import { createBrain, think, type AiKnobs } from '../../src/ai/brain';
import { RING_CLASICO } from '../../src/data/arenas';
import { ENVIRONMENTS, type FallingHazard } from '../../src/data/environments';
import { MODES } from '../../src/data/modes';
import { PROTOTIPO, withBlades } from '../../src/data/robots';
import { parseArena } from '../../src/rules/arena';
import { createBout, stepBout, type BoutEvent, type BoutState } from '../../src/rules/bout';
import { collapseTiles, createMatch, step } from '../../src/rules/match';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT, type Cell, type Dir, type GameEvent, type Intent, type MatchState, type RobotState } from '../../src/rules/types';

const arena = parseArena(RING_CLASICO);
const stats = deriveStats(PROTOTIPO);
const N = NO_INTENT;
const press = (move: Dir): Intent => ({ move, movePressed: true, charge: false });
const MERCADO = ENVIRONMENTS.mercado.hazard as FallingHazard;
/** Las cuatro esquinas del ring completo. */
const CORNERS = ['1,1', '7,1', '1,7', '7,7'];
const key = (c: Cell) => `${c.x},${c.y}`;

function setup(a: Partial<RobotState>, b: Partial<RobotState>, blocks: Cell[], all = [stats, stats]): MatchState {
  const m = createMatch(arena, MODES.arcade, all);
  Object.assign(m.robots[0], a);
  Object.assign(m.robots[1], b);
  m.blocks = blocks.map((c) => ({ ...c }));
  return m;
}

function run(m: MatchState, intents: Intent[], ticks: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < ticks; i++) events.push(...step(m, intents));
  return events;
}

describe('bloques sólidos (cajas en el piso)', () => {
  it('no se puede rodar encima: rebotas y te quedas, sin tambaleo', () => {
    const m = setup({ x: 4, y: 4 }, { x: 6, y: 6 }, [{ x: 5, y: 4 }]);
    const events = run(m, [press('right'), N], 1);
    expect(events).toContainEqual({ type: 'bump', robot: 0, target: null });
    run(m, [N, N], 12);
    expect(m.robots[0]).toMatchObject({ x: 4, y: 4, mode: 'idle' });
  });

  it('un empujón te deja contra el bloque', () => {
    // El robot 0 empuja al 1 hacia la derecha; detrás hay cajas.
    const m = setup({ x: 3, y: 4 }, { x: 4, y: 4 }, [{ x: 5, y: 4 }]);
    run(m, [press('right'), N], 1);
    expect(m.robots[1]).toMatchObject({ x: 4, y: 4 });
  });

  it('la embestida se detiene antes del bloque', () => {
    const m = setup({ x: 2, y: 4, facing: 'right', mode: 'dashing', timer: 0, dashLeft: 4, dashPush: 2 }, { x: 6, y: 6 }, [{ x: 4, y: 4 }]);
    run(m, [N, N], 30);
    expect(m.robots[0]).toMatchObject({ x: 3, y: 4, mode: 'idle' });
  });

  it('con cuchillas, una hoja que topa con el bloque también frena la embestida', () => {
    const bladed = deriveStats(withBlades(PROTOTIPO, true));
    const m = setup({ x: 2, y: 4, facing: 'right', mode: 'dashing', timer: 0, dashLeft: 4, dashPush: 2 }, { x: 6, y: 6 }, [{ x: 4, y: 5 }], [bladed, stats]);
    run(m, [N, N], 30);
    expect(m.robots[0]).toMatchObject({ x: 3, y: 4 });
  });

  it('si la orilla se cae, se lleva las cajas', () => {
    const m = setup({ x: 4, y: 4 }, { x: 6, y: 6 }, [{ x: 0, y: 4 }, { x: 3, y: 3 }]);
    collapseTiles(m, [{ x: 0, y: 4 }]);
    expect(m.blocks).toEqual([{ x: 3, y: 3 }]);
  });
});

describe('cajas del mercado', () => {
  const bout = (env: 'mercado' | 'bambu' = 'mercado', seed = 5) => createBout(arena, MODES.arcade, [stats, stats], seed, ENVIRONMENTS[env].hazard);

  /** Espera el aviso, pone al robot 0 debajo y avanza hasta el golpe. */
  function strike(b: BoutState): { events: BoutEvent[]; cells: Cell[] } {
    let cells: Cell[] = [];
    for (let i = 0; i < 400 && !cells.length; i++) {
      for (const e of stepBout(b, [N, N])) if (e.type === 'hazardWarn') cells = e.cells;
    }
    Object.assign(b.match.robots[0], { x: cells[1].x, y: cells[1].y, mode: 'idle' });
    const other = [
      { x: 4, y: 4 },
      { x: 2, y: 2 },
      { x: 6, y: 6 },
    ].find((p) => !cells.some((c) => key(c) === key(p)))!;
    Object.assign(b.match.robots[1], { ...other, mode: 'idle' });
    const events: BoutEvent[] = [];
    for (let i = 0; i < 200 && !events.some((e) => e.type === 'hazardStrike'); i++) events.push(...stepBout(b, [N, N]));
    return { events, cells };
  }

  it('al que le cae lo lanza a una esquina y queda aturdido un momento', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const b = bout('mercado', seed);
      const { events, cells } = strike(b);
      const me = b.match.robots[0];
      expect(events, `semilla ${seed}`).toContainEqual({ type: 'launched', robot: 0 });
      expect(CORNERS, `semilla ${seed}`).toContain(key(me));
      expect(cells.map(key)).not.toContain(key(me));
      expect(me.mode).toBe('stunned');
      expect(me.motion.kind).toBe('launch');
      // No puede moverse en el aire ni al aterrizar.
      for (let i = 0; i < MERCADO.stunTicks; i++) stepBout(b, [press('up'), N]);
      expect(me.mode).toBe('stunned');
    }
  });

  it('las cajas quedan como bloques en las casillas avisadas y luego desaparecen', () => {
    const b = bout();
    const { cells } = strike(b);
    stepBout(b, [N, N]);
    expect(b.match.blocks.map(key).sort()).toEqual(cells.map(key).sort());
    const gone: BoutEvent[] = [];
    for (let i = 0; i < MERCADO.blockTicks! + 2; i++) gone.push(...stepBout(b, [N, N]));
    expect(gone.some((e) => e.type === 'blocksGone')).toBe(true);
    expect(b.match.blocks.some((c) => cells.some((o) => key(o) === key(c)))).toBe(false);
  });

  it('el bambú pega igual: lanza a una esquina y los tallos quedan estorbando', () => {
    const b = bout('bambu');
    const { events, cells } = strike(b);
    stepBout(b, [N, N]);
    expect(events).toContainEqual({ type: 'launched', robot: 0 });
    expect(CORNERS).toContain(key(b.match.robots[0]));
    expect(b.match.blocks.map(key).sort()).toEqual(cells.map(key).sort());
  });
});

describe('cajas: la computadora', () => {
  const knobs: AiKnobs = { reactionTicks: 4, aggression: 1, mistakeRate: 0, edgeCaution: 0.9, dodge: 1, chargeFill: 0.5 };

  it('no intenta rodar contra un bloque ni embestir a través de él', () => {
    const m = setup({ x: 2, y: 4 }, { x: 6, y: 4, facing: 'left' }, [{ x: 5, y: 4 }]);
    for (let seed = 1; seed <= 20; seed++) {
      const intent = think(createBrain(1, knobs, seed), m);
      expect(intent.charge, `semilla ${seed}`).toBe(false);
      expect(intent.move, `semilla ${seed}`).not.toBe('left');
    }
  });
});
