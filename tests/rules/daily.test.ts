import { describe, expect, it } from 'vitest';
import { DROPS, RIVAL_IDS } from '../../src/data/parts';
import { DAILY_KEY, bestFor, dayKey, loadDaily, newDaily, recordChallenge, saveDaily, streakAt } from '../../src/save/daily';
import { giveGift, isUsable, newProgress, owns, partCount, partsOf, recordWin, sanitizeProgress } from '../../src/save/progress';

const store = (text?: string) => {
  const m = new Map<string, string>(text ? [[DAILY_KEY, text]] : []);
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('marca y racha', () => {
  it('el día es el del aparato', () => {
    expect(dayKey(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
  });

  it('cumplir días seguidos sube la racha; repetir el mismo día no', () => {
    let d = recordChallenge(newDaily(), '2027-01-30', 300).daily;
    d = recordChallenge(d, '2027-01-30', 200).daily;
    expect(d.streak).toBe(1);
    d = recordChallenge(d, '2027-01-31', 300).daily;
    d = recordChallenge(d, '2027-02-01', 300).daily;
    expect(d.streak).toBe(3);
  });

  it('saltarse un día la regresa a cero', () => {
    const d = recordChallenge(newDaily(), '2027-01-05', 300).daily;
    expect(streakAt(d, '2027-01-06')).toBe(1);
    expect(streakAt(d, '2027-01-07')).toBe(0);
    expect(recordChallenge(d, '2027-01-07', 300).daily.streak).toBe(1);
  });

  it('cuenta el mejor tiempo de cada día', () => {
    const a = recordChallenge(newDaily(), '2027-01-05', 300);
    expect(a.improved).toBe(true);
    const b = recordChallenge(a.daily, '2027-01-05', 400);
    expect(b.improved).toBe(false);
    expect(bestFor(b.daily, '2027-01-05')).toBe(300);
    expect(bestFor(b.daily, '2027-01-06')).toBeNull();
    expect(recordChallenge(b.daily, '2027-01-05', 250).improved).toBe(true);
  });

  it('toca pieza cada 3 días de racha, una sola vez por día', () => {
    let d = newDaily();
    const gifts: boolean[] = [];
    for (const day of ['01', '02', '03', '03', '04', '05', '06']) {
      const r = recordChallenge(d, `2027-01-${day}`, 300);
      d = r.daily;
      gifts.push(r.gift);
    }
    expect(gifts).toEqual([false, false, true, false, false, false, true]);
  });

  it('con el reloj atrasado no se pierde ni se gana racha', () => {
    const d = recordChallenge(newDaily(), '2027-01-05', 300).daily;
    const r = recordChallenge(d, '2027-01-02', 300);
    expect(r.daily.streak).toBe(1);
    expect(r.daily.last).toBe('2027-01-05');
    expect(r.gift).toBe(false);
  });

  it('se guarda y un guardado dañado empieza de cero', () => {
    const s = store();
    saveDaily(s, recordChallenge(newDaily(), '2027-01-05', 300).daily);
    expect(loadDaily(s).streak).toBe(1);
    expect(loadDaily(store('no es json'))).toEqual(newDaily());
    expect(loadDaily(store('{"version":1,"daily":{"streak":"muchas","best":-4}}'))).toEqual(newDaily());
    expect(loadDaily(null)).toEqual(newDaily());
  });
});

describe('pieza de regalo', () => {
  it('da la primera pieza que falta, primero de rivales vencidos', () => {
    let p = newProgress();
    p = recordWin(p, 0).progress; // Koi vencido: ya tiene su primera pieza
    const g = giveGift(p)!;
    expect(g.rival).toBe('koi');
    expect(g.part).toBe(DROPS.koi[1]);
    expect(owns(g.progress, 'koi', DROPS.koi[1])).toBe(true);
    expect(g.progress.wins.koi).toBe(1); // la revancha no se vuelve más difícil
    expect(partCount(g.progress).owned).toBe(2);
  });

  it('ganar después en el torneo no repite la pieza regalada', () => {
    const gifted = giveGift(newProgress())!;
    const after = recordWin(gifted.progress, 0);
    expect(after.part).toBe(DROPS.koi[1]);
    expect(partsOf(after.progress, 'koi')).toBe(2);
  });

  it('la pieza se conserva al guardar y con todas ya no da más', () => {
    let p = newProgress();
    let given = 0;
    for (let g = giveGift(p); g; g = giveGift(p)) {
      p = g.progress;
      given++;
    }
    expect(given).toBe(partCount(p).total);
    for (const id of RIVAL_IDS) expect(isUsable(p, id)).toBe(true);
    expect(partCount(sanitizeProgress(JSON.parse(JSON.stringify(p))))).toEqual(partCount(p));
  });

  it('un guardado viejo, sin regalos, sigue igual', () => {
    const old = JSON.parse(JSON.stringify(recordWin(newProgress(), 0).progress));
    delete old.gifts;
    expect(partCount(sanitizeProgress(old)).owned).toBe(1);
  });
});
