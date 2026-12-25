import { describe, expect, it } from 'vitest';
import { nicknameText, NOUNS, ADJECTIVES } from '../../src/data/nicknames';
import { mergeSaves, sanitizeSave, type SaveData } from '../../src/save/merge';
import { saveCombo } from '../../src/save/progress';

const empty = () => sanitizeSave(null);
const made = (change: (s: SaveData) => void): SaveData => {
  const s = empty();
  change(s);
  return sanitizeSave(s);
};
const withCombos = (names: string[], changedAt = 0): SaveData => {
  const s = empty();
  for (const name of names) s.progress = saveCombo(s.progress, name, 'brick').progress;
  return sanitizeSave({ ...s, changedAt });
};
const names = (s: SaveData) => s.progress.saved.map((c) => c.name);
const daily = (last: string, streak: number, days: string[], extra: object = {}) =>
  made((s) => Object.assign(s.daily, { day: last, best: 100, stock: false, last, streak, days, shields: 0, ...extra }));

describe('partida para la copia', () => {
  it('basura da una partida vacía y siempre con el mismo orden', () => {
    expect(sanitizeSave('hola')).toEqual(empty());
    const s = withCombos(['A'], 5);
    expect(JSON.stringify(sanitizeSave(JSON.parse(JSON.stringify(s))))).toBe(JSON.stringify(s));
  });

  it('sin copia guardada vale lo que llega', () => {
    const mine = withCombos(['A'], 1);
    expect(mergeSaves(null, mine, false)).toEqual(mine);
  });

  it('lo ganado nunca baja, ni estando al día', () => {
    const stored = made((s) => {
      s.progress.beaten = 3;
      s.progress.skins.dino = ['pintura'];
    });
    for (const upToDate of [true, false]) {
      const out = mergeSaves(stored, empty(), upToDate);
      expect(out.progress.beaten).toBe(3);
      expect(out.progress.wins.koi).toBe(1);
      expect(out.progress.skins.dino).toEqual(['pintura']);
    }
  });

  it('al día, borrar una combinación la borra', () => {
    expect(names(mergeSaves(withCombos(['A', 'B'], 1), withCombos(['A'], 2), true))).toEqual(['A']);
  });

  it('separados, las combinaciones se juntan hasta 12, primero las recientes', () => {
    const stored = withCombos(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], 1);
    const incoming = withCombos(['H', 'I', 'J', 'K', 'L', 'M'], 2);
    const out = mergeSaves(stored, incoming, false);
    expect(names(out)).toEqual(['H', 'I', 'J', 'K', 'L', 'M', 'A', 'B', 'C', 'D', 'E', 'F']);
    expect(new Set(out.progress.saved.map((c) => c.id)).size).toBe(12);
  });

  it('un aparato nuevo no pisa los gustos guardados', () => {
    const stored = made((s) => {
      s.progress.builds.brick.motores = 'speedy';
      s.changedAt = 50;
    });
    const out = mergeSaves(stored, empty(), false);
    expect(out.progress.builds.brick.motores).toBe('speedy');
    expect(out.changedAt).toBe(50);
  });

  it('gana el armado del aparato que cambió algo más recientemente', () => {
    const at = (motores: 'speedy' | 'titan', changedAt: number) =>
      made((s) => {
        s.progress.builds.brick.motores = motores;
        s.changedAt = changedAt;
      });
    expect(mergeSaves(at('speedy', 9), at('titan', 3), false).progress.builds.brick.motores).toBe('speedy');
    expect(mergeSaves(at('speedy', 3), at('titan', 9), false).progress.builds.brick.motores).toBe('titan');
  });

  it('la racha es la del último día cumplido y se juntan los días', () => {
    const a = daily('2026-12-20', 5, ['2026-12-20']);
    const b = daily('2026-12-24', 2, ['2026-12-23', '2026-12-24']);
    const out = mergeSaves(a, b, false).daily;
    expect([out.last, out.streak]).toEqual(['2026-12-24', 2]);
    expect(out.days).toEqual(['2026-12-20', '2026-12-23', '2026-12-24']);
  });

  it('si el otro aparato siguió al día siguiente, la racha continúa', () => {
    const account = daily('2026-12-23', 5, ['2026-12-22', '2026-12-23']);
    const phone = daily('2026-12-24', 1, ['2026-12-24']);
    expect(mergeSaves(account, phone, false).daily.streak).toBe(6);
  });

  it('el mismo día vale el mejor tiempo', () => {
    const a = daily('2026-12-24', 2, ['2026-12-24'], { best: 90, stock: true });
    const b = daily('2026-12-24', 2, ['2026-12-24'], { best: 120 });
    for (const [x, y] of [[a, b], [b, a]]) expect(mergeSaves(x, y, false).daily).toMatchObject({ best: 90, stock: true });
  });

  it('avance semanal: la semana más reciente; en la misma, lo mayor', () => {
    const week = (monday: string, wins: object) => made((s) => Object.assign(s.weekly, { week: monday, wins }));
    expect(mergeSaves(week('2026-12-21', { pintura: 2 }), week('2026-12-21', { pintura: 1, carcasa: 1 }), false).weekly.wins).toEqual({ pintura: 2, carcasa: 1 });
    expect(mergeSaves(week('2026-12-28', { motores: 1 }), week('2026-12-21', { pintura: 3 }), true).weekly).toEqual({ week: '2026-12-28', wins: { motores: 1 } });
  });
});

describe('apodos', () => {
  it('se arman con dos palabras y un número en cada idioma', () => {
    expect(nicknameText([0, 0, 42], 'es')).toBe(`${NOUNS[0].es} ${ADJECTIVES[0].es} 42`);
    expect(nicknameText([0, 0, 42], 'en')).toBe(`${ADJECTIVES[0].en} ${NOUNS[0].en} 42`);
  });

  it('un apodo raro no rompe nada', () => {
    expect(nicknameText([999, 999, 7], 'es')).toBe(`${NOUNS[0].es} ${ADJECTIVES[0].es} 7`);
  });
});
