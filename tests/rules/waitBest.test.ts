import { describe, expect, it } from 'vitest';
import { mergeSaves, sanitizeSave } from '../../src/save/merge';
import { newProgress, recordWait, sanitizeProgress } from '../../src/save/progress';

const save = (paint: number, falling: number) => sanitizeSave({ progress: { ...newProgress(), waitBest: { paint, falling } } });

describe('mejores marcas de la sala de espera', () => {
  it('solo suben, cada una por su lado', () => {
    const p = recordWait(newProgress(), 'paint', 40);
    expect(p.waitBest).toEqual({ paint: 40, falling: 0 });
    expect(recordWait(p, 'paint', 40)).toBe(p);
    expect(recordWait(p, 'paint', 12)).toBe(p);
    expect(recordWait(p, 'falling', 700).waitBest).toEqual({ paint: 40, falling: 700 });
  });

  it('una partida de antes empieza en cero y los valores malos también', () => {
    const { waitBest: _, ...old } = newProgress();
    expect(sanitizeProgress(old).waitBest).toEqual({ paint: 0, falling: 0 });
    for (const bad of [-1, NaN, Infinity, 'x', null]) expect(sanitizeProgress({ waitBest: { paint: bad, falling: bad } }).waitBest).toEqual({ paint: 0, falling: 0 });
    expect(sanitizeProgress({ waitBest: { paint: 500, falling: 12.7 } }).waitBest).toEqual({ paint: 69, falling: 12 });
  });

  it('al juntar dos aparatos queda la mayor de cada una', () => {
    for (const upToDate of [true, false]) expect(mergeSaves(save(30, 900), save(50, 200), upToDate).progress.waitBest).toEqual({ paint: 50, falling: 900 });
  });
});
