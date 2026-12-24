import { describe, expect, it } from 'vitest';
import { DAILY_KEY, bestFor, dayKey, loadDaily, moodAt, newDaily, recordChallenge, saveDaily, streakAt, weekAt, type Daily } from '../../src/save/daily';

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

  it('solo la primera vez del día se festeja, y en 7, 30 y 100 días más', () => {
    let d = newDaily();
    const marks: (number | null)[] = [];
    for (let i = 1; i <= 8; i++) {
      const r = recordChallenge(d, `2027-01-0${i}`, 300);
      expect(r.fresh).toBe(true);
      expect(recordChallenge(r.daily, `2027-01-0${i}`, 200).fresh).toBe(false);
      d = r.daily;
      marks.push(r.milestone);
    }
    expect(marks).toEqual([null, null, null, null, null, null, 7, null]);
    expect(recordChallenge({ ...d, streak: 29 }, '2027-01-09', 300).milestone).toBe(30);
    expect(recordChallenge({ ...d, streak: 99 }, '2027-01-09', 300).milestone).toBe(100);
  });

  it('con el reloj atrasado no se pierde ni se gana racha', () => {
    const d = recordChallenge(newDaily(), '2027-01-05', 300).daily;
    const r = recordChallenge(d, '2027-01-02', 300);
    expect(r.daily.streak).toBe(1);
    expect(r.daily.last).toBe('2027-01-05');
    expect(r.fresh).toBe(false);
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

const done = (...days: string[]): Daily => days.reduce((d, day) => recordChallenge(d, day, 300).daily, newDaily());

describe('el fuego', () => {
  it('apagado mientras hoy falta, encendido al cumplir, triste si se perdió', () => {
    expect(moodAt(newDaily(), '2027-01-05')).toBe('off');
    const d = done('2027-01-05');
    expect(moodAt(d, '2027-01-05')).toBe('on');
    expect(moodAt(d, '2027-01-06')).toBe('off');
    expect(moodAt(d, '2027-01-07')).toBe('sad');
    expect(moodAt(d, '2027-01-02')).toBe('on'); // reloj atrasado: no se apaga
  });

  it('la semana va de lunes a domingo y marca los días cumplidos, aunque la racha se cortara', () => {
    // 2027-01-04 es lunes.
    const week = weekAt(done('2027-01-03', '2027-01-04', '2027-01-06'), '2027-01-07');
    expect(week.map((w) => w.day)).toEqual(['04', '05', '06', '07', '08', '09', '10'].map((n) => `2027-01-${n}`));
    expect(week.map((w) => w.done)).toEqual([true, false, true, false, false, false, false]);
    expect(week.map((w) => w.today)).toEqual([false, false, false, true, false, false, false]);
    expect(weekAt(newDaily(), '2027-01-10')[0].day).toBe('2027-01-04'); // en domingo sigue la misma semana
  });

  it('los días cumplidos se guardan', () => {
    const s = store();
    saveDaily(s, done('2027-01-04', '2027-01-05'));
    expect(loadDaily(s).days).toEqual(['2027-01-04', '2027-01-05']);
    expect(loadDaily(store('{"version":1,"daily":{"days":["ayer",5]}}')).days).toEqual([]);
  });
});
