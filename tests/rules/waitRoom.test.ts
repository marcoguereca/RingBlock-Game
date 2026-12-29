import { describe, expect, it } from 'vitest';
import { floorColor, paintRival } from '../../src/data/floorColors';
import { buildParts, PART_SOURCES, stockBuild } from '../../src/data/parts';
import { PAINT_ORDER, type PaintId } from '../../src/data/paints';
import { WAIT, WaitRoom } from '../../src/game/waitRoom';
import { PAINT } from '../../src/rules/paintFloor';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT } from '../../src/rules/types';

const stats = deriveStats(buildParts(stockBuild('brick')));
const room = (best = { paint: 0, falling: 0 }) => {
  const saved: [string, number][] = [];
  let seed = 1;
  const r = new WaitRoom([stats, stats], best, (game, value) => saved.push([game, value]), () => seed++);
  return { r, saved };
};
const run = (r: WaitRoom, until: () => boolean) => {
  let n = 0;
  while (!until() && n++ < 20_000) r.step(NO_INTENT);
  expect(until()).toBe(true);
};

describe('sala de espera', () => {
  it('empieza con «Pinta el piso», sigue «El piso se cae» y se van turnando', () => {
    const { r } = room();
    const seen = [r.game];
    for (let i = 0; i < 3; i++) {
      const { round } = r;
      run(r, () => r.round !== round);
      seen.push(r.game);
    }
    expect(seen).toEqual(['paint', 'falling', 'paint', 'falling']);
  });

  it('da un momento para leer qué hacer y otro para ver el resultado', () => {
    const { r } = room();
    const { tick } = r.match;
    for (let i = 0; i < WAIT.readyTicks; i++) r.step(NO_INTENT);
    expect([r.phase, r.match.tick]).toEqual(['play', tick]);
    for (let i = 0; i < PAINT.ticks; i++) r.step(NO_INTENT);
    expect([r.phase, r.round]).toEqual(['result', 0]);
    for (let i = 0; i < WAIT.resultTicks; i++) r.step(NO_INTENT);
    expect([r.phase, r.round]).toEqual(['ready', 1]);
  });

  it('cada minijuego anota su marca una vez, y dice si es nueva', () => {
    const { r, saved } = room();
    run(r, () => r.phase === 'result');
    expect(r.result).toMatchObject({ fresh: true });
    run(r, () => r.round === 2);
    expect(saved.map(([g]) => g)).toEqual(['paint', 'falling']);
    expect(saved[1][1]).toBeGreaterThan(60);
    const other = room({ paint: 69, falling: 99_999 });
    run(other.r, () => other.r.phase === 'result');
    expect(other.r.result).toMatchObject({ fresh: false });
  });

  it('si se corta a medio juego, la marca que llevabas se guarda una sola vez', () => {
    const { r, saved } = room();
    run(r, () => r.round === 1 && r.phase === 'play' && r.value > 40);
    r.stop();
    r.stop();
    expect(saved.filter(([g]) => g === 'falling')).toEqual([['falling', r.value]]);
    const { value } = r;
    r.step(NO_INTENT);
    expect(r.value).toBe(value);
  });

  it('volver a empezar repite el mismo minijuego', () => {
    const { r } = room();
    run(r, () => r.game === 'falling' && r.phase === 'play');
    r.retry();
    expect([r.game, r.phase, r.value]).toEqual(['falling', 'ready', 0]);
  });
});

describe('colores del piso', () => {
  const rgb = (c: number) => [c >> 16, (c >> 8) & 255, c & 255];
  const apart = (a: number, b: number) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

  it('se distinguen del piso oscuro, de la orilla blanca y del rival', () => {
    for (const source of PART_SOURCES)
      for (const paint of PAINT_ORDER) {
        const mine = floorColor(source, paint as PaintId);
        const cpu = paintRival(mine);
        const name = `${source} ${paint}`;
        for (const floor of [0x2c3038, 0x343944, 0xf3efe4]) expect(apart(mine, floor), name).toBeGreaterThan(70);
        expect(apart(mine, floorColor(cpu.robot, cpu.paint)), name).toBeGreaterThan(150);
      }
  });
});
