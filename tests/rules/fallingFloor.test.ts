import { describe, expect, it } from 'vitest';
import { buildParts, stockBuild } from '../../src/data/parts';
import { createFalling, FALLING, stepFalling, type FallingState } from '../../src/rules/fallingFloor';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT, type Cell, type Dir, type Intent } from '../../src/rules/types';

const brick = deriveStats(buildParts(stockBuild('brick')));
/** La pieza más lenta que puede salir del taller. */
const slow = { ...brick, moveTicks: 9 };
const game = (seed = 1, stats = brick) => createFalling(stats, seed);
const WAYS: [Dir, number, number][] = [['up', 0, -1], ['right', 1, 0], ['down', 0, 1], ['left', -1, 0]];
const cells = (f: FallingState): Cell[] => f.match.arena.tiles.flatMap((row, y) => row.flatMap((on, x) => (on ? [{ x, y }] : [])));
const has = (list: readonly Cell[], x: number, y: number) => list.some((c) => c.x === x && c.y === y);

function onePiece(list: Cell[]): boolean {
  const seen = [list[0]];
  for (const c of seen) for (const [, dx, dy] of WAYS) if (has(list, c.x + dx, c.y + dy) && !has(seen, c.x + dx, c.y + dy)) seen.push({ x: c.x + dx, y: c.y + dy });
  return seen.length === list.length;
}

/** Huye a la casilla vecina a salvo solo cuando la suya va a caerse. */
function flee(f: FallingState): Intent {
  const r = f.match.robots[0];
  if (!has(f.warning, r.x, r.y)) return NO_INTENT;
  const way = WAYS.find(([, dx, dy]) => f.match.arena.tiles[r.y + dy]?.[r.x + dx] && !has(f.warning, r.x + dx, r.y + dy));
  return way ? { move: way[0], movePressed: true, charge: false } : NO_INTENT;
}

describe('El piso se cae', () => {
  it('misma semilla y mismas órdenes, mismo resultado', () => {
    const [a, b] = [game(5), game(5)];
    for (let n = 0; n < 900; n++) expect(stepFalling(a, flee(a))).toEqual(stepFalling(b, flee(b)));
    expect(a.match).toEqual(b.match);
  });

  it('empieza al centro con el ring completo', () => {
    const f = game();
    expect(f.match.robots[0]).toMatchObject({ x: 4, y: 4 });
    expect(cells(f)).toHaveLength(69);
  });

  it.each([0, 50, 100, 150])('siempre queda un solo piso, a dónde ir, y lo que cae no regresa (semillas desde %i)', (from) => {
    const key = (list: Cell[]) => new Set(list.map((c) => c.y * 9 + c.x));
    for (let seed = from; seed < from + 50; seed++) {
      const f = game(seed, slow);
      let before = key(cells(f));
      let floor = f.floor;
      let warned = 0;
      while (!f.over && f.floor < 2) {
        const events = stepFalling(f, flee(f));
        // Solo se revisa cuando algo cambió: se cayeron bloques, hay un aviso o el ring es nuevo.
        if (f.warning.length === warned && f.floor === floor && !events.some((e) => e.type === 'collapse')) continue;
        const now = cells(f);
        if (f.floor === floor && now.length !== before.size && now.some((c) => !before.has(c.y * 9 + c.x))) expect.fail(`regresó un bloque, semilla ${seed}`);
        if (f.warning.length > warned) {
          const left = now.filter((c) => !has(f.warning, c.x, c.y));
          if (!onePiece(left)) expect.fail(`piso partido, semilla ${seed}`);
        }
        warned = f.warning.length;
        floor = f.floor;
        before = key(now);
      }
      // Quien se mueve a tiempo nunca pierde en los dos primeros rings, ni con el robot más lento.
      expect(f.over, `semilla ${seed}`).toBe(false);
    }
  }, 20_000);

  it('con 9 casillas o menos se cae a un ring nuevo, más rápido, y el tiempo sigue', () => {
    const f = game(3);
    const gaps: number[] = [0, 0];
    let clockAtNew = 0;
    while (f.floor < 2) {
      const { floor, nextAt } = f;
      stepFalling(f, flee(f));
      if (f.floor === floor && f.nextAt !== nextAt) gaps[floor] = f.nextAt - nextAt;
      if (f.floor === 1 && floor === 0) {
        clockAtNew = f.clock;
        expect(cells(f)).toHaveLength(69);
        expect(f.match.robots[0]).toMatchObject({ x: 4, y: 4 });
      }
    }
    expect(clockAtNew).toBeGreaterThan(300);
    expect(gaps).toEqual([FALLING.everyTicks, 24]);
  });

  it('quedarse quieto no sirve: se pierde en pocos segundos', () => {
    for (let seed = 0; seed < 20; seed++) {
      const f = game(seed);
      while (!f.over) stepFalling(f, NO_INTENT);
      expect(f.clock).toBeLessThan(5 * 30);
    }
  });

  it('caerse termina y el tiempo se detiene', () => {
    const f = game();
    while (!f.over) stepFalling(f, NO_INTENT);
    const at = f.clock;
    expect(at).toBeGreaterThan(FALLING.firstTicks + FALLING.warnTicks);
    for (let n = 0; n < 40; n++) stepFalling(f, NO_INTENT);
    expect(f.clock).toBe(at);
    expect(f.match.robots[0].mode).toBe('out'); // la caída se termina de ver
  });
});
