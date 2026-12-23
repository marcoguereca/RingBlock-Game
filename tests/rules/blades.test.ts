import { describe, expect, it } from 'vitest';
import { createBrain, think, type AiKnobs } from '../../src/ai/brain';
import { RING_CLASICO } from '../../src/data/arenas';
import { AI_LEVELS } from '../../src/data/ai';
import { MODES } from '../../src/data/modes';
import { RIVALS } from '../../src/data/tournament';
import { PROTOTIPO, ROBOTS, withBlades } from '../../src/data/robots';
import { parseArena } from '../../src/rules/arena';
import { collapseTiles, createMatch, step } from '../../src/rules/match';
import { boostStats, deriveStats } from '../../src/rules/stats';
import { NO_INTENT, type Dir, type GameEvent, type Intent, type MatchState, type RobotState } from '../../src/rules/types';

const arena = parseArena(RING_CLASICO);
const base = deriveStats(PROTOTIPO);
const bladed = deriveStats(withBlades(PROTOTIPO, true));
const N = NO_INTENT;
const hold: Intent = { move: null, movePressed: false, charge: true };
const press = (move: Dir): Intent => ({ move, movePressed: true, charge: false });

/** Pelea con salidas fijas; `a` y `b` dicen dónde y cómo está cada robot. */
function setup(a: Partial<RobotState>, b: Partial<RobotState> = { x: 6, y: 6 }, stats = [bladed, base], mode: 'arcade' | 'pro' = 'arcade'): MatchState {
  const m = createMatch(arena, MODES[mode], stats);
  Object.assign(m.robots[0], a);
  Object.assign(m.robots[1], b);
  return m;
}

function run(m: MatchState, intents: Intent[], ticks: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < ticks; i++) events.push(...step(m, intents));
  return events;
}

describe('cuchillas laterales: piezas', () => {
  it('cargan más lento y marcan al robot', () => {
    expect(bladed.blades).toBe(true);
    expect(base.blades).toBeFalsy();
    expect(bladed.chargeMaxTicks).toBeGreaterThan(base.chargeMaxTicks);
    expect(bladed.chargeMinTicks).toBeGreaterThan(base.chargeMinTicks);
    expect(deriveStats(withBlades(PROTOTIPO, false))).toEqual(base);
  });
});

describe('cuchillas laterales: riesgo', () => {
  it('si una cuchilla queda fuera del ring al cargar, el robot pierde (sin tambaleo, en los dos modos)', () => {
    for (const mode of ['arcade', 'pro'] as const) {
      const m = setup({ x: 0, y: 4, facing: 'up' }, { x: 6, y: 6 }, [bladed, base], mode);
      const events = run(m, [hold, N], 1);
      expect(events, mode).toContainEqual({ type: 'fall', robot: 0 });
      expect(events.some((e) => e.type === 'teeter'), mode).toBe(false);
      expect(m.winner, mode).toBe(1);
    }
  });

  it('en el mismo lugar, sin cuchillas no pasa nada', () => {
    const m = setup({ x: 0, y: 4, facing: 'up' }, { x: 6, y: 6 }, [base, base]);
    expect(run(m, [hold, N], 5).some((e) => e.type === 'fall')).toBe(false);
  });

  it('girar mientras carga hasta sacar una cuchilla también tira', () => {
    const m = setup({ x: 4, y: 0, facing: 'down' });
    run(m, [hold, N], 3);
    expect(m.robots[0].mode).toBe('charging');
    const events = run(m, [{ move: 'right', movePressed: true, charge: true }, N], 1);
    expect(events).toContainEqual({ type: 'fall', robot: 0 });
  });

  it('si sueltas antes de la carga mínima, las cuchillas suben y no pasa nada', () => {
    const m = setup({ x: 4, y: 4, facing: 'up' });
    run(m, [hold, N], 3);
    run(m, [N, N], 1);
    expect(m.robots[0].mode).toBe('idle');
    Object.assign(m.robots[0], { x: 0 });
    expect(run(m, [N, N], 5).some((e) => e.type === 'fall')).toBe(false);
  });

  it('si la orilla se cae bajo una cuchilla abajo, el robot pierde', () => {
    const m = setup({ x: 1, y: 4, facing: 'up' });
    run(m, [hold, N], 2);
    const events = collapseTiles(m, [{ x: 0, y: 4 }]);
    expect(events).toContainEqual({ type: 'fall', robot: 0 });
  });

  it('embestir de modo que una cuchilla salga del ring tira al que embiste', () => {
    // Columna 1: al llegar a la fila 1 la cuchilla izquierda queda en (0, 1), que no existe.
    const m = setup({ x: 1, y: 3, facing: 'up', mode: 'dashing', timer: 0, dashLeft: 3, dashPush: 2 });
    const events = run(m, [N, N], 12);
    expect(events).toContainEqual({ type: 'fall', robot: 0 });
  });
});

describe('cuchillas laterales: ataque', () => {
  const dash = { x: 4, y: 6, facing: 'up' as const, mode: 'dashing' as const, timer: 0, dashLeft: 4, dashPush: 2 };

  it('la embestida pega en las 3 columnas', () => {
    for (const x of [3, 4, 5]) {
      const m = setup({ ...dash }, { x, y: 4 });
      const events = run(m, [N, N], 6);
      expect(events.some((e) => e.type === 'push' && e.target === 1), `columna ${x}`).toBe(true);
    }
  });

  it('sin cuchillas no alcanza a la columna de al lado', () => {
    const m = setup({ ...dash }, { x: 3, y: 4 }, [base, base]);
    expect(run(m, [N, N], 6).some((e) => e.type === 'push')).toBe(false);
  });

  it('rodar contra una cuchilla abajo es chocar con el robot: lo empuja y le quita la carga', () => {
    const m = setup({ x: 4, y: 4, facing: 'up' }, { x: 2, y: 4 });
    run(m, [hold, N], 2);
    const events = run(m, [hold, press('right')], 1);
    expect(events.some((e) => e.type === 'push' && e.target === 0)).toBe(true);
    expect(m.robots[0].mode).toBe('pushed');
    expect(m.robots[1]).toMatchObject({ x: 2, y: 4 });
  });

  it('dos embestidas de frente en columnas vecinas chocan', () => {
    const fight = { mode: 'dashing' as const, timer: 0, dashLeft: 3, dashPush: 2 };
    const m = setup({ x: 3, y: 3, facing: 'right', ...fight }, { x: 4, y: 4, facing: 'left', ...fight }, [bladed, bladed]);
    expect(run(m, [N, N], 1).some((e) => e.type === 'clash')).toBe(true);
  });
});

describe('cuchillas laterales: la computadora', () => {
  const knobs: AiKnobs = { reactionTicks: 4, aggression: 0, mistakeRate: 0, edgeCaution: 0.9, dodge: 1, chargeFill: 0.5 };

  it('se quita de las 3 columnas, no solo de la de enfrente', () => {
    // El rival carga hacia la derecha por la fila 3; la computadora está en la fila 4 (la de su cuchilla).
    const m = setup({ x: 2, y: 3, facing: 'right', mode: 'charging', chargeHeld: true, charge: 10 }, { x: 5, y: 4, facing: 'left' });
    for (let seed = 1; seed <= 5; seed++) expect(think(createBrain(1, knobs, seed), m).move, `semilla ${seed}`).toBe('down');
  });
});

describe('cuchillas laterales: rivales difíciles', () => {
  const knobs: AiKnobs = { reactionTicks: 1, aggression: 1, mistakeRate: 0, edgeCaution: 0, dodge: 0, chargeFill: 0.5 };
  /** Lo primero que haría la computadora (robot 1) con varias semillas. */
  const tries = (m: MatchState) => Array.from({ length: 40 }, (_, seed) => think(createBrain(1, knobs, seed + 1), m));

  it('desde el jefe de Japón se alternan: uno con cuchillas y el siguiente mejorado', () => {
    const kind = RIVALS.slice(4).map((r) => (r.blades ? (r.boost ? 'ambos' : 'cuchillas') : r.boost ? 'mejorado' : 'normal'));
    expect(kind).toEqual(['cuchillas', 'mejorado', 'cuchillas', 'mejorado', 'cuchillas', 'mejorado']);
    expect(RIVALS.slice(0, 4).some((r) => r.blades || r.boost)).toBe(false);
    expect(AI_LEVELS.dificil.blades).toBe(true);
    expect(AI_LEVELS.facil.blades).toBeFalsy();
    expect(AI_LEVELS.normal.blades).toBeFalsy();
  });

  it('un robot mejorado carga antes, pesa más y empuja más', () => {
    for (const id of ['brick', 'speedy', 'titan'] as const) {
      const s = deriveStats(ROBOTS[id].parts);
      const b = boostStats(s);
      expect(b.moveTicks).toBe(s.moveTicks);
      expect(b.chargeMaxTicks).toBeLessThan(s.chargeMaxTicks);
      expect(b.chargeMinTicks).toBeLessThan(s.chargeMinTicks);
      expect(b.weight).toBeGreaterThan(s.weight);
      expect(b.force).toBeGreaterThan(s.force);
      expect(b.dashRange).toBe(s.dashRange);
    }
  });

  it('la computadora no carga si al bajarlas una quedaría fuera del ring', () => {
    // En la orilla izquierda, con el rival más abajo en línea: una cuchilla quedaría en el vacío.
    const at = (stats: (typeof base)[]) => setup({ x: 0, y: 6 }, { x: 0, y: 3 }, stats);
    expect(tries(at([base, base])).some((i) => i.charge)).toBe(true); // sin cuchillas sí carga
    expect(tries(at([base, bladed])).some((i) => i.charge)).toBe(false);
  });

  it('cargando, no voltea hacia un lado que dejaría una cuchilla en el vacío', () => {
    const at = (stats: (typeof base)[]) => setup({ x: 0, y: 6 }, { x: 0, y: 3, facing: 'right', mode: 'charging', charge: 1, chargeHeld: true }, stats);
    // Con la carga recién empezada todavía no suelta: primero voltea hacia el rival.
    const turns = (stats: (typeof base)[]) =>
      Array.from({ length: 10 }, (_, seed) => think(Object.assign(createBrain(1, knobs, seed + 1), { chargeTarget: 99 }), at(stats)));
    expect(turns([base, base]).some((i) => i.move === 'down')).toBe(true); // sin cuchillas sí voltea
    expect(turns([base, bladed]).some((i) => i.move === 'down')).toBe(false);
  });
});
