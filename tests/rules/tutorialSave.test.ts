import { describe, expect, it } from 'vitest';
import { newProgress, markTutorial, owns, sanitizeProgress, saveCombo, setPart } from '../../src/save/progress';
import { mergeSaves, sanitizeSave } from '../../src/save/merge';
import { isHalfway, needsTutorial, setHalfway } from '../../src/save/tutorial';

const fresh = sanitizeSave(null);
const needs = (over: object = {}, halfway = false) => {
  const s = sanitizeSave({ ...fresh, ...over });
  return needsTutorial(s.progress, s.daily, s.weekly, halfway);
};
const progress = (over: object) => ({ progress: { ...newProgress(), ...over } });

describe('cuándo sale el tutorial', () => {
  it('sale sin avance y no sale con él', () => {
    expect(needs()).toBe(true);
    expect(needs(progress({ beaten: 1 }))).toBe(false);
    expect(needs(progress({ skins: { luchador: ['pintura'] } }))).toBe(false);
    expect(needs(progress({ saved: saveCombo(newProgress(), 'Mío', 'brick').progress.saved }))).toBe(false);
    expect(needs({ daily: { ...fresh.daily, days: ['2026-12-28'], last: '2026-12-28', streak: 1 } })).toBe(false);
    expect(needs({ weekly: { week: '2026-12-28', wins: { carcasa: 1 } } })).toBe(false);
  });

  it('visto no sale; cerrado a la mitad vuelve a salir', () => {
    expect(needs(progress({ tutorial: 1 }))).toBe(false);
    expect(needs(progress({ tutorial: 2 }))).toBe(false);
    expect(needs(progress({ tutorial: 2 }), true)).toBe(true);
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    expect(isHalfway(storage)).toBe(false);
    setHalfway(storage, true);
    expect(isHalfway(storage)).toBe(true);
    setHalfway(storage, false);
    expect(isHalfway(storage)).toBe(false);
    expect(isHalfway(null)).toBe(false);
  });
});

describe('las cuchillas de estreno en la partida', () => {
  it('solo se tienen al completar, y solo como laterales', () => {
    const seen = markTutorial(newProgress(), 1);
    expect(owns(seen, 'estreno', 'laterales')).toBe(false);
    expect(setPart(seen, 'brick', 'laterales', 'estreno')).toBe(seen);
    const done = markTutorial(seen, 2);
    expect(owns(done, 'estreno', 'laterales')).toBe(true);
    expect(owns(done, 'estreno', 'carcasa')).toBe(false);
    expect(owns(done, 'brick', 'laterales')).toBe(false); // siguen siendo premio de Ryu
    expect(markTutorial(done, 1)).toBe(done);
  });

  it('se guardan montadas y un dato raro no rompe nada', () => {
    const on = setPart(markTutorial(newProgress(), 2), 'brick', 'laterales', 'estreno');
    expect(sanitizeProgress(JSON.parse(JSON.stringify(on))).builds.brick.laterales).toBe('estreno');
    expect(sanitizeProgress({ ...on, tutorial: 'x' }).tutorial).toBe(0);
    expect(sanitizeProgress({ ...on, tutorial: 1 }).builds.brick.laterales).toBe(null);
    expect(sanitizeProgress({ ...on, builds: { brick: { carcasa: 'estreno' } } }).builds.brick.carcasa).toBe('brick');
  });

  it('al juntar dos partidas no se pierden', () => {
    const done = sanitizeSave(progress({ tutorial: 2 }));
    const none = sanitizeSave(null);
    expect(mergeSaves(done, none, true).progress.tutorial).toBe(2);
    expect(mergeSaves(none, done, false).progress.tutorial).toBe(2);
  });
});
