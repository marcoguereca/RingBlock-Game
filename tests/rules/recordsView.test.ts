import { describe, expect, it } from 'vitest';
import { stockBuild } from '../../src/data/parts';
import type { RecordRow, RecordTable } from '../../src/save/replay';
import { recordsView } from '../../src/ui/recordsView';

const row = (lugar: number, yo = false): RecordRow => ({ lugar, apodo: [1, 1, lugar], ticks: 100 + lugar, robot: stockBuild('brick'), pintura: 'original', yo });
const table = (n: number, yo: RecordRow | null = null): RecordTable => ({ dia: '2027-01-06', filas: Array.from({ length: n }, (_, i) => (yo?.lugar === i + 1 ? yo : row(i + 1))), yo });
const places = (rows: (RecordRow | null)[]) => rows.map((r) => r?.lugar ?? null);

describe('qué enseña la tabla de récords', () => {
  it('el podio va segundo, primero, tercero, y abajo el cuarto y el quinto', () => {
    const view = recordsView(table(5), 'none', true);
    expect(places(view.podium)).toEqual([2, 1, 3]);
    expect(places(view.list)).toEqual([4, 5]);
    expect(view.mine).toBeNull();
  });

  it('con pocos quedan lugares libres en el podio', () => {
    expect(places(recordsView(table(1), 'none', false).podium)).toEqual([null, 1, null]);
  });

  it('tu fila sale aparte solo si no estás entre los cinco', () => {
    expect(recordsView(table(5, row(12, true)), 'sent', true).mine?.lugar).toBe(12);
    expect(recordsView(table(5, row(4, true)), 'sent', true).mine).toBeNull();
    expect(recordsView(table(5, row(12, true)), 'sent', true).note).toBeNull();
  });

  it('sin cuenta se ve la tabla y se ofrece crearla', () => {
    const view = recordsView(table(3), 'pending', false);
    expect([view.join, view.note]).toEqual([true, null]);
    expect(recordsView(table(3), 'none', true).join).toBe(false);
  });

  it('avisa lo que pasa', () => {
    expect(recordsView(table(0), 'none', false).note).toBe('records.empty');
    expect(recordsView(table(0), 'none', true).note).toBe('records.empty');
    expect(recordsView(table(3), 'none', true).note).toBe('records.play');
    expect(recordsView(table(3), 'pending', true).note).toBe('records.pending');
    expect(recordsView(table(3), 'old', true).note).toBe('records.update');
  });

  it('sin conexión no inventa nada', () => {
    const view = recordsView('offline', 'pending', false);
    expect([places(view.podium), view.list, view.mine, view.join, view.note]).toEqual([[null, null, null], [], null, false, 'records.offline']);
  });
});
