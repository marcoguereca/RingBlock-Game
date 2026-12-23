import { describe, expect, it } from 'vitest';
import { cameraAt, CUES, END, introTime, LOOP_START, posesAt } from '../../src/render/introTimeline';

describe('animación de bienvenida', () => {
  it('empieza en el cielo y baja hasta el ring', () => {
    const start = cameraAt(0);
    expect(start.y).toBeGreaterThan(25);
    expect(start.ly).toBeGreaterThan(20); // mirando al cielo
    const down = cameraAt(LOOP_START);
    expect(down.y).toBeLessThan(8);
    expect(down.ly).toBeLessThan(2);
  });

  it('al acabar repite la pelea, sin volver al cielo', () => {
    expect(introTime(2)).toBe(2);
    expect(introTime(END + 1)).toBeCloseTo(LOOP_START + 1);
    expect(introTime(END + (END - LOOP_START) + 1)).toBeCloseTo(LOOP_START + 1);
  });

  it('la repetición no da saltos: termina como empieza', () => {
    const a = posesAt(LOOP_START);
    const b = posesAt(END);
    expect(b.length).toBe(3);
    b.forEach((p, i) => {
      for (const k of ['x', 'y', 'z', 'blades'] as const) expect(p[k]).toBeCloseTo(a[i][k]);
      expect(Math.cos(p.yaw)).toBeCloseTo(Math.cos(a[i].yaw));
      expect(Math.cos(p.tumble)).toBeCloseTo(Math.cos(a[i].tumble));
    });
    expect(cameraAt(END)).toEqual(cameraAt(LOOP_START));
  });

  it('hay varias explosiones en cada vuelta y los robots aterrizan en el ring', () => {
    const booms = CUES.filter((c) => (c.kind === 'boom' || c.kind === 'big') && c.t > LOOP_START && c.t < END);
    expect(booms.length).toBeGreaterThanOrEqual(3);
    for (let t = LOOP_START; t <= END; t += 0.05) {
      for (const p of posesAt(t)) {
        expect(Math.abs(p.x)).toBeLessThanOrEqual(4);
        expect(Math.abs(p.z)).toBeLessThanOrEqual(4);
        expect(p.y).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
