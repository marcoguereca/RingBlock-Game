import { describe, expect, it } from 'vitest';
import { DROPS, stockBuild, withSides } from '../../src/data/parts';
import { deleteCombo, newProgress, sanitizeProgress, saveCombo, setPaint, setPart, type Progress } from '../../src/save/progress';
import { fighterBuild, fighterName, isUsable, ownedSlots, roster } from '../../src/save/roster';

/** Progreso con los primeros `beaten` rivales vencidos; `full` = esos con todas sus piezas. */
const progress = (beaten: number, wins: Record<string, number> = {}): Progress => sanitizeProgress({ beaten, wins });

describe('robots que se pueden elegir', () => {
  it('al empezar solo están Brick, Speedy y Titan', () => {
    for (const where of ['match', 'tour', 'workshop'] as const) expect(roster(newProgress(), where)).toEqual(['brick', 'speedy', 'titan']);
  });

  it('en 1 y 2 jugadores salen todos los rivales vencidos; en el torneo solo los completos', () => {
    const p = progress(2, { koi: DROPS.koi.length, tanuki: 1 });
    expect(roster(p, 'match')).toEqual(['brick', 'speedy', 'titan', 'koi', 'tanuki']);
    expect(roster(p, 'workshop')).toEqual(['brick', 'speedy', 'titan', 'koi', 'tanuki']);
    expect(roster(p, 'tour')).toEqual(['brick', 'speedy', 'titan', 'koi']);
    expect(isUsable(p, 'tanuki')).toBe(false);
    expect(ownedSlots(p, 'tanuki')).toEqual(['carcasa']);
  });

  it('un rival incompleto pelea como venía y no se puede modificar', () => {
    const p = progress(1);
    expect(fighterBuild(p, 'koi')).toEqual(stockBuild('koi'));
    expect(setPart(p, 'koi', 'carcasa', 'brick')).toBe(p);
  });

  it('quitar las cuchillas de un rival se recuerda', () => {
    const p = setPart(progress(5, { ryu: DROPS.ryu.length }), 'ryu', 'laterales', null);
    expect(sanitizeProgress(p).builds.ryu.laterales).toBeNull();
  });

  it('un rival completo se puede armar como los demás', () => {
    const p = setPart(progress(1, { koi: 4 }), 'koi', 'carcasa', 'titan');
    expect(fighterBuild(p, 'koi').carcasa).toBe('titan');
    expect(sanitizeProgress(p).builds.koi.carcasa).toBe('titan');
  });
});

describe('combinaciones guardadas', () => {
  const armado = () => setPart(progress(1, { koi: 4 }), 'brick', 'llantas', 'koi');

  it('se guardan con nombre, aparecen para elegir y sobreviven a cerrar el juego', () => {
    const { progress: p, id } = saveCombo(armado(), '  Trompo  ', 'brick');
    expect(id).toBe('c:1');
    expect(roster(p, 'match')).toContain('c:1');
    expect(roster(p, 'tour')).toContain('c:1');
    expect(fighterName(p, 'c:1')).toBe('Trompo');
    expect(fighterBuild(p, 'c:1').llantas).toBe('koi');
    expect(sanitizeProgress(JSON.parse(JSON.stringify(p))).saved).toEqual(p.saved);
  });

  it('cambiar la combinación no toca el robot del que salió', () => {
    let p = saveCombo(armado(), 'Trompo', 'brick').progress;
    p = setPart(p, 'c:1', 'cuchilla', 'titan');
    expect(fighterBuild(p, 'c:1').cuchilla).toBe('titan');
    expect(fighterBuild(p, 'brick').cuchilla).toBe('brick');
    expect(setPaint(p, 'c:1', 'original').saved[0].paint).toBe('original');
  });

  it('guardar con el mismo nombre reemplaza, sin nombre no guarda y hay un máximo', () => {
    let p = saveCombo(armado(), 'Trompo', 'brick').progress;
    p = saveCombo(p, 'Trompo', 'titan').progress;
    expect(p.saved).toHaveLength(1);
    expect(p.saved[0].build.carcasa).toBe('titan');
    expect(saveCombo(p, '   ', 'brick').id).toBeNull();
    for (let i = 0; i < 20; i++) p = saveCombo(p, `n${i}`, 'brick').progress;
    expect(p.saved).toHaveLength(12);
  });

  it('se pueden borrar', () => {
    const p = saveCombo(armado(), 'Trompo', 'brick').progress;
    expect(deleteCombo(p, 'c:1').saved).toEqual([]);
  });

  it('un guardado trucado no regala piezas', () => {
    const p = sanitizeProgress({ beaten: 0, saved: [{ id: 1, name: 'x', build: { carcasa: 'jaguar', motores: 'brick', llantas: 'nada', cuchilla: 'titan', laterales: 'ryu' }, paint: 'negro-oro' }, 7, { id: 1, name: 'repetida', build: {} }] });
    expect(p.saved).toEqual([{ id: 1, name: 'x', build: { carcasa: 'brick', motores: 'brick', llantas: 'brick', cuchilla: 'titan', laterales: null }, paint: 'original' }]);
  });
});

describe('cuchillas laterales a elegir', () => {
  it('se ponen las propias o, si no tiene, las de Brick', () => {
    expect(withSides(stockBuild('titan'), true).laterales).toBe('titan');
    expect(withSides(stockBuild('koi'), true).laterales).toBe('brick');
    expect(withSides(stockBuild('ryu', true), false).laterales).toBeNull();
    expect(withSides(stockBuild('ryu', true), null).laterales).toBe('ryu');
  });
});
