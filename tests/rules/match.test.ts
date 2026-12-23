import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RING_CLASICO } from '../../src/data/arenas';
import { MODES } from '../../src/data/modes';
import { PROTOTIPO } from '../../src/data/robots';
import { parseArena, tileCount } from '../../src/rules/arena';
import { createMatch, pushCells, step } from '../../src/rules/match';
import { faceTowards, isEdge } from '../../src/rules/spawn';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT, type Dir, type GameEvent, type Intent, type MatchState } from '../../src/rules/types';

const stats = deriveStats(PROTOTIPO);
const N = NO_INTENT;

function match(mode: 'arcade' | 'pro' = 'arcade'): MatchState {
  return createMatch(parseArena(RING_CLASICO), MODES[mode], [stats, stats]);
}

function place(m: MatchState, id: number, x: number, y: number, facing: Dir): void {
  Object.assign(m.robots[id], { x, y, facing });
}

const press = (move: Dir): Intent => ({ move, movePressed: true, charge: false });
const hold = (move: Dir): Intent => ({ move, movePressed: false, charge: false });
const charge: Intent = { move: null, movePressed: false, charge: true };

function run(m: MatchState, ticks: number, intents: Intent[] = [N, N]): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < ticks; i++) all.push(...step(m, intents));
  return all;
}

/** Carga la embestida `ticks` pasos y la suelta. */
function chargeAndRelease(m: MatchState, id: number, ticks: number): GameEvent[] {
  const intents = (i: Intent): Intent[] => (id === 0 ? [i, N] : [N, i]);
  const ev = run(m, ticks + 1, intents(charge)); // 1 paso para empezar a cargar + `ticks` cargando
  return ev.concat(step(m, intents(N)));
}

describe('ring clásico', () => {
  it('tiene 69 casillas y salidas enfrentadas', () => {
    const arena = parseArena(RING_CLASICO);
    expect(tileCount(arena)).toBe(69);
    expect(arena.starts).toEqual([
      { x: 2, y: 4, facing: 'right' },
      { x: 6, y: 4, facing: 'left' },
    ]);
  });
});

describe('salida al azar', () => {
  const arena = parseArena(RING_CLASICO);
  const make = (seed: number) => createMatch(arena, MODES.arcade, [stats, stats], seed);

  it('cada robot sale en su mitad, fuera de la orilla, separados y mirándose', () => {
    for (let seed = 0; seed < 300; seed++) {
      const [a, b] = make(seed).robots;
      expect(a.x).toBeLessThan(4);
      expect(b.x).toBeGreaterThan(4);
      expect(isEdge(arena, a.x, a.y) || isEdge(arena, b.x, b.y)).toBe(false);
      expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)).toBeGreaterThanOrEqual(3);
      expect(a.facing).toBe(faceTowards(a, b));
      expect(b.facing).toBe(faceTowards(b, a));
    }
  });

  it('misma semilla = misma salida, y no siempre sale igual', () => {
    const pos = (seed: number) => make(seed).robots.map((r) => [r.x, r.y, r.facing]);
    expect(pos(42)).toEqual(pos(42));
    const distinct = new Set(Array.from({ length: 50 }, (_, s) => JSON.stringify(pos(s))));
    expect(distinct.size).toBeGreaterThan(10);
  });
});

describe('rodar', () => {
  it('mueve una casilla y tarda lo que dicen las piezas', () => {
    const m = match();
    step(m, [press('right'), N]);
    expect(m.robots[0]).toMatchObject({ x: 3, y: 4, mode: 'rolling' });
    run(m, stats.moveTicks);
    expect(m.robots[0].mode).toBe('idle');
  });

  it('rodar hacia el rival lo empuja 1 casilla y uno se queda en su lugar', () => {
    const m = match();
    place(m, 0, 4, 4, 'right');
    place(m, 1, 5, 4, 'left');
    const ev = step(m, [press('right'), N]);
    expect(m.robots[0]).toMatchObject({ x: 4, mode: 'bumping' });
    expect(m.robots[1]).toMatchObject({ x: 6, mode: 'pushed' });
    expect(ev).toContainEqual({ type: 'push', attacker: 0, target: 1, cells: 1, dir: 'right' });
  });

  it('empujar al rival desde la orilla lo tira y termina el asalto', () => {
    const m = match();
    place(m, 0, 7, 4, 'right');
    place(m, 1, 8, 4, 'left');
    const ev = step(m, [press('right'), N]);
    expect(m.robots[1].mode).toBe('falling');
    expect(m.phase).toBe('over');
    expect(m.winner).toBe(0);
    expect(ev).toContainEqual({ type: 'roundOver', winner: 0 });
  });
});

describe('tambaleo (Arcade)', () => {
  it('moverse hacia afuera te deja tambaleando en la orilla', () => {
    const m = match();
    place(m, 0, 0, 4, 'left');
    step(m, [hold('left'), N]);
    expect(m.robots[0]).toMatchObject({ x: 0, y: 4, mode: 'teetering' });
  });

  it('moverse hacia adentro te salva', () => {
    const m = match();
    place(m, 0, 0, 4, 'left');
    step(m, [press('left'), N]);
    const ev = step(m, [press('right'), N]);
    expect(m.robots[0]).toMatchObject({ x: 1, mode: 'rolling' });
    expect(ev).toContainEqual({ type: 'saved', robot: 0 });
  });

  it('mantener la tecla no te tira; volver a apretar hacia afuera sí', () => {
    const m = match();
    place(m, 0, 0, 4, 'left');
    step(m, [press('left'), N]);
    run(m, 3, [hold('left'), N]);
    expect(m.robots[0].mode).toBe('teetering');
    step(m, [press('left'), N]);
    expect(m.robots[0].mode).toBe('falling');
  });

  it('si el rival te toca mientras te tambaleas, te caes', () => {
    const m = match();
    place(m, 0, 0, 4, 'left');
    place(m, 1, 2, 4, 'left');
    step(m, [press('left'), N]);
    step(m, [N, press('left')]); // el rival llega a (1,4)
    run(m, stats.moveTicks);
    expect(m.robots[0].mode).toBe('teetering');
    step(m, [N, press('left')]);
    expect(m.robots[0].mode).toBe('falling');
    expect(m.winner).toBe(1);
  });

  it('si se acaba el tiempo del tambaleo, te recuperas en la orilla', () => {
    const m = match();
    place(m, 0, 0, 4, 'left');
    step(m, [press('left'), N]);
    run(m, MODES.arcade.teeterTicks);
    expect(m.robots[0]).toMatchObject({ x: 0, mode: 'idle' });
  });
});

describe('modo Clásico', () => {
  it('moverse hacia afuera te tira directo', () => {
    const m = match('pro');
    place(m, 0, 0, 4, 'left');
    step(m, [press('left'), N]);
    expect(m.robots[0].mode).toBe('falling');
    expect(m.winner).toBe(1);
  });

  it('la embestida tarda más en cargar', () => {
    const m = match('pro');
    place(m, 0, 1, 4, 'right');
    place(m, 1, 4, 2, 'left');
    chargeAndRelease(m, 0, stats.chargeMinTicks); // suficiente en Arcade, no en Clásico
    expect(m.robots[0].mode).toBe('idle');
  });
});

describe('embestida', () => {
  it('con carga completa empuja 3 casillas', () => {
    const m = match();
    place(m, 0, 1, 4, 'right');
    place(m, 1, 4, 4, 'left');
    chargeAndRelease(m, 0, stats.chargeMaxTicks);
    run(m, 6);
    expect(m.robots[1].x).toBe(7);
    expect(m.robots[0]).toMatchObject({ x: 3, dashHit: true });
  });

  it('con carga mínima empuja 2 casillas', () => {
    const m = match();
    place(m, 0, 1, 4, 'right');
    place(m, 1, 4, 4, 'left');
    chargeAndRelease(m, 0, stats.chargeMinTicks);
    run(m, 6);
    expect(m.robots[1].x).toBe(6);
  });

  it('un toque corto no embiste', () => {
    const m = match();
    chargeAndRelease(m, 0, 2);
    expect(m.robots[0]).toMatchObject({ x: 2, mode: 'idle' });
  });

  it('mientras cargas no te mueves, pero puedes apuntar', () => {
    const m = match();
    step(m, [charge, N]);
    run(m, 3, [{ move: 'up', movePressed: true, charge: true }, N]);
    expect(m.robots[0]).toMatchObject({ x: 2, y: 4, facing: 'up', mode: 'charging' });
  });

  it('si fallas, te pasas de largo y te caes sin tambaleo', () => {
    const m = match();
    place(m, 0, 6, 4, 'right');
    place(m, 1, 2, 2, 'left');
    chargeAndRelease(m, 0, stats.chargeMaxTicks);
    run(m, 10);
    expect(m.robots[0].mode).toBe('falling');
    expect(m.winner).toBe(1);
  });

  it('dos embestidas iguales de frente: los dos retroceden 1', () => {
    const m = match();
    run(m, stats.chargeMaxTicks + 1, [charge, charge]);
    const ev = run(m, 4, [N, N]);
    expect(ev.some((e) => e.type === 'clash')).toBe(true);
    expect(m.robots[0].x).toBe(2);
    expect(m.robots[1].x).toBe(6);
  });
});

describe('choques al mismo tiempo', () => {
  it('rodar a la misma casilla: rebotan los dos', () => {
    const m = match();
    place(m, 0, 3, 4, 'right');
    place(m, 1, 5, 4, 'left');
    step(m, [press('right'), press('left')]);
    expect(m.robots[0]).toMatchObject({ x: 3, mode: 'bumping' });
    expect(m.robots[1]).toMatchObject({ x: 5, mode: 'bumping' });
  });

  it('rodar uno hacia el otro: rebotan los dos', () => {
    const m = match();
    place(m, 0, 3, 4, 'right');
    place(m, 1, 4, 4, 'left');
    step(m, [press('right'), press('left')]);
    expect(m.robots[0].x).toBe(3);
    expect(m.robots[1].x).toBe(4);
  });

  it('si el rival se quita en el mismo paso, ocupas su casilla', () => {
    const m = match();
    place(m, 0, 3, 4, 'right');
    place(m, 1, 4, 4, 'left');
    step(m, [press('right'), press('up')]);
    expect(m.robots[0]).toMatchObject({ x: 4, y: 4, mode: 'rolling' });
    expect(m.robots[1]).toMatchObject({ x: 4, y: 3, mode: 'rolling' });
  });

  it('si los dos se caen en el mismo paso, es empate', () => {
    const m = match('pro');
    place(m, 0, 0, 4, 'left');
    place(m, 1, 8, 4, 'right');
    step(m, [press('left'), press('right')]);
    expect(m.phase).toBe('over');
    expect(m.winner).toBe(-1);
  });
});

describe('empuje y peso', () => {
  it('un robot más pesado sale menos lejos', () => {
    const light = { ...stats };
    const heavy = { ...stats, weight: 2 };
    expect(pushCells(3, light, light)).toBe(3);
    expect(pushCells(3, light, heavy)).toBe(2);
    expect(pushCells(1, light, heavy)).toBe(1); // siempre al menos 1
  });
});

describe('reglas puras', () => {
  it('mismas intenciones = mismo resultado', () => {
    const script = (seed: number): Intent[][] => {
      let s = seed;
      const dirs: (Dir | null)[] = ['up', 'down', 'left', 'right', null, null];
      return Array.from({ length: 400 }, () =>
        [0, 1].map(() => {
          s = (s * 1103515245 + 12345) >>> 0;
          const move = dirs[s % dirs.length];
          return { move, movePressed: move !== null && s % 3 === 0, charge: (s >> 8) % 4 === 0 };
        }),
      );
    };
    const play = () => {
      const m = match();
      for (const intents of script(7)) step(m, intents);
      return JSON.stringify(m);
    };
    expect(play()).toBe(play());
  });

  it('la carpeta rules/ no usa Three.js, la página, el reloj ni azar sin semilla', () => {
    const dir = join(__dirname, '../../src/rules');
    const forbidden = [/from ['"]three/, /\bwindow\b/, /\bdocument\b/, /Math\.random/, /Date\.now|new Date/, /performance\./];
    for (const file of readdirSync(dir)) {
      const code = readFileSync(join(dir, file), 'utf-8').replace(/\/\/.*$/gm, '');
      for (const pattern of forbidden) expect(code, `${file} usa ${pattern}`).not.toMatch(pattern);
    }
  });
});
