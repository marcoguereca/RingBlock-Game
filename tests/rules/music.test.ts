import { describe, expect, it } from 'vitest';
import { ENVIRONMENTS, type EnvironmentId } from '../../src/data/environments';
import { parseLine, stepSeconds, TRACKS, trackFor } from '../../src/data/music';
import { RIVALS } from '../../src/data/tournament';

describe('música: notación', () => {
  it('lee notas, silencios, notas largas y acordes', () => {
    expect(parseLine('A4 - . C#5+E5 |')).toEqual({
      steps: 4,
      notes: [
        { step: 0, length: 2, midi: 69 },
        { step: 3, length: 1, midi: 73 },
        { step: 3, length: 1, midi: 76 },
      ],
    });
  });

  it('avisa si hay una nota mal escrita', () => {
    expect(() => parseLine('A4 H2')).toThrow(/H2/);
  });
});

describe('música: piezas', () => {
  it('todas las líneas de una pieza miden lo mismo, en compases completos', () => {
    for (const [id, track] of Object.entries(TRACKS)) {
      expect(track.steps % 8, id).toBe(0);
      for (const [name, line] of Object.entries(track.lines)) expect(line.steps, `${id}.${name}`).toBe(track.steps);
      for (const [name, pattern] of Object.entries(track.drums)) expect(track.steps % pattern.length, `${id}.${name}`).toBe(0);
    }
  });

  it('las peleas van mucho más rápidas que el taller', () => {
    for (const id of ['japon', 'mexico'] as const) expect(stepSeconds(id), id).toBeLessThan(stepSeconds('taller') / 2);
  });

  it('la entrada suena una sola vez: la repetición empieza en un compás', () => {
    for (const [id, track] of Object.entries(TRACKS)) {
      const from = track.loopFrom ?? 0;
      expect(from % (track.perBeat * 4), id).toBe(0);
      expect(from, id).toBeLessThan(track.steps);
    }
    expect(TRACKS.japon.loopFrom).toBeGreaterThan(0);
  });

  it('cada lugar suena a su país', () => {
    expect(trackFor('mar')).toBe('japon');
    expect(trackFor('volcan')).toBe('japon');
    expect(trackFor('mercado')).toBe('mexico');
    for (const id of Object.keys(ENVIRONMENTS) as EnvironmentId[]) {
      const rival = RIVALS.find((r) => r.environment === id)!;
      expect(trackFor(id), id).toBe(rival.country);
    }
  });
});
