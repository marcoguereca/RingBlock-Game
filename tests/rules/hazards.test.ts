import { describe, expect, it } from 'vitest';
import { createBrain, think } from '../../src/ai/brain';
import { RING_CLASICO } from '../../src/data/arenas';
import { ENVIRONMENTS, type FallingHazard, type IceHazard, type VanishingHazard, type WindHazard } from '../../src/data/environments';
import { MODES } from '../../src/data/modes';
import { PROTOTIPO, ROBOTS } from '../../src/data/robots';
import { RIVALS } from '../../src/data/tournament';
import { isTile, parseArena } from '../../src/rules/arena';
import { createBout, stepBout, type BoutEvent, type BoutState } from '../../src/rules/bout';
import { isEdge } from '../../src/rules/spawn';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT, type Cell, type Dir, type Intent } from '../../src/rules/types';

const stats = deriveStats(PROTOTIPO);
const arena = parseArena(RING_CLASICO);
const N = NO_INTENT;
const press = (move: Dir): Intent => ({ move, movePressed: true, charge: false });
const BAMBU = ENVIRONMENTS.bambu.hazard as FallingHazard;
const VOLCAN = ENVIRONMENTS.volcan.hazard as VanishingHazard;
const AZOTEA = ENVIRONMENTS.azotea.hazard as WindHazard;
const NEVADO = ENVIRONMENTS.nevado.hazard as IceHazard;
const VEC: Record<Dir, Cell> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

type Env = 'bambu' | 'volcan' | 'azotea' | 'nevado' | 'mercado' | 'desierto' | 'lluvia' | 'piramide';
const bout = (env: Env, mode: 'arcade' | 'pro' = 'arcade', seed = 5) =>
  createBout(arena, MODES[mode], [stats, stats], seed, ENVIRONMENTS[env].hazard);

/** Avanza hasta que pase un evento de ese tipo (o se acabe el tope). */
function until(b: BoutState, type: BoutEvent['type'], max = 30 * 60): BoutEvent {
  for (let i = 0; i < max; i++) {
    const e = stepBout(b, [N, N]).find((ev) => ev.type === type);
    if (e) return e;
  }
  throw new Error(`No pasó ${type}`);
}

/** Pone a cada robot en una casilla (quietos). */
function place(b: BoutState, a: Cell, c: Cell): void {
  Object.assign(b.match.robots[0], { x: a.x, y: a.y, mode: 'idle' });
  Object.assign(b.match.robots[1], { x: c.x, y: c.y, mode: 'idle' });
}

/** Una casilla del ring lejos de las dadas, para dejar ahí al otro robot. */
function farFrom(b: BoutState, cells: Cell[]): Cell {
  for (let y = 0; y < arena.height; y++)
    for (let x = 0; x < arena.width; x++)
      if (isTile(b.match.arena, x, y) && !isEdge(arena, x, y) && cells.every((c) => Math.abs(c.x - x) + Math.abs(c.y - y) > 2)) return { x, y };
  throw new Error('sin casilla libre');
}

describe('peligros: en Clásico solo cambia el paisaje', () => {
  it('Clásico no usa el peligro del ambiente', () => {
    for (const env of ['bambu', 'volcan', 'azotea', 'nevado'] as const) {
      const b = bout(env, 'pro');
      expect(b.hazard.def).toBeNull();
      const events: BoutEvent[] = [];
      for (let i = 0; i < 30 * 50; i++) events.push(...stepBout(b, [N, N]));
      expect(events.some((e) => e.type.startsWith('hazard'))).toBe(false);
    }
  });

  it('el mar con torii no tiene peligro ni en Arcade', () => {
    expect(ENVIRONMENTS.mar.hazard).toBeNull();
  });
});

describe('cosas que caen (bosque de bambú)', () => {
  it('avisa con sombra antes de pegar, en una fila de casillas dentro del ring', () => {
    const b = bout('bambu');
    const warn = until(b, 'hazardWarn');
    expect(b.clock).toBe(BAMBU.startTicks);
    if (warn.type !== 'hazardWarn') throw new Error();
    expect(warn.cells).toHaveLength(BAMBU.length);
    expect(warn.cells.every((c) => isTile(b.match.arena, c.x, c.y))).toBe(true);
    const sameRow = warn.cells.every((c) => c.y === warn.cells[0].y);
    const sameCol = warn.cells.every((c) => c.x === warn.cells[0].x);
    expect(sameRow || sameCol).toBe(true);
    expect(b.match.danger).toEqual(warn.cells); // la computadora ve el aviso
    until(b, 'hazardStrike');
    expect(b.clock).toBe(BAMBU.startTicks + BAMBU.warnTicks);
    expect(b.match.danger).toEqual([]);
  });

  it('al que le cae sale volando, queda aturdido y luego vuelve a moverse', () => {
    const b = bout('bambu');
    const warn = until(b, 'hazardWarn');
    if (warn.type !== 'hazardWarn') throw new Error();
    place(b, warn.cells[1], farFrom(b, warn.cells));
    let launched = false;
    for (let i = 0; i < BAMBU.warnTicks; i++) launched ||= stepBout(b, [N, N]).some((e) => e.type === 'launched' && e.robot === 0);
    expect(launched).toBe(true);
    const me = b.match.robots[0];
    expect(me.mode).toBe('stunned');
    const at = { x: me.x, y: me.y }; // ya está en su esquina
    for (let i = 0; i < BAMBU.stunTicks; i++) stepBout(b, [press('up'), N]);
    expect({ x: me.x, y: me.y }).toEqual(at); // en el aire y aturdido: no se mueve
    for (let i = 0; i < 90 && me.mode === 'stunned'; i++) stepBout(b, [N, N]);
    expect(me.mode).toBe('idle');
  });

  it('quitarse de la sombra a tiempo salva', () => {
    const b = bout('bambu');
    const warn = until(b, 'hazardWarn');
    if (warn.type !== 'hazardWarn') throw new Error();
    place(b, farFrom(b, warn.cells), farFrom(b, [...warn.cells, farFrom(b, warn.cells)]));
    const events: BoutEvent[] = [];
    for (let i = 0; i < BAMBU.warnTicks; i++) events.push(...stepBout(b, [N, N]));
    expect(events.some((e) => e.type === 'hazardStrike')).toBe(true);
    expect(events.some((e) => e.type === 'stunned' || e.type === 'launched')).toBe(false);
  });

  it('un robot que se tambalea en la orilla se cae si le pega el tallo', () => {
    const b = bout('bambu');
    const warn = until(b, 'hazardWarn');
    if (warn.type !== 'hazardWarn') throw new Error();
    const c = warn.cells[0];
    place(b, c, farFrom(b, warn.cells));
    Object.assign(b.match.robots[0], { mode: 'teetering', timer: 999, teeterDir: 'up' });
    const events: BoutEvent[] = [];
    for (let i = 0; i < BAMBU.warnTicks; i++) events.push(...stepBout(b, [N, N]));
    expect(events).toContainEqual({ type: 'fall', robot: 0 });
  });
});

describe('casillas que desaparecen (volcán)', () => {
  it('brillan, desaparecen y vuelven; nunca en la orilla', () => {
    const b = bout('volcan');
    const warn = until(b, 'hazardWarn');
    if (warn.type !== 'hazardWarn') throw new Error();
    expect(b.clock).toBe(VOLCAN.startTicks);
    expect(warn.cells).toHaveLength(VOLCAN.cells);
    expect(warn.cells.some((c) => isEdge(arena, c.x, c.y))).toBe(false);
    until(b, 'hazardStrike');
    expect(warn.cells.every((c) => !isTile(b.match.arena, c.x, c.y))).toBe(true);
    const back = until(b, 'hazardRestore');
    expect(b.clock).toBe(VOLCAN.startTicks + VOLCAN.warnTicks + VOLCAN.goneTicks);
    if (back.type !== 'hazardRestore') throw new Error();
    expect(back.cells.every((c) => isTile(b.match.arena, c.x, c.y))).toBe(true);
  });

  it('el robot que se queda en la lava se cae y pierde el asalto', () => {
    const b = bout('volcan');
    const warn = until(b, 'hazardWarn');
    if (warn.type !== 'hazardWarn') throw new Error();
    place(b, warn.cells[0], farFrom(b, warn.cells));
    const events: BoutEvent[] = [];
    for (let i = 0; i < BAMBU.warnTicks + 2; i++) events.push(...stepBout(b, [N, N]));
    expect(events).toContainEqual({ type: 'fall', robot: 0 });
    expect(b.lastResult).toEqual({ winner: 1, reason: 'out' });
  });

  it('en Arcade, rodar hacia la lava tambalea como en la orilla', () => {
    const b = bout('volcan');
    const warn = until(b, 'hazardWarn');
    if (warn.type !== 'hazardWarn') throw new Error();
    const hole = warn.cells[0];
    until(b, 'hazardStrike');
    place(b, { x: hole.x - 1, y: hole.y }, farFrom(b, [...warn.cells, { x: hole.x - 1, y: hole.y }]));
    const ev = stepBout(b, [press('right'), N]);
    expect(ev).toContainEqual({ type: 'teeter', robot: 0 });
  });

  it('el ring que se encoge no confunde la lava con la orilla', () => {
    const b = bout('volcan');
    const warn = until(b, 'hazardWarn');
    if (warn.type !== 'hazardWarn') throw new Error();
    until(b, 'hazardStrike');
    // Hace que el aviso del ring que se encoge caiga mientras hay lava.
    b.nextShrinkAt = b.clock + MODES.arcade.shrinkWarnTicks;
    const sw = until(b, 'shrinkWarning');
    if (sw.type !== 'shrinkWarning') throw new Error();
    const ringEdge = arena.tiles.flatMap((row, y) => row.map((t, x) => t && isEdge(arena, x, y))).filter(Boolean).length;
    expect(sw.cells).toBe(ringEdge); // solo la orilla de afuera
  });
});

describe('empujón (viento en la azotea)', () => {
  /** Avanza hasta el aviso del viento y devuelve su dirección. */
  function windWarn(b: BoutState): Dir {
    const warn = until(b, 'hazardWarn');
    if (warn.type !== 'hazardWarn' || !warn.dir) throw new Error();
    expect(warn.kind).toBe('wind');
    return warn.dir;
  }

  it('avisa marcando la orilla hacia donde va a soplar', () => {
    const b = bout('azotea');
    const dir = windWarn(b);
    expect(b.clock).toBe(AZOTEA.startTicks);
    const v = VEC[dir];
    expect(b.match.danger.length).toBeGreaterThan(0);
    for (const c of b.match.danger) expect(isTile(b.match.arena, c.x + v.x, c.y + v.y)).toBe(false);
  });

  it('la ráfaga mueve a los dos robots una casilla hacia donde sopla', () => {
    const b = bout('azotea');
    const dir = windWarn(b);
    const v = VEC[dir];
    const a = farFrom(b, []);
    const c = farFrom(b, [a]);
    place(b, a, c);
    const events: BoutEvent[] = [];
    for (let i = 0; i < AZOTEA.warnTicks; i++) events.push(...stepBout(b, [N, N]));
    expect(events.some((e) => e.type === 'hazardStrike')).toBe(true);
    expect(events.some((e) => e.type === 'push')).toBe(false); // no es un golpe del rival
    const [r0, r1] = b.match.robots;
    expect({ x: r0.x, y: r0.y }).toEqual({ x: a.x + v.x, y: a.y + v.y });
    expect({ x: r1.x, y: r1.y }).toEqual({ x: c.x + v.x, y: c.y + v.y });
  });

  it('quien se queda en la orilla marcada sale volando', () => {
    const b = bout('azotea');
    windWarn(b);
    const edge = b.match.danger[0];
    place(b, edge, farFrom(b, b.match.danger));
    const events: BoutEvent[] = [];
    for (let i = 0; i < AZOTEA.warnTicks + 2; i++) events.push(...stepBout(b, [N, N]));
    expect(events).toContainEqual({ type: 'fall', robot: 0 });
  });

  it('la computadora cuidadosa casi siempre se aleja de la orilla marcada', () => {
    let fell = 0;
    const tries = 20;
    for (let seed = 1; seed <= tries; seed++) {
      const b = bout('azotea', 'arcade', seed);
      windWarn(b);
      const edge = b.match.danger[Math.floor(b.match.danger.length / 2)];
      place(b, farFrom(b, b.match.danger), edge);
      const brain = createBrain(1, RIVALS[4].knobs, seed);
      for (let t = 0; t < AZOTEA.warnTicks + 2; t++) if (stepBout(b, [N, think(brain, b.match)]).some((e) => e.type === 'fall' && e.robot === 1)) fell++;
    }
    expect(fell).toBeLessThanOrEqual(tries * 0.25);
  });
});

describe('resbalar (hielo en el monte nevado)', () => {
  /** Espera a que se congele la mancha y la devuelve. */
  function frozen(b: BoutState): Cell[] {
    const warn = until(b, 'hazardWarn');
    if (warn.type !== 'hazardWarn') throw new Error();
    expect(warn.kind).toBe('ice');
    expect(warn.cells).toHaveLength(NEVADO.width * NEVADO.height);
    until(b, 'hazardStrike');
    expect(b.match.ice).toEqual(warn.cells);
    return warn.cells;
  }

  it('el hielo aparece después de la escarcha y se derrite', () => {
    const b = bout('nevado');
    frozen(b);
    const at = b.clock;
    expect(at).toBe(NEVADO.startTicks + NEVADO.warnTicks);
    for (let i = 0; i < NEVADO.iceTicks; i++) stepBout(b, [N, N]);
    // La primera mancha ya se derritió (puede haber otra nueva, que dura más).
    expect(b.hazard.iced.every((g) => g.until > at + NEVADO.iceTicks)).toBe(true);
  });

  it('al rodar sobre el hielo se sigue de largo hasta salir de él', () => {
    const b = bout('nevado');
    const ice = frozen(b);
    // Una fila de la mancha: entrar por la izquierda y soltar la tecla.
    const row = ice.filter((c) => c.y === ice[0].y).sort((p, q) => p.x - q.x);
    const start = { x: row[0].x - 1, y: row[0].y };
    if (!isTile(b.match.arena, start.x, start.y)) return; // la mancha toca la orilla: este caso no aplica
    place(b, start, farFrom(b, [...ice, start]));
    stepBout(b, [press('right'), N]);
    for (let i = 0; i < 40; i++) stepBout(b, [N, N]);
    const me = b.match.robots[0];
    const last = row[row.length - 1];
    if (me.mode === 'falling' || me.mode === 'out') expect(isTile(b.match.arena, last.x + 1, last.y)).toBe(false);
    else expect({ x: me.x, y: me.y }).toEqual({ x: last.x + 1, y: last.y });
  });

  it('resbalar hacia afuera del ring tira sin tambaleo', () => {
    const b = bout('nevado');
    frozen(b);
    // Hielo de prueba en la orilla derecha: el robot entra rodando y se va de largo.
    const y = 3;
    let edgeX = 0;
    while (isTile(b.match.arena, edgeX + 1, y)) edgeX++;
    b.match.ice = [{ x: edgeX, y }];
    b.hazard.iced = [{ x: edgeX, y, until: Infinity }];
    place(b, { x: edgeX - 1, y }, farFrom(b, [{ x: edgeX, y }, { x: edgeX - 1, y }]));
    const events: BoutEvent[] = [];
    events.push(...stepBout(b, [press('right'), N]));
    for (let i = 0; i < 20; i++) events.push(...stepBout(b, [N, N]));
    expect(events).toContainEqual({ type: 'slide', robot: 0 });
    expect(events).toContainEqual({ type: 'fall', robot: 0 });
    expect(events.some((e) => e.type === 'teeter')).toBe(false);
  });
});

describe('peligros y computadora', () => {
  it('la misma semilla da los mismos peligros', () => {
    const cellsOf = (seed: number) => {
      const b = bout('volcan', 'arcade', seed);
      const all: string[] = [];
      for (let i = 0; i < 30 * 25; i++) for (const e of stepBout(b, [N, N])) if (e.type === 'hazardWarn') all.push(JSON.stringify(e.cells));
      return all;
    };
    expect(cellsOf(3)).toEqual(cellsOf(3));
    expect(cellsOf(3).length).toBeGreaterThan(2);
  });

  it('con peligros, las partidas de la computadora terminan', () => {
    const brick = deriveStats(ROBOTS.brick.parts);
    const speedy = deriveStats(ROBOTS.speedy.parts);
    for (const env of ['bambu', 'volcan', 'azotea', 'nevado'] as const) {
      for (let seed = 1; seed <= 6; seed++) {
        const b = createBout(arena, MODES.arcade, [brick, speedy], seed, ENVIRONMENTS[env].hazard);
        const brains = [createBrain(0, RIVALS[2].knobs, seed), createBrain(1, RIVALS[4].knobs, seed + 9)];
        let t = 0;
        while (b.phase !== 'matchOver' && t++ < 30 * 60 * 4) stepBout(b, brains.map((br) => think(br, b.match)));
        expect(b.phase, `${env} semilla ${seed}`).toBe('matchOver');
      }
    }
  });

  it('un rival cuidadoso casi siempre se quita de la sombra', () => {
    let hit = 0;
    const tries = 20;
    for (let seed = 1; seed <= tries; seed++) {
      const b = bout('bambu', 'arcade', seed);
      const warn = until(b, 'hazardWarn');
      if (warn.type !== 'hazardWarn') throw new Error();
      place(b, farFrom(b, warn.cells), warn.cells[1]); // la computadora justo bajo la sombra
      const brain = createBrain(1, RIVALS[4].knobs, seed);
      for (let t = 0; t < BAMBU.warnTicks; t++) {
        if (stepBout(b, [N, think(brain, b.match)]).some((e) => e.type === 'launched' && e.robot === 1)) hit++;
      }
    }
    expect(hit).toBeLessThanOrEqual(tries * 0.25);
  });

  it('Tanuki pelea en el bosque de bambú y Ryu en el volcán', () => {
    expect(RIVALS.find((r) => r.id === 'tanuki')!.environment).toBe('bambu');
    expect(RIVALS.find((r) => r.id === 'ryu')!.environment).toBe('volcan');
    expect(RIVALS.find((r) => r.id === 'kitsune')!.environment).toBe('azotea');
    expect(RIVALS.find((r) => r.id === 'saru')!.environment).toBe('nevado');
    for (const r of RIVALS) expect(ENVIRONMENTS[r.environment]).toBeDefined();
  });
});

describe('peligros de México', () => {
  it('cada país usa cada peligro con distinta cara', () => {
    expect(ENVIRONMENTS.trajinera.hazard).toBeNull();
    expect(ENVIRONMENTS.mercado.hazard).toMatchObject({ kind: 'falling', look: 'cajas' });
    expect(ENVIRONMENTS.desierto.hazard).toMatchObject({ kind: 'wind', look: 'remolino' });
    expect(ENVIRONMENTS.lluvia.hazard).toMatchObject({ kind: 'ice', look: 'lamina' });
    expect(ENVIRONMENTS.piramide.hazard).toMatchObject({ kind: 'vanishing', look: 'hundido' });
    const kinds = (country: string) =>
      RIVALS.filter((r) => r.country === country)
        .map((r) => ENVIRONMENTS[r.environment].hazard?.kind ?? 'base')
        .sort();
    expect(kinds('mexico')).toEqual(kinds('japon'));
  });

  it('Clásico no usa el peligro del mercado ni del desierto', () => {
    for (const env of ['mercado', 'desierto', 'lluvia', 'piramide'] as const) {
      const b = bout(env, 'pro');
      let warned = false;
      for (let i = 0; i < 30 * 20; i++) if (stepBout(b, [N, N]).some((e) => e.type === 'hazardWarn')) warned = true;
      expect(warned, env).toBe(false);
    }
  });

  it('en los lugares de México las partidas de la computadora terminan', () => {
    for (const env of ['mercado', 'desierto', 'lluvia', 'piramide'] as const) {
      for (let seed = 1; seed <= 3; seed++) {
        const b = createBout(arena, MODES.arcade, [stats, stats], seed, ENVIRONMENTS[env].hazard);
        const brains = [createBrain(0, RIVALS[8].knobs, seed), createBrain(1, RIVALS[9].knobs, seed + 9)];
        for (let i = 0; i < 30 * 240 && b.phase !== 'matchOver'; i++) stepBout(b, brains.map((br) => think(br, b.match)));
        expect(b.phase, `${env} ${seed}`).toBe('matchOver');
      }
    }
  });
});
